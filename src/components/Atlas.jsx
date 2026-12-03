import { useEffect, useMemo, useRef } from 'react'
import Thumb from './Thumb.jsx'
import { decodeSky } from '../lib/codec.js'
import { describeSky } from '../lib/myth.js'
import { PRESETS, presetSky } from '../lib/presets.js'

// The atlas: skies you saved, plus a few to start from.
export default function Atlas({ saved, onLoad, onDelete, onShareCode, onClose }) {
  const ref = useRef(null)
  useEffect(() => {
    const dlg = ref.current
    if (!dlg.open) dlg.showModal()
  }, [])

  const savedSkies = useMemo(() => saved.map((entry) => {
    try {
      const { sky, tempo } = decodeSky(entry.code)
      return { ...entry, sky, tempo, myth: describeSky(sky) }
    } catch {
      return null
    }
  }).filter(Boolean), [saved])

  const presetSkies = useMemo(() => PRESETS.map((p) => {
    const sky = presetSky(p)
    return { ...p, sky, myth: describeSky(sky) }
  }), [])

  return (
    <dialog ref={ref} className="sheet atlas" onClose={onClose} onClick={(e) => e.target === ref.current && ref.current.close()}>
      <header className="sheet-head">
        <h2>Atlas</h2>
        <button className="close" onClick={() => ref.current.close()} aria-label="Close atlas">×</button>
      </header>

      <h3>Your skies</h3>
      {savedSkies.length === 0 ? (
        <p className="empty-note">You haven't saved a sky yet. Light a few stars, then choose “Save to atlas” in the legend.</p>
      ) : (
        <ul className="plates">
          {savedSkies.map((s) => (
            <li key={s.id} className="plate">
              <button className="plate-main" onClick={() => onLoad(s.sky, s.tempo)}>
                <Thumb sky={s.sky} />
                <strong>{s.myth.name}</strong>
                <small>{s.sky.stars.length} stars, saved {new Date(s.savedAt).toLocaleDateString()}</small>
              </button>
              <div className="plate-actions">
                <button onClick={() => onShareCode(s.code)}>Copy link</button>
                <button className="danger" onClick={() => onDelete(s.id)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <h3>Skies to start from</h3>
      <ul className="plates">
        {presetSkies.map((p) => (
          <li key={p.title} className="plate">
            <button className="plate-main" onClick={() => onLoad(p.sky, p.tempo)}>
              <Thumb sky={p.sky} />
              <strong>{p.title}</strong>
              <small>{p.blurb}</small>
            </button>
          </li>
        ))}
      </ul>
    </dialog>
  )
}
