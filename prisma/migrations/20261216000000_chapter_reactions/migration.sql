-- Emoji reactions at the end of a chapter. Additive only: the old code keeps
-- working against this schema, so it can be applied before deploy.
DO $$ BEGIN
  CREATE TYPE "public"."ReactionKind" AS ENUM ('LOVE', 'FIRE', 'LAUGH', 'SHOCK', 'SAD');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "public"."ChapterReaction" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "chapterId" TEXT NOT NULL,
    "kind" "public"."ReactionKind" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ChapterReaction_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ChapterReaction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ChapterReaction_chapterId_fkey" FOREIGN KEY ("chapterId") REFERENCES "public"."Chapter"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "ChapterReaction_userId_chapterId_key"
  ON "public"."ChapterReaction"("userId", "chapterId");

CREATE INDEX IF NOT EXISTS "ChapterReaction_chapterId_kind_idx"
  ON "public"."ChapterReaction"("chapterId", "kind");
