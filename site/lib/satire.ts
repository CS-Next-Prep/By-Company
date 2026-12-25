/**
 * Deadpan, ink-on-paper satirical microcopy for ByCompany.
 *
 * Strictly generic humor about interview prep — never contains LeetCode
 * problem statements, constraints, or problem-specific hints (AGENTS.md §3.1).
 */

export const SURPRISE_OPENERS: readonly string[] = [
  'You clicked expecting a clue or a gentle warm-up. Nope. Here is a question.',
  'Surprise! It is still LeetCode.',
  'Plot twist: there is no plot twist. Solve it.',
  'Hope you cleared the next 45 minutes and your optimism.',
  'The randomizer chose this personally. Do not ask how.',
  'You thought this button was a feature. It is a dare.',
  'No confetti. No pep talk. Just the problem you probably hoped to skip.',
  'Congratulations, you won an interview question. There are no refunds.',
];

const DIFFICULTY_QUIPS: Record<string, readonly string[]> = {
  Easy: [
    'Do not celebrate until the hidden test case stops laughing.',
    'Tagged Easy by someone who has never interviewed at 9 AM.',
    'A brief illusion of competence before the next Medium.',
    'Should take five minutes. Will somehow expose a gap from 2021.',
    'Easy. Famous last words.',
  ],
  Medium: [
    'Allegedly solvable in 25 minutes. Allegedly.',
    'Wait until you see the constraint that ruins your first idea.',
    'Just challenging enough to make you question your degree.',
    'If your solution feels too clean, read the problem again.',
    'Interviewers call this a warm-up. Therapists call it a pattern.',
  ],
  Hard: [
    'Take a breath. Pour water. Accept that dinner is delayed.',
    'You asked for a career in tech. This is the invoice.',
    'Optimal time complexity: O(one bruised ego).',
    'If you solve this cold, please leave some jobs for the rest of us.',
    'Not impossible. Just emotionally expensive.',
  ],
  Unknown: [
    'Difficulty unknown. Even the dataset declined to commit.',
    'No difficulty label. Approach with cautious pessimism.',
  ],
};

/** Pick a Surprise Me opener inside a click handler (never during render). */
export function pickSurpriseOpener(): string {
  return SURPRISE_OPENERS[Math.floor(Math.random() * SURPRISE_OPENERS.length)];
}

/** Deterministic per-question quip so SSR and re-renders never flicker. */
export function getDifficultyQuip(
  difficulty: string,
  questionId: number | null,
  frequency?: number,
  maxFreq?: number,
): string {
  if (typeof frequency === 'number' && maxFreq && frequency >= 99 && frequency >= maxFreq * 0.99) {
    return '100% frequency. You cannot run from this one.';
  }
  const pool = DIFFICULTY_QUIPS[difficulty] ?? DIFFICULTY_QUIPS.Unknown;
  const seed = Math.abs(questionId ?? difficulty.length);
  return pool[seed % pool.length];
}

/** Dry footnote for how widely a problem is asked. */
export function getCompanyCountLabel(count: number): string {
  if (count === 1) return 'Asked by 1 company — somebody really had a favorite';
  if (count >= 40) return `Asked by ${count} companies — practically rent at this point`;
  return `Asked by ${count} companies`;
}
