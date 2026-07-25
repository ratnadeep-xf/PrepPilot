/**
 * Shared mastery % formula used by ProgressRing (client) and session completion
 * (server snapshot). Keep this as the single source of truth.
 *
 * - Look at the last up to 5 scores (or all scores if fewer than 5).
 * - masteryPct = round(averageScore * 10)
 *   e.g. scores [6, 8, 7] → avg 7 → 70%
 * Scores are 0–10, so the result is always 0–100.
 */
export const MASTERY_WINDOW = 5;

export function computeMasteryPct(scoreHistory: number[]): number {
  if (scoreHistory.length === 0) return 0;

  const recent = scoreHistory.slice(-MASTERY_WINDOW);
  const sum = recent.reduce((acc, score) => acc + score, 0);
  const average = sum / recent.length;
  return Math.round(average * 10);
}
