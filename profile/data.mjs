// Reads the live numbers. Needs GITHUB_TOKEN, the free token every Action run already has.
import { summarize, topLanguages, parseViews } from './stats.mjs'

const USER = 'luisalejandrobf', OWNERS = [`users/${USER}`, 'orgs/ALIE-PUJ']
const headers = { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, 'user-agent': 'profile-readme' }

async function retry(fn, tries = 3) {
  for (let i = 1; ; i++) {
    try { return await fn() } catch (e) {
      if (i >= tries) throw e
      await new Promise(r => setTimeout(r, 3000 * i))
    }
  }
}
const get = (url, init = {}) => retry(async () => {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(20000) })
  if (!res.ok) throw new Error(`${new URL(url).host} answered ${res.status}`)
  return res
})
async function graphql(query, variables) {
  const res = await get('https://api.github.com/graphql', { method: 'POST', headers, body: JSON.stringify({ query, variables }) })
  const { data, errors } = await res.json()
  if (errors) throw new Error(errors.map(e => e.message).join('; '))
  return data.user
}

export async function contributions(now = new Date()) {
  const { createdAt } = await graphql('query($u:String!){user(login:$u){createdAt}}', { u: USER })
  const days = []
  for (let y = Number(createdAt.slice(0, 4)); y <= now.getUTCFullYear(); y++) {
    const end = `${y}-12-31T23:59:59Z`
    const user = await graphql(`query($u:String!,$from:DateTime!,$to:DateTime!){user(login:$u){contributionsCollection(from:$from,to:$to){
      contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}`,
      { u: USER, from: `${y}-01-01T00:00:00Z`, to: y === now.getUTCFullYear() ? now.toISOString() : end })
    for (const week of user.contributionsCollection.contributionCalendar.weeks)
      for (const d of week.contributionDays)
        if (d.date.startsWith(String(y)) && d.date <= now.toISOString().slice(0, 10)) days.push({ date: d.date, count: d.contributionCount })
  }
  return summarize(days.sort((a, b) => a.date.localeCompare(b.date)))
}

export async function languages() {
  const repos = []
  for (const owner of OWNERS)
    for (const repo of await (await get(`https://api.github.com/${owner}/repos?per_page=100`, { headers })).json())
      // This repository is left out, or the scripts that draw the cards would count as one of the languages.
      if (!repo.fork && !repo.private && repo.name !== USER) repos.push(await (await get(repo.languages_url, { headers })).json())
  return topLanguages(repos)
}

// The README itself loads this counter invisibly on every visit. Reading the total here doesn't count as a visit.
export const views = async () => parseViews(await (await get(`https://komarev.com/ghpvc/?username=${USER}`)).text())
