"use client";

import { useEffect, useState } from "react";
import AnswerInput from "@/components/AnswerInput";
import CodeEditor, { type CodeLanguage } from "@/components/CodeEditor";
import FeedbackCard, { type FeedbackData } from "@/components/FeedbackCard";
import ProgressRing from "@/components/ProgressRing";
import QuestionCard from "@/components/QuestionCard";
import ResourceLinks from "@/components/ResourceLinks";
import TopicPicker, { type Topic } from "@/components/TopicPicker";
import { computeMasteryPct } from "@/lib/mastery";
import type { ResourceLink } from "@/lib/resources";
import type { QuestionType, SessionMode } from "@/lib/types";

const USER_ID_KEY = "preppilot_user_id";
const CODING_TOPICS = new Set([
  "Dynamic Programming",
  "Arrays/Strings",
  "Trees/Graphs",
]);

type Phase = "pick" | "answer" | "feedback" | "summary";

type RetryAction = "start" | "submit" | "next" | "complete";

type CurrentQuestion = {
  id: string;
  question: string;
  conceptPrimer: string | null;
  expectedPoints: string[];
  type: string;
  difficulty: number;
};

type ApiResult<T> = {
  success: boolean;
  data?: T;
  error?: string;
};

function starterForLanguage(language: CodeLanguage): string {
  return language === "python"
    ? "# Write your solution here"
    : "// Write your solution here";
}

// Algo topics alternate theory/coding so Monaco gets exercised in-session.
// Behavioral stays behavioral; other topics stay theory.
function questionTypeForTopic(
  topic: string,
  previousCount: number
): QuestionType {
  if (topic === "Behavioral/STAR Method") return "behavioral";
  if (CODING_TOPICS.has(topic)) {
    return previousCount % 2 === 1 ? "coding" : "theory";
  }
  return "theory";
}

/** Parse JSON safely — avoids crashing when the server returns HTML/empty body. */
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

/** Map raw errors into short, demo-safe messages. */
function friendlyError(err: unknown, fallback: string): string {
  if (err instanceof TypeError) {
    return "Network error — check your connection and tap Retry.";
  }

  const raw = err instanceof Error ? err.message : fallback;

  if (/429|rate limit/i.test(raw)) {
    return "The AI service is busy (rate limited). Wait a moment and tap Retry.";
  }

  if (/GROQ_API_KEY|Missing GROQ|invalid api key|401/i.test(raw)) {
    return "AI service is not configured correctly. Check GROQ_API_KEY and tap Retry.";
  }

  if (/Groq (API error|network error)/i.test(raw)) {
    return "The AI service had a problem. Wait a moment and tap Retry.";
  }

  return raw || fallback;
}

