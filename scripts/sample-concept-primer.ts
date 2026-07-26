/**
 * Smoke-test richer concept_first primer via callGroq (no auth/session needed).
 * Run: npx --yes tsx scripts/sample-concept-primer.ts
 */
import { callGroq } from "../lib/groq";

async function main() {
  const system = `You are an expert interviewer and study coach specializing in: Dynamic Programming.

Respond ONLY with valid JSON. No markdown code fences.
{
  "conceptPrimer": {
    "definition": "string",
    "example": "string",
    "codeSnippet": "string or null",
    "relatedQuestions": ["string"]
  },
  "question": "string",
  "type": "theory",
  "expectedPoints": ["string"]
}

For concept_first: make conceptPrimer thorough (definition, example, codeSnippet with \\n newlines, relatedQuestions). Do not wrap JSON or codeSnippet in markdown fences.`;

  const user = `Generate one theory question.
Topic: Dynamic Programming
Difficulty: 2
Mode: concept_first
Question type: theory
Previous questions: None`;

  const result = await callGroq(system, user);
  if (!result.success) {
    console.error("FAIL", result.error);
    process.exit(1);
  }

  console.log(result.text);
}

main();
