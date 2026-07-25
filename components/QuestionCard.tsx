"use client";

type QuestionCardProps = {
  question: string;
  conceptPrimer: string | null;
  difficulty: number;
};

export default function QuestionCard({
  question,
  conceptPrimer,
  difficulty,
}: QuestionCardProps) {
  return (
    <section className="w-full max-w-xl space-y-4 rounded-xl border border-zinc-200 bg-white p-5">
      <div className="inline-block rounded-md bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-700">
        Difficulty: {difficulty}/5
      </div>

      {conceptPrimer ? (
        <div className="rounded-lg bg-sky-50 px-3 py-2 text-sm text-sky-900">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-sky-700">
            Concept primer
          </p>
          <p>{conceptPrimer}</p>
        </div>
      ) : null}

      <div>
        <h2 className="mb-2 text-lg font-medium text-zinc-900">Question</h2>
        <p className="whitespace-pre-wrap text-zinc-800">{question}</p>
      </div>
    </section>
  );
}
