-- New-chapter notices for readers who saved a series. Additive only: the old
-- code keeps working against this schema, so it can be applied before deploy.
ALTER TYPE "public"."NotificationKind" ADD VALUE IF NOT EXISTS 'NEW_CHAPTER';

ALTER TABLE "public"."UserNotification" ADD COLUMN IF NOT EXISTS "chapterId" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "UserNotification_userId_chapterId_key"
  ON "public"."UserNotification"("userId", "chapterId");
