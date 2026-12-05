// Screenshots and behaviour probes for each build, in an offline Playwright sandbox.
// The page can load only its own index.html: every other request (network or file) is aborted.
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { existsSync } from 'node:fs';
import { write } from './files.js';
import { classifyResult, classifyFirstScreen } from '../probes.js';

/**
 * In-page helper: describe visible fields and the submit control. Runs in the browser.
 * @returns {{inputs: number, submit: boolean, disabled: boolean, text: string, invalid: number}}
 */
function snapshot() {
  const vis = (/** @type {Element} */ el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
  };
  const fields = [...document.querySelectorAll('input,select,textarea')].filter((el) => /** @type {HTMLInputElement} */ (el).type !== 'hidden' && vis(el));
  const btn = /** @type {HTMLButtonElement|undefined} */ ([...document.querySelectorAll('button,input[type=submit],[role=button]')].find((el) => vis(el) && (/** @type {HTMLInputElement} */ (el).type === 'submit' || /^(submit|apply|apply now|send|continue|next|get started|start|check|check eligibility|see my rate|see offers|finish|review|confirm|get my decision|submit application)\b/i.test((el.textContent || /** @type {HTMLInputElement} */ (el).value || '').trim()))));
  const invalid = document.querySelectorAll('[aria-invalid=true]').length;
  return { inputs: fields.length, submit: !!btn, disabled: !!btn && !!btn.disabled, text: document.body.innerText.slice(0, 20000), invalid };
}

/**
 * In-page helper: click the submit control. Returns false if none.
 */
function clickSubmit() {
  const vis = (/** @type {Element} */ el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
  };
  const btn = /** @type {HTMLElement|undefined} */ ([...document.querySelectorAll('button,input[type=submit],[role=button]')].find((el) => vis(el) && (/** @type {HTMLInputElement} */ (el).type === 'submit' || /^(submit|apply|apply now|send|continue|next|get started|start|check|check eligibility|see my rate|see offers|finish|review|confirm|get my decision|submit application)\b/i.test((el.textContent || /** @type {HTMLInputElement} */ (el).value || '').trim()))));
  if (!btn) return false;
  btn.click();
  return true;
}

/**
 * In-page helper: fill every visible field. mode "valid" uses plausible values, "invalid" bad ones.
 * @param {'valid'|'invalid'} mode
 */
