-- CreateEnum
CREATE TYPE "TicketSource" AS ENUM ('web', 'email');

-- CreateEnum
CREATE TYPE "InboundEmailStatus" AS ENUM ('processing', 'ticket_created', 'comment_added', 'skipped', 'failed');

-- AlterTable
ALTER TABLE "tickets" ADD COLUMN     "sender_email" TEXT,
ADD COLUMN     "sender_name" TEXT,
ADD COLUMN     "source" "TicketSource" NOT NULL DEFAULT 'web';

-- CreateTable
CREATE TABLE "inbound_emails" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'resend',
    "provider_event_id" TEXT,
    "message_id" TEXT NOT NULL,
    "from_email" TEXT NOT NULL,
    "from_name" TEXT,
    "to_email" TEXT,
    "subject" TEXT,
    "status" "InboundEmailStatus" NOT NULL DEFAULT 'processing',
    "reason" TEXT,
    "ticket_id" TEXT,
    "comment_id" TEXT,
    "received_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processed_at" TIMESTAMP(3),

    CONSTRAINT "inbound_emails_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "inbound_emails_provider_event_id_key" ON "inbound_emails"("provider_event_id");

-- CreateIndex
CREATE UNIQUE INDEX "inbound_emails_message_id_key" ON "inbound_emails"("message_id");

-- CreateIndex
CREATE INDEX "inbound_emails_ticket_id_idx" ON "inbound_emails"("ticket_id");

-- AddForeignKey
ALTER TABLE "inbound_emails" ADD CONSTRAINT "inbound_emails_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "tickets"("id") ON DELETE SET NULL ON UPDATE CASCADE;
