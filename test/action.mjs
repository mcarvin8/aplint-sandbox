import assert from 'node:assert/strict';
import { appendFileSync, readFileSync } from 'node:fs';
import { relative, sep } from 'node:path';

const expected = [
  'aura/AuraSandbox/AuraSandboxController.js AU003 warning',
  'aura/AuraSandbox/AuraSandboxController.js AU006 warning',
  'aura/AuraSandbox/AuraSandboxHelper.js AU001 warning',
  'aura/AuraSandbox/AuraSandboxHelper.js AU002 warning',
  'aura/AuraSandbox/AuraSandboxHelper.js AU004 warning',
  'aura/AuraSandbox/AuraSandboxHelper.js AU005 warning',
  'aura/AuraSandbox/AuraSandboxRenderer.js AU007 warning',
  'aura/AuraSandbox/AuraSandboxRenderer.js AU008 warning',
  'classes/SandboxTest.cls AL108 warning',
  'classes/SandboxTest.cls AL203 info',
  'classes/SandboxTest.cls AL212 error',
  'flows/Sandbox.flow-meta.xml AL705 info',
  'flows/Sandbox.flow-meta.xml AL705 info',
  'lwc/sandbox/componentChecks.js LP004 warning',
  'lwc/sandbox/componentChecks.js LP005 warning',
  'lwc/sandbox/componentChecks.js LP007 warning',
  'lwc/sandbox/componentChecks.js LP009 warning',
  'lwc/sandbox/componentChecks.js LP027 warning',
  'lwc/sandbox/componentChecks.js LP029 warning',
  'lwc/sandbox/componentChecks.js LP032 warning',
  'lwc/sandbox/componentChecks.js LW002 warning',
  'lwc/sandbox/componentChecks.js LW003 warning',
  'lwc/sandbox/componentChecks.js LW005 warning',
  'lwc/sandbox/componentChecks.js LW006 warning',
  'lwc/sandbox/componentChecks.js LW007 warning',
  'lwc/sandbox/componentChecks.js LW008 warning',
  'lwc/sandbox/componentChecks.js LW016 warning',
  'lwc/sandbox/componentChecks.js LW019 warning',
  'lwc/sandbox/sandbox.js LP031 warning',
  'lwc/sandbox/sandbox.js LT004 warning',
  'lwc/sandbox/sandbox.js LW012 error',
  'lwc/sandbox/sandbox.js LW028 warning',
  'lwc/sandbox/sandbox.js LW031 warning',
  'lwc/sandbox/sandbox.js SandboxMarker warning',
  'lwc/sandbox/typedChecks.ts LP031 warning',
  'lwc/sandbox/typedChecks.ts LT004 warning',
  'lwc/sandbox/typedChecks.ts LW019 warning',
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
assert.equal(process.env.WARNINGS, '32');
assert.equal(process.env.INFO, '4');
assert.equal(process.env.EXIT_CODE, '1');
console.log(`Verified all ${expected.length} sandbox findings and Action outputs.`);
