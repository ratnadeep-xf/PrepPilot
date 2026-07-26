"use client";

import Spinner from "@/components/Spinner";

type AnswerInputProps = {
  value: string;
  loading: boolean;
  onChange: (value: string) => void;
  onSubmit: () => void;
};

export default function AnswerInput({
  value,
  loading,
  onChange,
  onSubmit,
}: AnswerInputProps) {
  return (
    <section className="app-card fade-in w-full max-w-xl space-y-3">
      <label htmlFor="answer" className="app-label block">
        Your answer
      </label>
      <textarea
        id="answer"
        rows={8}
        value={value}
        disabled={loading}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Type your answer here..."
        className="app-input min-h-[12rem] resize-y"
      />
      <button
        type="button"
        disabled={loading}
        onClick={onSubmit}
        className="app-btn-primary"
      >
        {loading ? (
          <>
            <Spinner label="Evaluating" />
            Evaluating…
          </>
        ) : (
          "Submit Answer"
        )}
      </button>
    </section>
  );
}
