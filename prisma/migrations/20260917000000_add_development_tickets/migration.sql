CREATE TYPE "TicketType" AS ENUM ('support', 'development');

ALTER TYPE "TicketStatus" ADD VALUE IF NOT EXISTS 'backlog';
ALTER TYPE "TicketStatus" ADD VALUE IF NOT EXISTS 'ready';
ALTER TYPE "TicketStatus" ADD VALUE IF NOT EXISTS 'review';
ALTER TYPE "TicketStatus" ADD VALUE IF NOT EXISTS 'testing';
ALTER TYPE "TicketStatus" ADD VALUE IF NOT EXISTS 'blocked';
ALTER TYPE "TicketStatus" ADD VALUE IF NOT EXISTS 'done';
ALTER TYPE "TicketStatus" ADD VALUE IF NOT EXISTS 'cancelled';

CREATE TABLE "development_categories" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "development_categories_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "development_categories_slug_key"
    ON "development_categories"("slug");

ALTER TABLE "tickets"
    ADD COLUMN "type" "TicketType" NOT NULL DEFAULT 'support',
    ADD COLUMN "development_category_id" TEXT,
    ADD COLUMN "product_module_id" TEXT;

CREATE INDEX "tickets_type_status_idx" ON "tickets"("type", "status");
CREATE INDEX "tickets_type_assignee_id_idx" ON "tickets"("type", "assignee_id");
CREATE INDEX "tickets_product_id_product_module_id_idx" ON "tickets"("product_id", "product_module_id");
CREATE INDEX "tickets_development_category_id_idx" ON "tickets"("development_category_id");

ALTER TABLE "tickets"
    ADD CONSTRAINT "tickets_development_category_id_fkey"
    FOREIGN KEY ("development_category_id") REFERENCES "development_categories"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "tickets"
    ADD CONSTRAINT "tickets_product_module_id_fkey"
    FOREIGN KEY ("product_module_id") REFERENCES "product_modules"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;

INSERT INTO "development_categories"
    ("id", "slug", "name", "color", "sort_order", "updated_at")
VALUES
    ('00000000-0000-4000-8000-000000000101', 'bug', 'Bug', '#ef4444', 10, CURRENT_TIMESTAMP),
    ('00000000-0000-4000-8000-000000000102', 'feature', 'Nuova funzionalità', '#3b82f6', 20, CURRENT_TIMESTAMP),
    ('00000000-0000-4000-8000-000000000103', 'improvement', 'Miglioria', '#10b981', 30, CURRENT_TIMESTAMP),
    ('00000000-0000-4000-8000-000000000104', 'technical-debt', 'Debito tecnico', '#f59e0b', 40, CURRENT_TIMESTAMP),
    ('00000000-0000-4000-8000-000000000105', 'spike', 'Ricerca / Spike', '#8b5cf6', 50, CURRENT_TIMESTAMP)
ON CONFLICT ("slug") DO NOTHING;
