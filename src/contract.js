// The strict output contract every build must meet: index.html + assumptions.json.
import { MAX_ASSUMPTIONS, MAX_BUILD_BYTES, clip } from './util.js';

export const CATEGORIES = ['behavior', 'validation', 'data', 'flow', 'copy', 'error', 'empty', 'access', 'security', 'cosmetic', 'stack'];
export const SEVERITIES = ['high', 'medium', 'low'];
export const SEVERITY_WEIGHT = { high: 3, medium: 2, low: 1 };

/**
 * @typedef {object} Assumption
 * @property {string} key       short dotted id, e.g. "loan.amount.max"
 * @property {string} question  the decision the spec left open
 * @property {string} choice    what this build did, in words
 * @property {string} value     canonical short value used for matching
 * @property {number|null} prdLine  1-based PRD line that triggered it
 * @property {string} prdQuote  the PRD sentence (may be empty)
 * @property {string} category
 * @property {'high'|'medium'|'low'} severity
 */

/**
 * @typedef {object} ContractResult
 * @property {boolean} ok
 * @property {string[]} errors
 * @property {string[]} warnings
 * @property {Assumption[]} assumptions
 * @property {string} agent
 */

/** @param {unknown} v @param {number} n */
const str = (v, n) => (typeof v === 'string' ? clip(v, n) : typeof v === 'number' || typeof v === 'boolean' ? String(v) : '');

/**
 * Validate a parsed assumptions.json document.
 * @param {unknown} doc
 * @param {{prdLines?: number}} [o]
 * @returns {ContractResult}
 */
export function validateAssumptions(doc, o = {}) {
  /** @type {string[]} */ const errors = [];
  /** @type {string[]} */ const warnings = [];
  /** @type {Assumption[]} */ const out = [];
  /** @type {any} */ let d = doc;
  if (Array.isArray(d)) d = { assumptions: d };
  if (!d || typeof d !== 'object') return { ok: false, errors: ['assumptions.json must be a JSON object with an "assumptions" array'], warnings, assumptions: [], agent: '' };
  if (!Array.isArray(d.assumptions)) return { ok: false, errors: ['"assumptions" must be an array'], warnings, assumptions: [], agent: str(d.agent, 80) };
  if (d.assumptions.length > MAX_ASSUMPTIONS) warnings.push(`only the first ${MAX_ASSUMPTIONS} of ${d.assumptions.length} assumptions are read`);
  const seen = new Set();
  d.assumptions.slice(0, MAX_ASSUMPTIONS).forEach((/** @type {any} */ a, /** @type {number} */ i) => {
    const at = `assumptions[${i}]`;
    if (!a || typeof a !== 'object') return errors.push(`${at} is not an object`);
    const key = str(a.key, 120);
    const choice = str(a.choice ?? a.decision ?? a.answer, 300);
    if (!key) return errors.push(`${at}.key is required`);
    if (!choice && a.value === undefined) return errors.push(`${at} (${key}) needs "choice" or "value"`);
    if (seen.has(key)) warnings.push(`${at}: duplicate key "${key}" (first one kept)`);
    if (seen.has(key)) return;
    seen.add(key);
    let line = a.prd_line ?? a.prdLine ?? a.line ?? null;
    if (line !== null && line !== undefined) {
      line = Number(line);
      if (!Number.isInteger(line) || line < 1) {
        warnings.push(`${at} (${key}): prd_line must be a positive integer`);
        line = null;
      } else if (o.prdLines && line > o.prdLines) {
        warnings.push(`${at} (${key}): prd_line ${line} is past the end of the PRD (${o.prdLines} lines)`);
        line = null;
      }
    } else {
      if (!['cosmetic', 'stack'].includes(String(a.category || '').toLowerCase())) warnings.push(`${at} (${key}): no prd_line, so the fork cannot point at a PRD sentence`);
      line = null;
    }
    let category = str(a.category, 30).toLowerCase();
    if (category && !CATEGORIES.includes(category)) {
      warnings.push(`${at} (${key}): unknown category "${category}", treated as behavior`);
      category = 'behavior';
    }
    let severity = str(a.severity, 10).toLowerCase();
    if (!SEVERITIES.includes(severity)) {
      if (severity) warnings.push(`${at} (${key}): unknown severity "${severity}", treated as medium`);
      severity = 'medium';
    }
    out.push({
      key,
      question: str(a.question, 240) || key,
      choice: choice || str(a.value, 300),
      value: a.value === undefined || a.value === null ? choice : str(a.value, 120),
      prdLine: line,
      prdQuote: str(a.prd_quote ?? a.prdQuote ?? a.quote, 300),
      category,
      severity: /** @type {'high'|'medium'|'low'} */ (severity),
    });
  });
  return { ok: errors.length === 0, errors, warnings, assumptions: out, agent: str(d.agent, 80) };
}

