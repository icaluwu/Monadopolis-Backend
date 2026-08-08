import { CONFIG } from '../config';

/**
 * Calculates quiz score delta per citizen answer.
 * Benar: +10 poin
 * Salah: -10 poin
 */
export function calculateIndividualQuizDelta(isCorrect: boolean): number {
  return isCorrect ? 10 : -10;
}

/**
 * Calculates God Event voting score delta per citizen.
 * Voting mayoritas benar/positif: +10 poin
 * Voting mayoritas salah/negatif: -10 poin
 */
export function calculateGodVoteDelta(isPositiveConsequence: boolean): number {
  return isPositiveConsequence ? 10 : -10;
}

/**
 * Clamps prosperity/score strictly between 0 and 100.
 */
export function clampProsperity(currentVal: number, delta: number): number {
  const nextVal = currentVal + delta;
  return Math.min(CONFIG.VICTORY_PROSPERITY, Math.max(0, nextVal));
}
