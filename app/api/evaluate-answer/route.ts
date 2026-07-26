import { NextResponse } from "next/server";
import { callGroq } from "@/lib/groq";
import { updateDifficulty } from "@/lib/difficulty";
import { assertQuestionOwnedByUser, saveResponse } from "@/lib/supabase";
import { getAuthenticatedUserId } from "@/lib/supabase-server";

type EvaluateAnswerBody = {
  questionId: string;
  question: string;
  expectedPoints: string[];
  answer: string;
  questionType: string;
  /** Current question difficulty (1–5). Used by updateDifficulty for the next level. */
  currentDifficulty: number;
};

type DifficultyHint = "easier" | "same" | "harder";

type EvaluationResult = {
  score: number;
  strengths: string[];
  improvementAreas: string[];
  idealAnswerSummary: string;
  /** Model's own opinion only — not authoritative for the next question. */
  nextDifficulty: DifficultyHint;
};

const VALID_DIFFICULTY_HINTS: DifficultyHint[] = ["easier", "same", "harder"];

function jsonError(error: string, status: number) {
  return NextResponse.json({ success: false, error }, { status });
}

function validateBody(body: unknown):
  | { ok: true; data: EvaluateAnswerBody }
  | { ok: false; error: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  const b = body as Record<string, unknown>;

  if (typeof b.questionId !== "string" || !b.questionId.trim()) {
    return {
      ok: false,
      error: "questionId is required and must be a non-empty string.",
    };
  }

  if (typeof b.question !== "string" || !b.question.trim()) {
    return {
      ok: false,
      error: "question is required and must be a non-empty string.",
    };
  }

  if (
    !Array.isArray(b.expectedPoints) ||
    !b.expectedPoints.every((p) => typeof p === "string")
  ) {
    return {
      ok: false,
      error: "expectedPoints is required and must be an array of strings.",
    };
  }

  // Allow empty string answers — blank answers are a real scoring test case
  if (typeof b.answer !== "string") {
    return { ok: false, error: "answer is required and must be a string." };
  }

  if (typeof b.questionType !== "string" || !b.questionType.trim()) {
    return {
      ok: false,
      error: "questionType is required and must be a non-empty string.",
    };
  }

  if (
    typeof b.currentDifficulty !== "number" ||
    !Number.isInteger(b.currentDifficulty) ||
    b.currentDifficulty < 1 ||
    b.currentDifficulty > 5
  ) {
    return {
      ok: false,
      error:
        "currentDifficulty is required and must be an integer between 1 and 5.",
    };
  }

  return {
    ok: true,
    data: {
      questionId: b.questionId.trim(),
      question: b.question.trim(),
      expectedPoints: b.expectedPoints as string[],
      answer: b.answer,
      questionType: b.questionType.trim(),
      currentDifficulty: b.currentDifficulty,
    },
  };
}

function buildSystemPrompt(): string {
  return `You are a strict but fair interview coach and answer evaluator.

Your job is to grade ONE student answer against the provided expected points.

HARD RULES (must follow):
- Score from 0 to 10 (integer only).
- Blank, off-topic, nonsense, or one-word non-answers MUST score between 0 and 2. Do NOT grade these generously. This is a hard rule, not a suggestion.
- Compare the answer against expectedPoints carefully.
- strengths: concrete things the answer got right (empty array if almost nothing is correct).
- improvementAreas: specific gaps or mistakes, phrased as topic keywords a learner can study (e.g. "recursion base case", "memoization tradeoffs", "STAR method structure") — not vague phrases like "needs work".
- idealAnswerSummary: a short summary of what a strong answer should cover.
- nextDifficulty: your recommendation only — "easier", "same", or "harder" based on performance (score <= 4 → easier, 5-6 → same, >= 7 → harder). The app computes the real next difficulty separately.

Respond ONLY with valid JSON. No markdown code fences. No preamble. No explanation.
The JSON must match this exact shape:
{
  "score": 0,
  "strengths": ["string"],
  "improvementAreas": ["string"],
  "idealAnswerSummary": "string",
  "nextDifficulty": "easier" | "same" | "harder"
}`;
}

