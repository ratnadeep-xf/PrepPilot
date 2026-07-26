"use client";

import { useState } from "react";
import Spinner from "@/components/Spinner";
import type { SessionMode } from "@/lib/types";

export const TOPICS = [
  "Dynamic Programming",
  "Arrays/Strings",
  "Trees/Graphs",
  "System Design Basics",
  "Behavioral/STAR Method",
  "OOP Concepts",
] as const;

export type PresetTopic = (typeof TOPICS)[number];

export const MAX_TOPIC_LENGTH = 100;

type TopicPickerProps = {
  topic: string;
  mode: SessionMode;
  loading: boolean;
  onTopicChange: (topic: string) => void;
  onModeChange: (mode: SessionMode) => void;
  /** Optional topicOverride avoids stale state when starting from the custom input. */
  onStart: (topicOverride?: string) => void;
};

export default function TopicPicker({
  topic,
  mode,
  loading,
  onTopicChange,
  onModeChange,
  onStart,
}: TopicPickerProps) {
  const [customDraft, setCustomDraft] = useState("");
  const [customError, setCustomError] = useState<string | null>(null);

  const isPreset = (TOPICS as readonly string[]).includes(topic);

  function selectPreset(t: PresetTopic) {
    setCustomError(null);
    setCustomDraft("");
    onTopicChange(t);
  }

  function applyCustomTopic() {
    const trimmed = customDraft.trim();
    if (!trimmed) {
      setCustomError("Enter a topic, or pick one of the presets above.");
      return;
    }
    if (trimmed.length > MAX_TOPIC_LENGTH) {
      setCustomError(`Topic must be ${MAX_TOPIC_LENGTH} characters or fewer.`);
      return;
    }
    setCustomError(null);
    onTopicChange(trimmed);
    onStart(trimmed);
  }

  return (
    <section className="app-card fade-in w-full max-w-xl space-y-6">
      <div>
        <h2 className="app-section-title">Choose a topic</h2>
        <p className="app-muted mt-1">
          Pick a preset or type any subject — same start path either way.
        </p>
      </div>

      <div className="space-y-3">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {TOPICS.map((t) => {
            const selected = topic === t;
            return (
              <button
                key={t}
                type="button"
                disabled={loading}
                onClick={() => selectPreset(t)}
                className={`rounded-lg border px-3 py-2.5 text-left text-sm transition-colors disabled:opacity-50 ${
                  selected
                    ? "border-primary bg-primary text-white shadow-sm"
                    : "border-border bg-white text-slate-800 hover:border-primary/40 hover:bg-primary-soft/40"
                }`}
              >
                {t}
              </button>
            );
          })}
        </div>

        <div className="relative py-1">
          <div className="absolute inset-0 flex items-center" aria-hidden>
            <div className="w-full border-t border-border" />
          </div>
          <div className="relative flex justify-center">
            <span className="bg-surface px-2 text-xs font-medium uppercase tracking-wide text-muted">
              or search any topic
            </span>
          </div>
        </div>

        <div>
          <label htmlFor="custom-topic" className="app-label mb-1.5 block">
            Free-text topic
          </label>
          <div className="flex gap-2">
            <input
              id="custom-topic"
              type="text"
              value={customDraft}
              disabled={loading}
              maxLength={MAX_TOPIC_LENGTH}
              placeholder="e.g. Kubernetes networking basics"
              onChange={(e) => {
                setCustomDraft(e.target.value);
                setCustomError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  applyCustomTopic();
                }
              }}
              className="app-input min-w-0 flex-1"
            />
            <button
              type="button"
              disabled={loading}
              onClick={applyCustomTopic}
              className="app-btn-secondary shrink-0"
            >
              Start
            </button>
          </div>
          <p className="mt-1.5 text-xs text-muted">
            Any subject is fine — curated resource links currently cover core
            topics only.
          </p>
          {customError ? (
            <p className="mt-2 text-sm text-danger">{customError}</p>
          ) : null}
          {topic && !isPreset ? (
            <p className="mt-2 rounded-lg bg-primary-soft px-2.5 py-1.5 text-sm text-primary">
              Selected: <span className="font-medium">{topic}</span>
            </p>
          ) : null}
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-slate-900">Mode</h3>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => onModeChange("direct")}
            className={`rounded-lg border px-4 py-2 text-sm transition-colors disabled:opacity-50 ${
              mode === "direct"
                ? "border-primary bg-primary text-white"
                : "border-border bg-white text-slate-800 hover:border-primary/40"
            }`}
          >
            Direct
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => onModeChange("concept_first")}
            className={`rounded-lg border px-4 py-2 text-sm transition-colors disabled:opacity-50 ${
              mode === "concept_first"
                ? "border-primary bg-primary text-white"
                : "border-border bg-white text-slate-800 hover:border-primary/40"
            }`}
          >
            Concept-First
          </button>
        </div>
        <p className="mt-2 text-xs text-muted">
          Direct jumps straight to questions. Concept-First adds a teaching
          primer first.
        </p>
      </div>

      <button
        type="button"
        disabled={loading || !topic.trim()}
        onClick={() => onStart()}
        className="app-btn-primary w-full py-3"
      >
        {loading ? (
          <>
            <Spinner label="Starting session" />
            Starting session…
          </>
        ) : (
          "Start Session"
        )}
      </button>
    </section>
  );
}
