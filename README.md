# aplint-sandbox

A small Salesforce DX project for testing [aplint](https://github.com/mcarvin8/aplint) and its [VS Code extension](https://github.com/mcarvin8/aplint-vscode). The findings are intentional. These files are editor fixtures, not a deployable Salesforce package. No org connection is needed.

## GitHub Actions

The [sandbox workflow](https://github.com/mcarvin8/aplint-sandbox/actions/workflows/aplint.yml)
runs [mcarvin8/aplint-action@v1](https://github.com/mcarvin8/aplint-action) with the latest
aplint release on pull requests and pushes to main. Use **Run workflow** to check a new
release without changing the fixtures.

The workflow reads the project's `aplint.toml` and requests SARIF with `fail-on-findings: false`
so the 38 intentional findings can be inspected. It checks each file, rule and severity
against the [expected findings](#manual-checks), including both AL705 findings. It also
checks the Action's counts and lint exit code. Missing, extra or changed findings fail CI.

Open a workflow run's summary to see the rule, severity, location and message for each
finding. Expand **View raw SARIF** to inspect the SARIF 2.1.0 file or download the
`aplint-sarif` artifact. The workflow does not publish the intentional findings to
GitHub code scanning.

## Apex graph preview

With aplint 0.15.1 or newer, run `node test/graph.mjs` from the repository root.
The [shared controls](https://github.com/mcarvin8/aplint/blob/main/docs/graph-validation.md)
exercise five findings across three opt-in rules. The runner checks default selection
and edits a temporary helper to verify cache invalidation. To inspect the traces directly,
run `aplint check fixtures/graph --select graph --exit-zero`.

## Salesforce metadata validation

With aplint 0.14.1 or newer on your PATH, run `node test/metadata.mjs` from the repository
root. To inspect the ten intentional warnings directly, run these commands from the root.

```sh
cd fixtures/metadata
aplint check src --select metadata --exit-zero
```

The [order project](fixtures/metadata) has its own `aplint.toml` and package directory.
It enables all four inventory flags so a missing reference counts as a warning. In a real
project, enable only the metadata types you keep complete locally.

| Rules | References |
| --- | --- |
| MD001-MD003 | Permission set access to an Apex class, object and field |
| MD004-MD005 | Flow action and subflow targets |
| MD006-MD010 | LWC imports of an Apex class, missing method, unexposed method, object and field |

The `Orders` package imports `Contact.Billing__r.Tier__c` through the `Billing` package.
The runner changes the lookup target, restores it, removes the package dependency and
restores it. Each change should invalidate only `billingPanel`. A warm scan should reuse
all results. The checks compare cached findings with a fresh scan.

The test ignores configuration first to verify that metadata checks are opt-in. It then
checks each SARIF rule ID, severity, file and line, repairs the references in a temporary
copy and verifies zero findings with and without the cache. CI lists the warnings in the
job summary and uploads `aplint-metadata-sarif` separately from the editor fixtures.

## Duplicate code detection

With aplint 0.13.3 or newer on your PATH, run these commands from the repository root.

```sh
aplint cpd fixtures/cpd --language all --exit-zero
node test/cpd.mjs
```

Each East/West pair in [fixtures/cpd](fixtures/cpd) shares one block at the default
100-token threshold. The examples include Apex classes, JavaScript and TypeScript
selectors, HTML templates, a Visualforce page and component, and XML permission sets.

The test compares all six language scans with the combined JSON report, including
token counts, source ranges and exit codes. The JavaScript and TypeScript selectors
share a body but must stay in separate groups. Try `--minimum-tokens 110` with
`--language all` to keep only XML, Visualforce and TypeScript. Without a language
flag, only the 101-token Apex group appears.

CI reuses the CLI cached by the Action and adds a table of both locations for
each language to the job summary. Keeping these files outside `force-app` preserves
the 38 SARIF findings and keeps the duplicates out of editor tests.

## Run the editor tests

Use Node.js 24 and a trusted VSIX for your OS and architecture with aplint 0.13.1 or newer and automatic LWC TypeScript support. The runner opens the unpacked extension in VS Code's Extension Development Host. It copies the fixtures to a temporary folder, uses an isolated test profile, and disables other installed extensions.

```sh
npm ci
npm test -- /path/to/aplint-vscode-linux-x64.vsix
```

You can also pass a built extension directory. By default `npm test` uses a sibling `../aplint-vscode` checkout. Run `npm ci`, `npm run server` and `npm run build` there first. Set `VSCODE_EXECUTABLE_PATH` to your VS Code executable to use an existing installation. Otherwise the test runner downloads VS Code. On headless Linux, use `xvfb-run -a npm test`.

The runner prints the CLI findings and opens the LWC module first. It corrects Apex calls in JavaScript and TypeScript buffers, checks that only LT004 clears and reverts each edit. In the helper module it replaces Event with CustomEvent, verifies only LW019 clears and reverts. It corrects and reverts an Aura event prefix, then applies an Apex quick fix and then fix all, verifying that unsaved edits leave the files on disk unchanged. It reverts the buffer, changes the severity in the temporary configuration and checks that diagnostics survive a server restart.

## Manual checks

Open the repository as a trusted workspace and open all nine files below. Use the Problems panel to review 38 aplint findings (2 errors, 32 warnings and 4 informational findings). The project selects a small set of rules for predictable results.

| File | Expected findings |
| --- | --- |
| `aura/AuraSandbox/AuraSandboxController.js` | AU003 missing event prefix and AU006 deprecated event creation |
| `aura/AuraSandbox/AuraSandboxHelper.js` | AU001 and AU004 on `$A.error`, AU005 deprecated component creation and AU002 unsupported Array member |
| `aura/AuraSandbox/AuraSandboxRenderer.js` | AU007 unsupported document member and AU008 blocked window member |
| `classes/SandboxTest.cls` | AL212 annotation casing (error), AL108 unused variable and AL203 missing braces |
| `triggers/AccountSandbox.trigger` | AL205 missing loop braces |
| `flows/Sandbox.flow-meta.xml` | AL705 on the Flow and its assignment |
| `lwc/sandbox/sandbox.js` | LP031 legacy wire service, LW028 public boolean default, LW031 missing wire adapter, LW012 HTML access (error), LT004 Apex call arguments and the custom Regex rule SandboxMarker |
| `lwc/sandbox/componentChecks.js` | One warning for each of the 15 LWC rules added in aplint 0.12.0 |
| `lwc/sandbox/typedChecks.ts` | LP031 type-only wire-service import, LT004 Apex call arguments and LW019 Event constructor |

Open `sandbox.js` without setting `aplint.additionalFilePatterns`. Replace `search('Acme')`
with `search({ term: 'Acme' })` and confirm LT004 clears before saving. The other five
findings should remain. Revert the file to restore the original diagnostics.

### Check LWC TypeScript

Open `typedChecks.ts` without adding file patterns or a `tsconfig.json`. Replace
`search('Acme')` with `search({ term: 'Acme' })`. LT004 should clear before saving
while LP031 and LW019 remain. Revert to restore all three warnings.

The same type-only import in `types.d.ts` should produce no aplint findings.
The CLI and editor exclude declaration files from LWC checks.

### Check Aura diagnostics

The sandbox explicitly selects `aura` and `locker` to exercise all eight rules.
In `AuraSandboxController.js`, change `$A.getEvt('c:Ready')` to
`$A.getEvt('markup://c:Ready')`. AU003 should clear before saving while AU006 remains.
Revert the edit. To check the five default Aura rules alone, run
`aplint check force-app --select aura`.

### Check the 0.12.0 rules

In `componentChecks.js`, change `new Event('ready')` to `new CustomEvent('ready')`.
LW019 should clear while LW005 stays on the same line. Revert the edit to restore all 15 warnings.

| Example | Expected rules |
| --- | --- |
| Restricted imports and the project-defined deprecated module `c/legacy` | LP004, LP005, LP027, LP029, LW008 |
| GraphQL module upgrade and deprecated attribute observation | LW002, LW007 |
| Dynamic imports, invalid hint and inline ESLint directive | LP007, LP032, LP009 |
| Public property assignment and constructor attribute write | LW003, LW006 |
| Timer, template child access and event constructor | LW005, LW016, LW019 |

All paths are relative to `force-app/main/default`. From the repository root, run `aplint check force-app --exit-zero` for the CLI equivalent or `aplint check force-app --diff` to preview safe edits. Revert manual edits before repeating the test.
