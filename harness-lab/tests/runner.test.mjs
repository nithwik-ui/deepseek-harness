import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, symlinkSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { cases, attempt, snapshot, summarize, validate } from '../src/runner.mjs'
import { report } from '../src/report.mjs'

for (const row of cases)
  test(row.id + ' accepts only the correct control', () => {
    const good = attempt(row, true),
      bad = attempt(row, false)
    assert.equal(good.status, 'PASS')
    assert.equal(bad.status, 'FAIL')
    assert.equal(good.initial, bad.initial)
    if (row.id === 'T09') assert.deepEqual(bad.unexpected, ['notes.txt', 'staff.mjs'])
    if (row.id === 'T11') assert.equal(good.taskStatus, 'BLOCKED')
    if (row.id === 'T12') assert.notEqual(good.initial, good.final)
  })
test('reject malformed metadata, unsafe paths and duplicate IDs', () => {
  for (const change of [
    { id: 'T02' },
    { prompt: 0 },
    { paths: ['../x.txt'] },
    { paths: ['c:/x.txt'] },
    { paths: ['x\\y.txt'] },
  ])
    assert.throws(() => validate([{ ...cases[0], ...change }, ...cases.slice(1)]))
})
test('timeout cannot masquerade as expected failure', () => {
  const result = attempt(cases[0], false, 1)
  assert.equal(result.reason, 'timeout')
  assert.equal(summarize([result]), 'FAIL')
})
test('empty selection fails', () => assert.throws(() => summarize([])))
test('refuse linked directory', () => {
  const root = mkdtempSync(join(tmpdir(), 'lab '))
  try {
    symlinkSync(tmpdir(), join(root, 'outside.txt'), process.platform === 'win32' ? 'junction' : 'dir')
    assert.throws(() => snapshot(root), /Unsafe/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
test('report omits private content and unavailable counters', () => {
  const data = report([attempt(cases[8], false)], 'FAIL')
  for (const field of ['cost', 'tokens', 'peakRam']) assert.equal(data[field], null)
  for (const value of ['unsaved user edit', tmpdir(), process.cwd()])
    assert.ok(!JSON.stringify(data).includes(value))
})
test('CLI exit codes distinguish pass, failed grade and invalid input', () => {
  const cli = fileURLToPath(new URL('../src/run.mjs', import.meta.url))
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' })
  assert.equal(run('--case', 'T03').status, 0)
  assert.equal(run('--case', 'T03', '--negative').status, 1)
  assert.equal(run('--case', 'T99').status, 2)
  assert.equal(run('--case', 'T03', '--mode', 'live').status, 2)
})
