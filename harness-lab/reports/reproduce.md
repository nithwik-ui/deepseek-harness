# Phase 0.5 reproduction

Use a clean, disposable checkout without provider credentials or access to real projects. Use Node 24.24.0 and the pnpm version pinned by package.json. Keep remote control and experimental execution hosts disabled for product use. Use isolated runners for their tests. The lab itself provides no process isolation.

## Native Windows x64

Run in PowerShell 7 from the repository root. Stop on the first nonzero exit. On a low-memory laptop, close other workloads and run one command at a time. No browser is required for this baseline.

```powershell
git rev-parse HEAD 'HEAD^{tree}'
git status --short
node -v
pnpm -v
$env:DSH_GATE_CONCURRENCY = '1'
$env:DSH_TELEMETRY_DISABLED = '1'
$env:DSH_HOME = Join-Path $env:TEMP ([guid]::NewGuid().ToString())
node --test harness-lab/tests/runner.test.mjs harness-lab/tests/shards.test.mjs
New-Item -ItemType Directory -Force harness-lab/raw | Out-Null
node harness-lab/src/run.mjs --self-test > harness-lab/raw/one.json
node harness-lab/src/run.mjs --self-test > harness-lab/raw/two.json
node harness-lab/src/compare.mjs harness-lab/raw/one.json harness-lab/raw/two.json
pnpm install --frozen-lockfile
pnpm run build
pnpm dsh --help
pnpm exec vitest run packages/guard/repeat-tool-reminder/tests/repeat-tool-reminder.spec.ts packages/llm/llm-retry/tests/transport-recovery.spec.ts --maxWorkers=1
$env:DSH_EXAMPLE_MODE = 'lib'
$env:DSH_SNAPSHOT = 'replay'
pnpm run test:snapshot snapshots/session/headless.snapshot.ts -t 'replays text-turn through' --maxWorkers=1
```

Expect one executed replay. Crash recovery and apply-patch-update require POSIX. Run them on Linux after the same install and build with DSH_EXAMPLE_MODE=lib and DSH_SNAPSHOT=replay.

```bash
pnpm run test:e2e packages/session/session-checkpoint-policy/tests/crash-recovery.e2e.ts --maxWorkers=1
pnpm run test:snapshot snapshots/session/headless.snapshot.ts -t apply-patch-update --maxWorkers=1
node --max-old-space-size=7000 --import tsx scripts/gen-doc-graphs.ts --check
pnpm run test:expected --maxWorkers=1
pnpm run test:snapshot --maxWorkers=1
```

## Resumable unit suite

After a frozen install on Linux, run the following in a clean checkout.

```bash
pnpm run build:native-system
pnpm exec node harness-lab/src/shards.mjs --count 12 --workers 1 --resume
pnpm exec node harness-lab/src/shards.mjs --count 12 --workers 1 --only 3
```

The last command forces a fresh run of group 3. Resume reuses successful summaries only when the tree, platform, architecture, Node version, pnpm path and group settings match. Start fresh after changes to ignored build outputs or external dependencies. Inspect harness-lab/raw/units for per-group JSON, local Vitest reports and logs. A blocked group lacks usable evidence. A failed group can include a collection error even with zero failed assertions. Keep raw output private.

The Harness lab workflow runs offline checks on lab pull requests. Use Run workflow once it is on the default branch. During stabilization, a push to the feature branch with the marker `[lab-full]` starts the wider checks. The marker `[lab-compare]` selects a same-machine upstream comparison. Do not supply deployment or model keys. Inspect individual skips before counting results.
