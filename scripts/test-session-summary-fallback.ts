import { callGroq } from "../lib/groq";
import { computeMasteryPct } from "../lib/mastery";

const FALLBACK =
  "You completed this practice session. Keep reviewing your improvement areas and try another topic when you're ready.";

async function main() {
  const prev = process.env.GROQ_API_KEY;
  delete process.env.GROQ_API_KEY;

  const first = await callGroq("You are a coach.", "Summarize this session.");
  const second = await callGroq(
    "You are a coach.",
    "Summarize. Respond with ONLY plain text."
  );

  process.env.GROQ_API_KEY = prev;

  const summary =
    first.success && first.text.trim()
      ? first.text.trim()
      : second.success && second.text.trim()
        ? second.text.trim()
        : FALLBACK;

  console.log("first_success", first.success);
  console.log("second_success", second.success);
  console.log("fallback_used", summary === FALLBACK);
  console.log("mastery_sample", computeMasteryPct([6, 8, 7]));

  if (summary !== FALLBACK) {
    process.exit(1);
  }
}

main();
