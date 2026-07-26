"use client";

import { useCallback, useEffect, useState } from "react";
import Spinner from "@/components/Spinner";
import type { SessionDetail, SessionSummary } from "@/lib/types";

type ApiResult<T> = {
  success: boolean;
  data?: T;
  error?: string;
};

async function readApiJson<T>(res: Response): Promise<ApiResult<T>> {
  try {
    return (await res.json()) as ApiResult<T>;
  } catch {
    return {
      success: false,
      error: "Server returned an unexpected response. Please try again.",
    };
  }
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

type HistoryDashboardProps = {
  onBack: () => void;
};

export default function HistoryDashboard({ onBack }: HistoryDashboardProps) {
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<SessionDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/history");
      const json = await readApiJson<SessionSummary[]>(res);
      if (!json.success || !json.data) {
        throw new Error(json.error ?? "Failed to load history.");
      }
      setSessions(json.data);
    } catch (err) {
      const message =
        err instanceof TypeError
          ? "Network error — check your connection and tap Retry."
          : err instanceof Error
            ? err.message
            : "Failed to load history.";
      setError(message);
      setSessions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  async function loadDetail(sessionId: string) {
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);

    try {
      const res = await fetch(
        `/api/history?sessionId=${encodeURIComponent(sessionId)}`
      );
      const json = await readApiJson<SessionDetail>(res);
      if (!json.success || !json.data) {
        throw new Error(json.error ?? "Failed to load session detail.");
      }
      setDetail(json.data);
    } catch (err) {
      const message =
        err instanceof TypeError
          ? "Network error — check your connection and tap Retry."
          : err instanceof Error
            ? err.message
            : "Failed to load session detail.";
      setDetailError(message);
    } finally {
      setDetailLoading(false);
    }
  }

  async function toggleExpand(sessionId: string) {
    if (expandedId === sessionId) {
      setExpandedId(null);
      setDetail(null);
      setDetailError(null);
      return;
    }

    setExpandedId(sessionId);
    await loadDetail(sessionId);
  }

  return (
    <section className="fade-in w-full max-w-xl space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="app-section-title">Your history</h2>
        <button type="button" onClick={onBack} className="app-btn-ghost">
          Back to practice
        </button>
      </div>

      {loading ? (
        <div className="app-card flex items-center justify-center gap-2 py-10 text-sm text-muted">
          <Spinner className="h-5 w-5 text-primary" label="Loading history" />
          Loading history…
        </div>
      ) : null}

      {error ? (
        <div className="rounded-card border border-rose-200 bg-danger-soft px-4 py-3 text-sm text-rose-900">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => void loadHistory()}
            className="mt-2 rounded-md border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-900 hover:bg-rose-50"
          >
            Retry
          </button>
        </div>
      ) : null}

      {!loading && !error && sessions.length === 0 ? (
        <div className="app-card px-4 py-8 text-center">
          <p className="text-sm font-medium text-slate-900">No sessions yet</p>
          <p className="mt-1 text-sm text-muted">
            Start a practice topic to see your history here.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="app-btn-primary mt-4"
          >
            Start practicing
          </button>
        </div>
      ) : null}

      {!loading && !error && sessions.length > 0 ? (
        <ul className="space-y-3">
          {sessions.map((session) => {
            const isOpen = expandedId === session.id;
            return (
              <li key={session.id} className="app-card !p-0 overflow-hidden">
                <button
                  type="button"
                  onClick={() => void toggleExpand(session.id)}
                  className="flex w-full flex-col gap-1 px-4 py-3 text-left transition-colors hover:bg-slate-50"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="break-words font-medium text-slate-900">
                      {session.topic}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                        session.status === "completed"
                          ? "bg-success-soft text-success"
                          : "bg-warning-soft text-warning"
                      }`}
                    >
                      {session.status}
                    </span>
                  </div>
                  <p className="text-xs text-muted">
                    {formatDate(session.startedAt)} ·{" "}
                    {session.mode.replace("_", "-")}
                  </p>
                  <p className="text-sm text-slate-700">
                    {session.questionCount} question
                    {session.questionCount === 1 ? "" : "s"}
                    {session.averageScore !== null
                      ? ` · avg score ${session.averageScore}/10`
                      : ""}
                    {session.masteryPct !== null
                      ? ` · mastery ${session.masteryPct}%`
                      : ""}
                  </p>
                  <p className="text-xs text-slate-400">
                    {isOpen ? "Hide details ▲" : "Show details ▼"}
                  </p>
                </button>

                {isOpen ? (
                  <div className="border-t border-border bg-slate-50/60 px-4 py-3">
                    {detailLoading ? (
                      <div className="flex items-center gap-2 text-sm text-muted">
                        <Spinner label="Loading details" />
                        Loading details…
                      </div>
                    ) : null}

                    {detailError ? (
                      <div className="text-sm text-danger">
                        <p>{detailError}</p>
                        <button
                          type="button"
                          onClick={() => void loadDetail(session.id)}
                          className="mt-2 text-xs font-medium underline"
                        >
                          Retry
                        </button>
                      </div>
                    ) : null}

                    {detail && detail.summary.id === session.id ? (
                      <div className="space-y-3">
                        {detail.summary.summaryText ? (
                          <div>
                            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">
                              Session summary
                            </p>
                            <p className="text-sm leading-relaxed text-slate-800">
                              {detail.summary.summaryText}
                            </p>
                          </div>
                        ) : (
                          <p className="text-sm text-muted">
                            No AI summary yet (complete the topic to generate
                            one).
                          </p>
                        )}

                        <div>
                          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
                            Questions & scores
                          </p>
                          {detail.questions.length === 0 ? (
                            <p className="text-sm text-muted">
                              No questions in this session.
                            </p>
                          ) : (
                            <ul className="space-y-2">
                              {detail.questions.map((q, index) => (
                                <li
                                  key={q.id}
                                  className="rounded-lg border border-border bg-white px-3 py-2 text-sm"
                                >
                                  <p className="font-medium text-slate-900">
                                    Q{index + 1}{" "}
                                    <span className="font-normal text-muted">
                                      ({q.type}, diff {q.difficulty}/5)
                                    </span>
                                  </p>
                                  <p className="mt-1 text-slate-700">
                                    {q.questionText}
                                  </p>
                                  <p className="mt-1 text-xs text-muted">
                                    Score:{" "}
                                    {q.score !== null ? `${q.score}/10` : "—"}
                                  </p>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}
