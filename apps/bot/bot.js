const path = require('node:path');
const fs = require('node:fs');
const pino = require('pino');
const {
  default: makeWASocket,
  Browsers,
  fetchLatestWaWebVersion,
  useMultiFileAuthState,
  downloadMediaMessage,
  normalizeMessageContent
} = require('baileys');
const { prisma } = require('@viewonce/db');
const { governingOrder } = require('./orders');
const { enqueue } = require('./forward-queue');
const { claim, release } = require('./dedupe');
const { authDir } = require('./config');

const logger = pino({ level: 'info' });

// Map<userId, { sock, linked, sessionId, qr, pairing, attempts, reconnectTimer, intentional }>
const sessions = new Map();
// Map<userId, Promise> so concurrent QR polls share one socket. Two sockets on
// the same auth folder would overwrite each other's credentials and QR.
const starting = new Map();

// WhatsApp refuses to link new devices from a stale bundled Web version. The
// library's default ages out, so use the version web.whatsapp.com advertises.
const VERSION_TTL_MS = 6 * 60 * 60 * 1000;
let waVersion;
let waVersionAt = 0;

async function currentWaVersion(refresh = false) {
  if (!refresh && waVersion && Date.now() - waVersionAt < VERSION_TTL_MS) return waVersion;
  try {
    const { version } = await fetchLatestWaWebVersion({ signal: AbortSignal.timeout(5000) });
    waVersion = version;
    waVersionAt = Date.now();
  } catch {
    // Keep the last known version; Baileys' default is still a usable fallback.
  }
  return waVersion;
}

function startBot(userId, options) {
  const inFlight = starting.get(userId);
  if (inFlight) return inFlight;
  const run = startBotInner(userId, options).finally(() => starting.delete(userId));
  starting.set(userId, run);
  return run;
}

