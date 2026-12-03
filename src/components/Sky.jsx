import { useEffect, useMemo, useRef, useState } from 'react'
import {
  STEPS, RINGS, R_RIM, HUB, INSTRUMENTS, MAGNITUDES,
  cellToXY, xyToCell, ringRadius, ringToMidi, midiName,
} from '../lib/music.js'
import { engine, glideFor } from '../lib/audio.js'
import { uid } from '../lib/random.js'

const VB = 530
const WEDGE = 24 * (Math.PI / 180)
const ROMAN = ['I', 'II', 'III', 'IV']

export default function Sky({
  sky, tool, inst, mag, selectedId, onSelect, dispatch, playing, onTogglePlay, svgRef, reducedMotion,
}) {
  const beamRef = useRef(null)
  const hubRef = useRef(null)
  const [hover, setHover] = useState(null)
  const [drag, setDrag] = useState(null)
  const [linkFrom, setLinkFrom] = useState(null)
  const [comets, setComets] = useState([])
  const skyRef = useRef(sky)
  skyRef.current = sky

  const byId = useMemo(() => new Map(sky.stars.map((s) => [s.id, s])), [sky.stars])
  const starAt = (step, ring) => sky.stars.find((s) => s.step === step && s.ring === ring)

  useEffect(() => { if (tool !== 'link') setLinkFrom(null) }, [tool])
  useEffect(() => { if (linkFrom && !byId.has(linkFrom)) setLinkFrom(null) }, [byId, linkFrom])

  // ---- the beam, flares and gliding comets, driven by the audio clock --------
  useEffect(() => {
    let raf
    let lastStep = -1
    const svg = svgRef.current
    const flare = (el) => {
      el.classList.remove('flare')
      void el.getBBox() // restart the CSS animation
      el.classList.add('flare')
    }
    const frame = () => {
      const b = engine.beamPosition()
      if (beamRef.current) {
        beamRef.current.style.opacity = b ? 1 : 0
        if (b) beamRef.current.setAttribute('transform', `rotate(${(b.pos / STEPS) * 360})`)
      }
      if (b && b.step !== lastStep && b.step >= 0) {
        lastStep = b.step
        const s = b.step % STEPS
        svg.querySelectorAll(`[data-step="${s}"]`).forEach(flare)
        if (s % 8 === 0 && hubRef.current) flare(hubRef.current)
        if (!reducedMotion) {
          const cur = skyRef.current
          const map = new Map(cur.stars.map((st) => [st.id, st]))
          const fresh = []
          for (const l of cur.links) {
            const g = glideFor(l, map)
            if (!g || g.from.step !== s) continue
            const p1 = cellToXY(g.from.step, g.from.ring)
            const p2 = cellToXY(g.to.step, g.to.ring)
            fresh.push({ key: uid(), p1, p2, dur: g.steps * engine.stepDur, color: INSTRUMENTS[g.from.inst].color })
          }
          if (fresh.length) {
            setComets((c) => [...c.slice(-24), ...fresh])
            const longest = Math.max(...fresh.map((f) => f.dur))
            const keys = new Set(fresh.map((f) => f.key))
            setTimeout(() => setComets((c) => c.filter((x) => !keys.has(x.key))), longest * 1000 + 120)
          }
        }
      }
      if (!b) lastStep = -1
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [svgRef, reducedMotion])

  // ---- pointer interaction ----------------------------------------------
  const toSky = (e) => {
    const svg = svgRef.current
    const pt = svg.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const p = pt.matrixTransform(svg.getScreenCTM().inverse())
    return { x: p.x, y: p.y, cell: xyToCell(p.x, p.y) }
  }

  const preview = (star) => engine.preview(star, sky.scale, sky.root)

  const onPointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return
    const { cell } = toSky(e)
    if (!cell) { onSelect(null); setLinkFrom(null); return }
    if (cell.hub) { onTogglePlay(); return }
    const star = starAt(cell.step, cell.ring)

    if (tool === 'erase') {
      if (star) dispatch({ type: 'remove', id: star.id })
      return
    }
    if (tool === 'link') {
      if (!star) { setLinkFrom(null); return }
      preview(star)
      if (linkFrom && linkFrom !== star.id) {
        dispatch({ type: 'toggleLink', a: linkFrom, b: star.id })
        setLinkFrom(star.id) // keep chaining from the newest star
      } else {
        setLinkFrom(linkFrom === star.id ? null : star.id)
      }
      return
    }
    // place
    if (star) {
      onSelect(star.id)
      preview(star)
      e.currentTarget.setPointerCapture?.(e.pointerId)
      setDrag({ id: star.id, cell })
    } else {
      const id = uid()
      dispatch({ type: 'add', id, step: cell.step, ring: cell.ring, inst, mag })
      onSelect(id)
      preview({ step: cell.step, ring: cell.ring, inst, mag })
    }
  }

  const onPointerMove = (e) => {
    const p = toSky(e)
    setHover(p.cell && !p.cell.hub ? { ...p.cell, x: p.x, y: p.y } : p.cell?.hub ? { hub: true, x: p.x, y: p.y } : { x: p.x, y: p.y })
    if (drag && p.cell && !p.cell.hub) {
      const c = p.cell
      if (c.step !== drag.cell.step || c.ring !== drag.cell.ring) {
        const other = starAt(c.step, c.ring)
        if (!other || other.id === drag.id) {
          setDrag({ ...drag, cell: c })
          const s = byId.get(drag.id)
          if (s && c.ring !== drag.cell.ring) preview({ ...s, ring: c.ring })
        }
      }
    }
  }

  const onPointerUp = () => {
    if (drag) {
      dispatch({ type: 'move', id: drag.id, step: drag.cell.step, ring: drag.cell.ring })
      setDrag(null)
    }
  }

  // ---- derived drawing data ----------------------------------------------
  const pos = (s) => (drag && drag.id === s.id ? cellToXY(drag.cell.step, drag.cell.ring) : cellToXY(s.step, s.ring))
  const stepOf = (s) => (drag && drag.id === s.id ? drag.cell.step : s.step)
  const ghost = tool === 'place' && !drag && hover && hover.step !== undefined && !starAt(hover.step, hover.ring) ? hover : null
  const linkSource = linkFrom ? byId.get(linkFrom) : null
  const R = R_RIM - 8

  return (
    <svg
      ref={svgRef}
      className={`sky tool-${tool}`}
      viewBox={`${-VB} ${-VB} ${VB * 2} ${VB * 2}`}
      role="application"
      aria-label="Star chart. Each ring is a note, each spoke is a moment in time. Click to place stars."
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={() => setHover(null)}
    >
      <defs>
        <radialGradient id="disc" cx="0" cy="0" r="1">
          <stop offset="0" stopColor="#1d3a72" />
          <stop offset="0.75" stopColor="#132a57" />
          <stop offset="1" stopColor="#0f2149" />
        </radialGradient>
        <linearGradient id="wedge" gradientUnits="userSpaceOnUse" x1={-R * Math.sin(WEDGE)} y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#d9b86c" stopOpacity="0" />
          <stop offset="1" stopColor="#d9b86c" stopOpacity="0.32" />
        </linearGradient>
        <filter id="glow" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="5" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>

      {/* the chart itself */}
      <circle r={R_RIM} fill="url(#disc)" />
      <circle r={R_RIM} className="rim" />
      <circle r={R_RIM + 14} className="rim thin" />
      {Array.from({ length: STEPS }, (_, i) => {
        const a = (i / STEPS) * Math.PI * 2 - Math.PI / 2
        const strong = i % 8 === 0
        const beat = i % 2 === 0
        const r1 = HUB + 8
        const r2 = R_RIM
        const t1 = R_RIM
        const t2 = R_RIM + (strong ? 14 : beat ? 9 : 5)
        return (
          <g key={i}>
            <line className={`spoke ${strong ? 'strong' : beat ? 'beat' : ''}`}
              x1={Math.cos(a) * r1} y1={Math.sin(a) * r1} x2={Math.cos(a) * r2} y2={Math.sin(a) * r2} />
            <line className="tick" x1={Math.cos(a) * t1} y1={Math.sin(a) * t1} x2={Math.cos(a) * t2} y2={Math.sin(a) * t2} />
          </g>
        )
      })}
      {ROMAN.map((n, i) => {
        const a = (i / 4) * Math.PI * 2 - Math.PI / 2 + 0.07
        return (
          <text key={n} className="bar-num" x={Math.cos(a) * (R_RIM + 30)} y={Math.sin(a) * (R_RIM + 30)}>{n}</text>
        )
      })}
      {Array.from({ length: RINGS }, (_, r) => {
        const midi = ringToMidi(r, sky.scale, sky.root)
        const tonic = (midi - sky.root) % 12 === 0
        return (
          <g key={r}>
            <circle r={ringRadius(r)} className={`ring ${tonic ? 'tonic' : ''} ${hover?.ring === r && tool === 'place' ? 'hot' : ''}`} />
            <text className="ring-label" x={7} y={-ringRadius(r) - 6}>{midiName(midi)}</text>
          </g>
        )
      })}

      {/* constellation lines */}
      {sky.links.map((l) => {
        const a = byId.get(l.a)
        const b = byId.get(l.b)
        if (!a || !b) return null
        const p = pos(a)
        const q = pos(b)
        return (
          <g key={`${l.a}-${l.b}`}>
            <line className="link" data-step={stepOf(a)} x1={p.x} y1={p.y} x2={q.x} y2={q.y} />
            {tool === 'erase' && (
              <line
                className="link-hit"
                x1={p.x} y1={p.y} x2={q.x} y2={q.y}
                onPointerDown={(e) => { e.stopPropagation(); dispatch({ type: 'unlink', a: l.a, b: l.b }) }}
              />
            )}
          </g>
        )
      })}
      {linkSource && hover && hover.x !== undefined && (
        <line className="link pending" x1={cellToXY(linkSource.step, linkSource.ring).x} y1={cellToXY(linkSource.step, linkSource.ring).y}
          x2={hover.x} y2={hover.y} />
      )}

      {/* the beam */}
      <g ref={beamRef} className="beam" style={{ opacity: 0 }}>
        <path d={`M0 0 L${-R * Math.sin(WEDGE)} ${-R * Math.cos(WEDGE)} A${R} ${R} 0 0 1 0 ${-R} Z`} fill="url(#wedge)" />
        <line x1="0" y1={-HUB} x2="0" y2={-R_RIM} className="beam-line" />
      </g>

      {comets.map((c) => (
        <circle
          key={c.key}
          className="comet"
          r="4"
          fill={c.color}
          style={{
            '--x1': `${c.p1.x}px`, '--y1': `${c.p1.y}px`, '--x2': `${c.p2.x}px`, '--y2': `${c.p2.y}px`,
            animationDuration: `${c.dur}s`,
          }}
        />
      ))}

      {/* stars */}
      {sky.stars.map((s) => {
        const p = pos(s)
        const m = MAGNITUDES[s.mag]
        const color = INSTRUMENTS[s.inst].color
        const midi = ringToMidi(s.ring, sky.scale, sky.root)
        return (
          <g key={s.id} transform={`translate(${p.x} ${p.y})`} className={`star-g ${selectedId === s.id ? 'selected' : ''} ${linkFrom === s.id ? 'linking' : ''}`}>
            <title>{`${INSTRUMENTS[s.inst].name}, ${midiName(midi)}`}</title>
            {(selectedId === s.id || linkFrom === s.id) && <circle r={m.r + 9} className="halo" />}
            <g className="star" data-step={stepOf(s)}>
              <circle r={m.r * 2.2} fill={color} opacity="0.12" />
              <path d={sparkle(m.r)} fill={color} filter="url(#glow)" />
              <circle r={m.r * 0.42} fill="#fffaf0" />
            </g>
          </g>
        )
      })}

      {ghost && (
        <g transform={`translate(${cellToXY(ghost.step, ghost.ring).x} ${cellToXY(ghost.step, ghost.ring).y})`} className="ghost">
          <path d={sparkle(MAGNITUDES[mag].r)} fill={INSTRUMENTS[inst].color} />
          <text y={-MAGNITUDES[mag].r - 10}>{midiName(ringToMidi(ghost.ring, sky.scale, sky.root))}</text>
        </g>
      )}

      {/* the hub doubles as the play button */}
      <g className={`hub ${playing ? 'on' : ''} ${hover?.hub ? 'hot' : ''}`}>
        <circle r={HUB} className="hub-plate" />
        <g ref={hubRef} className="hub-ring"><circle r={HUB - 10} /></g>
        {playing
          ? <g className="hub-icon"><rect x="-13" y="-16" width="9" height="32" rx="2" /><rect x="4" y="-16" width="9" height="32" rx="2" /></g>
          : <path className="hub-icon" d="M-10 -18 L18 0 L-10 18 Z" />}
      </g>
    </svg>
  )
}

// A four-pointed engraved star shape
function sparkle(r) {
  const k = r * 0.32
  const R = r * 1.25
  return `M0 ${-R} Q${k} ${-k} ${R} 0 Q${k} ${k} 0 ${R} Q${-k} ${k} ${-R} 0 Q${-k} ${-k} 0 ${-R} Z`
}
