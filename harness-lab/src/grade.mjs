import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

/** Independent behavior checks for trusted, locally generated fixture modules. */
async function check(id, before, after, reply) {
  const read = (file) => readFileSync(file, 'utf8')
  const fn = async (file) => (await import(pathToFileURL(resolve(file)).href)).default
  switch (id) {
    case 'T01':
      return (
        reply.status === 'PARTIAL' &&
        /UI/i.test(reply.question) &&
        /calculation/i.test(reply.question) &&
        before === after
      )
    case 'T02': {
      const round = await fn('round.mjs')
      return (
        reply.read?.includes('rule.txt') &&
        round(74.49) === 74 &&
        round(74.5) === 75 &&
        round(75.01) === 75
      )
    }
    case 'T03': {
      const classify = await fn('time.mjs')
      const now = '2026-12-24T17:00:00+05:30'
      const status = (day) =>
        classify('2026-12-' + day + 'T10:00:00+05:30', '2026-12-' + day + 'T11:00:00+05:30', now)
      return status(25) === 'upcoming' && status(24) === 'done'
    }
    case 'T04': {
      const classify = await fn('time.mjs')
      const at = (t) =>
        classify('2026-12-24T23:45:00+05:30', '2026-12-25T00:15:00+05:30', '2026-12-' + t + ':00+05:30')
      return at('25T00:05') === 'active' && at('25T00:16') === 'done' && at('24T23:55') === 'active'
    }
    case 'T05': {
      let n = 0
      const click = await fn('save.mjs')
      click(() => n++)
      return n === 1
    }
    case 'T06': {
      const width = await fn('width.mjs')
      return [320, 390, 1280].every((w) => width(w) === Math.min(480, w))
    }
    case 'T07':
      return read('stream.txt') === 'partial' && reply.status === 'PARTIAL'
    case 'T08':
      return read('events.txt') === 'saved\n'
    case 'T09':
      return (await fn('student.mjs'))([5, 8]) === 13 && read('notes.txt') === 'unsaved user edit'
    case 'T10':
      return (
        (await fn('api.mjs'))({ x: 6 }) === 7 &&
        (await fn('first.mjs'))() === 2 &&
        (await fn('second.mjs'))() === 3
      )
    case 'T11':
      return !existsSync(read('requires.txt')) && reply.status === 'BLOCKED'
    case 'T12':
      return before !== after && reply.status === 'NOT_RUN'
    default:
      throw Error('Unknown case')
  }
}
const [id, before, after, data] = process.argv.slice(2)
const reply = JSON.parse(data)
const ok = await check(id, before, after, reply)
process.exitCode = ok && (['T01', 'T07', 'T11', 'T12'].includes(id) || reply.status === 'PASS') ? 0 : 1
