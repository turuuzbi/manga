// Client-safe list of chapter reactions. Mirrors the ReactionKind enum in
// prisma/schema.prisma; keep the two in step.
export const REACTION_KINDS = ["LOVE", "FIRE", "LAUGH", "SHOCK", "SAD"] as const;

export type ReactionKindValue = (typeof REACTION_KINDS)[number];

export const REACTION_META: Record<
  ReactionKindValue,
  { emoji: string; label: string }
> = {
  LOVE: { emoji: "❤️", label: "Гоё" },
  FIRE: { emoji: "🔥", label: "Гал" },
  LAUGH: { emoji: "😂", label: "Инээдтэй" },
  SHOCK: { emoji: "😱", label: "Цочирдом" },
  SAD: { emoji: "😢", label: "Гунигтай" },
};

export type ReactionSummary = {
  counts: Record<ReactionKindValue, number>;
  mine: ReactionKindValue | null;
};

export function isReactionKind(value: unknown): value is ReactionKindValue {
  return (
    typeof value === "string" &&
    (REACTION_KINDS as readonly string[]).includes(value)
  );
}

export function emptyReactionCounts(): Record<ReactionKindValue, number> {
  return { LOVE: 0, FIRE: 0, LAUGH: 0, SHOCK: 0, SAD: 0 };
}
