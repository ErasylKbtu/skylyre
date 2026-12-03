// Packs a whole sky into a short URL-safe string, so a song fits in a link.
// Layout:  v1 . <scale><root><tempo:2> . <star:2>* . <linkA:2><linkB:2>*
import { SCALES, STEPS, RINGS, INSTRUMENTS, MAGNITUDES } from './music.js'
import { uid } from './random.js'

const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const enc1 = (n) => ALPHA[n]
const enc2 = (n) => ALPHA[Math.floor(n / 64)] + ALPHA[n % 64]
const dec = (str) => {
  let n = 0
  for (const ch of str) {
    const i = ALPHA.indexOf(ch)
    if (i < 0) throw new Error('bad character')
    n = n * 64 + i
  }
  return n
}

const NI = INSTRUMENTS.length
const NM = MAGNITUDES.length

export function encodeSky({ stars, links, scale, root }, tempo) {
  const scaleIdx = Math.max(0, SCALES.findIndex((s) => s.id === scale))
  const head = enc1(scaleIdx) + enc1(root) + enc2(tempo)
  const index = new Map(stars.map((s, i) => [s.id, i]))
  const body = stars
    .map((s) => enc2(((s.step * RINGS + s.ring) * NI + s.inst) * NM + s.mag))
    .join('')
  const lines = links
    .filter((l) => index.has(l.a) && index.has(l.b))
    .map((l) => enc2(index.get(l.a)) + enc2(index.get(l.b)))
    .join('')
  return `v1.${head}.${body}.${lines}`
}

export function decodeSky(code) {
  const [ver, head, body = '', lines = ''] = code.split('.')
  if (ver !== 'v1' || !head || head.length !== 4) throw new Error('Not a Skylyre link')
  const scale = SCALES[dec(head[0])]?.id ?? SCALES[0].id
  const root = Math.min(11, dec(head[1]))
  const tempo = Math.max(50, Math.min(180, dec(head.slice(2))))
  const stars = []
  const taken = new Set()
  for (let i = 0; i + 1 < body.length; i += 2) {
    let n = dec(body.slice(i, i + 2))
    const mag = n % NM; n = Math.floor(n / NM)
    const inst = n % NI; n = Math.floor(n / NI)
    const ring = n % RINGS; n = Math.floor(n / RINGS)
    const step = n % STEPS
    const key = step * RINGS + ring
    if (taken.has(key)) continue
    taken.add(key)
    stars.push({ id: uid(), step, ring, inst, mag })
  }
  const links = []
  for (let i = 0; i + 3 < lines.length; i += 4) {
    const a = stars[dec(lines.slice(i, i + 2))]
    const b = stars[dec(lines.slice(i + 2, i + 4))]
    if (a && b && a !== b) links.push({ a: a.id, b: b.id })
  }
  return { sky: { stars, links, scale, root }, tempo }
}

// Hand-written skies use [step, ring, inst, mag] tuples and index pairs for lines.
export function fromTuples({ stars, links = [], scale = 'penta', root = 0 }) {
  const built = stars.map(([step, ring, inst, mag]) => ({ id: uid(), step, ring, inst, mag }))
  return {
    stars: built,
    links: links.map(([a, b]) => ({ a: built[a].id, b: built[b].id })),
    scale,
    root,
  }
}
