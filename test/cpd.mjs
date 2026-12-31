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

function site(file, start_line, start_column, end_line, end_column) {
  return { path: normalize(`fixtures/cpd/${file}`), start_line, start_column, end_line, end_column };
}

// Keep the default Apex scan and its untagged JSON contract covered.
const apex = {
  tokens: 101,
  locations: [site('EastAccounts.cls', 2, 43, 17, 2), site('WestAccounts.cls', 2, 43, 18, 2)],
};
assert.deepEqual(scan(1), [apex]);
assert.deepEqual(scan(0, '--minimum-tokens', '101', '--exit-zero'), [apex]);
assert.deepEqual(scan(0, '--minimum-tokens', '102'), []);

const expected = [
  {
    language: 'xml',
    tokens: 163,
    locations: [
      site('EastReader.permissionset-meta.xml', 1, 1, 23, 12),
      site('WestReader.permissionset-meta.xml', 1, 1, 23, 12),
    ],
  },
  {
    language: 'visualforce',
    tokens: 144,
    locations: [site('EastDetails.page', 2, 5, 15, 3), site('WestDetails.component', 3, 5, 16, 3)],
  },
  {
    language: 'typescript',
    tokens: 110,
    locations: [site('EastAccounts.ts', 1, 27, 21, 2), site('WestAccounts.ts', 1, 27, 21, 2)],
  },
  {
    language: 'html',
    tokens: 107,
    locations: [site('EastSummary.html', 2, 22, 17, 1), site('WestSummary.html', 2, 22, 17, 1)],
  },
  {
    language: 'javascript',
    tokens: 106,
    locations: [site('EastAccounts.js', 1, 27, 21, 2), site('WestAccounts.js', 1, 27, 21, 2)],
  },
  { language: 'apex', ...apex },
];

const groups = scan(1, '--language', 'all');
assert.deepEqual(groups, expected);
assert.deepEqual(scan(0, '--language', 'all', '--minimum-tokens', '110', '--exit-zero'),
  expected.filter(group => group.tokens >= 110));
for (const { language, ...group } of expected) {
  assert.deepEqual(scan(1, '--language', language), [group]);
}

function range(location) {
  const { path, start_line, start_column, end_line, end_column } = location;
  return `${path} (${start_line}:${start_column}-${end_line}:${end_column})`;
}

const summary = [
  '## Duplicate detection across six languages',
  '',
  'Each language produced the same group alone and in the combined scan at 100 tokens.',
  '',
  '| Language | Tokens | East | West |',
  '| --- | ---: | --- | --- |',
  ...groups.map(({ language, tokens, locations }) =>
    `| ${language} | ${tokens} | ${range(locations[0])} | ${range(locations[1])} |`),
  '',
].join('\n');
console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
