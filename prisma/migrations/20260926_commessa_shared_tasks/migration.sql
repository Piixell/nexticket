-- CreateEnum
CREATE TYPE "CommessaTaskStatus" AS ENUM ('todo', 'in_progress', 'waiting_client', 'blocked', 'done');

-- CreateEnum
CREATE TYPE "TaskResponsibleParty" AS ENUM ('nexvia', 'client');

-- AlterTable
ALTER TABLE "commesse" ADD COLUMN     "public_description" TEXT;

-- AlterTable
ALTER TABLE "commessa_assignments" ADD COLUMN     "is_public_contact" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "commessa_tasks" (
    "id" TEXT NOT NULL,
    "commessa_id" TEXT NOT NULL,
    "creator_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "status" "CommessaTaskStatus" NOT NULL DEFAULT 'todo',
    "progress" INTEGER NOT NULL DEFAULT 0,
    "responsible_party" "TaskResponsibleParty" NOT NULL DEFAULT 'nexvia',
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "commessa_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commessa_task_dependencies" (
    "predecessor_id" TEXT NOT NULL,
    "successor_id" TEXT NOT NULL,

    CONSTRAINT "commessa_task_dependencies_pkey" PRIMARY KEY ("predecessor_id","successor_id")
);

-- CreateTable
CREATE TABLE "commessa_task_comments" (
    "id" TEXT NOT NULL,
    "task_id" TEXT NOT NULL,
    "author_id" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "commessa_task_comments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "commessa_tasks_commessa_id_sort_order_idx" ON "commessa_tasks"("commessa_id", "sort_order");

-- CreateIndex
CREATE INDEX "commessa_tasks_commessa_id_deleted_at_idx" ON "commessa_tasks"("commessa_id", "deleted_at");

-- CreateIndex
CREATE INDEX "commessa_task_comments_task_id_created_at_idx" ON "commessa_task_comments"("task_id", "created_at");

-- AddForeignKey
ALTER TABLE "commessa_tasks" ADD CONSTRAINT "commessa_tasks_commessa_id_fkey" FOREIGN KEY ("commessa_id") REFERENCES "commesse"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commessa_tasks" ADD CONSTRAINT "commessa_tasks_creator_id_fkey" FOREIGN KEY ("creator_id") REFERENCES "profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commessa_task_dependencies" ADD CONSTRAINT "commessa_task_dependencies_predecessor_id_fkey" FOREIGN KEY ("predecessor_id") REFERENCES "commessa_tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commessa_task_dependencies" ADD CONSTRAINT "commessa_task_dependencies_successor_id_fkey" FOREIGN KEY ("successor_id") REFERENCES "commessa_tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commessa_task_comments" ADD CONSTRAINT "commessa_task_comments_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "commessa_tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commessa_task_comments" ADD CONSTRAINT "commessa_task_comments_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
