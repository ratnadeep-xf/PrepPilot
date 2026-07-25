"use client";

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

  return (
    <section className="w-full max-w-xl space-y-4 rounded-xl border border-zinc-200 bg-white p-5">
      <div className="text-center">
        <p className="text-sm text-zinc-500">Score</p>
        <p className="text-4xl font-semibold text-zinc-900">
          {feedback.score}
          <span className="text-lg font-normal text-zinc-400">/10</span>
        </p>
        <p className="mt-2 text-sm text-zinc-600">
          Difficulty: {previousDifficulty}/5
          {difficultyChanged ? (
            <span className="ml-1 font-medium text-zinc-900">
              → {feedback.nextDifficulty}/5
            </span>
          ) : (
            <span className="ml-1 text-zinc-500">(unchanged)</span>
          )}
        </p>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-green-800">Strengths</h3>
        {feedback.strengths.length === 0 ? (
          <p className="text-sm text-zinc-500">No clear strengths noted.</p>
        ) : (
          <ul className="space-y-1">
            {feedback.strengths.map((s) => (
              <li
                key={s}
                className="rounded-md bg-green-50 px-2.5 py-1.5 text-sm text-green-900"
              >
                {s}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-amber-800">
          Improvement areas
        </h3>
        {feedback.improvementAreas.length === 0 ? (
          <p className="text-sm text-zinc-500">No major gaps noted.</p>
        ) : (
          <ul className="space-y-1">
            {feedback.improvementAreas.map((area) => (
              <li
                key={area}
                className="rounded-md bg-amber-50 px-2.5 py-1.5 text-sm text-amber-900"
              >
                {area}
              </li>
            ))}
          </ul>
        )}
      </div>

      <details className="rounded-lg border border-zinc-200 px-3 py-2">
        <summary className="cursor-pointer text-sm font-medium text-zinc-800">
          Ideal answer summary
        </summary>
        <p className="mt-2 text-sm text-zinc-700">{feedback.idealAnswerSummary}</p>
      </details>

      <div className="space-y-2">
        <button
          type="button"
          disabled={busy}
          onClick={onNextQuestion}
          className="w-full rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loadingNext ? "Loading next question..." : "Next Question"}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onSatisfied}
          className="w-full rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-zinc-800 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {completing ? "Wrapping up..." : "I'm satisfied with this topic"}
        </button>
      </div>
    </section>
  );
}
