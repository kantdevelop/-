const path = require('node:path');

// One persistent-disk knob for the whole app. DATABASE_URL derives from
// DATA_DIR when unset so the SQLite file and the paired sessions agree.
const dataDir = path.resolve(process.env.DATA_DIR || path.join(__dirname, '..', '..', 'data'));
process.env.DATABASE_URL ||= `file:${path.join(dataDir, 'dev.db')}`;

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

module.exports = { prisma, PrismaClient, dataDir };
