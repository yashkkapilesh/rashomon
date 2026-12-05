// Shared fixtures for tests.
/** @param {string} key @param {string} value @param {object} [x] */
export const a = (key, value, x = {}) => ({ key, question: `Q ${key}?`, choice: value, value, prdLine: 3, prdQuote: 'Users choose an amount.', category: 'validation', severity: 'high', ...x });
/** @param {string} id @param {any[]} assumptions @param {object} [probes] */
export const b = (id, assumptions, probes) => ({ id, assumptions, probes, ok: true });
