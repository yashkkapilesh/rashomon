// BYOK model providers over raw HTTPS. A provider is used only when its key is set.
// Keys are read from the environment, never logged, never written to disk.

/**
 * @typedef {(url: string, init: {method: string, headers: Record<string,string>, body: string, signal?: AbortSignal}) => Promise<{ok: boolean, status: number, json: () => Promise<any>, text: () => Promise<string>}>} Transport
 * @typedef {object} Agent
 * @property {string} provider
 * @property {string} model
 * @property {string} family   human label for the model family
 */

/** Functional defaults; override with RASHOMON_<PROVIDER>_MODEL. */
export const DEFAULT_MODELS = {
  anthropic: 'claude-sonnet-5-5',
  openai: 'gpt-5',
  gemini: 'gemini-2.5-pro',
  openrouter: 'deepseek/deepseek-chat,qwen/qwen3-coder,mistralai/mistral-large',
};

export const PROVIDERS = /** @type {const} */ (['anthropic', 'openai', 'gemini', 'openrouter']);

/** @param {string} model */
function familyOf(model) {
  const m = model.toLowerCase();
  for (const f of ['claude', 'gpt', 'gemini', 'deepseek', 'qwen', 'mistral', 'llama', 'grok', 'kimi', 'glm']) if (m.includes(f)) return f;
  return m.split('/')[0];
}

/**
 * Which agents can run, given the environment.
 * @param {Record<string, string|undefined>} env
 * @returns {Agent[]}
 */
export function detectAgents(env) {
  /** @type {Agent[]} */ const out = [];
  const model = (/** @type {string} */ p) => env[`RASHOMON_${p.toUpperCase()}_MODEL`] || /** @type {Record<string,string>} */ (DEFAULT_MODELS)[p];
  if (env.ANTHROPIC_API_KEY) out.push({ provider: 'anthropic', model: model('anthropic'), family: familyOf(model('anthropic')) });
  if (env.OPENAI_API_KEY) out.push({ provider: 'openai', model: model('openai'), family: familyOf(model('openai')) });
  if (env.GEMINI_API_KEY || env.GOOGLE_API_KEY) out.push({ provider: 'gemini', model: model('gemini'), family: familyOf(model('gemini')) });
  if (env.OPENROUTER_API_KEY) for (const m of model('openrouter').split(',').map((s) => s.trim()).filter(Boolean)) out.push({ provider: 'openrouter', model: m, family: familyOf(m) });
  return out;
}

/**
 * Spread N build slots across the available agents, round-robin, so families stay mixed.
 * @param {Agent[]} agents
 * @param {number} n
 */
export function assignSlots(agents, n) {
  if (!agents.length) return [];
  return Array.from({ length: n }, (_, i) => ({ ...agents[i % agents.length], slot: Math.floor(i / agents.length) }));
}

/**
 * @param {string} url
 */
function requireHttps(url) {
  const u = new URL(url);
  if (u.protocol !== 'https:') throw new Error(`refusing non-HTTPS endpoint ${u.origin}`);
  return url;
}

/**
 * Build the HTTP request for one completion. Pure, so it can be tested without a network.
 * @param {Agent} agent
 * @param {string} prompt
 * @param {{maxTokens: number, env: Record<string,string|undefined>}} o
 * @returns {{url: string, headers: Record<string,string>, body: any}}
 */
export function requestFor(agent, prompt, o) {
  const { env, maxTokens } = o;
  switch (agent.provider) {
    case 'anthropic':
      return {
        url: 'https://api.anthropic.com/v1/messages',
        headers: { 'content-type': 'application/json', 'x-api-key': String(env.ANTHROPIC_API_KEY), 'anthropic-version': '2023-06-01' },
        body: { model: agent.model, max_tokens: maxTokens, messages: [{ role: 'user', content: prompt }] },
      };
    case 'openai':
      return {
        url: requireHttps(`${(env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '')}/chat/completions`),
        headers: { 'content-type': 'application/json', authorization: `Bearer ${env.OPENAI_API_KEY}` },
        body: { model: agent.model, max_completion_tokens: maxTokens, messages: [{ role: 'user', content: prompt }] },
      };
    case 'gemini':
      return {
        url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(agent.model)}:generateContent`,
        headers: { 'content-type': 'application/json', 'x-goog-api-key': String(env.GEMINI_API_KEY || env.GOOGLE_API_KEY) },
        body: { contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: maxTokens } },
      };
    case 'openrouter':
      return {
        url: 'https://openrouter.ai/api/v1/chat/completions',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${env.OPENROUTER_API_KEY}`, 'x-title': 'rashomon' },
        body: { model: agent.model, max_tokens: maxTokens, messages: [{ role: 'user', content: prompt }] },
      };
    default:
      throw new Error(`unknown provider ${agent.provider}`);
  }
}

/**
 * Pull the text out of a provider response body.
 * @param {string} provider
 * @param {any} data
 * @returns {{text: string, tokens: number}}
 */
export function parseResponse(provider, data) {
  if (provider === 'anthropic') {
    const text = (data?.content || []).filter((/** @type {any} */ c) => c.type === 'text').map((/** @type {any} */ c) => c.text).join('');
    return { text, tokens: Number(data?.usage?.output_tokens) || 0 };
  }
  if (provider === 'gemini') {
    const text = (data?.candidates?.[0]?.content?.parts || []).map((/** @type {any} */ p) => p.text || '').join('');
    return { text, tokens: Number(data?.usageMetadata?.candidatesTokenCount) || 0 };
  }
  const text = data?.choices?.[0]?.message?.content || '';
  return { text: String(text), tokens: Number(data?.usage?.completion_tokens) || 0 };
}

/** @type {Transport} */
export const fetchTransport = (url, init) => /** @type {any} */ (fetch(url, init));

/**
 * One completion. Errors never include the key.
 * @param {Agent} agent
 * @param {string} prompt
 * @param {{maxTokens: number, env: Record<string,string|undefined>, transport?: Transport, timeoutMs?: number}} o
 */
export async function complete(agent, prompt, o) {
  const req = requestFor(agent, prompt, o);
  const transport = o.transport ?? fetchTransport;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), o.timeoutMs ?? 300000);
  try {
    const res = await transport(req.url, { method: 'POST', headers: req.headers, body: JSON.stringify(req.body), signal: ctrl.signal });
    if (!res.ok) {
      const body = (await res.text().catch(() => '')).slice(0, 300).replace(/(sk|key|AIza)[-_A-Za-z0-9]{8,}/g, '[redacted]');
      throw new Error(`${agent.provider} returned HTTP ${res.status}: ${body}`);
    }
    return parseResponse(agent.provider, await res.json());
  } finally {
    clearTimeout(timer);
  }
}
