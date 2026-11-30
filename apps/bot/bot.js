const path = require('node:path');
const fs = require('node:fs');
const pino = require('pino');
const {
  default: makeWASocket,
  Browsers,
  useMultiFileAuthState,
  downloadMediaMessage,
  normalizeMessageContent
} = require('baileys');
const { prisma } = require('@viewonce/db');
const { governingOrder } = require('./orders');

const logger = pino({ level: 'info' });

const dataDir = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const authDir = path.join(dataDir, 'auth');

// Map<userId, { sock, linked, sessionId, pairingCode, attempts, reconnectTimer, intentional }>
const sessions = new Map();

async function startBot(userId, { requestCode = false, sessionId } = {}) {
  const previous = sessions.get(userId);
  if (previous?.linked && previous.sock) return { state: 'linked' };

  if (previous) {
    previous.intentional = true;
    if (previous.reconnectTimer) clearTimeout(previous.reconnectTimer);
    previous.sock?.ev.removeAllListeners();
    try { previous.sock?.end?.(); } catch {}
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new Error('user not found');
  const { state, saveCreds } = await useMultiFileAuthState(path.join(authDir, userId));

  const sock = makeWASocket({
    auth: state,
    browser: Browsers.ubuntu('Chrome'),
    logger: pino({ level: 'silent' })
  });

  const entry = {
    sock,
    linked: false,
    sessionId: sessionId ?? previous?.sessionId,
    pairingCode: undefined,
    attempts: previous?.attempts ?? 0,
    reconnectTimer: undefined,
    intentional: false
  };
  sessions.set(userId, entry);

  sock.ev.on('creds.update', () => saveCreds().catch((err) => logger.warn(err, 'saveCreds failed')));

  sock.ev.on('messages.upsert', ({ messages }) => {
    for (const msg of messages) {
      handleViewOnce(sock, userId, msg).catch((err) => logger.error(err, 'handleViewOnce failed'));
    }
  });

  sock.ev.on('connection.update', ({ connection, lastDisconnect }) => {
    if (connection === 'open') {
      entry.linked = true;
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

  if (state.creds.registered) return { state: 'reconnecting' };
  if (!requestCode) return { state: 'reconnecting' };

  // The code the user types into WhatsApp has to come from Baileys, and the
  // socket only accepts requestPairingCode once the handshake has produced a QR.
  const phone = user.phoneNumber.split('@')[0];
  const code = await new Promise((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timer);
      sock.ev.off('connection.update', onUpdate);
    };
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error('timed out waiting for QR'));
    }, 20000);
    const onUpdate = ({ qr, connection }) => {
      if (connection === 'close') {
        cleanup();
        reject(new Error('socket closed before QR'));
        return;
      }
      if (!qr) return;
      cleanup();
      sock.requestPairingCode(phone).then(resolve, reject);
    };
    sock.ev.on('connection.update', onUpdate);
  });

  entry.pairingCode = code;
  if (entry.sessionId) {
    await prisma.session
      .update({ where: { id: entry.sessionId }, data: { pairingCode: code } })
      .catch((err) => logger.warn(err, 'failed to store pairing code'));
  }
  return { state: 'code', pairingCode: code };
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

  const targetChatId = sock.user.id.split(':')[0] + '@s.whatsapp.net';
  const sender = msg.key.participant || msg.key.remoteJid;

  const buffer = await downloadMediaMessage(msg, 'buffer', {}, {
    logger: pino({ level: 'silent' }),
    reuploadRequest: sock.updateMediaMessage
  });
  if (!buffer || buffer.length === 0) throw new Error('empty media buffer');

  if (imageMsg) {
    await sock.sendMessage(targetChatId, { image: buffer, caption: `🔓 View Once image from: ${sender}` });
  } else if (videoMsg) {
    await sock.sendMessage(targetChatId, { video: buffer, caption: `🔓 View Once video from: ${sender}` });
  } else if (audioMsg) {
    await sock.sendMessage(targetChatId, { audio: buffer, mimetype: audioMsg.mimetype || 'audio/mp4' });
  }

  logger.info({ userId, sender }, 'intercepted view once');
}

module.exports = { startBot, stopBot, isLinked, isNumberLinked, restoreSessions, sweepExpired };
