// Probe definitions shared by the Playwright runner and the clustering step.

/**
 * @typedef {object} ProbeDef
 * @property {string} name
 * @property {string} question
 * @property {'high'|'medium'|'low'} severity
 * @property {string} category
 */

/** @type {ProbeDef[]} */
export const PROBES = [
  { name: 'first-screen', question: 'What does a new user see first?', severity: 'medium', category: 'flow' },
  { name: 'empty-submit', question: 'What happens when the user submits with nothing filled in?', severity: 'high', category: 'empty' },
  { name: 'invalid-input', question: 'What happens with invalid input (letters in a number field, a negative amount)?', severity: 'high', category: 'validation' },
  { name: 'valid-submit', question: 'What does the user see after a complete, plausible submission?', severity: 'high', category: 'flow' },
];

export const PROBE_NAMES = PROBES.map((p) => p.name);

/** Readable labels for probe outcomes. */
export const OUTCOME_LABELS = {
  'single-form': 'Every field on one screen',
  'short-step': 'A short first step',
  'intro-screen': 'An intro screen, no fields yet',
  'inline-errors': 'Blocked, with inline field errors',
  'summary-error': 'Blocked, with one summary message',
  'alert-dialog': 'Blocked with a browser alert',
  'native-validation': 'Blocked by the browser\'s built-in field check',
  'disabled-submit': 'Submit is disabled until valid',
  'accepted': 'Accepted without complaint',
  'no-submit': 'No submit control found',
  'decision-approved': 'An instant approval',
  'decision-declined': 'An instant decline',
  'decision-pending': 'Application received, decision later',
  'next-step': 'Moves on to another step',
  'no-change': 'Nothing visible happens',
  'script-error': 'The page throws a script error',
};

/**
 * Classify the visible text after a submit into a decision outcome.
 * @param {string} text
 */
export function classifyResult(text) {
  const t = String(text || '').toLowerCase();
  if (/\b(approved|congratulations|pre-?approved|you('|’)re approved)\b/.test(t)) return 'decision-approved';
  if (/\b(declined|denied|unable to approve|not approved|cannot offer|can('|’)t offer)\b/.test(t)) return 'decision-declined';
  if (/\b(received|under review|we('|’)ll (be in touch|email|let you know)|submitted|reference number|thank you)\b/.test(t)) return 'decision-pending';
  return 'no-change';
}

/**
 * Bucket the first screen by how many fields are visible.
 * @param {number} visibleInputs
 */
export function classifyFirstScreen(visibleInputs) {
  if (visibleInputs >= 6) return 'single-form';
  if (visibleInputs >= 1) return 'short-step';
  return 'intro-screen';
}
