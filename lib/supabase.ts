import { createClient, SupabaseClient } from "@supabase/supabase-js";
import type {
  ProgressSnapshot,
  Question,
  QuestionType,
  Response,
  Session,
  SessionMode,
  User,
} from "./types";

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

export async function createUser(sessionName?: string): Promise<User> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("users")
      .insert({ session_name: sessionName ?? null })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create user: ${error.message}`);
    }

    return data as User;
  } catch (err) {
    if (err instanceof Error) {
      throw err;
    }
    throw new Error("Failed to create user: unexpected error");
  }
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
