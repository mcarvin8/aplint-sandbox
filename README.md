# aplint-sandbox

A small Salesforce DX project for testing [aplint](https://github.com/mcarvin8/aplint) and its [VS Code extension](https://github.com/mcarvin8/aplint-vscode). The findings are intentional. These files are editor fixtures, not a deployable Salesforce package. No org connection is needed.

## GitHub Actions

The [sandbox workflow](https://github.com/mcarvin8/aplint-sandbox/actions/workflows/aplint.yml)
runs [mcarvin8/aplint-action@v1](https://github.com/mcarvin8/aplint-action) with the latest
aplint release on pull requests and pushes to main. Use **Run workflow** to check a new
release without changing the fixtures.

The workflow reads the project's `aplint.toml` and requests SARIF with `fail-on-findings: false`
so the seven intentional findings can be inspected. It checks each file, rule and severity
against the [expected findings](#manual-checks), including both AL705 findings. It also
checks the Action's counts and lint exit code. Missing, extra or changed findings fail CI.

Open a workflow run's summary to see the rule, severity, location and message for each
finding. Expand **View raw SARIF** to inspect the SARIF 2.1.0 file or download the
`aplint-sarif` artifact. The workflow does not publish the intentional findings to
GitHub code scanning.

## Run the editor tests

Use Node.js 24 and a trusted VSIX for your OS and architecture. The runner opens the unpacked extension in VS Code's Extension Development Host. It copies the fixtures to a temporary folder, uses an isolated test profile, and disables other installed extensions.

```sh
npm ci
npm test -- /path/to/aplint-vscode-linux-x64.vsix
```

You can also pass a built extension directory. By default `npm test` uses a sibling `../aplint-vscode` checkout. Run `npm ci`, `npm run server` and `npm run build` there first. Set `VSCODE_EXECUTABLE_PATH` to your VS Code executable to use an existing installation. Otherwise the test runner downloads VS Code. On headless Linux, use `xvfb-run -a npm test`.

The runner prints the CLI findings, checks the expected diagnostics in the editor, applies one quick fix and then fix all, and verifies that the unsaved edits leave the file on disk unchanged. It reverts the buffer, changes the severity in the temporary configuration and checks that diagnostics survive a server restart.

## Manual checks

Open the repository as a trusted workspace and open all four files below. Use the Problems panel to review seven findings. The project selects a small set of rules for predictable results.

| File | Expected findings |
| --- | --- |
| `classes/SandboxTest.cls` | AL212 annotation casing (error), AL108 unused variable and AL203 missing braces |
| `triggers/AccountSandbox.trigger` | AL205 missing loop braces |
| `flows/Sandbox.flow-meta.xml` | AL705 on the Flow and its assignment |
| `lwc/sandbox/sandbox.js` | SandboxMarker, a custom Regex rule enabled for JavaScript by the workspace settings |

All paths are relative to `force-app/main/default`. From the repository root, run `aplint check force-app --exit-zero` for the CLI equivalent or `aplint check force-app --diff` to preview safe edits. Revert manual edits before repeating the test.
