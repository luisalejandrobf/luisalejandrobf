// Draws every image in the README. Text is drawn as outlines because GitHub doesn't load fonts inside images.
import { readFileSync } from 'node:fs'
import { day, range } from './stats.mjs'

const load = name => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'))
const FONT = load('font.json'), ICONS = load('icons.json'), BADGES = load('badges.json')

// GitHub's own colors (Primer), so the cards look native in both modes.
const THEMES = {
  dark: { bg: '#0d1117', line: '#3d444d', ink: '#f0f6fc', muted: '#9198a1', blue: '#4493f8', shadow: '#1f6feb', tile: '#121d2f', linkedin: '#38bdf8', ramp: ['#4493f8', '#1f6feb', '#79c0ff', '#1a4a8f', '#59616b'] },
  light: { bg: '#ffffff', line: '#d1d9e0', ink: '#1f2328', muted: '#59636e', blue: '#0969da', shadow: '#54aeff', tile: '#ddf4ff', linkedin: '#0a66c2', ramp: ['#0969da', '#54aeff', '#0a3069', '#80ccff', '#afb8c1'] },
}

const n1 = n => +n.toFixed(1)
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const num = n => n.toLocaleString('en-US')
const glyph = (weight, c) => FONT[weight][c] ?? FONT[weight]['?']
export const width = (s, size, weight) => [...s].reduce((w, c) => w + glyph(weight, c)[0], 0) * size / FONT.unitsPerEm

/** anchor: 0 = starts at x, .5 = centered on x, 1 = ends at x. max shrinks text that would be wider. */
function text(s, x, y, size, weight, color, { anchor = 0, max = Infinity } = {}) {
  s = String(s)
  size = Math.min(size, size * max / width(s, size, weight))
  const k = size / FONT.unitsPerEm
  let pen = x - width(s, size, weight) * anchor, d = ''
  for (const c of s) {
    const [advance, path] = glyph(weight, c)
    let isX = true
    d += path.replace(/[A-Z]|-?\d+/g, t => {
      if (/[A-Z]/.test(t)) { isX = true; return t }
      const v = n1(Number(t) * k + (isX ? pen : y)); isX = !isX
      return ' ' + v
    })
    pen += advance * k
  }
  return `<path fill="${color}" d="${d}"/>`
}

