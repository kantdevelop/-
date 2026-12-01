-- Track which account owns a number's WhatsApp credentials, so a number that
-- changes hands re-pairs instead of inheriting the previous buyer's device.
ALTER TABLE "User" ADD COLUMN "ownerAccountId" TEXT;
