-- AlterTable
ALTER TABLE "Comment" ADD COLUMN     "removedAt" TIMESTAMP(3),
ADD COLUMN     "removedReason" TEXT NOT NULL DEFAULT '';
