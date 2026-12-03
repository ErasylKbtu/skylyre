import { fromTuples } from './codec.js'
import { SCALES, STEPS, RINGS } from './music.js'
import { mulberry32, pick } from './random.js'

// inst: 0 glass, 1 ember, 2 moss, 3 comet   ring: 0 = highest note, 8 = lowest
export const PRESETS = [
  {
    title: 'Cradle',
    blurb: 'A slow lullaby with an organ underneath.',
    tempo: 84,
    sky: {
      scale: 'penta', root: 0,
      stars: [
        [0, 6, 0, 1], [4, 4, 0, 1], [8, 3, 0, 2], [12, 4, 0, 1],
        [16, 6, 0, 1], [20, 5, 0, 1], [24, 3, 0, 2], [28, 2, 0, 0],
        [0, 8, 2, 1], [16, 7, 2, 1], [10, 1, 3, 0], [26, 0, 3, 0],
      ],
      links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7]],
    },
  },
  {
    title: 'Paper rain',
    blurb: 'Hirajōshi droplets falling on a temple roof.',
    tempo: 118,
    sky: {
      scale: 'hirajoshi', root: 4,
      stars: [
        [0, 2, 0, 1], [3, 4, 0, 0], [5, 1, 0, 0], [8, 3, 0, 1], [11, 0, 0, 0], [13, 5, 0, 0],
        [16, 2, 0, 1], [19, 4, 0, 0], [21, 1, 0, 0], [24, 3, 0, 1], [27, 6, 0, 0], [30, 2, 0, 0],
        [0, 8, 2, 1], [12, 7, 2, 0], [24, 8, 2, 0], [6, 0, 3, 0], [22, 0, 3, 0],
      ],
      links: [[0, 2], [2, 3], [3, 5], [6, 8], [8, 9], [9, 11]],
    },
  },
  {
    title: 'Fox at the forge',
    blurb: 'A quick Dorian dance of plucked sparks.',
    tempo: 138,
    sky: {
      scale: 'dorian', root: 2,
      stars: [
        [0, 5, 1, 2], [2, 3, 1, 1], [3, 4, 1, 0], [4, 2, 1, 1], [6, 3, 1, 1],
        [8, 5, 1, 2], [10, 1, 1, 1], [12, 2, 1, 1], [14, 4, 1, 0],
        [16, 5, 1, 2], [18, 3, 1, 1], [19, 4, 1, 0], [20, 2, 1, 1], [22, 0, 1, 1],
        [24, 1, 1, 2], [26, 3, 1, 1], [28, 4, 1, 1], [30, 6, 1, 0],
        [0, 8, 2, 2], [8, 7, 2, 1], [16, 8, 2, 2], [24, 6, 2, 1],
      ],
      links: [[0, 1], [1, 3], [3, 4], [4, 5], [5, 6], [9, 10], [10, 12], [12, 13], [13, 14], [14, 15]],
    },
  },
  {
    title: 'Whirlpool',
    blurb: 'A Lydian spiral that keeps falling inward.',
    tempo: 104,
    sky: {
      scale: 'lydian', root: 7,
      stars: Array.from({ length: 16 }, (_, i) => [i * 2, 8 - Math.floor(i / 2), i % 3 === 0 ? 3 : 0, i % 4 === 0 ? 2 : 1]),
      links: Array.from({ length: 15 }, (_, i) => [i, i + 1]),
    },
  },
]

export function presetSky(preset) {
  return fromTuples(preset.sky)
}

// "Dream a sky": a random sky that still sounds musical.
export function dreamSky(seed = Date.now()) {
  const rand = mulberry32(seed)
  const scale = pick(rand, SCALES).id
  const root = Math.floor(rand() * 12)
  const tempo = 80 + Math.floor(rand() * 60)
  const used = new Set()
  const stars = []
  const add = (step, ring, inst, mag) => {
    const key = step * RINGS + ring
    if (used.has(key)) return -1
    used.add(key)
    stars.push([step, ring, inst, mag])
    return stars.length - 1
  }

  // a bass line on the strong beats
  const bassSteps = rand() < 0.5 ? [0, 16] : [0, 8, 16, 24]
  bassSteps.forEach((s) => add(s, 6 + Math.floor(rand() * 3), 2, 1))

  // a melody that walks around the rings
  const lead = rand() < 0.5 ? 0 : 1
  const melody = []
  let ring = 2 + Math.floor(rand() * 4)
  const notes = 7 + Math.floor(rand() * 7)
  let step = 0
  for (let i = 0; i < notes && step < STEPS; i++) {
    ring = Math.max(0, Math.min(RINGS - 2, ring + Math.floor(rand() * 5) - 2))
    const idx = add(step, ring, lead, rand() < 0.25 ? 2 : 1)
    if (idx >= 0) melody.push(idx)
    step += pick(rand, [2, 2, 3, 4, 4])
  }

  // a few sparkles
  const sparkles = 1 + Math.floor(rand() * 4)
  for (let i = 0; i < sparkles; i++) add(Math.floor(rand() * STEPS), Math.floor(rand() * 3), 3, 0)

  const links = []
  for (let i = 1; i < melody.length; i++) if (rand() < 0.8) links.push([melody[i - 1], melody[i]])

  return { sky: fromTuples({ stars, links, scale, root }), tempo }
}
