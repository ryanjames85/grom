#!/usr/bin/env node
/**
 * run-integration-tests.mjs
 *
 * Runs every src/test/integration/*.itest.ts file as its own mocha process, one after another.
 *
 * Why: the files each install their own 'vscode' stand-in. In one shared process, a source module
 * (e.g. mcp.ts) stays bound to whichever stand-in loaded it first, so later files silently get
 * another file's settings. That made the whole MCP suite skip while the run still exited 0.
 * See run-tests.mjs, which does the same for the unit tests.
 *
 * Files run one at a time so only one of them uses the local model server at once. Output is
 * shown live, so skip reasons stay visible.
 *
 * Usage: node scripts/run-integration-tests.mjs  (this is what `npm run test:integration` runs)
 * Exits non-zero if any file fails.
 */

import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const testDir = join(process.cwd(), 'src', 'test', 'integration');
const files = readdirSync(testDir)
  .filter(f => f.endsWith('.itest.ts'))
  .sort()
  .map(f => join('src', 'test', 'integration', f));

const failedFiles = [];

for (const file of files) {
  console.log(`\n--- ${file} ---`);
  // One command string: shell:true with an args array is deprecated. Every piece is a fixed
  // literal or a filename from our own readdirSync call.
  const result = spawnSync(
    `npx mocha -r ts-node/register -r chai "${file}" --timeout 180000`,
    { stdio: 'inherit', shell: true }
  );
  if (result.status !== 0) failedFiles.push(file);
}

if (failedFiles.length > 0) {
  console.log(`\nFailed files:\n${failedFiles.map(f => `  - ${f}`).join('\n')}`);
  process.exit(1);
}
console.log(`\nAll ${files.length} integration files finished without failures (check "pending" counts for skips).`);
