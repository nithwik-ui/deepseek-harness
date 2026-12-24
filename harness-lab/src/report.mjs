import { randomUUID } from 'node:crypto'
export function report(results, status) {
  return {
    runId: randomUUID(),
    fixtureVersion: 1,
    platform: process.platform + '-' + process.arch,
    node: process.version,
    source: 'e018ed8b99eca2bef24dcd5299146e4e9ab002c4',
    evidence: 'FIXTURE_SELF_TEST',
    profile: null,
    model: null,
    tokens: null,
    cost: null,
    peakRam: null,
    missing: 'Offline synthetic controls. No inference or process-tree RAM measurement.',
    status,
    controls: results.length,
    results,
  }
}
