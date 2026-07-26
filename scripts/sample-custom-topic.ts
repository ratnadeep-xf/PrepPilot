/**
 * Quick check: custom/off-list topic still produces a sensible question.
 * Run: npx --yes tsx scripts/sample-custom-topic.ts
 */
import fs from "fs";
import { callGroq } from "../lib/groq";

for (const line of fs.readFileSync(".env", "utf8").split(/\r?\n/)) {
  const m = line.match(/^([^#=]+)=(.*)$/);
  if (m) process.env[m[1].trim()] = m[2].trim();
}

async function main() {
  const topic = "Kubernetes networking basics";
  const system = `You are an expert interviewer and study coach specializing in: ${topic}.
The topic may be any subject the user typed. Treat it as a legitimate practice subject even if niche.
Respond ONLY with valid JSON. No markdown fences.
{"conceptPrimer":null,"question":"string","type":"theory","expectedPoints":["string"]}`;

  const user = `Generate one theory question.
Topic: ${topic}
Difficulty: 2
Mode: direct
Question type: theory
Previous questions: None`;

  const result = await callGroq(system, user);
  if (!result.success) {
    console.error(result.error);
    process.exit(1);
  }
  console.log(result.text);
}

main();
