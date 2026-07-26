"use client";

import Spinner from "@/components/Spinner";

export type FeedbackData = {
  score: number;
  strengths: string[];
  improvementAreas: string[];
  idealAnswerSummary: string;
  nextDifficulty: number;
  modelSuggestion?: string;
};

type FeedbackCardProps = {
  feedback: FeedbackData;
  previousDifficulty: number;
  loadingNext: boolean;
  completing: boolean;
  onNextQuestion: () => void;
  onSatisfied: () => void;
};

function scoreBand(score: number): {
  text: string;
  soft: string;
  ring: string;
  label: string;
} {
  if (score <= 4) {
    return {
      text: "text-danger",
      soft: "bg-danger-soft",
      ring: "ring-danger/20",
      label: "Needs work",
    };
  }
  if (score <= 6) {
    return {
      text: "text-warning",
      soft: "bg-warning-soft",
      ring: "ring-warning/20",
      label: "Getting there",
    };
  }
  return {
    text: "text-success",
    soft: "bg-success-soft",
    ring: "ring-success/20",
    label: "Strong",
  };
}

export default function FeedbackCard({
  feedback,
  previousDifficulty,
  loadingNext,
  completing,
  onNextQuestion,
  onSatisfied,
}: FeedbackCardProps) {
  const difficultyChanged = feedback.nextDifficulty !== previousDifficulty;
  const busy = loadingNext || completing;
  const band = scoreBand(feedback.score);

  return (
    <section className="app-card fade-in w-full max-w-xl space-y-5">
      <div
        className={`rounded-xl px-4 py-5 text-center ring-1 ${band.soft} ${band.ring}`}
      >
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Score
        </p>
        <p className={`mt-1 text-5xl font-semibold tracking-tight ${band.text}`}>
          {feedback.score}
          <span className="text-lg font-normal text-slate-400">/10</span>
        </p>
        <p className={`mt-1 text-xs font-medium ${band.text}`}>{band.label}</p>
        <p className="mt-3 text-sm text-slate-600">
          Difficulty: {previousDifficulty}/5
          {difficultyChanged ? (
            <span className="ml-1 font-medium text-slate-900">
              → {feedback.nextDifficulty}/5
            </span>
          ) : (
            <span className="ml-1 text-muted">(unchanged)</span>
          )}
        </p>
      </div>

      <div>
        <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-success">
          <span
            className="inline-block h-2 w-2 rounded-full bg-success"
            aria-hidden
          />
          Strengths
        </h3>
        {feedback.strengths.length === 0 ? (
          <p className="app-muted">No clear strengths noted.</p>
        ) : (
          <ul className="space-y-1.5">
            {feedback.strengths.map((s) => (
              <li
                key={s}
                className="rounded-lg border border-emerald-100 bg-success-soft px-2.5 py-1.5 text-sm text-emerald-900"
              >
                {s}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-warning">
          <span
            className="inline-block h-2 w-2 rounded-full bg-warning"
            aria-hidden
          />
          Improvement areas
        </h3>
        {feedback.improvementAreas.length === 0 ? (
          <p className="app-muted">No major gaps noted.</p>
        ) : (
          <ul className="space-y-1.5">
            {feedback.improvementAreas.map((area) => (
              <li
                key={area}
                className="rounded-lg border border-amber-100 bg-warning-soft px-2.5 py-1.5 text-sm text-amber-950"
              >
                {area}
              </li>
            ))}
          </ul>
        )}
      </div>

      <details className="rounded-lg border border-border bg-slate-50/80 px-3 py-2">
        <summary className="cursor-pointer text-sm font-medium text-slate-800">
          Ideal answer summary
        </summary>
        <p className="mt-2 text-sm leading-relaxed text-slate-700">
          {feedback.idealAnswerSummary}
        </p>
      </details>

      <div className="space-y-2">
        <button
          type="button"
          disabled={busy}
          onClick={onNextQuestion}
          className="app-btn-primary w-full"
        >
          {loadingNext ? (
            <>
              <Spinner label="Loading next question" />
              Loading next question…
            </>
          ) : (
            "Next Question"
          )}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onSatisfied}
          className="app-btn-secondary w-full"
        >
          {completing ? (
            <>
              <Spinner label="Wrapping up" />
              Wrapping up…
            </>
          ) : (
            "I'm satisfied with this topic"
          )}
        </button>
      </div>
    </section>
  );
}
