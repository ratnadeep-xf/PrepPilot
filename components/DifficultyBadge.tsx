"use client";

type DifficultyBadgeProps = {
  difficulty: number;
};

/** Compact 1–5 difficulty indicator used on QuestionCard. */
export default function DifficultyBadge({ difficulty }: DifficultyBadgeProps) {
  const clamped = Math.max(1, Math.min(5, difficulty));

  return (
    <div
      className="inline-flex items-center gap-2 rounded-full border border-border bg-slate-50 px-2.5 py-1"
      aria-label={`Difficulty ${clamped} of 5`}
    >
      <span className="text-xs font-medium text-slate-700">
        Difficulty {clamped}/5
      </span>
      <span className="flex gap-0.5" aria-hidden>
        {Array.from({ length: 5 }, (_, i) => (
          <span
            key={i}
            className={`h-1.5 w-1.5 rounded-full ${
              i < clamped ? "bg-primary" : "bg-slate-200"
            }`}
          />
        ))}
      </span>
    </div>
  );
}
