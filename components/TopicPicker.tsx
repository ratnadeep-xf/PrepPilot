"use client";

import type { SessionMode } from "@/lib/types";

export const TOPICS = [
  "Dynamic Programming",
  "Arrays/Strings",
  "Trees/Graphs",
  "System Design Basics",
  "Behavioral/STAR Method",
  "OOP Concepts",
] as const;

export type Topic = (typeof TOPICS)[number];

type TopicPickerProps = {
  topic: Topic | "";
  mode: SessionMode;
  loading: boolean;
  onTopicChange: (topic: Topic) => void;
  onModeChange: (mode: SessionMode) => void;
  onStart: () => void;
};

export default function TopicPicker({
  topic,
  mode,
  loading,
  onTopicChange,
  onModeChange,
  onStart,
}: TopicPickerProps) {
  return (
    <section className="w-full max-w-xl space-y-6">
      <div>
        <h2 className="mb-3 text-lg font-medium text-zinc-900">Choose a topic</h2>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {TOPICS.map((t) => {
            const selected = topic === t;
            return (
              <button
                key={t}
                type="button"
                disabled={loading}
                onClick={() => onTopicChange(t)}
                className={`rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                  selected
                    ? "border-zinc-900 bg-zinc-900 text-white"
                    : "border-zinc-300 bg-white text-zinc-800 hover:border-zinc-500"
                } disabled:opacity-50`}
              >
                {t}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-lg font-medium text-zinc-900">Mode</h2>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => onModeChange("direct")}
            className={`rounded-lg border px-4 py-2 text-sm ${
              mode === "direct"
                ? "border-zinc-900 bg-zinc-900 text-white"
                : "border-zinc-300 bg-white text-zinc-800"
            } disabled:opacity-50`}
          >
            Direct
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => onModeChange("concept_first")}
            className={`rounded-lg border px-4 py-2 text-sm ${
              mode === "concept_first"
                ? "border-zinc-900 bg-zinc-900 text-white"
                : "border-zinc-300 bg-white text-zinc-800"
            } disabled:opacity-50`}
          >
            Concept-First
          </button>
        </div>
        <p className="mt-2 text-xs text-zinc-500">
          Direct jumps straight to questions. Concept-First adds a short primer
          first.
        </p>
      </div>

      <button
        type="button"
        disabled={loading || !topic}
        onClick={onStart}
        className="w-full rounded-lg bg-zinc-900 px-4 py-3 text-sm font-medium text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? "Starting session..." : "Start Session"}
      </button>
    </section>
  );
}