/**
 * Parse and validate assumptions.json text.
 * @param {string} text
 * @param {{prdLines?: number}} [o]
 * @returns {ContractResult}
 */
export function parseAssumptions(text, o = {}) {
  let doc;
  try {
    doc = JSON.parse(String(text).replace(/^﻿/, ''));
  } catch (e) {
    return { ok: false, errors: [`assumptions.json is not valid JSON: ${/** @type {Error} */ (e).message}`], warnings: [], assumptions: [], agent: '' };
  }
  return validateAssumptions(doc, o);
}

/**
 * Check a build's index.html against the contract.
 * @param {string} html
 * @returns {{ok: boolean, errors: string[], warnings: string[]}}
 */
export function validateHtml(html) {
  /** @type {string[]} */ const errors = [];
  /** @type {string[]} */ const warnings = [];
  const s = String(html ?? '');
  if (!s.trim()) errors.push('index.html is empty');
  if (s.length > MAX_BUILD_BYTES) errors.push(`index.html is larger than ${MAX_BUILD_BYTES} bytes`);
  if (s.trim() && !/<html[\s>]|<!doctype html/i.test(s)) errors.push('index.html has no <html> element or doctype');
  const ext = s.match(/<(?:script|link|img|iframe)\b[^>]*\b(?:src|href)\s*=\s*["']?(?:https?:)?\/\//gi);
  if (ext) warnings.push(`${ext.length} external resource reference(s): blocked in the offline sandbox`);
  if (/\bfetch\(|XMLHttpRequest|WebSocket\(/.test(s)) warnings.push('build makes network calls: blocked in the offline sandbox');
  return { ok: errors.length === 0, errors, warnings };
}

/**
 * Pull the index.html and assumptions.json out of a model reply.
 * Expects one ```html fenced block and one ```json fenced block.
 * @param {string} reply
 * @returns {{html: string, json: string}|null}
 */
export function extractBuild(reply) {
  const s = String(reply ?? '');
  const html = s.match(/```html[^\n]*\n([\s\S]*?)\n```/i);
  const json = s.match(/```json[^\n]*\n([\s\S]*?)\n```/i);
  if (!html || !json) return null;
  return { html: html[1], json: json[1] };
}

/** The contract as given to every agent (also used by the skill). */
export const CONTRACT_TEXT = `Build the product described in the PRD as ONE self-contained file, index.html (inline CSS and JS, no external URLs, no network calls; it will be opened offline). Use made-up data where you need data.

Then list EVERY decision the PRD did not specify that you had to make, in assumptions.json:
{
  "version": 1,
  "assumptions": [
    {
      "key": "loan.amount.maximum",           // short dotted id for the decision
      "question": "What is the largest loan a user can request?",
      "choice": "Capped at $50,000 with an inline error above it",
      "value": "50000",                       // short canonical value (number, yes/no, or 1-3 words)
      "prd_line": 14,                          // 1-based PRD line that triggered the decision
      "prd_quote": "Users enter the amount they want to borrow.",
      "category": "validation",               // behavior|validation|data|flow|copy|error|empty|access|security|cosmetic|stack
      "severity": "high"                       // high = changes what a user can do, medium = changes what they see, low = minor
    }
  ]
}
Cover empty states, error states, invalid input, limits, defaults, ordering, copy, and what happens after submit. Mark pure styling and technology choices as category "cosmetic" or "stack". Do not explain; just build and list.`;
