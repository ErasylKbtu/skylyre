// The cartouche: the constellation's generated name and legend, plus ways to keep it.
export default function Legend({ myth, empty, onSave, onShare, onRecord, onImage, recording, open, onToggle }) {
  return (
    <section className={`cartouche ${open ? 'open' : ''}`} aria-label="Legend of this constellation">
      <button className="cartouche-handle" onClick={onToggle} aria-expanded={open}>
        <span>{myth.name}</span>
        <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 8 L6 4 L10 8" fill="none" strokeWidth="1.6" /></svg>
      </button>
      <div className="cartouche-body">
        <h2 className="myth-name" key={myth.name}>{myth.name}</h2>
        <div className="story">
          {myth.story.map((p, i) => <p key={i}>{p}</p>)}
        </div>
        {myth.facts.length > 0 && (
          <dl className="facts">
            {myth.facts.map((f) => (
              <div key={f.k}><dt>{f.k}</dt><dd>{f.v}</dd></div>
            ))}
          </dl>
        )}
        <div className="keep">
          <button className="ink-btn primary" disabled={empty} onClick={onSave}>Save to atlas</button>
          <button className="ink-btn" disabled={empty} onClick={onShare}>Copy share link</button>
          <button className="ink-btn" disabled={empty || recording} onClick={onRecord}>
            {recording ? 'Recording one turn…' : 'Record audio'}
          </button>
          <button className="ink-btn" disabled={empty} onClick={onImage}>Download image</button>
        </div>
      </div>
    </section>
  )
}
