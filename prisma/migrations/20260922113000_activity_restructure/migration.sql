-- CreateEnum
CREATE TYPE "ActivityStatus" AS ENUM ('open', 'planned', 'in_progress', 'closed');

-- CreateEnum
CREATE TYPE "ActivityReportStatus" AS ENUM ('to_prepare', 'ready', 'sent', 'failed', 'cancelled');

-- AlterTable
ALTER TABLE "commesse"
ADD COLUMN "allows_travel" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "billable" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "needs_review" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "client_contacts" (
    "id" TEXT NOT NULL,
    "client_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "client_contacts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activities" (
    "id" TEXT NOT NULL,
    "creator_id" TEXT NOT NULL,
    "commessa_id" TEXT,
    "ticket_id" TEXT,
    "contact_id" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "start_at" TIMESTAMP(3) NOT NULL,
    "end_at" TIMESTAMP(3) NOT NULL,
    "duration_minutes" INTEGER NOT NULL,
    "travel" BOOLEAN NOT NULL DEFAULT false,
    "status" "ActivityStatus" NOT NULL DEFAULT 'open',
    "needs_review" BOOLEAN NOT NULL DEFAULT false,
    "legacy_time_entry_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activity_report_requests" (
    "id" TEXT NOT NULL,
    "activity_id" TEXT NOT NULL,
    "contact_id" TEXT,
    "requested_by_id" TEXT NOT NULL,
    "recipient_name_snapshot" TEXT,
    "recipient_email_snapshot" TEXT NOT NULL,
    "status" "ActivityReportStatus" NOT NULL DEFAULT 'to_prepare',
    "sent_at" TIMESTAMP(3),
    "provider_message_id" TEXT,
    "error_message" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "activity_report_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "client_contacts_client_id_is_active_idx" ON "client_contacts"("client_id", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "activities_legacy_time_entry_id_key" ON "activities"("legacy_time_entry_id");

-- CreateIndex
CREATE INDEX "activities_creator_id_start_at_idx" ON "activities"("creator_id", "start_at");

-- CreateIndex
CREATE INDEX "activities_commessa_id_start_at_idx" ON "activities"("commessa_id", "start_at");

-- CreateIndex
CREATE INDEX "activities_ticket_id_idx" ON "activities"("ticket_id");

-- CreateIndex
CREATE INDEX "activities_status_start_at_idx" ON "activities"("status", "start_at");

-- CreateIndex
CREATE INDEX "activities_contact_id_idx" ON "activities"("contact_id");

-- CreateIndex
CREATE INDEX "activity_report_requests_activity_id_status_idx" ON "activity_report_requests"("activity_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "activity_report_requests_pending_recipient_key"
ON "activity_report_requests" ("activity_id", lower("recipient_email_snapshot"))
WHERE "status" = 'to_prepare';

-- AddForeignKey
ALTER TABLE "client_contacts" ADD CONSTRAINT "client_contacts_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activities" ADD CONSTRAINT "activities_creator_id_fkey" FOREIGN KEY ("creator_id") REFERENCES "profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activities" ADD CONSTRAINT "activities_commessa_id_fkey" FOREIGN KEY ("commessa_id") REFERENCES "commesse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activities" ADD CONSTRAINT "activities_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "tickets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activities" ADD CONSTRAINT "activities_contact_id_fkey" FOREIGN KEY ("contact_id") REFERENCES "client_contacts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_report_requests" ADD CONSTRAINT "activity_report_requests_activity_id_fkey" FOREIGN KEY ("activity_id") REFERENCES "activities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_report_requests" ADD CONSTRAINT "activity_report_requests_contact_id_fkey" FOREIGN KEY ("contact_id") REFERENCES "client_contacts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_report_requests" ADD CONSTRAINT "activity_report_requests_requested_by_id_fkey" FOREIGN KEY ("requested_by_id") REFERENCES "profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
