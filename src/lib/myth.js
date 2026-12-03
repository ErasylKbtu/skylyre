// Every constellation gets a name and a legend, derived from its shape and sound.
// The same sky always produces the same myth (the text is seeded by the sky itself).
import { hashString, mulberry32, pick } from './random.js'
import { INSTRUMENTS, RINGS, STEPS, scaleById, ROOTS } from './music.js'

const NOUNS = {
  glass: ['Heron', 'Lantern', 'Mirror', 'Swan', 'Bell-Ringer', 'Moon-Fish', 'Glassblower'],
  ember: ['Fox', 'Smith', 'Ox', 'Archer', 'Kettle', 'Stag', 'Baker'],
  moss: ['Tortoise', 'Willow', 'Shepherd', 'Bear', 'Well', 'Grandmother', 'Moth-Eaten Coat'],
  comet: ['Hare', 'Kite', 'Messenger', 'Moth', 'Arrow', 'Thief', 'Weather-Vane'],
}
const ADJ_HIGH = ['Wandering', 'Small', 'Restless', 'Bright', 'Quick', 'Whistling', 'Unfinished']
const ADJ_LOW = ['Sleeping', 'Old', 'Patient', 'Drowned', 'Heavy', 'Humming', 'Forgotten']
const ADJ_MID = ['Lost', 'Borrowed', 'Second', 'Crooked', 'Lonely', 'Gentle', 'Velvet']

const ORIGINS = [
  (n, w) => `Long before the calendar, ${n} lived ${w}, and nobody thought to look up.`,
  (n, w) => `${n} was stitched into the sky by a tailor who ran out of thread ${w}.`,
  (n, w) => `Fishermen say ${n} fell out of a net ${w} and climbed back up out of embarrassment.`,
  (n, w) => `${n} once belonged to a king, who lost it in a card game ${w}.`,
  (n, w) => `The first astronomers found ${n} ${w}, and argued about it for a hundred years.`,
]
const WHERES = [
  'at the bottom of a well', 'behind the northern mountains', 'in a lighthouse with no door',
  'inside a teapot', 'on the far side of a frozen lake', 'under the floor of a library',
  'in a village that only appears on Tuesdays',
]
const DEEDS = [
  (k) => `It counts ${k} steps across the dark each night and refuses to skip one.`,
  (k) => `It carries ${k} lanterns home and never drops a single one.`,
  (k) => `It hums ${k} notes to the moon, who pretends not to listen.`,
  (k) => `Sailors steer by its ${k} lights when the compass sulks.`,
  (k) => `It guards ${k} small secrets, and tells one of them to anyone who whistles back.`,
]
const SONGS = {
  glass: 'Its voice is cold and ringing, like a spoon tapped on a frosted window.',
  ember: 'Its voice is warm and quick, like sparks leaving a campfire.',
  moss: 'Its voice is slow and soft, the way a forest breathes at night.',
  comet: 'Its voice is bright and metallic, like coins thrown into a fountain.',
}
const LONE = [
  'A single star, stubborn and alone. Every constellation begins this way.',
  'One star, keeping a seat warm for the others.',
]
const WHEN = ['just after midnight', 'in the hour before dawn', 'on the first cold night of autumn',
  'when the kettle starts to whistle', 'on nights with no wind', 'after a long rain']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
  'September', 'October', 'November', 'December']

export function describeSky(sky) {
  const { stars, links, scale, root } = sky
  if (stars.length === 0) {
    return {
      name: 'An empty sky',
      story: ['Nothing up here yet but the hum of the dark.',
        'Click anywhere on the chart to light your first star.'],
      facts: [],
    }
  }
  const seedSource = stars.map((s) => `${s.step}.${s.ring}.${s.inst}.${s.mag}`).sort().join('|')
    + '#' + links.length + scale + root
  const rand = mulberry32(hashString(seedSource))

  const counts = [0, 0, 0, 0]
  stars.forEach((s) => { counts[s.inst] += 1 + s.mag })
  const dominant = INSTRUMENTS[counts.indexOf(Math.max(...counts))].id
  const avgRing = stars.reduce((sum, s) => sum + s.ring, 0) / stars.length
  const adjPool = avgRing < RINGS * 0.38 ? ADJ_HIGH : avgRing > RINGS * 0.62 ? ADJ_LOW : ADJ_MID
  const name = `The ${pick(rand, adjPool)} ${pick(rand, NOUNS[dominant])}`

  const steps = new Set(stars.map((s) => s.step))
  const span = Math.round((steps.size / STEPS) * 100)
  const s = scaleById(scale)

  let story
  if (stars.length === 1) {
    story = [pick(rand, LONE), SONGS[dominant]]
  } else {
    story = [
      pick(rand, ORIGINS)(name, pick(rand, WHERES)),
      pick(rand, DEEDS)(stars.length),
      SONGS[dominant],
    ]
    if (links.length === 0) story.push('Nobody has drawn its lines yet, so it does not quite know what shape it is.')
    else if (links.length >= stars.length) story.push('Its lines loop back on themselves, which is why it never gets lost.')
  }

  const facts = [
    { k: 'Stars', v: String(stars.length) },
    { k: 'Lines', v: String(links.length) },
    { k: 'Mode', v: `${ROOTS[root]} ${s.name}` },
    { k: 'Feels', v: s.mood },
    { k: 'Fills the night', v: `${span}%` },
    { k: 'Best heard', v: pick(rand, WHEN) },
    { k: 'Rises in', v: pick(rand, MONTHS) },
  ]
  return { name, story, facts }
}
