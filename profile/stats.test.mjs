import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { summarize, topLanguages, parseViews, range } from './stats.mjs'
import { draw, width } from './draw.mjs'

const days = (start, counts) => counts.map((count, i) => ({ date: new Date(Date.parse(start) + i * 864e5).toISOString().slice(0, 10), count }))
const saved = JSON.parse(readFileSync(new URL('stats.json', import.meta.url), 'utf8'))

test('a streak still counts while today is empty', () => {
  const s = summarize(days('2026-03-01', [1, 0, 2, 3, 0]))
  assert.deepEqual(s.current, { days: 2, from: '2026-03-03', to: '2026-03-04' })
  assert.equal(s.total, 6)
  assert.equal(s.since, '2026-03-01')
})
test('a streak includes today, and ends after a full quiet day', () => {
  assert.equal(summarize(days('2026-03-01', [0, 2, 3, 4])).current.days, 3)
  assert.equal(summarize(days('2026-03-01', [5, 5, 0, 0])).current.days, 0)
})
test('streaks cross into a new year, and years add up', () => {
  const s = summarize(days('2025-12-30', [1, 2, 3, 4]))
  assert.deepEqual(s.longest, { days: 4, from: '2025-12-30', to: '2026-01-02' })
  assert.deepEqual(s.years, [[2025, 3], [2026, 7]])
})
test('only the last four years and 30 days are shown', () => {
  const s = summarize(days('2020-01-01', Array(2500).fill(1)))
  assert.equal(s.years.length, 4)
  assert.equal(s.recent.length, 30)
})
test('date ranges stay clear about the year', () => {
  const today = '2026-12-31'
  assert.equal(range({ from: '2026-12-22', to: '2026-12-30' }, today), 'Dec 22 to Dec 30')
  assert.equal(range({ from: '2025-04-17', to: '2025-05-22' }, today), 'Apr 17 to May 22, 2025')
  assert.equal(range({ from: '2025-12-30', to: '2026-01-02' }, today), 'Dec 30, 2025 to Jan 2, 2026')
  assert.equal(range({ from: '2026-12-31', to: '2026-12-31' }, today), 'Dec 31')
})
test('languages weigh repos equally and leave markup out', () => {
  assert.deepEqual(topLanguages([{ Java: 1e6, HTML: 1e6 }, { Python: 10 }, {}]), [['Python', 66.7], ['Java', 33.3]])
  assert.throws(() => topLanguages([{ HTML: 5 }]))
})
test('views are read from the badge, and junk is refused', () => {
  assert.equal(parseViews('<text x="1">Profile views</text><text>4,640</text>'), 4640)
  assert.throws(() => parseViews('<html>Service down</html>'))
})
test('every image exists in all four versions and has no broken numbers', () => {
  const quiet = { ...saved, views: 1234567, current: { days: 0, from: null, to: null }, recent: saved.recent.map(d => [d[0], 0]), years: [[2026, 0]], languages: [['Objective-C++', 100]] }
  for (const s of [saved, quiet]) {
    const files = draw(s)
    for (const [name, svg] of Object.entries(files)) {
      assert.doesNotMatch(svg, /NaN|undefined|Infinity|null/, name)
      assert.ok(files[name.replace(/-(dark|light)/, m => m === '-dark' ? '-light' : '-dark')], name)
    }
  }
  assert.ok(width('Hello', 14, 'Regular') > 20)
})
test('the README only uses images that exist, and uses all of them', () => {
  const md = readFileSync(new URL('../README.md', import.meta.url), 'utf8')
  const used = new Set([...md.matchAll(/assets\/([\w-]+\.svg)/g)].map(m => m[1]))
  for (const name of used) assert.ok(existsSync(new URL('../assets/' + name, import.meta.url)), name)
  assert.deepEqual(readdirSync(new URL('../assets/', import.meta.url)).filter(f => !used.has(f)), [])
})
test('phone images stay on small screens when a visitor picks a fixed GitHub theme', () => {
  const md = readFileSync(new URL('../README.md', import.meta.url), 'utf8')
  const sources = [...md.matchAll(/<source media="([^"]+)" srcset="([^"]+)"/g)]
  assert.ok(sources.length)
  for (const [, media, file] of sources) assert.equal(media.includes('prefers-color-scheme: '), !file.includes('-phone'), file)
})
test('forks, private repositories and this repository do not count as languages', async t => {
  const repo = (name, more) => ({ name, fork: false, private: false, languages_url: 'https://api.github.com/langs/' + name, ...more })
  t.mock.method(globalThis, 'fetch', async url => {
    if (url.includes('/users/')) return Response.json([repo('luisalejandrobf'), repo('app'), repo('copy', { fork: true }), repo('secret', { private: true })])
    if (url.includes('/orgs/')) return Response.json([])
    return Response.json(url.endsWith('/app') ? { Java: 10 } : { JavaScript: 10 })
  })
  const { languages } = await import('./data.mjs')
  assert.deepEqual(await languages(), [['Java', 100]])
})
