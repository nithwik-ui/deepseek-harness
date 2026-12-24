import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pnpmPath, selection, summarize, reusable } from '../src/shards.mjs'
const data = {
  numPassedTests: 2,
  numFailedTests: 0,
  numTotalTests: 3,
  success: true,
  testResults: [{ name: resolve('unit.spec.ts'), status: 'passed' }],
}
test('allow only a valid shard and bounded workers', () => {
  assert.deepEqual(selection(['--count', '4', '--only', '2', '--resume']), {
    count: 4,
    only: 2,
    workers: 1,
    resume: true,
  })
  for (const arg of ['--count=0', '--workers=9', '--only=13', '--only=../a', '--fake'])
    assert.throws(() => selection([arg]))
})
test('reject missing and empty evidence', () => {
  for (const wrong of [
    { numPassedTests: 0 },
    { numTotalTests: 0 },
    { testResults: [] },
    { numFailedTests: -1 },
  ])
    assert.throws(() => summarize({ ...data, ...wrong }, 0))
})
test('record failed suite with no failing assertions and nonzero process exits', () => {
  assert.equal(summarize(data, 1).status, 'FAIL')
  assert.equal(summarize({ ...data, success: false }, 0).status, 'FAIL')
  const result = summarize(
    { ...data, testResults: [{ ...data.testResults[0], status: 'failed' }] },
    0,
  )
  assert.equal(result.status, 'FAIL')
  assert.deepEqual(result.failures, ['unit.spec.ts'])
})
test('resume accepts only successful completed groups for the same tree and options', () => {
  const ok = { ...summarize(data, 0), exit: 0, key: 'aa', shard: '2/4' }
  assert.ok(reusable(ok, 'aa', '2/4'))
  for (const mod of [
    { exit: 1 },
    { status: 'BLOCKED' },
    { key: 'bb' },
    { shard: '1/4' },
    { failed: 1 },
    { passed: 0 },
    { total: 99 },
    { failures: ['fail'] },
  ])
    assert.ok(!reusable({ ...ok, ...mod }, 'aa', '2/4'))
})

test('require the pnpm entrypoint used by build-tool tests', () => {
  assert.throws(() => pnpmPath({}), /pnpm exec/)
  assert.equal(pnpmPath({ npm_execpath: '/bin/pnpm' }), '/bin/pnpm')
})
