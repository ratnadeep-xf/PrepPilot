"use client";

import DifficultyBadge from "@/components/DifficultyBadge";
import Spinner from "@/components/Spinner";
import type { ConceptPrimer } from "@/lib/types";

type QuestionCardProps = {
  question: string;
  conceptPrimer: ConceptPrimer | null;
  difficulty: number;
  showSkip?: boolean;
  skipping?: boolean;
  onSkip?: () => void;
};

export default function QuestionCard({
  question,
  conceptPrimer,
  difficulty,
  showSkip = false,
  skipping = false,
  onSkip,
}: QuestionCardProps) {
  return (
    <section className="app-card fade-in w-full max-w-xl space-y-4">
      <DifficultyBadge difficulty={difficulty} />

      {conceptPrimer ? (
        <div className="space-y-4 rounded-xl border border-teal-100 bg-gradient-to-br from-teal-50 to-slate-50 px-4 py-3.5 text-sm text-slate-800">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">
            Concept primer
          </p>

          <div>
            <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Definition
            </h3>
            <p className="whitespace-pre-wrap leading-relaxed text-slate-800">
              {conceptPrimer.definition}
            </p>
          </div>

          <div>
            <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Example
            </h3>
            <p className="whitespace-pre-wrap leading-relaxed text-slate-800">
              {conceptPrimer.example}
            </p>
          </div>

          {conceptPrimer.codeSnippet ? (
            <div>
              <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Code snippet
              </h3>
              <pre className="overflow-x-auto rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 font-mono text-xs leading-relaxed text-slate-100">
                <code>{conceptPrimer.codeSnippet}</code>
              </pre>
            </div>
          ) : null}

          {conceptPrimer.relatedQuestions.length > 0 ? (
            <div>
              <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Related questions to think about
              </h3>
              <ul className="list-disc space-y-1 pl-5 leading-relaxed text-slate-800">
                {conceptPrimer.relatedQuestions.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}

      {showSkip && onSkip ? (
        <button
          type="button"
          disabled={skipping}
          onClick={onSkip}
          className="app-btn-secondary w-full"
        >
          {skipping ? (
            <>
              <Spinner label="Loading another question" />
              Loading another question…
            </>
          ) : (
            "Skip this question"
          )}
        </button>
      ) : null}

      <div className="rounded-xl border border-border bg-white px-4 py-3.5 shadow-sm">
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-primary">
          Question
        </h2>
        <p className="whitespace-pre-wrap text-base leading-relaxed text-slate-900">
          {question}
        </p>
      </div>
    </section>
  );
}
