"use client";

import { useState } from "react";
import AnswerInput from "@/components/AnswerInput";
import AppHeader from "@/components/AppHeader";
import CodeEditor, { type CodeLanguage } from "@/components/CodeEditor";
import FeedbackCard, { type FeedbackData } from "@/components/FeedbackCard";
import HistoryDashboard from "@/components/HistoryDashboard";
import ProgressRing from "@/components/ProgressRing";
import QuestionCard from "@/components/QuestionCard";
import ResourceLinks from "@/components/ResourceLinks";
import Spinner from "@/components/Spinner";
import TopicPicker from "@/components/TopicPicker";
import { computeMasteryPct } from "@/lib/mastery";
import type { ResourceLink } from "@/lib/resources";
import type { ConceptPrimer, QuestionType, SessionMode } from "@/lib/types";

const CODING_TOPICS = new Set([
  "Dynamic Programming",
  "Arrays/Strings",
  "Trees/Graphs",
]);

type Phase = "pick" | "answer" | "feedback" | "summary";
type AppView = "practice" | "history";

type RetryAction = "start" | "submit" | "next" | "complete" | "skip";

type CurrentQuestion = {
  id: string;
  question: string;
  conceptPrimer: ConceptPrimer | null;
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
  const [view, setView] = useState<AppView>("practice");
  const [phase, setPhase] = useState<Phase>("pick");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [topic, setTopic] = useState("");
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
  const [skipping, setSkipping] = useState(false);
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

  // Auth identity comes from Supabase session cookies (middleware + API routes).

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
      conceptPrimer: ConceptPrimer | null;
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

  async function handleStartSession(topicOverride?: string) {
    const selectedTopic = (topicOverride ?? topic).trim();
    if (!selectedTopic || starting) return;

    if (selectedTopic.length > 100) {
      showError("Topic must be 100 characters or fewer.", "start");
      return;
    }

    if (topicOverride) {
      setTopic(selectedTopic);
    }

    clearError();
    setStarting(true);

    try {
      const sessionRes = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: selectedTopic,
          mode,
        }),
      });

      const sessionJson = await readApiJson<{
        id: string;
      }>(sessionRes);

      if (!sessionJson.success || !sessionJson.data) {
        throw new Error(sessionJson.error ?? "Failed to create session.");
      }

      const newSessionId = sessionJson.data.id;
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
        topic: selectedTopic,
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

  async function handleSkipQuestion() {
    if (
      !sessionId ||
      !topic ||
      !currentQuestion ||
      mode !== "concept_first" ||
      skipping ||
      evaluating
    ) {
      return;
    }

    clearError();
    setSkipping(true);

    try {
      // Skipped question text is remembered so it won't be regenerated,
      // but we do NOT touch scoreHistory / difficulty / evaluate-answer.
      const previousIncludingSkipped = [
        ...questionHistory,
        currentQuestion.question,
      ];

      const question = await generateQuestion({
        sessionId,
        topic,
        mode,
        difficulty: currentDifficulty,
        previousQuestions: previousIncludingSkipped,
      });

      setQuestionHistory(previousIncludingSkipped);
      setCurrentQuestion(question);
      prepareAnswerForQuestion(question);
    } catch (err) {
      showError(friendlyError(err, "Failed to skip question."), "skip");
    } finally {
      setSkipping(false);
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
    else if (retryAction === "skip") void handleSkipQuestion();
  }

  function handlePickNewTopic() {
    resetSessionState();
    clearError();
    setPhase("pick");
  }

  const masteryPct = computeMasteryPct(scoreHistory);
  const showProgress =
    view === "practice" && (phase === "answer" || phase === "feedback");
  // History is available from the picker / summary screens without interrupting
  // an in-progress question/feedback loop.
  const canOpenHistory =
    view === "history" || phase === "pick" || phase === "summary";
  const inActiveSession =
    view === "practice" &&
    (phase === "answer" || phase === "feedback" || phase === "summary");

  return (
    <div className="app-shell">
      <AppHeader
        showHistoryToggle={canOpenHistory}
        historyActive={view === "history"}
        onToggleHistory={() =>
          setView((v) => (v === "history" ? "practice" : "history"))
        }
        showBackToMenu={inActiveSession}
        onBackToMenu={handlePickNewTopic}
      />

      <main className="mx-auto flex w-full max-w-3xl flex-col items-center px-4 py-8">
        {view === "practice" && phase === "pick" ? (
          <div className="mb-6 w-full max-w-xl text-center sm:text-left">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              Practice with adaptive feedback
            </h1>
            <p className="mt-2 text-sm text-muted">
              Pick a topic, answer questions, and level up with structured
              coaching.
            </p>
          </div>
        ) : null}

        {view === "history" ? (
          <HistoryDashboard onBack={() => setView("practice")} />
        ) : null}

        {view === "practice" && showProgress ? (
          <div className="mb-4 w-full max-w-xl">
            <ProgressRing masteryPct={masteryPct} />
          </div>
        ) : null}

        {view === "practice" && error ? (
          <div className="mb-4 w-full max-w-xl rounded-card border border-rose-200 bg-danger-soft px-3 py-3 text-sm text-rose-900">
            <p>{error}</p>
            {retryAction ? (
              <button
                type="button"
                onClick={handleRetry}
                className="mt-2 rounded-md border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-900 hover:bg-rose-50"
              >
                Retry
              </button>
            ) : null}
          </div>
        ) : null}

        {view === "practice" && phase === "pick" ? (
          <TopicPicker
            topic={topic}
            mode={mode}
            loading={starting}
            onTopicChange={setTopic}
            onModeChange={setMode}
            onStart={handleStartSession}
          />
        ) : null}

        {view === "practice" && phase === "answer" && currentQuestion ? (
          <div
            key={currentQuestion.id}
            className="fade-in flex w-full flex-col items-center gap-4"
          >
            <QuestionCard
              question={currentQuestion.question}
              conceptPrimer={currentQuestion.conceptPrimer}
              difficulty={currentQuestion.difficulty}
              showSkip={mode === "concept_first"}
              skipping={skipping}
              onSkip={handleSkipQuestion}
            />
            {currentQuestion.type === "coding" ? (
              <CodeEditor
                value={answer}
                language={codeLanguage}
                loading={evaluating || skipping}
                onChange={setAnswer}
                onLanguageChange={handleLanguageChange}
                onSubmit={handleSubmitAnswer}
              />
            ) : (
              <AnswerInput
                value={answer}
                loading={evaluating || skipping}
                onChange={setAnswer}
                onSubmit={handleSubmitAnswer}
              />
            )}
          </div>
        ) : null}

        {view === "practice" && phase === "feedback" && feedback ? (
          <div className="fade-in flex w-full flex-col items-center gap-4">
            <FeedbackCard
              feedback={feedback}
              previousDifficulty={difficultyBeforeFeedback}
              loadingNext={loadingNext}
              completing={completing}
              onNextQuestion={handleNextQuestion}
              onSatisfied={handleSatisfied}
            />
            {loadingResources ? (
              <div className="flex w-full max-w-xl items-center gap-2 text-sm text-muted">
                <Spinner label="Looking up resources" />
                Looking up resources…
              </div>
            ) : null}
            <ResourceLinks links={resourceLinks} />
          </div>
        ) : null}

        {view === "practice" && phase === "summary" && sessionSummary ? (
          <section className="app-card fade-in w-full max-w-xl space-y-4">
            <h2 className="app-section-title">Topic complete</h2>
            <p className="text-sm text-muted">
              Final mastery:{" "}
              <span className="font-semibold text-slate-900">
                {finalMasteryPct}%
              </span>
            </p>
            <p className="text-sm leading-relaxed text-slate-800">
              {sessionSummary}
            </p>
            <button
              type="button"
              onClick={handlePickNewTopic}
              className="app-btn-primary w-full"
            >
              Pick a new topic
            </button>
          </section>
        ) : null}
      </main>
    </div>
  );
}
