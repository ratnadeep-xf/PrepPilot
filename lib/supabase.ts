import { createClient, SupabaseClient } from "@supabase/supabase-js";
import type {
  ProgressSnapshot,
  Question,
  QuestionType,
  Response,
  Session,
  SessionDetail,
  SessionMode,
  SessionSummary,
} from "./types";

/** Server-only service-role client — bypasses RLS. Always verify ownership in code. */
function getSupabaseClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables."
    );
  }

  return createClient(url, serviceRoleKey);
}

export async function createSession(
  userId: string,
  topic: string,
  mode: SessionMode
): Promise<Session> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("sessions")
      .insert({
        user_id: userId,
        topic,
        mode,
        status: "active",
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create session: ${error.message}`);
    }

    return data as Session;
  } catch (err) {
    if (err instanceof Error) {
      throw err;
    }
    throw new Error("Failed to create session: unexpected error");
  }
}

/** Throws if the session does not exist or is not owned by userId. */
export async function assertSessionOwnedByUser(
  sessionId: string,
  userId: string
): Promise<Session> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("sessions")
      .select()
      .eq("id", sessionId)
      .single();

    if (error) {
      throw new Error(`Failed to load session: ${error.message}`);
    }

    const session = data as Session;
    if (session.user_id !== userId) {
      throw new Error("Forbidden: session does not belong to this user.");
    }

    return session;
  } catch (err) {
    if (err instanceof Error) {
      throw err;
    }
    throw new Error("Failed to verify session ownership: unexpected error");
  }
}

/** Throws if the question's parent session is not owned by userId. */
export async function assertQuestionOwnedByUser(
  questionId: string,
  userId: string
): Promise<Question> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("questions")
      .select()
      .eq("id", questionId)
      .single();

    if (error) {
      throw new Error(`Failed to load question: ${error.message}`);
    }

    const question = data as Question;
    if (!question.session_id) {
      throw new Error("Forbidden: question has no session.");
    }

    await assertSessionOwnedByUser(question.session_id, userId);
    return question;
  } catch (err) {
    if (err instanceof Error) {
      throw err;
    }
    throw new Error("Failed to verify question ownership: unexpected error");
  }
}

export async function saveQuestion(
  sessionId: string,
  difficulty: number,
  type: string,
  questionText: string,
  expectedPoints?: string
): Promise<Question> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("questions")
      .insert({
        session_id: sessionId,
        difficulty,
        type: type as QuestionType,
        question_text: questionText,
        expected_points: expectedPoints ?? null,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to save question: ${error.message}`);
    }

    return data as Question;
  } catch (err) {
    if (err instanceof Error) {
      throw err;
    }
    throw new Error("Failed to save question: unexpected error");
  }
}

export async function saveResponse(
  questionId: string,
  answerText: string,
  score: number,
  strengths: string[],
  improvementAreas: string[],
  idealAnswerSummary: string,
  nextDifficulty: number
): Promise<Response> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("responses")
      .insert({
        question_id: questionId,
        answer_text: answerText,
        score,
        strengths,
        improvement_areas: improvementAreas,
        ideal_answer_summary: idealAnswerSummary,
        next_difficulty: nextDifficulty,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to save response: ${error.message}`);
    }

    return data as Response;
  } catch (err) {
    if (err instanceof Error) {
      throw err;
    }
    throw new Error("Failed to save response: unexpected error");
  }
}

export async function completeSession(sessionId: string): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from("sessions")
      .update({
        status: "completed",
        ended_at: new Date().toISOString(),
      })
      .eq("id", sessionId);

    if (error) {
      throw new Error(`Failed to complete session: ${error.message}`);
    }
  } catch (err) {
    if (err instanceof Error) {
      throw err;
    }
    throw new Error("Failed to complete session: unexpected error");
  }
}

export async function saveSnapshot(
  sessionId: string,
  masteryPct: number,
  summaryText: string
): Promise<ProgressSnapshot> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("progress_snapshots")
      .insert({
        session_id: sessionId,
        mastery_pct: masteryPct,
        summary_text: summaryText,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to save snapshot: ${error.message}`);
    }

    return data as ProgressSnapshot;
  } catch (err) {
    if (err instanceof Error) {
      throw err;
    }
    throw new Error("Failed to save snapshot: unexpected error");
  }
}

export async function getSessionHistory(sessionId: string): Promise<{
  session: Session;
  questions: Question[];
  responses: Response[];
}> {
  try {
    const supabase = getSupabaseClient();

    const { data: session, error: sessionError } = await supabase
      .from("sessions")
      .select()
      .eq("id", sessionId)
      .single();

    if (sessionError) {
      throw new Error(`Failed to get session: ${sessionError.message}`);
    }

    const { data: questions, error: questionsError } = await supabase
      .from("questions")
      .select()
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true });

    if (questionsError) {
      throw new Error(`Failed to get questions: ${questionsError.message}`);
    }

    const questionList = (questions ?? []) as Question[];
    const questionIds = questionList.map((q) => q.id);

    let responses: Response[] = [];

    if (questionIds.length > 0) {
      const { data: responseRows, error: responsesError } = await supabase
        .from("responses")
        .select()
        .in("question_id", questionIds)
        .order("created_at", { ascending: true });

      if (responsesError) {
        throw new Error(`Failed to get responses: ${responsesError.message}`);
      }

      responses = (responseRows ?? []) as Response[];
    }

    return {
      session: session as Session,
      questions: questionList,
      responses,
    };
  } catch (err) {
    if (err instanceof Error) {
      throw err;
    }
    throw new Error("Failed to get session history: unexpected error");
  }
}

