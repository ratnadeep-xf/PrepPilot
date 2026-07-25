import { NextResponse } from "next/server";
import { callGroq } from "@/lib/groq";
import { computeMasteryPct } from "@/lib/mastery";
import {
  completeSession,
  createSession,
  createUser,
  getSessionHistory,
  saveSnapshot,
} from "@/lib/supabase";
import type { SessionMode } from "@/lib/types";

const VALID_MODES: SessionMode[] = ["direct", "concept_first"];

const FALLBACK_SUMMARY =
  "You completed this practice session. Keep reviewing your improvement areas and try another topic when you're ready.";

function jsonError(error: string, status: number) {
  return NextResponse.json({ success: false, error }, { status });
}

export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError("Invalid JSON in request body.", 400);
    }

    if (!body || typeof body !== "object") {
      return jsonError("Request body must be a JSON object.", 400);
    }

    const b = body as Record<string, unknown>;

    if (typeof b.topic !== "string" || !b.topic.trim()) {
      return jsonError("topic is required and must be a non-empty string.", 400);
    }

    if (typeof b.mode !== "string" || !VALID_MODES.includes(b.mode as SessionMode)) {
      return jsonError(
        'mode is required and must be "direct" or "concept_first".',
        400
      );
    }

    // userId is optional: if missing, create an anonymous user server-side
    // (createUser uses the service role key — never call it from the browser)
    let userId: string;
    if (typeof b.userId === "string" && b.userId.trim()) {
      userId = b.userId.trim();
    } else {
      const user = await createUser("anonymous");
      userId = user.id;
    }

    const session = await createSession(
      userId,
      b.topic.trim(),
      b.mode as SessionMode
    );

    return NextResponse.json({
      success: true,
      data: {
        ...session,
        userId,
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unexpected error creating session.";
    return jsonError(message, 500);
  }
}

async function generateSessionSummary(
  topic: string,
  scores: number[],
  improvementAreas: string[]
): Promise<string> {
  const systemPrompt = `You are a supportive interview and study coach.
Write a brief 2-3 sentence summary of this practice session.
Cover overall performance, key strengths, and key growth areas.
Respond with plain text only — no markdown, no bullet lists, no JSON.`;

  const scoresText =
    scores.length === 0 ? "No scores recorded." : scores.join(", ");
  const areasText =
    improvementAreas.length === 0
      ? "None flagged."
      : improvementAreas.join("; ");

  const userPrompt = `Topic: ${topic}

Scores (0-10, in order): ${scoresText}

Improvement areas noted across answers: ${areasText}

Write the 2-3 sentence session summary now.`;

  const first = await callGroq(systemPrompt, userPrompt);
  if (first.success && first.text.trim()) {
    return first.text.trim();
  }

  // One stricter retry (same pattern as other AI routes)
  const second = await callGroq(
    systemPrompt,
    `${userPrompt}\n\nYour last response was unusable. Respond with ONLY the 2-3 sentence plain-text summary.`
  );
  if (second.success && second.text.trim()) {
    return second.text.trim();
  }

  console.error(
    "Session summary Groq failed; using fallback.",
    first.success ? "" : first.error,
    second.success ? "" : second.error
  );
  return FALLBACK_SUMMARY;
}

export async function PATCH(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError("Invalid JSON in request body.", 400);
    }

    if (!body || typeof body !== "object") {
      return jsonError("Request body must be a JSON object.", 400);
    }

    const b = body as Record<string, unknown>;

    if (typeof b.sessionId !== "string" || !b.sessionId.trim()) {
      return jsonError(
        "sessionId is required and must be a non-empty string.",
        400
      );
    }

    const sessionId = b.sessionId.trim();
    const history = await getSessionHistory(sessionId);

    const scores = history.responses
      .map((r) => r.score)
      .filter((s): s is number => typeof s === "number");

    const improvementAreas = history.responses.flatMap(
      (r) => r.improvement_areas ?? []
    );

    // Summary may fall back — never blocks completion below
    const summaryText = await generateSessionSummary(
      history.session.topic,
      scores,
      improvementAreas
    );

    // Always mark the session completed, regardless of summary quality
    await completeSession(sessionId);

    const masteryPct = computeMasteryPct(scores);

    // Snapshot is best-effort — do not fail the client if this insert errors
    // after the session was already marked completed.
    try {
      await saveSnapshot(sessionId, masteryPct, summaryText);
    } catch (snapErr) {
      console.error("Failed to save progress snapshot:", snapErr);
    }

    return NextResponse.json({
      success: true,
      data: {
        summaryText,
        masteryPct,
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unexpected error completing session.";
    return jsonError(message, 500);
  }
}
