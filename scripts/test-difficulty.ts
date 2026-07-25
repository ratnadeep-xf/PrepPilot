/**
 * Throwaway manual checks for updateDifficulty.
 * Run: npx --yes tsx scripts/test-difficulty.ts
 * Delete or ignore before final submission if desired — not required by the app.
 */
import { updateDifficulty } from "../lib/difficulty";

const cases: { current: number; score: number; expected: number; label: string }[] =
  [
    { current: 5, score: 10, expected: 5, label: "score=10 at difficulty 5 stays 5" },
    { current: 1, score: 0, expected: 1, label: "score=0 at difficulty 1 stays 1" },
    { current: 3, score: 8, expected: 4, label: "score=8 at difficulty 3 → 4" },
    { current: 3, score: 3, expected: 2, label: "score=3 at difficulty 3 → 2" },
    { current: 3, score: 5, expected: 3, label: "score=5 at difficulty 3 → 3" },
    { current: 3, score: 6, expected: 3, label: "score=6 at difficulty 3 → 3" },
  ];

let failed = 0;

for (const c of cases) {
  const actual = updateDifficulty(c.current, c.score);
  const ok = actual === c.expected;
  console.log(
    `${ok ? "PASS" : "FAIL"} — ${c.label} (got ${actual}, expected ${c.expected})`
  );
  if (!ok) failed += 1;
}

if (failed > 0) {
  console.error(`\n${failed} test(s) failed.`);
  process.exit(1);
}

console.log(`\nAll ${cases.length} difficulty tests passed.`);
