/**
 * Adaptive difficulty engine (pure function — no LLM, no DB, no side effects).
 *
 * Plain-English rule (demo / pitch material):
 * After each answer, look only at the score (0–10):
 *   - Score 7 or higher → the learner is doing well → bump difficulty up by 1
 *   - Score 4 or lower  → the learner is struggling → drop difficulty by 1
 *   - Score 5 or 6      → keep difficulty the same
 * Difficulty never goes above 5 or below 1.
 *
 * This transparency is intentional: judges can see exactly why the next
 * question got harder or easier — it is not a black-box model decision.
 */
export function updateDifficulty(
  currentDifficulty: number,
  lastScore: number
): number {
  if (lastScore >= 7) {
    return Math.min(5, currentDifficulty + 1);
  }

  if (lastScore <= 4) {
    return Math.max(1, currentDifficulty - 1);
  }

  return currentDifficulty;
}
