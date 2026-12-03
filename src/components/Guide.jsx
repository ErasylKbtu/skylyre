import { useEffect, useRef } from 'react'

export default function Guide({ onClose, onStart }) {
  const ref = useRef(null)
  useEffect(() => {
    const dlg = ref.current
    if (!dlg.open) dlg.showModal()
  }, [])

  return (
    <dialog ref={ref} className="sheet guide" onClose={onClose} onClick={(e) => e.target === ref.current && ref.current.close()}>
      <header className="sheet-head">
        <h2>How the sky plays</h2>
        <button className="close" onClick={() => ref.current.close()} aria-label="Close guide">×</button>
      </header>
      <div className="guide-grid">
        <figure>
          <svg viewBox="-60 -60 120 120" aria-hidden="true">
            <circle r="52" className="g-ring" /><circle r="36" className="g-ring" /><circle r="20" className="g-ring" />
            <line x1="0" y1="0" x2="0" y2="-56" className="g-beam" />
            <path d="M0 0 L-22 -51 A56 56 0 0 1 0 -56Z" className="g-wedge" />
          </svg>
          <figcaption><b>The beam is time.</b> It sweeps clockwise from the top, once every four bars. A star sounds the moment the beam touches it.</figcaption>
        </figure>
        <figure>
          <svg viewBox="-60 -60 120 120" aria-hidden="true">
            <circle r="52" className="g-ring" /><circle r="36" className="g-ring hot" /><circle r="20" className="g-ring" />
            <circle cx="0" cy="-20" r="5" className="g-star a" /><circle cx="25" cy="-25" r="5" className="g-star b" /><circle cx="37" cy="37" r="5" className="g-star c" />
          </svg>
          <figcaption><b>Rings are notes.</b> The closer a star sits to the centre, the higher it sings. Every ring belongs to the scale you pick, so wrong notes are impossible.</figcaption>
        </figure>
        <figure>
          <svg viewBox="-60 -60 120 120" aria-hidden="true">
            <path d="M-30 -30 L10 -40 L35 5 L0 35" className="g-line" />
            <circle cx="-30" cy="-30" r="5" className="g-star a" /><circle cx="10" cy="-40" r="5" className="g-star a" />
            <circle cx="35" cy="5" r="6" className="g-star b" /><circle cx="0" cy="35" r="4" className="g-star c" />
          </svg>
          <figcaption><b>Lines glide.</b> Linking two stars adds a soft voice that slides from one note to the other. Color picks the voice; size picks how loud it is.</figcaption>
        </figure>
      </div>
      <ul className="keys">
        <li><kbd>Space</kbd> play / pause</li>
        <li><kbd>P</kbd> <kbd>L</kbd> <kbd>E</kbd> place, link, erase</li>
        <li><kbd>1</kbd>–<kbd>4</kbd> voice</li>
        <li><kbd>Arrows</kbd> nudge selected star</li>
        <li><kbd>Delete</kbd> remove selected star</li>
        <li><kbd>Ctrl</kbd>+<kbd>Z</kbd> undo</li>
        <li><kbd>D</kbd> dream a sky</li>
      </ul>
      <p className="guide-foot">Every constellation gets its own name and legend, written from its shape and sound. Save it to your atlas, or send the link: the whole song lives inside the URL.</p>
      <button className="play on start" onClick={() => { onStart(); ref.current.close() }}>Start with a lullaby</button>
    </dialog>
  )
}
