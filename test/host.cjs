const assert = require('node:assert/strict');
const vscode = require('vscode');
const { workspace, window, commands, languages, Uri } = vscode;

async function waitFor(check, message) {
  for (let i = 0; i < 200; i++) {
    if (check()) return;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error('Timed out: ' + message + ' ' + JSON.stringify(languages.getDiagnostics().map(([uri]) => [uri.path, codes(uri)])));
}

function issues(uri) {
  return languages.getDiagnostics(uri).filter(d => d.source === 'aplint');
}

function codes(uri) {
  return issues(uri).map(d => d.code).sort().join(',');
}

exports.run = async () => {
  const root = workspace.workspaceFolders[0].uri;
  assert.equal(root.fsPath, Uri.file(process.env.APLINT_TEST_ROOT).fsPath, 'Only run against a sandbox copy');
  const open = async (path, expected) => {
    const uri = Uri.joinPath(root, 'force-app/main/default', path);
    const doc = await workspace.openTextDocument(uri);
    await window.showTextDocument(doc, { preview: false });
    await waitFor(() => codes(uri) === expected, path + ' expected ' + expected);
    console.log('PASS', path, expected);
    return doc;
  };
  const lwc = 'LP031,LT004,LW012,LW028,LW031,SandboxMarker';
  const js = await open('lwc/sandbox/sandbox.js', lwc);
  assert.equal(issues(js.uri).find(d => d.code === 'SandboxMarker').message, 'Resolve this sandbox marker.');
  assert.equal(issues(js.uri).find(d => d.code === 'LW012').severity, vscode.DiagnosticSeverity.Error);
  const jsDisk = await workspace.fs.readFile(js.uri);
  const edit = new vscode.WorkspaceEdit();
  const start = issues(js.uri).find(d => d.code === 'LT004').range.start;
  edit.replace(js.uri, js.lineAt(start.line).range, "    return search({ term: 'Acme' });");
  assert.ok(await workspace.applyEdit(edit));
  await waitFor(() => codes(js.uri) === 'LP031,LW012,LW028,LW031,SandboxMarker', 'unsaved Apex call correction');
  assert.ok(js.isDirty);
  assert.deepEqual(await workspace.fs.readFile(js.uri), jsDisk);
  await commands.executeCommand('workbench.action.files.revert');
  await waitFor(() => codes(js.uri) === lwc, 'LWC revert');
  console.log('PASS automatic LWC diagnostics, unsaved correction and revert');

  const checks = 'LP004,LP005,LP007,LP009,LP027,LP029,LP032,LW002,LW003,LW005,LW006,LW007,LW008,LW016,LW019';
  const helper = await open('lwc/sandbox/componentChecks.js', checks);
  const event = new vscode.WorkspaceEdit();
  const eventLine = issues(helper.uri).find(d => d.code === 'LW019').range.start.line;
  const line = helper.lineAt(eventLine);
  event.replace(helper.uri, line.range, line.text.replace('new Event(', 'new CustomEvent('));
  assert.ok(await workspace.applyEdit(event));
  await waitFor(() => codes(helper.uri) === checks.replace(',LW019', ''), 'unsaved CustomEvent correction');
  await commands.executeCommand('workbench.action.files.revert');
  await waitFor(() => codes(helper.uri) === checks, 'component checks revert');

  const typedCodes = 'LP031,LT004,LW019';
  const typed = await open('lwc/sandbox/typedChecks.ts', typedCodes);
  const typedDisk = await workspace.fs.readFile(typed.uri);
  const typedEdit = new vscode.WorkspaceEdit();
  const typedCall = issues(typed.uri).find(d => d.code === 'LT004').range.start;
  typedEdit.replace(typed.uri, typed.lineAt(typedCall.line).range, "    return search({ term: 'Acme' });");
  assert.ok(await workspace.applyEdit(typedEdit));
  await waitFor(() => codes(typed.uri) === 'LP031,LW019', 'unsaved TypeScript Apex call correction');
  assert.ok(typed.isDirty);
  assert.deepEqual(await workspace.fs.readFile(typed.uri), typedDisk);
  await commands.executeCommand('workbench.action.files.revert');
  await waitFor(() => codes(typed.uri) === typedCodes, 'TypeScript revert');
  console.log('PASS automatic TypeScript diagnostics, unsaved correction and revert');

  const bundle = 'aura/AuraSandbox/AuraSandbox';
  const controller = await open(bundle + 'Controller.js', 'AU003,AU006');
  const prefix = new vscode.WorkspaceEdit();
  const call = controller.lineAt(issues(controller.uri).find(d => d.code === 'AU003').range.start.line);
  prefix.replace(controller.uri, call.range, call.text.replace('c:Ready', 'markup://c:Ready'));
  assert.ok(await workspace.applyEdit(prefix));
  await waitFor(() => codes(controller.uri) === 'AU006', 'unsaved Aura event correction');
  assert.ok(controller.isDirty);
  await commands.executeCommand('workbench.action.files.revert');
  await waitFor(() => codes(controller.uri) === 'AU003,AU006', 'Aura controller revert');
  const auraHelper = await open(bundle + 'Helper.js', 'AU001,AU002,AU004,AU005');
  const renderer = await open(bundle + 'Renderer.js', 'AU007,AU008');

  const original = 'AL108,AL203,AL212';
  const doc = await open('classes/SandboxTest.cls', original);
  const { uri } = doc;
  const disk = await workspace.fs.readFile(uri);
  const annotation = () => issues(uri).find(d => d.code === 'AL212');
  assert.equal(annotation().severity, vscode.DiagnosticSeverity.Error);
  const apply = async (kind, range, matches) => {
    const actions = await commands.executeCommand('vscode.executeCodeActionProvider', uri, range, kind);
    const action = actions.find(matches);
    assert.ok(action?.edit, 'Missing ' + kind);
    assert.ok(await workspace.applyEdit(action.edit));
  };
  await apply('quickfix', annotation().range, a => a.title.includes('AL212'));
  await waitFor(() => codes(uri) === 'AL108,AL203', 'single quick fix');
  assert.ok(doc.getText().startsWith('@IsTest'));
  await apply('source.fixAll.aplint', doc.lineAt(0).range, a => a.kind?.value === 'source.fixAll.aplint');
  await waitFor(() => codes(uri) === '', 'fix all');
  assert.ok(!doc.getText().includes('Integer unused;'));
  assert.ok(doc.getText().includes('if (name != null) { System.assertEquals'));
  assert.ok(doc.isDirty);
  assert.deepEqual(await workspace.fs.readFile(uri), disk);
  console.log('PASS quick fix, fix all and unsaved diagnostics');
  await commands.executeCommand('workbench.action.files.revert');
  await waitFor(() => codes(uri) === original, 'revert');
  const trigger = await open('triggers/AccountSandbox.trigger', 'AL205');
  const flow = await open('flows/Sandbox.flow-meta.xml', 'AL705,AL705');
  const config = Uri.joinPath(root, 'aplint.toml');
  const settings = Buffer.from(await workspace.fs.readFile(config)).toString();
  await workspace.fs.writeFile(config, Buffer.from(settings.replace('severity = "error"', 'severity = "info"')));
  await waitFor(() => annotation()?.severity === vscode.DiagnosticSeverity.Information, 'config reload');
  console.log('PASS live configuration reload');
  await commands.executeCommand('aplint.restart');
  await waitFor(() => codes(uri) === original && codes(trigger.uri) === 'AL205' &&
    codes(flow.uri) === 'AL705,AL705' && codes(js.uri) === lwc && codes(helper.uri) === checks &&
    codes(controller.uri) === 'AU003,AU006' && codes(auraHelper.uri) === 'AU001,AU002,AU004,AU005' &&
    codes(renderer.uri) === 'AU007,AU008' && codes(typed.uri) === typedCodes, 'restart');
  console.log('PASS restart');
};
