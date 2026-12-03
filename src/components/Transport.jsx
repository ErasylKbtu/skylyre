import { SCALES, ROOTS } from '../lib/music.js'

export default function Transport({
  playing, onTogglePlay, tempo, setTempo, sky, dispatch, canUndo, canRedo, onDream, onClear,
}) {
  return (
    <footer className="transport" aria-label="Playback and harmony">
      <button className={`play ${playing ? 'on' : ''}`} onClick={onTogglePlay} aria-pressed={playing}>
        {playing ? 'Pause' : 'Play the sky'}
        <kbd>Space</kbd>
      </button>

      <label className="field tempo">
        <span>Tempo <b>{tempo}</b> bpm</span>
        <input type="range" min="50" max="180" value={tempo} onChange={(e) => setTempo(Number(e.target.value))} />
      </label>

      <label className="field">
        <span>Scale</span>
        <select value={sky.scale} onChange={(e) => dispatch({ type: 'scale', scale: e.target.value })}>
          {SCALES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>

      <label className="field narrow">
        <span>Key</span>
        <select value={sky.root} onChange={(e) => dispatch({ type: 'root', root: Number(e.target.value) })}>
          {ROOTS.map((r, i) => <option key={r} value={i}>{r}</option>)}
        </select>
      </label>

      <div className="btn-row">
        <button className="ghost-btn" disabled={!canUndo} onClick={() => dispatch({ type: 'undo' })} title="Undo (Ctrl+Z)">Undo</button>
        <button className="ghost-btn" disabled={!canRedo} onClick={() => dispatch({ type: 'redo' })} title="Redo (Ctrl+Shift+Z)">Redo</button>
        <button className="ghost-btn" onClick={onDream} title="Make a random sky that still sounds good (D)">Dream a sky</button>
        <button className="ghost-btn danger" disabled={!sky.stars.length} onClick={onClear}>Clear</button>
      </div>
    </footer>
  )
}