function buildUserPrompt(input: EvaluateAnswerBody, stricter = false): string {
  const pointsBlock =
    input.expectedPoints.length === 0
      ? "None provided."
      : input.expectedPoints.map((p, i) => `${i + 1}. ${p}`).join("\n");

  const answerBlock =
    input.answer.trim().length === 0
      ? "(empty answer)"
      : input.answer;

  let prompt = `Evaluate this ${input.questionType} answer.

Question:
${input.question}

Expected points:
${pointsBlock}

Student answer:
${answerBlock}`;

  if (stricter) {
    prompt +=
      "\n\nYour last response was not valid JSON. Respond with ONLY the JSON object, nothing else.";
  }

  return prompt;
}

function stripMarkdownFences(text: string): string {
  let cleaned = text.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
  }
  return cleaned.trim();
}

function parseEvaluation(text: string): EvaluationResult | null {
  try {
    const parsed = JSON.parse(stripMarkdownFences(text)) as Record<string, unknown>;

    if (
      typeof parsed.score !== "number" ||
      !Number.isFinite(parsed.score) ||
      parsed.score < 0 ||
      parsed.score > 10
    ) {
      return null;
    }

    if (
      !Array.isArray(parsed.strengths) ||
      !parsed.strengths.every((s) => typeof s === "string")
    ) {
      return null;
    }

    if (
      !Array.isArray(parsed.improvementAreas) ||
      !parsed.improvementAreas.every((s) => typeof s === "string")
    ) {
      return null;
    }

    if (
      typeof parsed.idealAnswerSummary !== "string" ||
      !parsed.idealAnswerSummary.trim()
    ) {
      return null;
    }

    if (
      typeof parsed.nextDifficulty !== "string" ||
      !VALID_DIFFICULTY_HINTS.includes(parsed.nextDifficulty as DifficultyHint)
    ) {
      return null;
    }

    return {
      score: Math.round(parsed.score),
      strengths: parsed.strengths as string[],
      improvementAreas: parsed.improvementAreas as string[],
      idealAnswerSummary: parsed.idealAnswerSummary.trim(),
      nextDifficulty: parsed.nextDifficulty as DifficultyHint,
    };
  } catch {
    return null;
  }
}

async function evaluateWithOptionalRetry(
  input: EvaluateAnswerBody
): Promise<
  | { success: true; data: EvaluationResult }
  | { success: false; error: string }
> {
  const systemPrompt = buildSystemPrompt();

  const first = await callGroq(systemPrompt, buildUserPrompt(input));
  if (!first.success) {
    return { success: false, error: first.error };
  }

  const firstParsed = parseEvaluation(first.text);
  if (firstParsed) {
    return { success: true, data: firstParsed };
  }

  const second = await callGroq(systemPrompt, buildUserPrompt(input, true));
  if (!second.success) {
    return { success: false, error: second.error };
  }

  const secondParsed = parseEvaluation(second.text);
  if (secondParsed) {
    return { success: true, data: secondParsed };
  }

  return {
    success: false,
    error: "Model returned invalid JSON after retry. Please try again.",
  };
}

export async function POST(request: Request) {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) {
      return jsonError("Unauthorized. Please log in.", 401);
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError("Invalid JSON in request body.", 400);
    }

    const validated = validateBody(body);
    if (!validated.ok) {
      return jsonError(validated.error, 400);
    }

    await assertQuestionOwnedByUser(validated.data.questionId, userId);

    const evaluated = await evaluateWithOptionalRetry(validated.data);
    if (!evaluated.success) {
      return jsonError(evaluated.error, 502);
    }

    // Authoritative next difficulty (1–5) — not the model's string opinion
    const nextDifficulty = updateDifficulty(
      validated.data.currentDifficulty,
      evaluated.data.score
    );

    const saved = await saveResponse(
      validated.data.questionId,
      validated.data.answer,
      evaluated.data.score,
      evaluated.data.strengths,
      evaluated.data.improvementAreas,
      evaluated.data.idealAnswerSummary,
      nextDifficulty
    );

    return NextResponse.json({
      success: true,
      data: {
        score: evaluated.data.score,
        strengths: evaluated.data.strengths,
        improvementAreas: evaluated.data.improvementAreas,
        idealAnswerSummary: evaluated.data.idealAnswerSummary,
        // Authoritative value for the next question (from updateDifficulty)
        nextDifficulty,
        // Model's string opinion only — optional UI hint, not used for adaptation
        modelSuggestion: evaluated.data.nextDifficulty,
        id: saved.id,
        question_id: saved.question_id,
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unexpected error evaluating answer.";
    const status = message.startsWith("Forbidden") ? 403 : 500;
    return jsonError(message, status);
  }
}