const card = (x, y, w, h, t) => `<rect x="${x + .5}" y="${y + .5}" width="${n1(w - 1)}" height="${h - 1}" rx="8" fill="${t.bg}" stroke="${t.line}"/>`
const at = (x, y, body) => `<g transform="translate(${n1(x)} ${n1(y)})">${body}</g>`
const icon = (name, color, x, y, size, stroke = 1.6) => `<path transform="translate(${n1(x)} ${n1(y)}) scale(${size / 24})" stroke="${color}" stroke-width="${n1(stroke * 24 / size)}" d="${ICONS[name]}"/>`
const logo = (name, color, x, y, size) => `<path transform="translate(${n1(x)} ${n1(y)}) scale(${n1(size / 24 * 10) / 10})" fill="${color}" d="${ICONS[name]}"/>`
const iconTile = (name, t, x, y, size) => `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="8" fill="${t.tile}"/>` + icon(name, t.blue, x + size * .21, y + size * .21, size * .58)
const svg = (w, h, label, body, css = '') => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="${esc(label)}">${css ? `<style>${css}@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>` : ''}${body}</svg>\n`

// ---- the handle: a hand-built dot alphabet, 20 rows tall. Each letter: width, filled blocks [x, y, w, h], dots cut off
const LETTERS = {
  l: [3, [[0, 0, 3, 16]]],
  u: [9, [[0, 5, 3, 11], [6, 5, 3, 11], [0, 14, 9, 2]], [[0, 15]]],
  i: [3, [[0, 5, 3, 11], [0, 0, 3, 3]]],
  s: [9, [[0, 5, 9, 2], [0, 5, 3, 6], [0, 9, 9, 3], [6, 10, 3, 6], [0, 14, 9, 2]], [[0, 5], [8, 5], [0, 11], [8, 9], [0, 15], [8, 15]]],
  a: [9, [[0, 5, 9, 2], [6, 5, 3, 11], [0, 9, 9, 2], [0, 9, 3, 7], [0, 14, 9, 2]], [[0, 5], [8, 5], [0, 9], [0, 15]]],
  e: [9, [[0, 5, 3, 11], [0, 5, 9, 2], [6, 5, 3, 6], [0, 9, 9, 2], [0, 14, 9, 2]], [[0, 5], [8, 5], [0, 15], [8, 15]]],
  j: [5, [[2, 5, 3, 15], [2, 0, 3, 3], [0, 18, 5, 2]], [[4, 19]]],
  n: [9, [[0, 5, 3, 11], [0, 5, 9, 2], [6, 5, 3, 11]], [[8, 5]]],
  d: [9, [[6, 0, 3, 16], [0, 5, 3, 11], [0, 5, 9, 2], [0, 14, 9, 2]], [[0, 5], [0, 15]]],
  r: [7, [[0, 5, 3, 11], [3, 5, 4, 3]], [[6, 7]]],
  o: [9, [[0, 5, 3, 11], [6, 5, 3, 11], [0, 5, 9, 2], [0, 14, 9, 2]], [[0, 5], [8, 5], [0, 15], [8, 15]]],
  b: [9, [[0, 0, 3, 16], [6, 5, 3, 11], [0, 5, 9, 2], [0, 14, 9, 2]], [[8, 5], [8, 15]]],
  f: [7, [[1, 0, 3, 16], [1, 0, 6, 2], [0, 5, 6, 2]], [[1, 0]]],
}
const DOTS = [], COLUMNS = 139
let column = 0
for (const c of 'luisalejandrobf') {
  const [w, blocks, cut = []] = LETTERS[c], on = new Set()
  for (const [x, y, bw, bh] of blocks) for (let i = x; i < x + bw; i++) for (let j = y; j < y + bh; j++) on.add(`${i},${j}`)
  for (const dot of cut) on.delete(String(dot))
  for (const dot of on) { const [i, j] = dot.split(',').map(Number); DOTS.push([column + i, j]) }
  column += w + 2
}

function header(t, phone) {
  const W = phone ? 340 : 846, H = phone ? 190 : 286, pad = phone ? 18 : 34, top = phone ? 58 : 78
  const s = (W - 2 * pad) / COLUMNS, size = phone ? 13.5 : 17, lead = phone ? 19 : 26, base = top + s * 20 + (phone ? 28 : 40)
  const d = DOTS.map(([c, r]) => `M${n1(pad + s / 2 + c * s)} ${n1(top + s / 2 + r * s)}h0`).join('')
  const lines = phone
    ? ['Software Engineer building AI tools that empower', 'people, while owning the cloud-native platforms', 'behind them @ ']
    : ['Software Engineer building AI tools that empower people,', 'while owning the cloud-native platforms behind them @ ']
  const last = lines.length - 1
  // The light drifts, so the blue shadow swings slowly from one side to the other.
  const css = [1, 2].map(k => {
    const r = `translate(${n1(s * k)}px,${n1(s * k)}px)`, l = `translate(${n1(-s * k)}px,${n1(s * k)}px)`
    return `.s${k}{transform:${r};animation:s${k} 6s ease-in-out infinite alternate}@keyframes s${k}{0%,8%{transform:${r}}92%,100%{transform:${l}}}`
  }).join('')
  return svg(W, H, "Hi, I'm Luis Alejandro Bravo Ferreira, luisalejandrobf", card(0, 0, W, H, t)
    + `<defs><path id="d" d="${d}"/></defs>`
    + [2, 1].map(k => `<g class="s${k}"><use href="#d" stroke="${t.shadow}" stroke-width="${n1(s * .5)}"/></g>`).join('')
    + `<use href="#d" stroke="${t.ink}" stroke-width="${n1(s * .87)}"/>`
    + text("Hi, I'm Luis Alejandro Bravo Ferreira", pad, top - (phone ? 20 : 26), phone ? 16.5 : 23, 'Medium', t.blue)
    + lines.map((line, i) => text(line, pad, base + i * lead, size, 'Regular', t.muted)).join('')
    + text('Amadeus.', pad + width(lines[last], size, 'Regular'), base + last * lead, size, 'SemiBold', t.ink), css)
}

// ---- empty images that keep cards apart. The space can't be part of a card, or it would be clickable too.
const spacer = (w, h) => svg(w, h, '', '')

// ---- link row. In the README: website 54%, tiles 14%, spacers 1.3%. These sizes give them all one height.
function website(t, phone) {
  const W = phone ? 183.6 : 456.8, H = phone ? 60 : 80, nudge = 'animation:a 4s ease-in-out infinite}@keyframes a{0%,70%,100%{transform:translate(0,0)}82%{transform:translate(3px,-3px)}}'
  return svg(W, H, 'Personal portfolio. Visit my website.', card(0, 0, W, H, t)
    + (phone ? '' : iconTile('globe', t, 18, 18, 44))
    + text('Personal portfolio', phone ? 12 : 78, phone ? 27 : 37, phone ? 14.5 : 19, 'SemiBold', t.ink)
    + text('Visit my website', phone ? 12 : 78, phone ? 45 : 59, phone ? 12.5 : 15, 'Regular', t.muted)
    + `<g class="a">${phone ? icon('arrow', t.blue, 156, 21, 18, 1.8) : icon('arrow', t.blue, W - 48, 27, 26, 1.9)}</g>`, '.a{' + nudge)
}
function linkTile(t, phone, what, views) {
  const W = phone ? 47.6 : 118.4, H = phone ? 60 : 80, mid = W / 2, name = { linkedin: 'LinkedIn', email: 'Email', views: 'Views' }[what]
  const label = c => text(name, mid, phone ? 45 : 61, phone ? 10 : 14, 'Medium', c, { anchor: .5, max: W - 4 })
  return svg(W, H, what === 'views' ? `${num(views)} profile views` : name, card(0, 0, W, H, t) + (what === 'views'
    ? text(num(views), mid, phone ? 28 : 37, phone ? 13.5 : 21, 'SemiBold', t.blue, { anchor: .5, max: W - 6 }) + label(t.muted)
    : logo(what, what === 'linkedin' ? t.linkedin : '#EA4335', mid - (phone ? 9 : 11), phone ? 13 : 17, phone ? 18 : 22) + label(t.ink)))
}

// ---- ALIE and its repositories
function alie(t, phone) {
  const W = phone ? 340 : 846, H = phone ? 126 : 96
  const lines = phone ? ['Open-source academic AI assistant with local', 'LLMs, RAG (LangChain, Milvus, Pinecone),', 'fine-tuning and quantization'] : ['Open-source academic AI assistant with local LLMs, RAG (LangChain, Milvus, Pinecone),', 'fine-tuning and quantization']
  return svg(W, H, 'ALIE. ' + lines.join(' '), card(0, 0, W, H, t) + (phone
    ? iconTile('cap', t, 14, 14, 36) + text('ALIE', 62, 39, 19, 'SemiBold', t.blue) + lines.map((l, i) => text(l, 14, 72 + i * 19, 14, 'Regular', t.muted)).join('')
    : iconTile('cap', t, 18, 22, 52) + text('ALIE', 86, 37, 19, 'SemiBold', t.blue) + lines.map((l, i) => text(l, 86, 59 + i * 20, 14.5, 'Regular', t.muted)).join('')))
}
const REPOS = {
  ia: ['ALIE_IA', ['Core logic of', 'the chat agent']],
  frontend: ['ALIE_Frontend', ['The chat interface', 'for students']],
  bd: ['ALIE_BD', ['Relational, document', 'and vector data']],
  k8s: ['ALIE_BaseDespliegueK8s', ['Kubernetes', 'deployment setup']],
}
// In the README: two cards at 49.3% with a 1.4% spacer between them, which is taller to keep the rows apart.
const REPO = { desktop: [417, 80], phone: [167.6, 112] }
function repo(t, phone, key) {
  const [name, lines] = REPOS[key], [W, H] = REPO[phone ? 'phone' : 'desktop']
  return svg(W, H, `${name}: ${lines.join(' ')}`, card(0, 0, W, H, t) + (phone
    ? iconTile(key, t, 12, 12, 30) + text(name, 12, 62, 13.5, 'SemiBold', t.blue, { max: W - 22 }) + lines.map((l, j) => text(l, 12, 80 + j * 16, 12.5, 'Regular', t.muted)).join('')
    : iconTile(key, t, 18, 18, 44) + text(name, 78, 37, 16.5, 'SemiBold', t.blue) + text(lines.join(' '), 78, 58, 14, 'Regular', t.muted)))
}

// ---- tech stack: one image per group, with its badges wrapped into rows. The group titles are text in the README.
// Each badge holds its official logo and the viewBox around it. A badge with "dark" and "light" colors uses them wherever its logo says currentColor.
function stack(t, phone, { title, badges }, theme) {
  const W = phone ? 340 : 846, gap = 6
  let x = 0, y = 4, body = ''
  for (const b of badges) {
    const w = n1(width(b.name, 13, 'Medium') + 44)
    if (x + w > W) { x = 0; y += 28 + gap }
    body += at(x, y, `<rect x=".5" y=".5" width="${n1(w - 1)}" height="27" rx="6" stroke="${t.line}"/><svg x="9" y="6" width="16" height="16" viewBox="${b.view}" fill="#000" stroke-linecap="butt" stroke-linejoin="miter"${b[theme] ? ` color="${b[theme]}"` : ''}>${b.icon}</svg>` + text(b.name, 32, 18.7, 13, 'Medium', t.ink))
    x += w + gap
  }
  // A solid background keeps the text readable if a phone's theme and the visitor's GitHub theme differ.
  if (phone) body = `<rect width="${W}" height="${y + 28}" fill="${t.bg}"/>` + body
  return svg(W, y + 28, `${title}: ${badges.map(b => b.name).join(', ')}`, body)
}

// ---- stats
function streakCard(t, w, s) {
  const c = [w * .171, w * .5, w * .829], max = w * .3, r = 33, len = 2 * Math.PI * r
  const column = (x, value, label, sub, y, size, color) => text(value, x, y, size, 'SemiBold', t.ink, { anchor: .5, max: size === 26 ? 48 : max }) + text(label, x, 133, 14, 'Medium', color, { anchor: .5, max }) + text(sub, x, 153, 12, 'Regular', t.muted, { anchor: .5, max })
  const now = s.current.days ? range(s.current, s.today) : 'Starts with a commit'
  return card(0, 0, w, 176, t) + `<path stroke="${t.line}" d="M${n1(w * .336)} 34v112M${n1(w * .664)} 34v112"/><circle cx="${c[1]}" cy="64" r="${r}" stroke="${t.line}" stroke-width="4"/>`
    + (s.current.days ? `<circle class="r" cx="${c[1]}" cy="64" r="${r}" stroke="${t.blue}" stroke-width="4" stroke-dasharray="${n1(len)}" transform="rotate(-90 ${c[1]} 64)"/>` : '')
    + column(c[0], num(s.total), 'Contributions', 'Since ' + day(s.since, true), 75, 30, t.ink)
    + column(c[1], num(s.current.days), 'Current streak', now, 73, 26, t.blue)
    + column(c[2], num(s.longest.days), 'Longest streak', range(s.longest, s.today), 75, 30, t.ink)
}
function languagesCard(t, w, s) {
  const total = s.languages.reduce((sum, l) => sum + l[1], 0), W = w - 48, col = W / 2 - 12
  let x = 24, bar = '', list = ''
  s.languages.forEach(([name, share], i) => {
    const part = W * share / total, X = 24 + (i % 2) * (W / 2 + 12), Y = 94 + (i >> 1) * 26
    bar += `<rect x="${n1(x)}" y="52" width="${n1(Math.max(2, part - (i < s.languages.length - 1 ? 3 : 0)))}" height="10" fill="${t.ramp[i]}"/>`
    list += `<circle cx="${X + 5}" cy="${Y - 5}" r="5" fill="${t.ramp[i]}"/>` + text(name, X + 18, Y, 14, 'Medium', t.ink, { max: col - 58 }) + text(Math.round(share) + '%', X + col, Y, 14, 'Regular', t.muted, { anchor: 1 })
    x += part
  })
  return card(0, 0, w, 176, t) + `<defs><clipPath id="b"><rect x="24" y="52" width="${W}" height="10" rx="5"/></clipPath></defs>` + text('Top languages', 24, 34, 15, 'SemiBold', t.ink) + `<g clip-path="url(#b)">${bar}</g>` + list
}
function bars(x, y, w, h, values, gap, color, t) {
  const bw = (w + gap) / values.length - gap, max = Math.max(1, ...values)
  return values.map((v, i) => {
    const bh = Math.max(2, v / max * h)
    return `<rect x="${n1(x + i * (bw + gap))}" y="${n1(y + h - bh)}" width="${n1(bw)}" height="${n1(bh)}" rx="${n1(Math.min(3, bh / 2))}" fill="${v ? color(i) : t.line}"/>`
  }).join('')
}
function activityCard(t, w, s, phone) {
  const pw = phone ? w - 48 : 367, x2 = phone ? 24 : w - 24 - pw, y2 = phone ? 176 : 0, bw = (pw + 24) / s.years.length - 24
  const counts = s.years.map(y => y[1]), top = Math.max(1, ...counts), recent = s.recent.map(d => d[1])
  return card(0, 0, w, phone ? 352 : 176, t) + text('Contributions by year', 24, 34, 15, 'SemiBold', t.ink)
    + bars(24, 70, pw, 62, counts, 24, i => i === counts.length - 1 ? t.ramp[0] : t.ramp[1], t)
    + s.years.map(([year, v], i) => {
      const x = 24 + i * (bw + 24) + bw / 2, y = 132 - Math.max(2, v / top * 62)
      return text(num(v), x, y - 7, 13, 'Medium', t.ink, { anchor: .5 }) + text(year, x, 152, 13, 'Regular', t.muted, { anchor: .5 })
    }).join('')
    + `<path stroke="${t.line}" d="${phone ? `M24 176.5h${pw}` : `M${w / 2} 28v120`}"/>`
    + text('Last 30 days', x2, y2 + 34, 15, 'SemiBold', t.ink) + text(num(recent.reduce((a, b) => a + b, 0)) + ' contributions', x2 + pw, y2 + 34, 14, 'Regular', t.muted, { anchor: 1 })
    + bars(x2, y2 + 54, pw, 78, recent, 4, () => t.ramp[0], t)
    + text(day(s.recent[0][0]), x2, y2 + 152, 13, 'Regular', t.muted) + text(day(s.recent.at(-1)[0]), x2 + pw, y2 + 152, 13, 'Regular', t.muted, { anchor: 1 })
}
function stats(t, phone, s) {
  s = { ...s, today: s.recent.at(-1)[0] }
  const label = `${num(s.total)} contributions, current streak ${s.current.days} days, longest streak ${s.longest.days} days. Top languages: ${s.languages.map(([l, p]) => `${l} ${Math.round(p)}%`).join(', ')}.`
  const css = '.r{animation:r 1.2s .2s both ease-out}@keyframes r{from{stroke-dashoffset:207.3}}'
  return phone
    ? svg(340, 728, label, streakCard(t, 340, s) + at(0, 188, languagesCard(t, 340, s)) + at(0, 376, activityCard(t, 340, s, true)), css)
    : svg(846, 364, label, streakCard(t, 417, s) + at(429, 0, languagesCard(t, 417, s)) + at(0, 188, activityCard(t, 846, s, false)), css)
}

/** Every image as {file name: svg}. */
export function draw(s) {
  const files = {
    'space-links.svg': spacer(11, 60),
    'space-repos.svg': spacer(11.8, REPO.desktop[1] + 12),
    'space-repos-phone.svg': spacer(4.8, REPO.phone[1] + 8),
  }
  for (const [theme, t] of Object.entries(THEMES)) for (const phone of [false, true]) {
    const put = (name, body) => { files[`${name}-${theme}${phone ? '-phone' : ''}.svg`] = body }
    put('header', header(t, phone))
    put('website', website(t, phone))
    for (const what of ['linkedin', 'email', 'views']) put(what, linkTile(t, phone, what, s.views))
    put('alie', alie(t, phone))
    for (const key of Object.keys(REPOS)) put(`alie-${key}`, repo(t, phone, key))
    BADGES.forEach((group, i) => put(`stack-${i + 1}`, stack(t, phone, group, theme)))
    put('stats', stats(t, phone, s))
  }
  return files
}
