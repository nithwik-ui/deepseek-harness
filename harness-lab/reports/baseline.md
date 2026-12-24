# Phase 0 evidence · 24 December 2026

[Machine-readable results](baseline.json) · [Architecture](architecture.md) · [Reproduction](../README.md)

Linux x64, Node v24.24.0, Git 2.56.1. Base e018ed8b99eca2bef24dcd5299146e4e9ab002c4. The lab is separate from the upstream application. These are fixture and infrastructure checks. No agent intelligence or competitor performance is measured.

| Check | Status | Observed result |
|---|---|---|
| Source tree | PASS | 26,368 files at the pinned Git tree. Archive tree SHA matched GitHub. |
| Frozen install | PASS | pnpm 11.25.0, 88.7 s. Subsequent commands used pinned 11.28.5. |
| Serial build | PASS | 10/10 gates in 205.53 s with tsrs. See launcher note. |
| CLI and Web startup | PASS | CLI help printed. Unauthenticated HTTP 401. Authenticated redirect 303 then HTTP 200 with HTML. Server stopped. |
| Repeat reminder | PASS | 24 tests in the original focused run. |
| Transport recovery | PASS | 8/8 on isolated retry after 8 initial failures in the inherited environment. |
| Crash recovery E2E | PASS | 2/2 focused tests, 66.00 s. |
| UPSTREAM_REPLAY | PASS | apply-patch-update, 1 passed and 268 filtered out in headless.snapshot.ts, 21.18 s. |
| Offline lab | PASS | 18/18 node:test checks. Includes negative CLI exit and stale evidence. |
| FIXTURE_SELF_TEST | PASS | 12 positive and 12 negative controls matched twice in fresh directories. |
| LIVE_MODEL | NOT_RUN | No paid requests. No measured model quality, token consumption or cost. |
| Windows and graphical browser | NOT_RUN | Linux x64 only. Web check covered HTTP startup, not rendering or interactions. |
| Whole upstream unit suite | PARTIAL | Execution workspace disconnected before the final summary. At 11:10 IST, 66 files had reported failures, 51 had completed isolated reruns, 40 of those passed and 11 remained unresolved. These are provisional file counts, not a suite pass rate. An experimental execution-host test expected refusal and observed allowance. Keep that feature out of any trusted isolation boundary until independently verified. |
| Documentation | PARTIAL | Initial doc-sync run had 39 of 43 gates pass. Follow-up checks confirmed 1,266 bilingual pairs, 9 CLI help pages and 5,926 internal fragment references. The documentation graph check exceeded available memory and remained unresolved after retries. No green aggregate rerun. |

## Environment notes

The Git HTTPS clone rejected the local certificate chain. A pinned archive yielded the exact expected Git tree. The environment denied the tsx CLI's Unix socket. A temporary local dependency launcher used node --import tsx with the same source entry points. A local copy of the same Node binary with matching development headers enabled the native build. No upstream tracked source was modified. The serial build used DSH_GATE_CONCURRENCY=1 and DSH_TYPESCRIPT_COMPILER=tsrs.

The inherited Node proxy affected local HTTP fixtures. See scripts/test-proxy-environment.ts for its startup caveat. Isolated mock retries used a fresh test process with only the local toolchain and home settings. Never use production keys for these checks. The selected replay command used existing recordings with no refresh. The separate unit and documentation commands were pnpm run test --maxWorkers=3 and pnpm run doc-sync.

The JSON controls contain intentional negative grades. Each passing negative-control test means the scorer rejected the bad example. Missing measurements are null. Timings vary by machine. Real provider tests, desktop and mobile validation, every snapshot and the platform CI matrix remain outside this run.