/**
 * All practice sessions for one authenticated user, newest first.
 *
 * Aggregation (demo-explainable):
 * - questionCount = number of questions in the session
 * - averageScore = mean of all response scores (null if no scores yet)
 * - masteryPct / summaryText = from the latest progress_snapshots row
 *   (written at session completion using computeMasteryPct from lib/mastery.ts)
 */
export async function getUserHistory(userId: string): Promise<SessionSummary[]> {
  try {
    const supabase = getSupabaseClient();

    const { data: sessions, error: sessionsError } = await supabase
      .from("sessions")
      .select()
      .eq("user_id", userId)
      .order("started_at", { ascending: false });

    if (sessionsError) {
      throw new Error(`Failed to get user sessions: ${sessionsError.message}`);
    }

    const sessionList = (sessions ?? []) as Session[];
    if (sessionList.length === 0) {
      return [];
    }

    const sessionIds = sessionList.map((s) => s.id);

    const { data: questions, error: questionsError } = await supabase
      .from("questions")
      .select()
      .in("session_id", sessionIds);

    if (questionsError) {
      throw new Error(`Failed to get questions: ${questionsError.message}`);
    }

    const questionList = (questions ?? []) as Question[];
    const questionIds = questionList.map((q) => q.id);

    let responseList: Response[] = [];
    if (questionIds.length > 0) {
      const { data: responses, error: responsesError } = await supabase
        .from("responses")
        .select()
        .in("question_id", questionIds);

      if (responsesError) {
        throw new Error(`Failed to get responses: ${responsesError.message}`);
      }
      responseList = (responses ?? []) as Response[];
    }

    const { data: snapshots, error: snapshotsError } = await supabase
      .from("progress_snapshots")
      .select()
      .in("session_id", sessionIds)
      .order("created_at", { ascending: false });

    if (snapshotsError) {
      throw new Error(`Failed to get snapshots: ${snapshotsError.message}`);
    }

    const snapshotList = (snapshots ?? []) as ProgressSnapshot[];

    // Latest snapshot per session (rows already newest-first)
    const latestSnapshotBySession = new Map<string, ProgressSnapshot>();
    for (const snap of snapshotList) {
      if (snap.session_id && !latestSnapshotBySession.has(snap.session_id)) {
        latestSnapshotBySession.set(snap.session_id, snap);
      }
    }

    const questionsBySession = new Map<string, Question[]>();
    for (const q of questionList) {
      if (!q.session_id) continue;
      const list = questionsBySession.get(q.session_id) ?? [];
      list.push(q);
      questionsBySession.set(q.session_id, list);
    }

    const scoreByQuestionId = new Map<string, number>();
    for (const r of responseList) {
      if (r.question_id && typeof r.score === "number") {
        scoreByQuestionId.set(r.question_id, r.score);
      }
    }

    return sessionList.map((session) => {
      const sessionQuestions = questionsBySession.get(session.id) ?? [];
      const scores = sessionQuestions
        .map((q) => scoreByQuestionId.get(q.id))
        .filter((s): s is number => typeof s === "number");

      // Average of all scored answers in this session (simple mean)
      const averageScore =
        scores.length === 0
          ? null
          : Math.round(
              (scores.reduce((sum, s) => sum + s, 0) / scores.length) * 10
            ) / 10;

      const snap = latestSnapshotBySession.get(session.id);

      return {
        id: session.id,
        topic: session.topic,
        mode: session.mode,
        status: session.status,
        startedAt: session.started_at,
        endedAt: session.ended_at,
        questionCount: sessionQuestions.length,
        averageScore,
        masteryPct: snap?.mastery_pct ?? null,
        summaryText: snap?.summary_text ?? null,
      };
    });
  } catch (err) {
    if (err instanceof Error) {
      throw err;
    }
    throw new Error("Failed to get user history: unexpected error");
  }
}

/** Detail for one session, only if it belongs to userId. */
export async function getUserSessionDetail(
  userId: string,
  sessionId: string
): Promise<SessionDetail> {
  try {
    await assertSessionOwnedByUser(sessionId, userId);

    const summaries = await getUserHistory(userId);
    const summary = summaries.find((s) => s.id === sessionId);
    if (!summary) {
      throw new Error("Session not found in user history.");
    }

    const history = await getSessionHistory(sessionId);
    const scoreByQuestionId = new Map<string, number>();
    for (const r of history.responses) {
      if (r.question_id && typeof r.score === "number") {
        scoreByQuestionId.set(r.question_id, r.score);
      }
    }

    return {
      summary,
      questions: history.questions.map((q) => ({
        id: q.id,
        questionText: q.question_text,
        type: q.type,
        difficulty: q.difficulty,
        score: scoreByQuestionId.get(q.id) ?? null,
      })),
    };
  } catch (err) {
    if (err instanceof Error) {
      throw err;
    }
    throw new Error("Failed to get session detail: unexpected error");
  }
}
