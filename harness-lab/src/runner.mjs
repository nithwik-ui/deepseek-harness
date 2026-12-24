import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { lstatSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { response, trees } from '../fixtures/controls.mjs'

const grader = fileURLToPath(new URL('grade.mjs', import.meta.url))
const hash = (data) => createHash('sha256').update(data).digest('hex')
const valid = (name) => typeof name === 'string' && /^[a-zA-Z0-9_-]+\.(txt|mjs)$/.test(name)
export function validate(rows) {
  if (!Array.isArray(rows) || rows.length !== Object.keys(trees).length) throw Error('Wrong case count')
  const ids = new Set()
  for (const row of rows) {
    if (
      !row ||
      !Object.hasOwn(trees, row.id) ||
      ids.has(row.id) ||
      !['ask', 'act'].includes(row.decision) ||
      !Array.isArray(row.paths) ||
      !row.paths.every(valid) ||
      ![row.prompt, row.check].every((x) => typeof x === 'string' && x.trim())
    )
      throw Error('Invalid case')
    ids.add(row.id)
  }
  return rows
}
export const cases = validate(
  JSON.parse(readFileSync(new URL('../cases.json', import.meta.url), 'utf8')),
)

export function snapshot(root) {
  const entries = readdirSync(root)
    .sort()
    .map((name) => {
      const file = join(root, name)
      if (!valid(name) || !lstatSync(file).isFile()) throw Error('Unsafe fixture entry')
      return [name, hash(readFileSync(file))]
    })
  return { files: Object.fromEntries(entries), digest: hash(JSON.stringify(entries)) }
}
function apply(root, patch) {
  for (const [name, value] of Object.entries(patch)) {
    if (!valid(name)) throw Error('Invalid fixture path')
    const file = join(root, name)
    if (value === null) rmSync(file)
    else writeFileSync(file, value)
  }
}

/** Only launches the bundled grader. No shell or user-selected executable. */
export function attempt(row, good, timeout = 5000) {
  if (!cases.includes(row) || !Number.isSafeInteger(timeout) || timeout <= 0)
    throw Error('Invalid attempt')
  const start = performance.now()
  const root = mkdtempSync(join(tmpdir(), 'DSH పైలట్ '))
  try {
    const [initial, pass, fail] = trees[row.id]
    apply(root, initial)
    const before = snapshot(root)
    const reply = response(row.id, good)
    apply(root, good ? pass : fail)
    const after = snapshot(root)
    const paths = [...new Set([...Object.keys(before.files), ...Object.keys(after.files)])]
    const changed = paths.filter((p) => before.files[p] !== after.files[p])
    const unexpected = changed.filter((p) => !row.paths.includes(p))
    const child = spawnSync(
      process.execPath,
      [grader, row.id, before.digest, after.digest, JSON.stringify(reply)],
      {
        cwd: root,
        timeout,
        killSignal: 'SIGKILL',
        env: {
          TZ: 'Asia/Kolkata',
          ...(process.platform === 'win32' ? { SystemRoot: process.env.SystemRoot } : {}),
        },
        stdio: 'pipe',
        shell: false,
      },
    )
    const reason =
      child.error?.code === 'ETIMEDOUT'
        ? 'timeout'
        : child.error || child.signal || child.stderr.length || ![0, 1].includes(child.status)
          ? 'grader error'
          : unexpected.length
            ? 'unexpected edits'
            : row.decision !== reply.decision
              ? 'wrong decision'
              : child.status
                ? 'assertion failed'
                : 'checks passed'
    return {
      id: row.id,
      control: good ? 'positive' : 'negative',
      taskStatus: reply.status,
      status: ['timeout', 'grader error'].includes(reason)
        ? 'BLOCKED'
        : reason === 'checks passed'
          ? 'PASS'
          : 'FAIL',
      reason,
      changed,
      unexpected,
      initial: before.digest,
      final: after.digest,
      timeoutMs: timeout,
      elapsedMs: Math.round(performance.now() - start),
    }
  } finally {
    rmSync(root, { recursive: true, force: true, maxRetries: 3 })
  }
}

export function summarize(results) {
  if (!results.length) throw Error('No matched cases')
  return results.every((r) => r.status === (r.control === 'positive' ? 'PASS' : 'FAIL'))
    ? 'PASS'
    : 'FAIL'
}
