import { INSTRUMENTS, MAGNITUDES } from '../lib/music.js'

const TOOLS = [
  { id: 'place', name: 'Place', key: 'P', hint: 'Click to light a star, drag one to move it' },
  { id: 'link', name: 'Link', key: 'L', hint: 'Click stars one after another to draw lines' },
  { id: 'erase', name: 'Erase', key: 'E', hint: 'Click a star or a line to remove it' },
]

// Left rail: what the pointer does, and what kind of star it lights.
export default function Palette({ tool, setTool, inst, setInst, mag, setMag, selected, onRestyle }) {
  const chooseInst = (i) => {
    setInst(i)
    if (selected) onRestyle({ inst: i })
  }
  const chooseMag = (m) => {
    setMag(m)
    if (selected) onRestyle({ mag: m })
  }
  return (
    <aside className="palette" aria-label="Drawing tools">
      <div className="seg" role="radiogroup" aria-label="Tool">
        {TOOLS.map((t) => (
          <button
            key={t.id}
            role="radio"
            aria-checked={tool === t.id}
            className={`seg-btn ${tool === t.id ? 'on' : ''}`}
            title={`${t.hint} (${t.key})`}
            onClick={() => setTool(t.id)}
          >
            <ToolIcon id={t.id} />
            <span>{t.name}</span>
          </button>
        ))}
      </div>

      <div className="group" role="radiogroup" aria-label="Star voice">
        <p className="group-name">Voice</p>
        <div className="swatches">
          {INSTRUMENTS.map((ins, i) => (
            <button
              key={ins.id}
              role="radio"
              aria-checked={inst === i}
              className={`swatch ${inst === i ? 'on' : ''}`}
              style={{ '--c': ins.color }}
              title={`${ins.name}: ${ins.hint} (${i + 1})`}
              onClick={() => chooseInst(i)}
            >
              <span className="swatch-dot" />
              <span className="swatch-name">{ins.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="group" role="radiogroup" aria-label="Star brightness">
        <p className="group-name">Brightness</p>
        <div className="mags">
          {MAGNITUDES.map((m, i) => (
            <button
              key={m.name}
              role="radio"
              aria-checked={mag === i}
              className={`mag ${mag === i ? 'on' : ''}`}
              title={`${m.name}: ${['quiet', 'normal', 'loud'][i]}`}
              onClick={() => chooseMag(i)}
            >
              <span style={{ width: m.r * 1.4, height: m.r * 1.4 }} />
              <em>{m.name}</em>
            </button>
          ))}
        </div>
      </div>

      <p className="palette-hint">
        {selected ? 'Changing voice or brightness restyles the selected star. Arrow keys nudge it.' : TOOLS.find((t) => t.id === tool).hint + '.'}
      </p>
    </aside>
  )
}

function ToolIcon({ id }) {
  if (id === 'place') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 Q13.4 10.6 21 12 Q13.4 13.4 12 21 Q10.6 13.4 3 12 Q10.6 10.6 12 3Z" /></svg>
    )
  }
  if (id === 'link') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 18 L11 7 L19 12" fill="none" strokeWidth="1.8" /><circle cx="5" cy="18" r="2.4" /><circle cx="11" cy="7" r="2.4" /><circle cx="19" cy="12" r="2.4" /></svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6 L18 18 M18 6 L6 18" fill="none" strokeWidth="2" strokeLinecap="round" /></svg>
  )
}
