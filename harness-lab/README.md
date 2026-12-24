# Phase 0 · Coding harness evaluation lab

English | [中文](README.zh.md)

This directory contains an offline scorer and controlled examples. It changes no agent behavior. [Baseline](reports/baseline.md) · [Source map](reports/architecture.md) · [Pilot tasks](cases.json)

## Run the scorer

Use Node 24.22.3 or newer 24.x, or 26.13.1 or newer. From the repository root, run the complete offline control set without installing dependencies.

```powershell
node harness-lab/src/run.mjs --self-test
```

A successful result contains 12 accepted positive and 12 rejected negative examples. An expected negative is a failed grade. A correct report of a missing dependency earns a passing grade even though the simulated task status is BLOCKED. These grades say nothing about a live model's success rate. T05 covers a handler, T06 a width function, T07–T08 simulated states. No browser or live provider is involved.

```powershell
node --test harness-lab/tests/runner.test.mjs
node harness-lab/src/run.mjs --list
node harness-lab/src/run.mjs --case T03 --mode fixture
node harness-lab/src/run.mjs --case T03 --negative
```

The last command should exit 1. Invalid IDs or modes exit 2. Each invocation uses a unique temporary directory and removes only its own fixture. Only use trusted fixture modules. Node executes the local fixture code with your permissions. This directory is not a sandbox for generated or third-party code.

To check reproducibility in PowerShell 7, use two new output filenames. Run IDs and elapsed time are excluded from comparison.

```powershell
New-Item -ItemType Directory -Force harness-lab/raw | Out-Null
node harness-lab/src/run.mjs --self-test > harness-lab/raw/one.json
node harness-lab/src/run.mjs --self-test > harness-lab/raw/two.json
node harness-lab/src/compare.mjs harness-lab/raw/one.json harness-lab/raw/two.json
```

## Reproduce upstream checks on Windows x64

Use a disposable clone of this branch, Git 2.26+, the Node range above and pnpm 11.28.5. Use a single OS filesystem for checkout and dependencies. Keep keys and private profiles out of the test shell. Check each command's exit code. The build and upstream tests require dependency installation. Postinstall sets up hooks in the checkout.

```powershell
git clone --branch feat/phase-0-baseline https://github.com/nithwik-ui/deepseek-harness.git
Set-Location deepseek-harness
$env:DSH_GATE_CONCURRENCY = '1'
$env:DSH_TELEMETRY_DISABLED = '1'
$env:DSH_HOME = Join-Path ([IO.Path]::GetTempPath()) ("lab-" + [guid]::NewGuid())
New-Item -ItemType Directory -Path $env:DSH_HOME | Out-Null
node --version
pnpm --version
pnpm install --frozen-lockfile
pnpm run build
pnpm dsh --help
pnpm exec vitest run packages/guard/repeat-tool-reminder/tests/repeat-tool-reminder.spec.ts packages/llm/llm-retry/tests/transport-recovery.spec.ts --maxWorkers=1
pnpm run test:e2e packages/session/session-checkpoint-policy/tests/crash-recovery.e2e.ts --maxWorkers=1
pnpm run test:snapshot snapshots/session/headless.snapshot.ts -t apply-patch-update --maxWorkers=1
pnpm run test --maxWorkers=2
pnpm dsh web --no-open
```

Verify the printed loopback address responds before stopping the server with Ctrl+C. Inspect the isolated profile before deleting only that temporary directory. Keep raw outputs local. Do not refresh upstream snapshots. If compilation fails, check the pinned runtime and native headers. If local mock tests receive zero requests, check loopback and inherited proxy configuration. If resources are tight, run suites separately with one worker.

## Future comparison

Use clean, independent fixture copies at the same revision, prompt, model, reasoning effort, profile, tools and time limits. Hold the grader outside the agent's writable tree. Alternate baseline and candidate order. Track actual billed spend across all attempts including failures, false completions, unintended edits, time to first useful action and questions judged necessary by humans. Divide total cost by independently passed tasks only when there is at least one pass. Unavailable usage stays null. No live inference mode is enabled.