async function startBotInner(userId, { requestQr = false, requestPairing = false, restart = false, sessionId } = {}) {
  const previous = sessions.get(userId);
  if (previous?.linked && previous.sock) return { state: 'linked' };

  // Reuse an in-progress pairing socket. Restarting it would invalidate the
  // code the user is typing, so background QR polls must leave it alone.
  if (requestQr && previous && !restart) {
    if (previous.mode === 'pairing') return { state: 'pairing' };
    if (!previous.pairing) return { state: 'reconnecting' };
    return previous.qr ? { state: 'qr', qr: previous.qr } : { state: 'connecting' };
  }

  if (previous) {
    previous.intentional = true;
    if (previous.reconnectTimer) clearTimeout(previous.reconnectTimer);
    previous.sock?.ev.removeAllListeners();
    try { previous.sock?.end?.(); } catch {}
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new Error('user not found');
  const version = await currentWaVersion(requestPairing);
  const { state, saveCreds } = await useMultiFileAuthState(path.join(authDir, userId));

  // An abandoned pairing-code attempt leaves a provisional `me`. Without this
  // reset the next socket takes the login path and never produces a QR.
  if (!state.creds.registered && state.creds.me) {
    state.creds.me = undefined;
    state.creds.pairingCode = undefined;
    await saveCreds();
  }

  const sock = makeWASocket({
    auth: state,
    // WhatsApp withholds view-once media from web-class companions; only
    // phone-class devices receive it (WhiskeySockets/Baileys#2930).
    browser: Browsers.android('13'),
    ...(version ? { version } : {}),
    logger: pino({ level: process.env.BAILEYS_LOG_LEVEL || 'silent' })
  });

  const entry = {
    sock,
    linked: false,
    sessionId: sessionId ?? previous?.sessionId,
    qr: undefined,
    pairing: !state.creds.registered,
    mode: requestPairing ? 'pairing' : 'qr',
    attempts: previous?.attempts ?? 0,
    reconnectTimer: undefined,
    intentional: false
  };
  sessions.set(userId, entry);

  sock.ev.on('creds.update', () => saveCreds().catch((err) => logger.warn(err, 'saveCreds failed')));

  sock.ev.on('messages.upsert', ({ messages, type }) => {
    for (const msg of messages) {
      logger.debug(
        {
          userId,
          type,
          id: msg.key?.id,
          jid: msg.key?.remoteJid,
          fromMe: msg.key?.fromMe,
          viewOnce: msg.key?.isViewOnce,
          stub: msg.messageStubType,
          hasMessage: !!msg.message
        },
        'message received'
      );
      handleViewOnce(sock, userId, msg).catch((err) => logger.error(err, 'handleViewOnce failed'));
    }
  });

  sock.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
    if (qr) entry.qr = qr;
    if (connection === 'open') {
      entry.linked = true;
      entry.qr = undefined;
      entry.pairing = false;
      entry.attempts = 0;
      if (entry.sessionId) {
        prisma.session.update({
          where: { id: entry.sessionId },
          data: { status: 'linked', updatedAt: new Date() }
        }).catch(() => {});
      }
      logger.info({ userId }, 'bot connected');
      return;
    }

    if (connection !== 'close' || entry.intentional) return;
    // A closed socket is not linked; otherwise startBot's early return would
    // skip the reconnect forever while isLinked() kept reporting true.
    entry.linked = false;
    entry.qr = undefined;
    entry.attempts += 1;
    if (!state.creds.registered && entry.attempts > 3) {
      logger.info({ userId }, 'unregistered bot gave up after 3 reconnects');
      sessions.delete(userId);
      return;
    }
    logger.info({ userId, status: lastDisconnect?.error?.output?.statusCode }, 'bot disconnected, reconnecting in 10s');
    if (entry.reconnectTimer) clearTimeout(entry.reconnectTimer);
    entry.reconnectTimer = setTimeout(() => {
      entry.reconnectTimer = undefined;
      startBot(userId).catch((err) => logger.error(err, 'reconnect failed'));
    }, 10000);
  });

  // Pairing itself is driven by the QR the socket emits on connection.update;
  // the page polls until it sees one.
  if (!state.creds.registered && requestPairing) {
    try {
      // sendNode throws until the websocket is open; the first QR event is the
      // reliable signal that registration is ready to accept a code.
      await sock.waitForConnectionUpdate((update) => !!update.qr || update.connection === 'open', 15000);
      logger.info({ userId, phone: user.phoneNumber, version }, 'requesting pairing code');
      const code = await sock.requestPairingCode(user.phoneNumber.split('@')[0]);
      logger.info({ userId }, 'pairing code issued');
      return { state: 'pairing', code };
    } catch (err) {
      stopBot(userId);
      throw err;
    }
  }
  if (!state.creds.registered && requestQr) return { state: 'connecting' };
  return { state: 'reconnecting' };
}

function stopBot(userId) {
  const entry = sessions.get(userId);
  if (!entry) return;
  entry.intentional = true;
  if (entry.reconnectTimer) clearTimeout(entry.reconnectTimer);
  entry.sock?.ev.removeAllListeners();
  try { entry.sock?.end?.(); } catch {}
  sessions.delete(userId);
}

function isLinked(userId) {
  return sessions.get(userId)?.linked === true;
}

// End an active subscription's device: log it out, drop credentials, and mark
// the session expired so a restart cannot restore it.
async function unlinkNumber(phoneNumber) {
  const user = await prisma.user.findUnique({
    where: { phoneNumber: `${phoneNumber}@s.whatsapp.net` },
    select: { id: true }
  });
  if (!user) return false;

  const entry = sessions.get(user.id);
  if (entry?.linked) {
    const logout = entry.sock.logout('subscription terminated').catch(() => {});
    await Promise.race([logout, new Promise((resolve) => setTimeout(resolve, 5000))]);
  }
  stopBot(user.id);
  fs.rmSync(path.join(authDir, user.id), { recursive: true, force: true });
  await prisma.session.updateMany({ where: { userId: user.id }, data: { status: 'expired' } });
  return true;
}

