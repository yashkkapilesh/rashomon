#!/usr/bin/env node
// Regenerate the committed example outputs from the bundled runs (no network, no keys).
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { reportRun } from '../src/node/run.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const png = process.argv.includes('--png');
for (const name of ['loan-v1', 'loan-v2']) {
  const r = await reportRun(join(root, 'examples', 'runs', name), { includeSpec: true, probe: process.argv.includes('--reprobe') ? 'force' : 'off', png });
  console.log(`${name}: Spec Entropy ${r.report.entropy.score}/100 (${r.report.entropy.label})`);
}
