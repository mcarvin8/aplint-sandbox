import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { normalize } from 'node:path';

function scan(exitCode, ...args) {
  const result = spawnSync(process.argv[2] ?? 'aplint',
    ['cpd', 'fixtures/cpd', '--format', 'json', ...args], { encoding: 'utf8' });
  if (result.error) throw result.error;
  assert.equal(result.status, exitCode, result.stderr || result.stdout);
  return JSON.parse(result.stdout).map(group => ({
    ...group,
    locations: group.locations.map(site => ({ ...site, path: normalize(site.path) })),
  }));
}

const groups = scan(1);
assert.deepEqual(groups, [{
  tokens: 101,
  locations: ['East', 'West'].map((region, i) => ({
    path: normalize(`fixtures/cpd/${region}Accounts.cls`),
    start_line: 2,
    start_column: 43,
    end_line: 17 + i,
    end_column: 2,
  })),
}]);
assert.deepEqual(scan(0, '--minimum-tokens', '101', '--exit-zero'), groups);
assert.deepEqual(scan(0, '--minimum-tokens', '102'), []);

const [{ tokens, locations }] = groups;
const summary = [
  '## Apex duplicate detection',
  '',
  `One ${tokens}-token block matched at the default threshold. No matches at 102 tokens.`,
  '',
  ...locations.map(site =>
    `- ${site.path} (${site.start_line}:${site.start_column}-${site.end_line}:${site.end_column})`),
  '',
].join('\n');
console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
