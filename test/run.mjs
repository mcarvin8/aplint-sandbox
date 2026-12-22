import { execFileSync } from 'node:child_process';
import { chmodSync, cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { runTests } from '@vscode/test-electron';
import AdmZip from 'adm-zip';

const source = resolve(process.argv[2] ?? '../aplint-vscode');
const temp = mkdtempSync(join(tmpdir(), 'aplint sandbox '));
try {
  const root = join(temp, 'project');
  for (const path of ['.vscode', 'force-app', 'sfdx-project.json', 'aplint.toml']) {
    cpSync(path, join(root, path), { recursive: true });
  }
  let extension = source;
  if (source.endsWith('.vsix')) {
    new AdmZip(source).extractAllTo(temp);
    extension = join(temp, 'extension');
    if (process.platform !== 'win32') chmodSync(join(extension, 'bin', 'aplint'), 0o755);
  }
  const manifest = JSON.parse(readFileSync(join(extension, 'package.json'), 'utf8'));
  console.log('Testing', manifest.name, manifest.version);
  const binary = join(extension, 'bin', process.platform === 'win32' ? 'aplint.exe' : 'aplint');
  execFileSync(binary, ['--version'], { stdio: 'inherit' });
  execFileSync(binary, ['check', 'force-app', '--exit-zero'], { cwd: root, stdio: 'inherit' });
  // Some editor terminals inherit Electron's Node-only mode.
  delete process.env.ELECTRON_RUN_AS_NODE;
  await runTests({
    extensionTestsEnv: { APLINT_TEST_ROOT: root },
    vscodeExecutablePath: process.env.VSCODE_EXECUTABLE_PATH,
    extensionDevelopmentPath: extension,
    extensionTestsPath: resolve('test/host.cjs'),
    launchArgs: [root, '--disable-extensions'],
  });
} finally {
  rmSync(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 250 });
}
console.log('Sandbox tests passed');
