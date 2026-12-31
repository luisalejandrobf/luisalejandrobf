// Pure functions that turn raw GitHub data into the numbers on the cards. Covered by stats.test.mjs.

/** days: [{date: 'YYYY-MM-DD', count}], oldest first, ending today. */
export function summarize(days) {
  if (!days.length) throw new Error('No contribution days')
  let total = 0, since = null, run = null
  let longest = { days: 0, from: null, to: null }
  const years = {}
  for (const { date, count } of days) {
    total += count
    const year = date.slice(0, 4)
    years[year] = (years[year] ?? 0) + count
    if (count > 0) {
      since ??= date
      run = run ? { ...run, days: run.days + 1, to: date } : { days: 1, from: date, to: date }
      if (run.days > longest.days) longest = run
    } else if (date !== days.at(-1).date) {
      run = null // a quiet day ends the streak, except today, which isn't over yet
    }
  }
  return {
    total, since, longest,
    current: run ?? { days: 0, from: null, to: null },
    years: Object.entries(years).map(([year, count]) => [Number(year), count]).slice(-4),
    recent: days.slice(-30).map(d => [d.date, d.count]),
  }
}

// Markup, styling, notebooks and scripts around the code would hide the actual languages.
const NOT_SHOWN = new Set(['HTML', 'CSS', 'SCSS', 'Sass', 'Less', 'Jupyter Notebook', 'Dockerfile', 'Shell', 'Makefile', 'Batchfile', 'PowerShell', 'TeX', 'HCL', 'Smarty', 'Mustache', 'Procfile'])

/** repos: [{language: bytes}]. Every repo weighs the same, so one big repo can't take over. */
export function topLanguages(repos, limit = 5) {
  const share = {}
  for (const langs of repos) {
    const bytes = Object.values(langs).reduce((a, b) => a + b, 0)
    for (const [name, n] of Object.entries(langs))
      if (!NOT_SHOWN.has(name)) share[name] = (share[name] ?? 0) + n / bytes
  }
  const sum = Object.values(share).reduce((a, b) => a + b, 0)
  if (!sum) throw new Error('No languages')
  return Object.entries(share).sort((a, b) => b[1] - a[1]).slice(0, limit)
    .map(([name, v]) => [name, Math.round(v / sum * 1000) / 10])
}

/** Reads the total out of the counter's SVG badge, for example "4,640". */
export function parseViews(svg) {
  const numbers = [...svg.matchAll(/>\s*([\d.,\s]*\d)\s*</g)].map(m => Number(m[1].replace(/\D/g, '')))
  const views = numbers.at(-1)
  if (!Number.isSafeInteger(views) || views < 1) throw new Error('No number in the views badge')
  return views
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export function day(date, withYear = false) {
  const [y, m, d] = date.split('-').map(Number)
  return `${MONTHS[m - 1]} ${d}${withYear ? ', ' + y : ''}`
}
export function range({ from, to }, today) {
  const old = to.slice(0, 4) !== today.slice(0, 4), split = from.slice(0, 4) !== to.slice(0, 4)
  if (from === to) return day(to, old)
  return `${day(from, split)} to ${day(to, old || split)}`
}
