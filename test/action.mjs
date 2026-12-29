import assert from 'node:assert/strict';
import { appendFileSync, readFileSync } from 'node:fs';
import { relative, sep } from 'node:path';

const expected = [
  'classes/SandboxTest.cls AL108 warning',
  'classes/SandboxTest.cls AL203 info',
  'classes/SandboxTest.cls AL212 error',
  'flows/Sandbox.flow-meta.xml AL705 info',
  'flows/Sandbox.flow-meta.xml AL705 info',
  'lwc/sandbox/sandbox.js LP031 warning',
  'lwc/sandbox/sandbox.js LT004 warning',
  'lwc/sandbox/sandbox.js LW012 error',
  'lwc/sandbox/sandbox.js LW028 warning',
  'lwc/sandbox/sandbox.js LW031 warning',
  'lwc/sandbox/sandbox.js SandboxMarker warning',
  'triggers/AccountSandbox.trigger AL205 info',
];

const raw = readFileSync(process.env.REPORT, 'utf8');
const report = JSON.parse(raw);
assert.equal(report.version, '2.1.0');
assert.equal(report.runs.length, 1);
const [run] = report.runs;
assert.equal(run.tool.driver.name, 'aplint');

const summary = [
  '## SARIF 2.1.0 report',
  '',
  `[Download aplint.sarif](${process.env.ARTIFACT_URL}) - The sandbox findings are intentional.`,
  '',
  '| Level | Rule | File | Line | Column | Message |',
  '| --- | --- | --- | ---: | ---: | --- |',
];
const cell = (text) => text.replace(/[\r\n]+/g, ' ').replace(/[\\|`*_[\]<>]/g, '\\$&');
const actual = run.results.map(({ ruleId, level, locations, message }) => {
  const { artifactLocation, region } = locations[0].physicalLocation;
  const file = relative('force-app/main/default', decodeURIComponent(artifactLocation.uri)).split(sep).join('/');
  const { startLine, startColumn } = region;
  assert.ok(Number.isInteger(startLine) && startLine > 0);
  assert.ok(Number.isInteger(startColumn) && startColumn > 0);
  assert.ok(message.text.trim());
  summary.push(`| ${cell(level)} | ${cell(ruleId)} | ${cell(file)} | ${startLine} | ${startColumn} | ${cell(message.text)} |`);
  return `${file} ${ruleId} ${level === 'note' ? 'info' : level}`;
});

if (process.env.GITHUB_STEP_SUMMARY) {
  const fence = '`'.repeat(Math.max(3, ...Array.from(raw.matchAll(/`+/g), m => m[0].length + 1)));
  summary.push('', '<details><summary>View raw SARIF</summary>', '', fence + 'json', raw, fence, '', '</details>', '');
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary.join('\n'));
}

assert.deepEqual(actual.sort(), expected);
assert.equal(process.env.FINDINGS, String(expected.length));
assert.equal(process.env.ERRORS, '2');
assert.equal(process.env.WARNINGS, '6');
assert.equal(process.env.INFO, '4');
assert.equal(process.env.EXIT_CODE, '1');
console.log(`Verified all ${expected.length} sandbox findings and Action outputs.`);
