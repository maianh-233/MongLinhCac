-- AlterTable
ALTER TABLE "Story" ADD COLUMN "pinnedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "Story_pinnedAt_idx" ON "Story"("pinnedAt");

-- AlterTable
ALTER TABLE "Setting" ADD COLUMN "noticeEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "noticeText" TEXT NOT NULL DEFAULT '',
ADD COLUMN "noticeUrl" TEXT NOT NULL DEFAULT '',
ADD COLUMN "festival" TEXT NOT NULL DEFAULT '',
ADD COLUMN "festivalGreeting" TEXT NOT NULL DEFAULT '',
ADD COLUMN "festivalEffects" BOOLEAN NOT NULL DEFAULT true;
