import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const binary = process.argv[2] ? resolve(process.argv[2]) : 'aplint';
const root = mkdtempSync(join(tmpdir(), 'aplint-graph-'));
function scan(...args) {
  return JSON.parse(execFileSync(binary, ['check', '.', '--isolated', '--exit-zero', '--format', 'json', ...args],
    { cwd: root, encoding: 'utf8' }));
}

try {
  cpSync('fixtures/graph', root, { recursive: true });
  assert.ok(!scan().some(hit => hit.code.startsWith('GE')));
  const graph = () => scan('--select', 'graph', '--cache');
  const hits = graph();
  assert.deepEqual(hits.map(hit => hit.code + ':' + hit.line).sort(),
    ['GE001:1', 'GE002:23', 'GE002:26', 'GE002:4', 'GE003:13']);
  assert.ok(hits.some(hit => hit.message.includes('entry.withworker:23 -> worker.persist:2 -> DML')));
  assert.deepEqual(graph(), hits);
  const worker = join(root, 'Worker.cls');
  writeFileSync(worker, readFileSync(worker, 'utf8').replaceAll('update row;', '').replace('Schema.getGlobalDescribe();', ''));
  assert.deepEqual(graph().map(hit => hit.code).sort(), ['GE001', 'GE002']);
  console.log('Verified graph selection, call paths and cached helper edits.');
} finally {
  rmSync(root, { recursive: true, force: true });
}
