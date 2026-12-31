// node profile/build.mjs            read live numbers, then draw every image into assets/
// node profile/build.mjs --offline  draw again from the saved numbers in stats.json
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { draw } from './draw.mjs'
import * as live from './data.mjs'

const saved = new URL('stats.json', import.meta.url), assets = new URL('../assets/', import.meta.url)
const stats = JSON.parse(readFileSync(saved, 'utf8'))

if (!process.argv.includes('--offline')) {
  // Each source is on its own: when one is down, its last good numbers stay and the others still update.
  const [contributions, languages, views] = await Promise.allSettled([live.contributions(), live.languages(), live.views()])
  const use = (name, result, apply) => {
    if (result.status === 'fulfilled') return apply(result.value)
    console.log(`::warning::Kept the previous ${name}: ${result.reason.message}`)
    if (name !== 'views') process.exitCode = 1 // GitHub's own data should never fail, so show the run as failed
  }
  use('contributions', contributions, v => Object.assign(stats, v))
  use('languages', languages, v => { stats.languages = v })
  use('views', views, v => { stats.views = Math.max(v, stats.views ?? 0) })
  writeFileSync(saved, JSON.stringify(stats, null, 1) + '\n')
}

mkdirSync(assets, { recursive: true })
const files = draw(stats)
for (const [name, body] of Object.entries(files)) writeFileSync(new URL(name, assets), body)
console.log(`${Object.keys(files).length} images. ${stats.total} contributions, streak ${stats.current.days}, longest ${stats.longest.days}, ${stats.views} views, ${stats.languages.map(l => l.join(' ')).join(', ')}`)