async function isNumberLinked(phoneNumber) {
  const user = await prisma.user.findUnique({
    where: { phoneNumber: `${phoneNumber}@s.whatsapp.net` },
    select: { id: true }
  });
  return user ? isLinked(user.id) : false;
}

async function restoreSessions() {
  const now = new Date();
  const active = await prisma.order.findMany({
    where: { status: 'approved', expiresAt: { gt: now } },
    select: { phoneNumber: true, accountId: true }
  });

  const owners = new Map();
  for (const order of active) {
    const current = owners.get(order.phoneNumber);
    if (!current) owners.set(order.phoneNumber, { accountId: order.accountId, mixed: false });
    else if (current.accountId !== order.accountId) current.mixed = true;
  }

  for (const [phoneNumber, { accountId, mixed }] of owners) {
    if (mixed) continue;
    const user = await prisma.user.findUnique({
      where: { phoneNumber: `${phoneNumber}@s.whatsapp.net` },
      select: { id: true, ownerAccountId: true }
    });
    if (!user) continue;
    // Without credentials the socket can never link, it would just reconnect forever.
    if (!fs.existsSync(path.join(authDir, user.id, 'creds.json'))) continue;

    if (!user.ownerAccountId) {
      await prisma.user.update({ where: { id: user.id }, data: { ownerAccountId: accountId } });
    } else if (user.ownerAccountId !== accountId) {
      // Credentials belong to another account; /code re-pairs the new owner.
      continue;
    }
    startBot(user.id).catch((err) => logger.error(err, 'failed to restore session'));
  }
}

async function sweepExpired() {
  const now = new Date();

  for (const userId of [...sessions.keys()]) {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { phoneNumber: true } });
    if (!user) continue;

    const phoneNumber = user.phoneNumber.split('@')[0];
    const orders = await prisma.order.findMany({ where: { phoneNumber } });
    if (governingOrder(orders, now)) continue;

    stopBot(userId);
    const session = await prisma.session.findFirst({
      where: { userId },
      orderBy: { updatedAt: 'desc' }
    });
    if (session) {
      await prisma.session.update({
        where: { id: session.id },
        data: { status: 'expired', updatedAt: now }
      }).catch((err) => logger.warn(err, 'failed to mark session expired'));
    }
    logger.info({ userId, phoneNumber }, 'bot stopped: no active plan');
  }
}

async function handleViewOnce(sock, userId, msg) {
  const normalized = normalizeMessageContent(msg.message);
  if (!normalized) return;

  const imageMsg = normalized.imageMessage;
  const videoMsg = normalized.videoMessage;
  const audioMsg = normalized.audioMessage;

  const isViewOnce =
    imageMsg?.viewOnce === true ||
    videoMsg?.viewOnce === true ||
    audioMsg?.viewOnce === true;
  if (!isViewOnce) return;

  const messageId = msg.key?.id;
  if (messageId && !claim(messageId)) return;

  try {
    const targetChatId = sock.user.id.split(':')[0] + '@s.whatsapp.net';
    const sender = msg.key.participant || msg.key.remoteJid;

    const buffer = await downloadMediaMessage(msg, 'buffer', {}, {
      logger: pino({ level: 'silent' }),
      reuploadRequest: sock.updateMediaMessage
    });
    if (!buffer || buffer.length === 0) throw new Error('empty media buffer');

    await enqueue(userId, async () => {
      if (imageMsg) {
        await sock.sendMessage(targetChatId, { image: buffer, caption: `🔓 View Once image from: ${sender}` });
      } else if (videoMsg) {
        await sock.sendMessage(targetChatId, { video: buffer, caption: `🔓 View Once video from: ${sender}` });
      } else if (audioMsg) {
        await sock.sendMessage(targetChatId, { audio: buffer, mimetype: audioMsg.mimetype || 'audio/mp4' });
      }
    });

    logger.info({ userId, sender }, 'intercepted view once');
  } catch (err) {
    if (messageId) release(messageId);
    throw err;
  }
}

module.exports = { startBot, stopBot, isLinked, isNumberLinked, unlinkNumber, restoreSessions, sweepExpired };
