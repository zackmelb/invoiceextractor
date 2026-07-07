-- DropIndex
DROP INDEX "Bill_gmailMessageId_key";

-- CreateIndex
CREATE INDEX "Bill_userId_gmailMessageId_idx" ON "Bill"("userId", "gmailMessageId");
