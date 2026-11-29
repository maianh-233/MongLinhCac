-- CreateEnum
CREATE TYPE "Platform" AS ENUM ('FACEBOOK', 'TIKTOK');

-- CreateEnum
CREATE TYPE "RepeatRule" AS ENUM ('NONE', 'DAILY', 'WEEKLY');

-- CreateTable
CREATE TABLE "PostSchedule" (
    "id" SERIAL NOT NULL,
    "storyId" INTEGER,
    "platform" "Platform" NOT NULL,
    "caption" TEXT NOT NULL DEFAULT '',
    "note" TEXT NOT NULL DEFAULT '',
    "scheduledAt" TIMESTAMP(3) NOT NULL,
    "repeat" "RepeatRule" NOT NULL DEFAULT 'NONE',
    "postedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PostSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PostSchedule_postedAt_scheduledAt_idx" ON "PostSchedule"("postedAt", "scheduledAt");

-- AddForeignKey
ALTER TABLE "PostSchedule" ADD CONSTRAINT "PostSchedule_storyId_fkey" FOREIGN KEY ("storyId") REFERENCES "Story"("id") ON DELETE SET NULL ON UPDATE CASCADE;
