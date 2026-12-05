// Deterministic normalisation of assumption keys and chosen values.

const STOP = new Set(['the', 'a', 'an', 'of', 'for', 'to', 'is', 'are', 'on', 'in', 'and', 'or', 'what', 'which', 'how', 'when', 'should', 'be', 'do', 'does', 'we', 'it', 'if', 'by', 'with', 'per']);

/** Synonyms folded onto one token so that differently worded keys meet. */
export const KEY_SYNONYMS = {
  amt: 'amount', sum: 'amount', max: 'maximum', maximum: 'maximum', upper: 'maximum', ceiling: 'maximum', cap: 'maximum', limit: 'maximum',
  min: 'minimum', minimum: 'minimum', lower: 'minimum', floor: 'minimum',
  err: 'error', errors: 'error', invalid: 'error', msg: 'message', messages: 'message', copy: 'message', text: 'message',
  validation: 'validate', validates: 'validate', validated: 'validate', validating: 'validate', check: 'validate',
  dob: 'birthdate', birthday: 'birthdate', birth: 'birthdate', date_of_birth: 'birthdate',
  ssn: 'taxid', sin: 'taxid', tin: 'taxid', income: 'income', salary: 'income', earnings: 'income',
  term: 'term', duration: 'term', tenure: 'term', months: 'month', apr: 'rate', interest: 'rate',
  submit: 'submit', submission: 'submit', submitted: 'submit', send: 'submit',
  empty: 'empty', blank: 'empty', none: 'empty', zero: 'empty',
  required: 'required', mandatory: 'required', optional: 'required',
  steps: 'step', stepper: 'step', wizard: 'step', page: 'step', pages: 'step', multistep: 'step',
  decline: 'reject', declined: 'reject', rejection: 'reject', rejected: 'reject', denied: 'reject', deny: 'reject',
  approve: 'approval', approved: 'approval', accept: 'approval', accepted: 'approval',
  save: 'persist', saved: 'persist', draft: 'persist', autosave: 'persist', storage: 'persist', localstorage: 'persist',
  choice: 'option', choices: 'option', options: 'option', shown: 'show', showing: 'show', displayed: 'show', visible: 'show',
  colour: 'color', colours: 'color', colors: 'color', palette: 'color', fonts: 'font', typeface: 'font', typography: 'font',
};

/**
 * Split a key or phrase into lowercase tokens (camelCase aware).
 * @param {unknown} s
 */
export function tokens(s) {
  return String(s ?? '')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

/** @param {string} t */
function stem(t) {
  if (/^\d+$/.test(t)) return t;
  if (t.length > 4 && t.endsWith('ies')) return `${t.slice(0, -3)}y`;
  if (t.length > 3 && t.endsWith('s') && !t.endsWith('ss') && !t.endsWith('us')) return t.slice(0, -1);
  return t;
}

/**
 * Canonical token set for an assumption key.
 * @param {unknown} key
 * @returns {string[]}
 */
export function keyTokens(key) {
  /** @type {Record<string,string>} */ const syn = KEY_SYNONYMS;
  const out = new Set();
  for (const raw of tokens(key)) {
    if (STOP.has(raw)) continue;
    const t = syn[raw] ?? syn[stem(raw)] ?? stem(raw);
    if (t && !STOP.has(t)) out.add(t);
  }
  // Namespace words ("loan.", "pricing.", ".table") say where a decision lives, not what it is.
  const core = [...out].filter((t) => !NAMESPACE.has(t));
  return (core.length ? core : [...out]).sort();
}

/** Tokens that only group a key, dropped unless nothing else is left. */
export const NAMESPACE = new Set(['loan', 'app', 'application', 'cost', 'pricing', 'price', 'form', 'ui', 'ux', 'flow', 'table', 'config', 'setting', 'value', 'rule', 'policy', 'behavior', 'behaviour', 'logic', 'field', 'input', 'screen', 'general', 'product', 'feature']);

/**
 * Canonical key string: sorted canonical tokens joined by dots.
 * @param {unknown} key
 */
export function normKey(key) {
  return keyTokens(key).join('.') || 'unnamed';
}

/**
 * Jaccard similarity of two token arrays.
 * @param {string[]} a
 * @param {string[]} b
 */
export function jaccard(a, b) {
  if (!a.length && !b.length) return 1;
  const A = new Set(a);
  let inter = 0;
  for (const t of new Set(b)) if (A.has(t)) inter++;
  return inter / (A.size + new Set(b).size - inter);
}

const YES = new Set(['yes', 'y', 'true', 'on', 'enabled', 'enable', 'shown', 'show', 'allowed', 'allow']);
const NO = new Set(['no', 'n', 'false', 'off', 'disabled', 'disable', 'hidden', 'hide', 'not allowed', 'disallowed', 'none']);

/**
 * Canonical form of a chosen value, so "$50,000" and "50000" match.
 * @param {unknown} v
 */
export function normValue(v) {
  if (v === true) return 'yes';
  if (v === false) return 'no';
  if (typeof v === 'number') return String(v);
  let s = String(v ?? '').trim().toLowerCase();
  s = s.replace(/[“”"'`]/g, '').replace(/\s+/g, ' ');
  s = s.replace(/(\d),(?=\d{3}\b)/g, '$1');
  s = s.replace(/[$€£¥₹]\s?(?=\d)/g, '');
  s = s.replace(/(\d+(?:\.\d+)?)\s?k\b/g, (_, n) => String(Math.round(Number(n) * 1000)));
  s = s.replace(/(\d+)\.0+\b/g, '$1');
  s = s.replace(/[.!;:,]+$/g, '').trim();
  if (YES.has(s)) return 'yes';
  if (NO.has(s)) return 'no';
  return s || 'unspecified';
}

/** Categories that never count towards Spec Entropy. */
export const COSMETIC_CATEGORIES = new Set(['cosmetic', 'style', 'styling', 'visual', 'stack', 'tech', 'framework', 'default', 'defaults']);
const COSMETIC_TOKENS = new Set(['color', 'font', 'theme', 'css', 'framework', 'library', 'stack', 'icon', 'animation', 'shadow', 'radius', 'spacing', 'darkmode', 'branding', 'logo', 'style']);

/**
 * Is this decision cosmetic (left to defaults)? An explicit non-cosmetic
 * category wins; without one, a styling word in the key marks it cosmetic.
 * @param {string} category
 * @param {string[]} keyToks
 */
export function isCosmetic(category, keyToks) {
  const c = String(category || '').toLowerCase();
  if (COSMETIC_CATEGORIES.has(c)) return true;
  if (c) return false;
  return keyToks.some((t) => COSMETIC_TOKENS.has(t));
}
