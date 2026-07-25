"use client";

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
    <section className="w-full max-w-xl space-y-3">
      <label htmlFor="answer" className="block text-sm font-medium text-zinc-800">
        Your answer
      </label>
      <textarea
        id="answer"
        rows={8}
        value={value}
        disabled={loading}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Type your answer here..."
        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 disabled:bg-zinc-50 disabled:opacity-60"
      />
      <button
        type="button"
        disabled={loading}
        onClick={onSubmit}
        className="rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? "Evaluating..." : "Submit Answer"}
      </button>
    </section>
  );
}
