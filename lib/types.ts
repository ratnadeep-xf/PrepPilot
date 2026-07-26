export type SessionMode = "direct" | "concept_first";
export type SessionStatus = "active" | "completed";
export type QuestionType = "theory" | "coding" | "behavioral";

/**
 * Rich concept-first primer (null in direct mode).
 * codeSnippet is null for non-code topics (e.g. behavioral).
 */
export interface ConceptPrimer {
  definition: string;
  example: string;
  codeSnippet: string | null;
  relatedQuestions: string[];
}

export interface Session {
  id: string;
  user_id: string;
  topic: string;
  mode: SessionMode;
  status: SessionStatus;
  started_at: string;
  ended_at: string | null;
}

export interface Question {
  id: string;
  session_id: string | null;
  difficulty: number;
  type: QuestionType;
  question_text: string;
  expected_points: string | null;
  created_at: string;
}

export interface Response {
  id: string;
  question_id: string | null;
  answer_text: string;
  score: number | null;
  strengths: string[] | null;
  improvement_areas: string[] | null;
  ideal_answer_summary: string | null;
  next_difficulty: number | null;
  created_at: string;
}

export interface ProgressSnapshot {
  id: string;
  session_id: string | null;
  mastery_pct: number | null;
  summary_text: string | null;
  created_at: string;
}

/** Flat list row for the History dashboard (one past practice session). */
export interface SessionSummary {
  id: string;
  topic: string;
  mode: SessionMode;
  status: SessionStatus;
  startedAt: string;
  endedAt: string | null;
  questionCount: number;
  /** Mean of all response scores in the session; null if none answered yet. */
  averageScore: number | null;
  /** Latest progress_snapshots.mastery_pct for the session, if any. */
  masteryPct: number | null;
  /** Latest progress_snapshots.summary_text for the session, if any. */
  summaryText: string | null;
}

/** Expanded detail for one session (questions + scores). */
export interface SessionDetail {
  summary: SessionSummary;
  questions: {
    id: string;
    questionText: string;
    type: QuestionType;
    difficulty: number;
    score: number | null;
  }[];
}
