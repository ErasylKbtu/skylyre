// The sky is edited through a reducer wrapped in undo/redo history.
import { uid } from './random.js'

export const EMPTY_SKY = { stars: [], links: [], scale: 'penta', root: 0 }
const HISTORY_LIMIT = 100

const occupied = (stars, step, ring, exceptId) =>
  stars.some((s) => s.step === step && s.ring === ring && s.id !== exceptId)

const sameLink = (l, a, b) => (l.a === a && l.b === b) || (l.a === b && l.b === a)

function compose(sky, action) {
  switch (action.type) {
    case 'add': {
      const { step, ring, inst, mag } = action
      if (occupied(sky.stars, step, ring)) return sky
      return { ...sky, stars: [...sky.stars, { id: action.id ?? uid(), step, ring, inst, mag }] }
    }
    case 'move': {
      const { id, step, ring } = action
      if (occupied(sky.stars, step, ring, id)) return sky
      const star = sky.stars.find((s) => s.id === id)
      if (!star || (star.step === step && star.ring === ring)) return sky
      return { ...sky, stars: sky.stars.map((s) => (s.id === id ? { ...s, step, ring } : s)) }
    }
    case 'update': {
      const star = sky.stars.find((s) => s.id === action.id)
      if (!star) return sky
      const next = { ...star, ...action.patch }
      if (next.inst === star.inst && next.mag === star.mag) return sky
      return { ...sky, stars: sky.stars.map((s) => (s.id === action.id ? next : s)) }
    }
    case 'remove':
      return {
        ...sky,
        stars: sky.stars.filter((s) => s.id !== action.id),
        links: sky.links.filter((l) => l.a !== action.id && l.b !== action.id),
      }
    case 'toggleLink': {
      const { a, b } = action
      if (a === b) return sky
      if (sky.links.some((l) => sameLink(l, a, b))) {
        return { ...sky, links: sky.links.filter((l) => !sameLink(l, a, b)) }
      }
      return { ...sky, links: [...sky.links, { a, b }] }
    }
    case 'unlink':
      return { ...sky, links: sky.links.filter((l) => !sameLink(l, action.a, action.b)) }
    case 'scale':
      return sky.scale === action.scale ? sky : { ...sky, scale: action.scale }
    case 'root':
      return sky.root === action.root ? sky : { ...sky, root: action.root }
    case 'load':
      return action.sky
    case 'clear':
      return sky.stars.length ? { ...EMPTY_SKY, scale: sky.scale, root: sky.root } : sky
    default:
      return sky
  }
}

export function historyReducer(state, action) {
  if (action.type === 'undo') {
    if (!state.past.length) return state
    return {
      past: state.past.slice(0, -1),
      present: state.past[state.past.length - 1],
      future: [state.present, ...state.future],
    }
  }
  if (action.type === 'redo') {
    if (!state.future.length) return state
    return {
      past: [...state.past, state.present],
      present: state.future[0],
      future: state.future.slice(1),
    }
  }
  const next = compose(state.present, action)
  if (next === state.present) return state
  return {
    past: [...state.past, state.present].slice(-HISTORY_LIMIT),
    present: next,
    future: [],
  }
}

export const initHistory = (sky) => ({ past: [], present: sky, future: [] })
