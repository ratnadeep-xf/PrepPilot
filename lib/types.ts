export type SessionMode = "direct" | "concept_first";
export type SessionStatus = "active" | "completed";
export type QuestionType = "theory" | "coding" | "behavioral";

export interface User {
  id: string;
  session_name: string | null;
  created_at: string;
}

export interface Session {
  id: string;
  user_id: string | null;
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
