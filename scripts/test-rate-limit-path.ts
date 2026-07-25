/**
 * Simulates Groq unavailability (missing/bad key) the same way a mid-demo
 * rate-limit surfaces to callers: callGroq returns { success: false }.
 * Run: npx --yes tsx scripts/test-rate-limit-path.ts
 */
import { callGroq } from "../lib/groq";

function friendlyError(raw: string): string {
  if (/429|rate limit/i.test(raw)) {
    return "The AI service is busy (rate limited). Wait a moment and tap Retry.";
  }
  if (/GROQ_API_KEY|Missing GROQ|invalid api key|401/i.test(raw)) {
    return "AI service is not configured correctly. Check GROQ_API_KEY and tap Retry.";
  }
  if (/Groq (API error|network error)/i.test(raw)) {
    return "The AI service had a problem. Wait a moment and tap Retry.";
  }
  return raw;
}

async function main() {
  const prev = process.env.GROQ_API_KEY;
  process.env.GROQ_API_KEY = "invalid-key-for-rate-limit-simulation";

  const result = await callGroq(
    "You are a helpful assistant.",
    "Say hello in one sentence."
  );

  process.env.GROQ_API_KEY = prev;

  console.log("callGroq_success", result.success);
  if (!result.success) {
    console.log("raw_error", result.error.slice(0, 120));
    console.log("ui_message", friendlyError(result.error));
  }

  if (result.success) {
    console.error("Expected failure with invalid key");
    process.exit(1);
  }

  console.log("rate_limit_or_auth_path_ok true");
}

main();
