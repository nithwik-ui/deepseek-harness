/** Check repeatability without comparing elapsed time or random run identifiers. */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { cases } from './runner.mjs'

function normalized(file) {
  const { runId, results, ...report } = JSON.parse(readFileSync(file, 'utf8'))
  assert.equal(report.status, 'PASS')
  assert.equal(report.evidence, 'FIXTURE_SELF_TEST')
  assert.equal(results.length, 2 * cases.length)
  assert.deepEqual(
    results.map((r) => [r.id, r.control, r.status]),
    cases.flatMap((c) => [
      [c.id, 'positive', 'PASS'],
      [c.id, 'negative', 'FAIL'],
    ]),
  )
  return { runId, data: { ...report, results: results.map(({ elapsedMs, ...rest }) => rest) } }
}
const [a, b] = process.argv.slice(2).map(normalized)
assert.notEqual(a.runId, b.runId)
assert.deepEqual(a.data, b.data)
console.log('Two distinct runs match on all 24 controls.')
