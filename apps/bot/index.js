const express = require('express');
const cors = require('cors');
const pino = require('pino');
const { isLinked, restoreSessions, sweepExpired } = require('./bot');
const { router: authRouter } = require('./routes/auth');
const { router: ordersRouter } = require('./routes/orders');
const { router: adminRouter } = require('./routes/admin');

const logger = pino({ level: 'info' });
const app = express();
app.use(cors());
app.use(express.json());
app.set('trust proxy', 1);
app.use('/api/auth', authRouter);
app.use('/api', ordersRouter);
app.use('/api/admin', adminRouter);

app.get('/api/status/:userId', (req, res) => {
  res.json({ linked: isLinked(req.params.userId) });
});

app.listen(process.env.PORT || 3000, () => {
  logger.info(`bot listening on ${process.env.PORT || 3000}`);
});

// Sessions live in memory, so a deploy or restart would otherwise drop every
// linked number until the user pairs again.
restoreSessions().catch((err) => logger.error(err, 'failed to load sessions'));

// Plans expire while the process keeps running; disconnect those numbers hourly.
sweepExpired().catch((err) => logger.error(err, 'sweep failed'));
setInterval(() => {
  sweepExpired().catch((err) => logger.error(err, 'sweep failed'));
}, 60 * 60 * 1000);
