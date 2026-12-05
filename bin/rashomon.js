#!/usr/bin/env node
import { main } from '../src/node/cli.js';

main(process.argv.slice(2)).then((code) => {
  process.exitCode = code;
});
