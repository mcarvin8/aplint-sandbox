import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { relative, sep } from 'node:path';

const expected = [
  'classes/SandboxTest.cls AL108 warning',
  'classes/SandboxTest.cls AL203 info',
  'classes/SandboxTest.cls AL212 error',
  'flows/Sandbox.flow-meta.xml AL705 info',
  'flows/Sandbox.flow-meta.xml AL705 info',
  'lwc/sandbox/sandbox.js SandboxMarker warning',
  'triggers/AccountSandbox.trigger AL205 info',
];

const report = JSON.parse(readFileSync(process.env.REPORT, 'utf8'));
const actual = report.map(({ path, code, severity }) => {
  const file = relative('force-app/main/default', path).split(sep).join('/');
  return `${file} ${code} ${severity}`;
});
assert.deepEqual(actual.sort(), expected);
assert.equal(process.env.FINDINGS, String(expected.length));
assert.equal(process.env.ERRORS, '1');
assert.equal(process.env.WARNINGS, '2');
assert.equal(process.env.INFO, '4');
assert.equal(process.env.EXIT_CODE, '1');
console.log('Verified all seven sandbox findings and Action outputs.');
