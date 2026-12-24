# 阶段 0 · 编程助手评估实验室

[English](README.md) | 中文

此目录包含离线评分器和受控示例，不改变智能体行为。[基线](reports/baseline.md) · [源码说明](reports/architecture.md) · [试验任务](cases.json)

## 运行评分器

请使用 24.22.3 或更高的 Node 24.x 版本，或 26.13.1 及以上版本。在仓库根目录执行以下命令，无需安装依赖即可运行全部离线对照测试。

```powershell
node harness-lab/src/run.mjs --self-test
```

成功时，评分器接受 12 个正例并拒绝 12 个反例。预期的反例应评分失败。正确报告依赖缺失可以通过评分，即使模拟任务的状态为 BLOCKED。这些结果无法衡量真实模型的成功率。T05 检查事件处理函数，T06 检查宽度计算，T07–T08 检查模拟状态。这里不使用浏览器或在线模型服务。

```powershell
node --test harness-lab/tests/runner.test.mjs
node harness-lab/src/run.mjs --list
node harness-lab/src/run.mjs --case T03 --mode fixture
node harness-lab/src/run.mjs --case T03 --negative
```

最后一条命令应以状态码 1 退出。无效的编号或模式返回 2。每次运行均使用独立临时目录，只清理本次创建的测试数据。请只使用可信的测试模块。Node 以当前用户权限执行本地测试代码。本目录无法为生成的代码或第三方代码提供沙箱隔离。

在 PowerShell 7 中使用两个新的输出文件名检查可复现性。比较时忽略运行编号和耗时。

```powershell
New-Item -ItemType Directory -Force harness-lab/raw | Out-Null
node harness-lab/src/run.mjs --self-test > harness-lab/raw/one.json
node harness-lab/src/run.mjs --self-test > harness-lab/raw/two.json
node harness-lab/src/compare.mjs harness-lab/raw/one.json harness-lab/raw/two.json
```

## 在 Windows x64 上复现上游检查

请使用本分支的临时克隆、Git 2.26 及以上版本、上述 Node 版本和 pnpm 11.28.5。代码与依赖应放在同一操作系统的文件系统中。测试终端中不要保留密钥或个人配置。检查每条命令的退出码。构建和上游测试需要先安装依赖。安装后脚本会在克隆目录中配置 Git 钩子。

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

确认终端显示的本机回环地址能响应，再按 Ctrl+C 停止服务器。检查隔离配置后仅删除此次创建的临时目录。原始输出仅保存在本地。请勿更新上游快照。编译失败时检查指定运行时和原生头文件。本地模拟测试收不到请求时检查回环连接及继承的代理设置。资源紧张时，逐个运行测试套件，每次只启用一个工作进程。

## 后续比较

为各次测试准备独立且干净的测试副本，保持版本、提示词、模型、推理强度、配置、工具和时间限制一致。将评分器放在智能体可写目录之外。交替运行基线版本和候选版本。记录含失败尝试的实际总费用、误报完成次数、意外修改、首次有效操作耗时，以及人工认可的必要提问。仅当至少一项任务独立验证通过时，才用总费用除以通过数。缺失的用量保留为 null。这里未启用在线推理模式。
