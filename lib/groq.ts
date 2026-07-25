/**
 * Groq LLM wrapper.
 *
 * Error-handling choice: callGroq NEVER throws. It always resolves to a
 * discriminated union:
 *   { success: true, text: string }  — model reply
 *   { success: false, error: string } — failure after retries / config error
 *
 * Callers should check `result.success` before using `result.text`.
 * This differs slightly from lib/supabase.ts (which throws clean Errors)
 * because LLM rate-limits are expected in demos and a typed result is
 * easier for API routes to turn into { success, data?, error? }.
 */

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_GROQ_MODEL = "llama-3.3-70b-versatile";
const TEMPERATURE = 0.7;
const MAX_RETRIES = 2;
const BACKOFF_MS = [500, 1500];

export type GroqResult =
  | { success: true; text: string }
  | { success: false; error: string };

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableStatus(status: number): boolean { 
  return status === 429 || status >= 500;
}

export async function callGroq(
  systemPrompt: string,
  userPrompt: string
): Promise<GroqResult> {
  const apiKey = process.env.GROQ_API_KEY;
  const model = process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL;

  if (!apiKey) {
    return {
      success: false,
      error: "Missing GROQ_API_KEY environment variable.",
    };
  }

  let lastError = "Unknown Groq error";

  // Attempt 1 + up to MAX_RETRIES more (3 tries total)
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await fetch(GROQ_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          temperature: TEMPERATURE,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
      });

      if (!response.ok) {
        const bodyText = await response.text();
        lastError =
          response.status === 429
            ? `Groq rate limit (429): ${bodyText}`
            : `Groq API error ${response.status}: ${bodyText}`;

        if (isRetryableStatus(response.status) && attempt < MAX_RETRIES) {
          await sleep(BACKOFF_MS[attempt] ?? 1500);
          continue;
        }

        return { success: false, error: lastError };
      }

      const data = (await response.json()) as {
        choices?: { message?: { content?: string } }[];
      };

      const text = data.choices?.[0]?.message?.content?.trim();

      if (!text) {
        return {
          success: false,
          error: "Groq returned an empty response.",
        };
      }

      return { success: true, text };
    } catch (err) {
      // Network / fetch failures — retry if attempts remain
      lastError =
        err instanceof Error
          ? `Groq network error: ${err.message}`
          : "Groq network error: unexpected failure";

      if (attempt < MAX_RETRIES) {
        await sleep(BACKOFF_MS[attempt] ?? 1500);
        continue;
      }
    }
  }

  return { success: false, error: lastError };
}
