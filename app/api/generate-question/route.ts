import { NextResponse } from "next/server";
import { callGroq } from "@/lib/groq";
import { assertSessionOwnedByUser, saveQuestion } from "@/lib/supabase";
import { getAuthenticatedUserId } from "@/lib/supabase-server";
import type { ConceptPrimer, QuestionType, SessionMode } from "@/lib/types";

type GenerateQuestionBody = {
  sessionId: string;
  topic: string;
  difficulty: number;
  mode: SessionMode;
  previousQuestions: string[];
  questionType: QuestionType;
};

type GeneratedQuestion = {
  conceptPrimer: ConceptPrimer | null;
  question: string;
  type: QuestionType;
  expectedPoints: string[];
};

const VALID_MODES: SessionMode[] = ["direct", "concept_first"];
const VALID_TYPES: QuestionType[] = ["theory", "coding", "behavioral"];

function jsonError(error: string, status: number) {
  return NextResponse.json({ success: false, error }, { status });
}

function validateBody(body: unknown):
  | { ok: true; data: GenerateQuestionBody }
  | { ok: false; error: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  const b = body as Record<string, unknown>;

  if (typeof b.sessionId !== "string" || !b.sessionId.trim()) {
    return { ok: false, error: "sessionId is required and must be a non-empty string." };
  }

  if (typeof b.topic !== "string" || !b.topic.trim()) {
    return { ok: false, error: "topic is required and must be a non-empty string." };
  }

  if (b.topic.trim().length > 100) {
    return { ok: false, error: "topic must be 100 characters or fewer." };
  }

  if (
    typeof b.difficulty !== "number" ||
    !Number.isInteger(b.difficulty) ||
    b.difficulty < 1 ||
    b.difficulty > 5
  ) {
    return {
      ok: false,
      error: "difficulty is required and must be an integer between 1 and 5.",
    };
  }

  if (typeof b.mode !== "string" || !VALID_MODES.includes(b.mode as SessionMode)) {
    return {
      ok: false,
      error: 'mode is required and must be "direct" or "concept_first".',
    };
  }

  if (!Array.isArray(b.previousQuestions) || !b.previousQuestions.every((q) => typeof q === "string")) {
    return {
      ok: false,
      error: "previousQuestions is required and must be an array of strings (can be empty).",
    };
  }

  if (
    typeof b.questionType !== "string" ||
    !VALID_TYPES.includes(b.questionType as QuestionType)
  ) {
    return {
      ok: false,
      error: 'questionType is required and must be "theory", "coding", or "behavioral".',
    };
  }

  return {
    ok: true,
    data: {
      sessionId: b.sessionId.trim(),
      topic: b.topic.trim(),
      difficulty: b.difficulty,
      mode: b.mode as SessionMode,
      previousQuestions: b.previousQuestions as string[],
      questionType: b.questionType as QuestionType,
    },
  };
}

function buildSystemPrompt(topic: string): string {
  return `You are an expert interviewer and study coach specializing in: ${topic}.

The topic may be any subject the user typed (not only a fixed list like algorithms or OOP). Treat it as a legitimate practice subject even if it is niche, unfamiliar, or cross-disciplinary — generate relevant interview/study questions for that subject.

Your job is to generate exactly ONE practice question for the learner.

Rules:
- Generate exactly ONE question at the requested difficulty (1 = easiest, 5 = hardest).
- Match the requested question type exactly (theory, coding, or behavioral).
- Do NOT repeat or closely rephrase any question listed in previousQuestions.
- expectedPoints must be an array of short strings describing what a strong answer should cover.

Mode rules for conceptPrimer:
- If mode is "direct": set conceptPrimer to null.
- If mode is "concept_first": set conceptPrimer to an OBJECT (not a string) with this shape:
  {
    "definition": "1-2 clear sentences defining the core idea",
    "example": "a concrete plain-language example (not necessarily code)",
    "codeSnippet": "a short relevant code sample as a plain string, OR null if the topic is not code-related (e.g. behavioral)",
    "relatedQuestions": ["2-3 short questions that prime thinking before the interview question"]
  }
  Make the primer thorough and teaching-focused — like a strong tutor explanation, not a tiny teaser.
  For theory/coding topics, include a real codeSnippet when it helps. For behavioral topics, use codeSnippet: null.
  Inside codeSnippet, use \\n for newlines. Do NOT wrap codeSnippet in markdown fences like \`\`\`.
  Do NOT wrap the overall JSON response in markdown fences either.

Respond ONLY with valid JSON. No markdown code fences. No preamble. No explanation.
The JSON must match this exact shape:
{
  "conceptPrimer": null OR {
    "definition": "string",
    "example": "string",
    "codeSnippet": "string or null",
    "relatedQuestions": ["string", "..."]
  },
  "question": "string",
  "type": "theory" | "coding" | "behavioral",
  "expectedPoints": ["string", "..."]
}`;
}

