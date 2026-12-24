import { cases, attempt, summarize } from './runner.mjs'
import { report } from './report.mjs'
import { parseArgs } from 'node:util'

function run() {
  const { values: v } = parseArgs({
    options: {
      list: { type: 'boolean' },
      'self-test': { type: 'boolean' },
      case: { type: 'string' },
      mode: { type: 'string', default: 'fixture' },
      negative: { type: 'boolean' },
    },
  })
  if (
    v.mode !== 'fixture' ||
    [v.list, v['self-test'], v.case].filter(Boolean).length !== 1 ||
    (v.negative && !v.case)
  )
    throw Error('Invalid arguments')
  if (v.list) return cases
  const row = cases.find((r) => r.id === v.case)
  if (v['self-test']) {
    const results = cases.flatMap((c) => [attempt(c, true), attempt(c, false)])
    return report(results, summarize(results))
  }
  if (!row) throw Error('Unknown case')
  const result = attempt(row, !v.negative)
  return report([result], result.status)
}
try {
  const result = run()
  console.log(JSON.stringify(result, null, 2))
  if (result.status && result.status !== 'PASS') process.exitCode = 1
} catch {
  console.error('Cannot run. Use --list, --self-test or --case T03 [--negative] [--mode fixture].')
  process.exitCode = 2
}
