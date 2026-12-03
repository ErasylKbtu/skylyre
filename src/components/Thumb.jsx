import { INSTRUMENTS, MAGNITUDES, RINGS, R_RIM, cellToXY, ringRadius } from '../lib/music.js'

// A tiny engraving of a sky, used in the atlas.
export default function Thumb({ sky, size = 120 }) {
  const byId = new Map(sky.stars.map((s) => [s.id, s]))
  return (
    <svg className="thumb" width={size} height={size} viewBox="-500 -500 1000 1000" aria-hidden="true">
      <circle r={R_RIM} fill="#132a57" stroke="#d9b86c" strokeOpacity=".5" strokeWidth="6" />
      {[0, Math.floor(RINGS / 2), RINGS - 1].map((r) => (
        <circle key={r} r={ringRadius(r)} fill="none" stroke="#d9b86c" strokeOpacity=".18" strokeWidth="3" />
      ))}
      {sky.links.map((l, i) => {
        const a = byId.get(l.a)
        const b = byId.get(l.b)
        if (!a || !b) return null
        const p = cellToXY(a.step, a.ring)
        const q = cellToXY(b.step, b.ring)
        return <line key={i} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="#d9b86c" strokeOpacity=".7" strokeWidth="5" />
      })}
      {sky.stars.map((s) => {
        const p = cellToXY(s.step, s.ring)
        return <circle key={s.id} cx={p.x} cy={p.y} r={MAGNITUDES[s.mag].r * 1.6} fill={INSTRUMENTS[s.inst].color} />
      })}
    </svg>
  )
}