function buildUserPrompt(input: GenerateQuestionBody, stricter = false): string {
  const previousBlock =
    input.previousQuestions.length === 0
      ? "None — this is the first question of the session."
      : input.previousQuestions.map((q, i) => `${i + 1}. ${q}`).join("\n");

  let prompt = `Generate one ${input.questionType} question.

Topic: ${input.topic}
Difficulty: ${input.difficulty} (1=easiest, 5=hardest)
Mode: ${input.mode}
Question type: ${input.questionType}

Previous questions to avoid repeating:
${previousBlock}`;

  if (input.mode === "concept_first") {
    prompt += `

Remember: conceptPrimer must be a rich teaching object with definition, example, codeSnippet (or null), and relatedQuestions — not a short 2-sentence teaser.`;
  }

  if (stricter) {
    prompt +=
      "\n\nYour last response was not valid JSON. Respond with ONLY the JSON object, nothing else. Do not use markdown fences. Escape newlines inside strings as \\n.";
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

function parseConceptPrimer(value: unknown): ConceptPrimer | null {
  if (value === null) return null;
  if (!value || typeof value !== "object") return null;

  const p = value as Record<string, unknown>;

  if (typeof p.definition !== "string" || !p.definition.trim()) return null;
  if (typeof p.example !== "string" || !p.example.trim()) return null;

  if (
    !(
      p.codeSnippet === null ||
      (typeof p.codeSnippet === "string" && p.codeSnippet.trim().length > 0)
    )
  ) {
    return null;
  }

  if (
    !Array.isArray(p.relatedQuestions) ||
    p.relatedQuestions.length < 1 ||
    !p.relatedQuestions.every((q) => typeof q === "string" && q.trim())
  ) {
    return null;
  }

  return {
    definition: p.definition.trim(),
    example: p.example.trim(),
    codeSnippet:
      typeof p.codeSnippet === "string" ? p.codeSnippet.trim() : null,
    relatedQuestions: (p.relatedQuestions as string[]).map((q) => q.trim()),
  };
}

function parseGeneratedQuestion(
  text: string,
  mode: SessionMode
): GeneratedQuestion | null {
  try {
    const parsed = JSON.parse(stripMarkdownFences(text)) as Record<string, unknown>;

    if (typeof parsed.question !== "string" || !parsed.question.trim()) {
      return null;
    }

    if (
      typeof parsed.type !== "string" ||
      !VALID_TYPES.includes(parsed.type as QuestionType)
    ) {
      return null;
    }

    if (!Array.isArray(parsed.expectedPoints) || !parsed.expectedPoints.every((p) => typeof p === "string")) {
      return null;
    }

    let conceptPrimer: ConceptPrimer | null = null;
    if (mode === "concept_first") {
      conceptPrimer = parseConceptPrimer(parsed.conceptPrimer);
      if (!conceptPrimer) {
        return null;
      }
    }

    return {
      conceptPrimer,
      question: parsed.question.trim(),
      type: parsed.type as QuestionType,
      expectedPoints: parsed.expectedPoints as string[],
    };
  } catch {
    return null;
  }
}

async function generateWithOptionalRetry(
  input: GenerateQuestionBody
): Promise<
  | { success: true; data: GeneratedQuestion }
  | { success: false; error: string }
> {
  const systemPrompt = buildSystemPrompt(input.topic);

  const first = await callGroq(systemPrompt, buildUserPrompt(input));
  if (!first.success) {
    return { success: false, error: first.error };
  }

  const firstParsed = parseGeneratedQuestion(first.text, input.mode);
  if (firstParsed) {
    if (input.mode === "direct") {
      firstParsed.conceptPrimer = null;
    }
    return { success: true, data: firstParsed };
  }

  const second = await callGroq(systemPrompt, buildUserPrompt(input, true));
  if (!second.success) {
    return { success: false, error: second.error };
  }

  const secondParsed = parseGeneratedQuestion(second.text, input.mode);
  if (secondParsed) {
    if (input.mode === "direct") {
      secondParsed.conceptPrimer = null;
    }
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

    await assertSessionOwnedByUser(validated.data.sessionId, userId);

    const generated = await generateWithOptionalRetry(validated.data);
    if (!generated.success) {
      return jsonError(generated.error, 502);
    }

    // Always save the generated question (including skipped ones later) for audit/history
    const saved = await saveQuestion(
      validated.data.sessionId,
      validated.data.difficulty,
      generated.data.type,
      generated.data.question,
      JSON.stringify(generated.data.expectedPoints)
    );

    return NextResponse.json({
      success: true,
      data: {
        ...saved,
        conceptPrimer: generated.data.conceptPrimer,
        expectedPoints: generated.data.expectedPoints,
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unexpected error generating question.";
    const status = message.startsWith("Forbidden") ? 403 : 500;
    return jsonError(message, status);
  }
}
