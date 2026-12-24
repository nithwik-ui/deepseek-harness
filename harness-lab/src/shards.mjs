/** Run the repository's unit configuration in restartable groups, keeping raw output local. */
import { spawnSync, execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs'
import { resolve, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
const root = fileURLToPath(new URL('../../', import.meta.url))
function integer(s, max) {
  if (!/^[1-9]\d*$/.test(s) || Number(s) > max) throw Error('Invalid positive integer')
  return Number(s)
}
export function selection(args) {
  const { values: v } = parseArgs({
    args,
    options: {
      count: { type: 'string', default: '12' },
      only: { type: 'string' },
      workers: { type: 'string', default: '1' },
      resume: { type: 'boolean' },
    },
  })
  const count = integer(v.count, 64)
  return {
    count,
    only: v.only === undefined ? null : integer(v.only, count),
    workers: integer(v.workers, 8),
    resume: !!v.resume,
  }
}
export function summarize(data, exit) {
  const passed = data.numPassedTests,
    failed = data.numFailedTests,
    total = data.numTotalTests
  if (
    ![passed, failed, total].every((x) => Number.isSafeInteger(x) && x >= 0) ||
    passed + failed > total ||
    !Array.isArray(data.testResults) ||
    !data.testResults.length ||
    passed + failed === 0
  )
    throw Error('Invalid or empty test selection')
  const failures = data.testResults
    .filter((r) => r.status === 'failed')
    .map((r) => relative(root, r.name).replaceAll('\\', '/'))
  if (failures.some((name) => !name || name.startsWith('..') || name.includes(':')))
    throw Error('Invalid suite path')
  const status =
    exit === 0 && data.success === true && !failed && !failures.length ? 'PASS' : 'FAIL'
  return {
    status,
    files: data.testResults.length,
    total,
    passed,
    failed,
    other: total - passed - failed,
    failures,
  }
}
export function reusable(record, key, shard) {
  return (
    record?.key === key &&
    record.shard === shard &&
    record.status === 'PASS' &&
    record.exit === 0 &&
    record.passed > 0 &&
    record.failed === 0 &&
    record.other >= 0 &&
    record.total === record.passed + record.other &&
    record.files > 0 &&
    record.failures?.length === 0
  )
}
export function pnpmPath(env) {
  if (!env.npm_execpath) throw Error('Launch with pnpm exec node harness-lab/src/shards.mjs')
  return env.npm_execpath
}
function main() {
  const { count, only, workers, resume } = selection(process.argv.slice(2))
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
  if (git('status', '--porcelain', '--untracked-files=normal'))
    throw Error('Use a clean checkout for reproducible results')
  const tree = git('rev-parse', 'HEAD^{tree}')
  const input = {
    tree,
    pnpm: createHash('sha256').update(pnpmPath(process.env)).digest('hex'),
    count,
    workers,
    platform: process.platform,
    arch: process.arch,
    node: process.version,
  }
  const key = createHash('sha256').update(JSON.stringify(input)).digest('hex')
  const directory = resolve(root, 'harness-lab/raw/units', key)
  mkdirSync(directory, { recursive: true })
  const env = {
    npm_execpath: pnpmPath(process.env),
    PATH: process.env.PATH,
    DSH_TELEMETRY_DISABLED: '1',
    NO_COLOR: '1',
  }
  for (const k of [
    'HOME',
    'USERPROFILE',
    'SystemRoot',
    'ComSpec',
    'PATHEXT',
    'TEMP',
    'TMP',
    'TMPDIR',
    'LOCALAPPDATA',
    'APPDATA',
    'ProgramFiles',
    'ProgramFiles(x86)',
    'LANG',
    'LC_ALL',
    'SHELL',
    'USER',
    'USERNAME',
    'CI',
    'RUNNER_OS',
  ])
    if (process.env[k]) env[k] = process.env[k]
  for (let i = 1; i <= count; i++) {
    if (only !== null && i !== only) continue
    const shard = i + '/' + count
    const out = resolve(directory, i + '.json')
    if (resume && existsSync(out)) {
      try {
        if (reusable(JSON.parse(readFileSync(out, 'utf8')), key, shard)) {
          console.log('Reuse', shard)
          continue
        }
      } catch {}
    }
    const start = Date.now()
    const token = i + '-' + start
    const raw = resolve(directory, token + '.vitest')
    const args = [
      'node_modules/vitest/vitest.mjs',
      'run',
      '--shard=' + shard,
      '--maxWorkers=' + workers,
      '--reporter=json',
      '--outputFile=' + raw,
    ]
    console.log(new Date().toISOString(), 'Start', shard)
    const result = spawnSync(process.execPath, args, {
      cwd: root,
      env: { ...env, DSH_HOME: resolve(directory, 'home-' + token) },
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    })
    writeFileSync(raw + '.log', (result.stdout ?? '') + (result.stderr ?? ''), {
      mode: 0o600,
    })
    let summary
    try {
      summary = summarize(JSON.parse(readFileSync(raw, 'utf8')), result.status)
    } catch {
      summary = {
        status: 'BLOCKED',
        reason: result.error?.code ?? result.signal ?? 'Missing or invalid Vitest result',
      }
    }
    const record = {
      ...input,
      key,
      shard,
      elapsedMs: Date.now() - start,
      exit: result.status,
      ...summary,
    }
    writeFileSync(out + '.tmp', JSON.stringify(record, null, 2) + '\n')
    renameSync(out + '.tmp', out)
    console.log('End', shard, summary.status, summary.passed, summary.failed)
    if (summary.status !== 'PASS') {
      console.error(summary.failures ?? summary.reason)
      process.exitCode = 1
    }
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
