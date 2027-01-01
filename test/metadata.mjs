import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const binary = process.argv[2] ? resolve(process.argv[2]) : 'aplint';
const root = mkdtempSync(join(tmpdir(), 'aplint-metadata-'));
const expected = [
  'MD001 src/permissionsets/OrderTeam.permissionset-meta.xml:2',
  'MD002 src/permissionsets/OrderTeam.permissionset-meta.xml:3',
  'MD003 src/permissionsets/OrderTeam.permissionset-meta.xml:4',
  'MD004 src/flows/SubmitOrder.flow-meta.xml:2',
  'MD005 src/flows/SubmitOrder.flow-meta.xml:3',
  'MD006 src/lwc/orderPanel/orderPanel.js:1',
  'MD007 src/lwc/orderPanel/orderPanel.js:2',
  'MD008 src/lwc/orderPanel/orderPanel.js:3',
  'MD009 src/lwc/orderPanel/orderPanel.js:4',
  'MD010 src/lwc/orderPanel/orderPanel.js:5',
];

function scan(wanted, ...args) {
  const result = spawnSync(binary, ['check', 'src', '--select', 'metadata', '--format', 'sarif', ...args],
    { cwd: root, encoding: 'utf8' });
  if (result.error) throw result.error;
  assert.equal(result.status, wanted.length ? 1 : 0, result.stderr || result.stdout);
  const report = JSON.parse(result.stdout);
  assert.equal(report.version, '2.1.0');
  assert.equal(report.runs.length, 1);
  const findings = report.runs[0].results.map(item => {
    assert.equal(item.level, 'warning');
    const { artifactLocation, region } = item.locations[0].physicalLocation;
    return `${item.ruleId} ${artifactLocation.uri}:${region.startLine}`;
  });
  assert.deepEqual(findings.sort(), wanted);
  return result;
}

function repair(file, contents) {
  const path = join(root, 'src', file);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, contents);
}

try {
  cpSync('fixtures/metadata', root, { recursive: true });
  scan([], '--isolated');
  const sarif = scan(expected).stdout;
  scan(expected, '--cache');
  if (process.argv[3]) writeFileSync(process.argv[3], sarif);

  repair('classes/OrderActions.cls', 'public class OrderActions { @AuraEnabled public static void submit() {} }');
  repair('classes/OrderService.cls', `public class OrderService {
    @AuraEnabled public static void cancel() {}
    @AuraEnabled public static void refresh() {}
}`);
  repair('flows/NotifyOwner.flow-meta.xml', '<Flow/>');
  repair('objects/OrderItem__c/OrderItem__c.object-meta.xml', '<CustomObject/>');
  repair('objects/Account/fields/Region__c.field-meta.xml', '<CustomField/>');
  scan([], '--cache');
  scan([]);

  // Billing is outside the scan paths. Only its LWC caller should miss the cache.
  const relationship = ['MD010 src/lwc/billingPanel/billingPanel.js:1'];
  const lookup = join(root, 'billing/objects/Contact/fields/Billing__c.field-meta.xml');
  const original = readFileSync(lookup, 'utf8');
  const project = join(root, 'sfdx-project.json');
  const settings = JSON.parse(readFileSync(project, 'utf8'));
  function cached(wanted, misses) {
    const result = scan(wanted, '--cache', '--stats');
    assert.equal(Number(/misses=(\d+)/.exec(result.stderr)?.[1]), misses, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), JSON.parse(scan(wanted).stdout));
    return result.stdout;
  }
  cached([], 0);
  writeFileSync(lookup, original.replace('Account', 'Contact'));
  assert.match(cached(relationship, 1), /Contact\.Tier__c/);
  writeFileSync(lookup, original);
  cached([], 1);
  const orders = settings.packageDirectories[0];
  const dependencies = orders.dependencies;
  orders.dependencies = [];
  writeFileSync(project, JSON.stringify(settings));
  assert.match(cached(relationship, 1), /package 'Billing'/);
  orders.dependencies = dependencies;
  writeFileSync(project, JSON.stringify(settings));
  cached([], 1);

  const summary = [
    '## Salesforce metadata',
    '',
    'No checks enabled by default. With all inventories enabled, ten warnings cleared after repairs',
    'on both cached and fresh scans.',
    '',
    'Changing the parent lookup or removing the Billing dependency refreshed only billingPanel.',
    '',
    ...expected.map(entry => '- `' + entry + '`'),
    '',
  ].join('\n');
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
  console.log(summary);
} finally {
  rmSync(root, { recursive: true, force: true });
}