export default function Home() {
  const [phase, setPhase] = useState<Phase>("pick");
  const [userId, setUserId] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [topic, setTopic] = useState<Topic | "">("");
  const [mode, setMode] = useState<SessionMode>("direct");
  const [currentDifficulty, setCurrentDifficulty] = useState(2);
  const [questionHistory, setQuestionHistory] = useState<string[]>([]);
  const [scoreHistory, setScoreHistory] = useState<number[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<CurrentQuestion | null>(
    null
  );
  const [answer, setAnswer] = useState("");
  const [codeLanguage, setCodeLanguage] = useState<CodeLanguage>("javascript");
  const [feedback, setFeedback] = useState<FeedbackData | null>(null);
  const [resourceLinks, setResourceLinks] = useState<ResourceLink[]>([]);
  const [difficultyBeforeFeedback, setDifficultyBeforeFeedback] = useState(2);
  const [sessionSummary, setSessionSummary] = useState<string | null>(null);
  const [finalMasteryPct, setFinalMasteryPct] = useState(0);

  const [starting, setStarting] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [loadingNext, setLoadingNext] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [loadingResources, setLoadingResources] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryAction, setRetryAction] = useState<RetryAction | null>(null);

  function clearError() {
    setError(null);
    setRetryAction(null);
  }

  function showError(message: string, action: RetryAction) {
    setError(message);
    setRetryAction(action);
  }

  function prepareAnswerForQuestion(question: CurrentQuestion) {
    if (question.type === "coding") {
      setAnswer(starterForLanguage(codeLanguage));
    } else {
      setAnswer("");
    }
  }

  function handleLanguageChange(language: CodeLanguage) {
    const previousStarter = starterForLanguage(codeLanguage);
    setCodeLanguage(language);
    // Swap starter comment if the user hasn't typed real code yet
    if (!answer.trim() || answer.trim() === previousStarter) {
      setAnswer(starterForLanguage(language));
    }
  }

  function resetSessionState() {
    setSessionId(null);
    setCurrentQuestion(null);
    setQuestionHistory([]);
    setScoreHistory([]);
    setCurrentDifficulty(2);
    setFeedback(null);
    setResourceLinks([]);
    setAnswer("");
    setSessionSummary(null);
    setFinalMasteryPct(0);
    setTopic("");
    setLoadingResources(false);
  }

  // Load anonymous user id from localStorage on mount
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(USER_ID_KEY);
      if (stored) {
        setUserId(stored);
      }
    } catch {
      // localStorage may be blocked — continue without persisted user id
    }
  }, []);

  async function generateQuestion(opts: {
    sessionId: string;
    topic: string;
    mode: SessionMode;
    difficulty: number;
    previousQuestions: string[];
  }): Promise<CurrentQuestion> {
    const res = await fetch("/api/generate-question", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: opts.sessionId,
        topic: opts.topic,
        difficulty: opts.difficulty,
        mode: opts.mode,
        previousQuestions: opts.previousQuestions,
        questionType: questionTypeForTopic(
          opts.topic,
          opts.previousQuestions.length
        ),
      }),
    });

    const json = await readApiJson<{
      id: string;
      question_text: string;
      conceptPrimer: string | null;
      expectedPoints: string[];
      type: string;
      difficulty: number;
    }>(res);

    if (!json.success || !json.data) {
      throw new Error(json.error ?? "Failed to generate question.");
    }

    return {
      id: json.data.id,
      question: json.data.question_text,
      conceptPrimer: json.data.conceptPrimer,
      expectedPoints: json.data.expectedPoints ?? [],
      type: json.data.type,
      difficulty: json.data.difficulty,
    };
  }

  async function handleStartSession() {
    if (!topic || starting) return;

    clearError();
    setStarting(true);

    try {
      const sessionRes = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: userId ?? undefined,
          topic,
          mode,
        }),
      });

      const sessionJson = await readApiJson<{
        id: string;
        userId: string;
      }>(sessionRes);

      if (!sessionJson.success || !sessionJson.data) {
        throw new Error(sessionJson.error ?? "Failed to create session.");
      }

      const newUserId = sessionJson.data.userId;
      const newSessionId = sessionJson.data.id;

      try {
        window.localStorage.setItem(USER_ID_KEY, newUserId);
      } catch {
        // Ignore persistence failures
      }
      setUserId(newUserId);
      setSessionId(newSessionId);

      const startDifficulty = 2;
      setCurrentDifficulty(startDifficulty);
      setQuestionHistory([]);
      setScoreHistory([]);
      setFeedback(null);
      setResourceLinks([]);
      setSessionSummary(null);

      const question = await generateQuestion({
        sessionId: newSessionId,
        topic,
        mode,
        difficulty: startDifficulty,
        previousQuestions: [],
      });

      setCurrentQuestion(question);
      prepareAnswerForQuestion(question);
      setPhase("answer");
    } catch (err) {
      showError(friendlyError(err, "Failed to start session."), "start");
    } finally {
      setStarting(false);
    }
  }

  async function handleSubmitAnswer() {
    if (!currentQuestion || !sessionId || !topic || evaluating) return;

    clearError();
    setEvaluating(true);

    try {
      const res = await fetch("/api/evaluate-answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: currentQuestion.id,
          question: currentQuestion.question,
          expectedPoints: currentQuestion.expectedPoints,
          answer,
          questionType: currentQuestion.type,
          currentDifficulty,
        }),
      });

      const json = await readApiJson<FeedbackData>(res);

      if (!json.success || !json.data) {
        throw new Error(json.error ?? "Failed to evaluate answer.");
      }

      setDifficultyBeforeFeedback(currentDifficulty);
      setFeedback(json.data);
      setCurrentDifficulty(json.data.nextDifficulty);
      setQuestionHistory((prev) => [...prev, currentQuestion.question]);
      setScoreHistory((prev) => [...prev, json.data!.score]);
      setResourceLinks([]);
      setPhase("feedback");

      // Fetch resources after feedback is already visible — don't block FeedbackCard
      if (json.data.improvementAreas.length > 0) {
        void fetchResourceLinks(json.data.improvementAreas);
      }
    } catch (err) {
      showError(friendlyError(err, "Failed to evaluate answer."), "submit");
    } finally {
      setEvaluating(false);
    }
  }

  async function fetchResourceLinks(improvementAreas: string[]) {
    setLoadingResources(true);
    try {
      const res = await fetch("/api/resources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ improvementAreas }),
      });

      const json = await readApiJson<ResourceLink[]>(res);

      if (json.success && json.data) {
        setResourceLinks(json.data);
      } else {
        setResourceLinks([]);
      }
    } catch {
      // Resources are optional — keep feedback visible even if lookup fails
      setResourceLinks([]);
    } finally {
      setLoadingResources(false);
    }
  }

  async function handleNextQuestion() {
    if (!sessionId || !topic || !feedback || loadingNext || completing) return;

    clearError();
    setLoadingNext(true);

    try {
      const question = await generateQuestion({
        sessionId,
        topic,
        mode,
        difficulty: currentDifficulty,
        previousQuestions: questionHistory,
      });

      setCurrentQuestion(question);
      setFeedback(null);
      setResourceLinks([]);
      prepareAnswerForQuestion(question);
      setPhase("answer");
    } catch (err) {
      showError(friendlyError(err, "Failed to load next question."), "next");
    } finally {
      setLoadingNext(false);
    }
  }

  async function handleSatisfied() {
    if (!sessionId || completing || loadingNext) return;

    clearError();
    setCompleting(true);

    try {
      const res = await fetch("/api/session", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });

      const json = await readApiJson<{
        summaryText: string;
        masteryPct: number;
      }>(res);

      if (!json.success || !json.data) {
        throw new Error(json.error ?? "Failed to complete session.");
      }

      setSessionSummary(json.data.summaryText);
      setFinalMasteryPct(json.data.masteryPct);
      setPhase("summary");
    } catch (err) {
      showError(friendlyError(err, "Failed to complete session."), "complete");
    } finally {
      setCompleting(false);
    }
  }

  function handleRetry() {
    if (retryAction === "start") void handleStartSession();
    else if (retryAction === "submit") void handleSubmitAnswer();
    else if (retryAction === "next") void handleNextQuestion();
    else if (retryAction === "complete") void handleSatisfied();
  }

  function handlePickNewTopic() {
    resetSessionState();
    clearError();
    setPhase("pick");
  }

  const masteryPct = computeMasteryPct(scoreHistory);
  const showProgress = phase === "answer" || phase === "feedback";

  return (
    <main className="flex min-h-screen flex-col items-center bg-zinc-50 px-4 py-10">
      <div className="mb-8 w-full max-w-xl text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
          AI Study & Interview Coach
        </h1>
        <p className="mt-2 text-sm text-zinc-600">
          Practice questions with adaptive difficulty and structured feedback.
        </p>
      </div>

      {showProgress ? (
        <div className="mb-4 w-full max-w-xl">
          <ProgressRing masteryPct={masteryPct} />
        </div>
      ) : null}

      {error ? (
        <div className="mb-4 w-full max-w-xl rounded-lg border border-red-200 bg-red-50 px-3 py-3 text-sm text-red-800">
          <p>{error}</p>
          {retryAction ? (
            <button
              type="button"
              onClick={handleRetry}
              className="mt-2 rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-900 hover:bg-red-50"
            >
              Retry
            </button>
          ) : null}
        </div>
      ) : null}

      {phase === "pick" ? (
        <TopicPicker
          topic={topic}
          mode={mode}
          loading={starting}
          onTopicChange={setTopic}
          onModeChange={setMode}
          onStart={handleStartSession}
        />
      ) : null}

      {phase === "answer" && currentQuestion ? (
        <div className="flex w-full flex-col items-center gap-4">
          <QuestionCard
            question={currentQuestion.question}
            conceptPrimer={currentQuestion.conceptPrimer}
            difficulty={currentQuestion.difficulty}
          />
          {currentQuestion.type === "coding" ? (
            <CodeEditor
              value={answer}
              language={codeLanguage}
              loading={evaluating}
              onChange={setAnswer}
              onLanguageChange={handleLanguageChange}
              onSubmit={handleSubmitAnswer}
            />
          ) : (
            <AnswerInput
              value={answer}
              loading={evaluating}
              onChange={setAnswer}
              onSubmit={handleSubmitAnswer}
            />
          )}
        </div>
      ) : null}

      {phase === "feedback" && feedback ? (
        <div className="flex w-full flex-col items-center gap-4">
          <FeedbackCard
            feedback={feedback}
            previousDifficulty={difficultyBeforeFeedback}
            loadingNext={loadingNext}
            completing={completing}
            onNextQuestion={handleNextQuestion}
            onSatisfied={handleSatisfied}
          />
          {loadingResources ? (
            <p className="w-full max-w-xl text-sm text-zinc-500">
              Looking up resources...
            </p>
          ) : null}
          <ResourceLinks links={resourceLinks} />
        </div>
      ) : null}

      {phase === "summary" && sessionSummary ? (
        <section className="w-full max-w-xl space-y-4 rounded-xl border border-zinc-200 bg-white p-5">
          <h2 className="text-lg font-semibold text-zinc-900">
            Topic complete
          </h2>
          <p className="text-sm text-zinc-600">
            Final mastery:{" "}
            <span className="font-semibold text-zinc-900">
              {finalMasteryPct}%
            </span>
          </p>
          <p className="text-sm leading-relaxed text-zinc-800">{sessionSummary}</p>
          <button
            type="button"
            onClick={handlePickNewTopic}
            className="w-full rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-zinc-800"
          >
            Pick a new topic
          </button>
        </section>
      ) : null}
    </main>
  );
}