function fill(mode) {
  const vis = (/** @type {Element} */ el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
  };
  const set = (/** @type {HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement} */ el, /** @type {string} */ v) => {
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    const d = Object.getOwnPropertyDescriptor(proto, 'value');
    d?.set?.call(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const hint = (/** @type {Element} */ el) => {
    const id = el.getAttribute('id');
    const lab = id ? document.querySelector(`label[for="${CSS.escape(id)}"]`) : null;
    return `${el.getAttribute('name') || ''} ${id || ''} ${el.getAttribute('placeholder') || ''} ${lab?.textContent || el.closest('label')?.textContent || ''}`.toLowerCase();
  };
  const radios = new Set();
  for (const el of /** @type {NodeListOf<HTMLInputElement>} */ (document.querySelectorAll('input,select,textarea'))) {
    if (!vis(el) || el.type === 'hidden' || el.disabled) continue;
    const h = hint(el);
    if (el instanceof HTMLSelectElement) {
      const opts = [...el.options].filter((o) => o.value !== '');
      if (opts.length) set(el, opts[Math.min(1, opts.length - 1)].value);
      continue;
    }
    if (el.type === 'checkbox') {
      if (mode === 'valid' && !el.checked) el.click();
      continue;
    }
    if (el.type === 'radio') {
      if (mode === 'valid' && !radios.has(el.name)) {
        radios.add(el.name);
        el.click();
      }
      continue;
    }
    let v;
    if (mode === 'invalid') {
      if (el.type === 'email' || /mail/.test(h)) v = 'not-an-email';
      else if (el.type === 'number' || /amount|income|salary|loan|borrow|term|age/.test(h)) v = '-500';
      else if (el.type === 'date' || /birth|dob/.test(h)) v = '2031-01-01';
      else if (el.type === 'tel' || /phone/.test(h)) v = 'abc';
      else v = '';
    } else if (el.type === 'email' || /mail/.test(h)) v = 'alex@example.com';
    else if (el.type === 'date' || /birth|dob/.test(h)) v = '1990-04-12';
    else if (el.type === 'tel' || /phone|mobile/.test(h)) v = '5551234567';
    else if (/income|salary|earn/.test(h)) v = '72000';
    else if (/amount|borrow|loan/.test(h)) v = '15000';
    else if (/term|month/.test(h)) v = '36';
    else if (/zip|postal/.test(h)) v = '94107';
    else if (/ssn|social|tax|sin\b/.test(h)) v = '123-45-6789';
    else if (/employ|company|job/.test(h)) v = 'Northwind Ltd';
    else if (/purpose|reason/.test(h)) v = 'Home improvement';
    else if (el.type === 'number') v = String(el.min && Number(el.min) > 0 ? el.min : 1000);
    else if (/name/.test(h)) v = 'Alex Rivera';
    else v = 'Example';
    set(el, v);
  }
}

/**
 * Probe one build folder. Writes shot.jpg and probes.json into it.
 * @param {any} browser  Playwright browser
 * @param {string} dir   build folder
 * @param {{viewport?: {width: number, height: number}}} [o]
 */
export async function probeBuild(browser, dir, o = {}) {
  const file = join(dir, 'index.html');
  const url = pathToFileURL(file).href;
  const viewport = o.viewport ?? { width: 480, height: 720 };
  const context = await browser.newContext({ viewport, offline: true, javaScriptEnabled: true, serviceWorkers: 'block', acceptDownloads: false });
  await context.route('**/*', (/** @type {any} */ route) => (route.request().url().split('#')[0] === url ? route.continue() : route.abort()));
  const page = await context.newPage();
  let errors = 0;
  let dialogs = 0;
  page.on('pageerror', () => errors++);
  page.on('dialog', (/** @type {any} */ d) => {
    dialogs++;
    d.dismiss().catch(() => {});
  });
  const load = async (pastIntro = true) => {
    await page.goto(url, { waitUntil: 'load', timeout: 10000 });
    await page.waitForTimeout(150);
    if (!pastIntro) return;
    // An intro screen with no fields: press its start button so probes reach the form.
    const s = await page.evaluate(snapshot);
    if (s.inputs === 0 && s.submit && !s.disabled) {
      await page.evaluate(clickSubmit);
      await page.waitForTimeout(150);
    }
  };
  /** @param {{inputs: number, submit: boolean, disabled: boolean, text: string, invalid: number}} before */
  const afterSubmit = async (before) => {
    const d0 = dialogs;
    const native = await page.evaluate(() => [...document.forms].some((f) => !f.noValidate && !f.checkValidity()));
    if (!before.submit) return 'no-submit';
    if (before.disabled) return 'disabled-submit';
    await page.evaluate(clickSubmit);
    await page.waitForTimeout(250);
    const after = await page.evaluate(snapshot);
    if (dialogs > d0) return 'alert-dialog';
    const added = after.text.split('\n').filter((l) => l.trim() && !before.text.includes(l.trim()));
    const errLines = added.filter((l) => /required|invalid|please|must|error|enter|can.?t be|cannot|too (low|high|small|large)|at least|between|minimum|maximum/i.test(l));
    const decided = classifyResult(added.join('\n'));
    if (decided !== 'no-change' && after.invalid === 0 && (errLines.length === 0 || after.inputs === 0)) return decided;
    if (after.invalid >= 2 || errLines.length >= 2) return 'inline-errors';
    if (errLines.length === 1 || after.invalid === 1) return 'summary-error';
    if (native && added.length === 0) return 'native-validation';
    if (decided !== 'no-change') return decided;
    if (after.inputs !== before.inputs || added.length > 3) return 'next-step';
    return 'no-change';
  };

  /** @type {Record<string,string>} */ const outcomes = {};
  try {
    await load(false);
    await page.screenshot({ path: join(dir, 'shot.jpg'), type: 'jpeg', quality: 72 });
    const first = await page.evaluate(snapshot);
    outcomes['first-screen'] = classifyFirstScreen(first.inputs);

    await load();
    outcomes['empty-submit'] = await afterSubmit(await page.evaluate(snapshot));

    await load();
    await page.evaluate(fill, 'invalid');
    outcomes['invalid-input'] = await afterSubmit(await page.evaluate(snapshot));

    await load();
    let result = 'no-change';
    for (let step = 0; step < 6; step++) {
      await page.evaluate(fill, 'valid');
      const r = await afterSubmit(await page.evaluate(snapshot));
      result = r;
      if (r !== 'next-step') break;
    }
    outcomes['valid-submit'] = result;
    if (errors > 0 && result === 'no-change') outcomes['valid-submit'] = 'script-error';
  } catch (e) {
    outcomes['first-screen'] = outcomes['first-screen'] || 'script-error';
  } finally {
    await context.close();
  }
  write(join(dir, 'probes.json'), `${JSON.stringify({ viewport, pageErrors: errors, dialogs, outcomes }, null, 2)}\n`);
  return { outcomes, errors, dialogs };
}

/**
 * Probe every build that has an index.html.
 * @param {any} pw  loaded Playwright module
 * @param {string[]} dirs
 */
export async function probeAll(pw, dirs) {
  const browser = await pw.chromium.launch();
  try {
    const out = [];
    for (const d of dirs) if (existsSync(join(d, 'index.html'))) out.push(await probeBuild(browser, d));
    return out;
  } finally {
    await browser.close();
  }
}

/**
 * Render an SVG card to PNG at its native size.
 * @param {any} pw
 * @param {string} svg
 * @param {string} out
 * @param {{width?: number, height?: number, scale?: number}} [o]
 */
export async function svgToPng(pw, svg, out, o = {}) {
  const browser = await pw.chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: o.width ?? 1200, height: o.height ?? 630 }, deviceScaleFactor: o.scale ?? 1 });
    await page.route('**/*', (/** @type {any} */ r) => r.abort());
    await page.setContent(`<!doctype html><html><body style="margin:0">${svg}</body></html>`);
    await page.waitForTimeout(200);
    await page.screenshot({ path: out, clip: { x: 0, y: 0, width: o.width ?? 1200, height: o.height ?? 630 } });
  } finally {
    await browser.close();
  }
}
