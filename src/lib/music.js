// Musical model of the planisphere.
// The sky is a circular step sequencer: the angle of a star is *when* it sounds,
// its distance from the centre is *which note* of the chosen scale it plays.

export const STEPS = 32 // angular slots in one turn of the beam (eighth notes, 4 bars)
export const RINGS = 9 // note rings; ring 0 is the innermost and highest
export const R_INNER = 120
export const R_GAP = 42
export const R_RIM = 482
export const HUB = 78

export const SCALES = [
  { id: 'penta', name: 'Major pentatonic', mood: 'open and sunny', steps: [0, 2, 4, 7, 9] },
  { id: 'minpenta', name: 'Minor pentatonic', mood: 'wistful', steps: [0, 3, 5, 7, 10] },
  { id: 'dorian', name: 'Dorian', mood: 'hopeful in the rain', steps: [0, 2, 3, 5, 7, 9, 10] },
  { id: 'lydian', name: 'Lydian', mood: 'dreamlike', steps: [0, 2, 4, 6, 7, 9, 11] },
  { id: 'hirajoshi', name: 'Hirajōshi', mood: 'distant, like temple bells', steps: [0, 2, 3, 7, 8] },
  { id: 'whole', name: 'Whole tone', mood: 'weightless and strange', steps: [0, 2, 4, 6, 8, 10] },
]

export const ROOTS = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
const NOTE_NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']

export const INSTRUMENTS = [
  { id: 'glass', name: 'Glass bell', color: '#bfe3ff', hint: 'long, ringing shimmer' },
  { id: 'ember', name: 'Ember pluck', color: '#f4b26b', hint: 'short and warm, like a harp' },
  { id: 'moss', name: 'Moss organ', color: '#a9d6a0', hint: 'soft swell that lingers' },
  { id: 'comet', name: 'Comet chime', color: '#c7a6f2', hint: 'metallic, bright attack' },
]

export const MAGNITUDES = [
  { name: 'Faint', r: 6, gain: 0.5 },
  { name: 'Clear', r: 9, gain: 0.75 },
  { name: 'Brilliant', r: 13, gain: 1 },
]

export function scaleById(id) {
  return SCALES.find((s) => s.id === id) ?? SCALES[0]
}

export function ringToMidi(ring, scaleId, root) {
  const scale = scaleById(scaleId).steps
  const degree = RINGS - 1 - ring // outer ring = lowest
  const octave = Math.floor(degree / scale.length)
  return 48 + root + octave * 12 + scale[degree % scale.length]
}

export const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12)

export function midiName(m) {
  return NOTE_NAMES[m % 12] + (Math.floor(m / 12) - 1)
}

export const ringRadius = (ring) => R_INNER + ring * R_GAP

export function cellToXY(step, ring) {
  const a = (step / STEPS) * Math.PI * 2 - Math.PI / 2
  const r = ringRadius(ring)
  return { x: Math.cos(a) * r, y: Math.sin(a) * r }
}

// Snap a point in sky coordinates to the nearest (step, ring) cell.
export function xyToCell(x, y) {
  const d = Math.hypot(x, y)
  if (d < HUB) return { hub: true }
  if (d > R_RIM + 10) return null
  let a = Math.atan2(y, x) + Math.PI / 2
  if (a < 0) a += Math.PI * 2
  const step = Math.round((a / (Math.PI * 2)) * STEPS) % STEPS
  const ring = Math.max(0, Math.min(RINGS - 1, Math.round((d - R_INNER) / R_GAP)))
  return { step, ring }
}
