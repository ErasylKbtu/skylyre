import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import Sky from './components/Sky.jsx'
import StarField from './components/StarField.jsx'
import Palette from './components/Palette.jsx'
import Transport from './components/Transport.jsx'
import Legend from './components/Legend.jsx'
import Atlas from './components/Atlas.jsx'
import Guide from './components/Guide.jsx'
import { engine } from './lib/audio.js'
import { historyReducer, initHistory } from './lib/skyReducer.js'
import { encodeSky, decodeSky } from './lib/codec.js'
import { describeSky } from './lib/myth.js'
import { PRESETS, presetSky, dreamSky } from './lib/presets.js'
import { STEPS, RINGS, INSTRUMENTS } from './lib/music.js'
import { exportImage } from './lib/exportImage.js'
import { uid } from './lib/random.js'

const CURRENT_KEY = 'skylyre:current'
const ATLAS_KEY = 'skylyre:atlas'
const SEEN_KEY = 'skylyre:seen-guide'

function readHash() {
  const m = window.location.hash.match(/^#\/sky\/(.+)$/)
  return m ? decodeURIComponent(m[1]) : null
}

function initialState() {
  const tryDecode = (code) => {
    try { return code ? decodeSky(code) : null } catch { return null }
  }
  const fromLink = tryDecode(readHash())
  if (fromLink) return { ...fromLink, source: 'link' }
  const fromStore = tryDecode(localStorage.getItem(CURRENT_KEY))
  if (fromStore) return { ...fromStore, source: 'store' }
  return { sky: presetSky(PRESETS[0]), tempo: PRESETS[0].tempo, source: 'preset' }
}

const readAtlas = () => {
  try { return JSON.parse(localStorage.getItem(ATLAS_KEY)) ?? [] } catch { return [] }
}

export default function App() {
  const boot = useMemo(initialState, [])
  const [history, dispatch] = useReducer(historyReducer, boot.sky, initHistory)
  const sky = history.present
  const [tempo, setTempo] = useState(boot.tempo)
  const [playing, setPlaying] = useState(false)
  const [tool, setTool] = useState('place')
  const [inst, setInst] = useState(0)
  const [mag, setMag] = useState(1)
  const [selectedId, setSelectedId] = useState(null)
  const [atlas, setAtlas] = useState(readAtlas)
  const [panel, setPanel] = useState(() => (localStorage.getItem(SEEN_KEY) || boot.source === 'link' ? null : 'guide'))
  const [legendOpen, setLegendOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const [recording, setRecording] = useState(false)
  const svgRef = useRef(null)
  const reducedMotion = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])

  const myth = useMemo(() => describeSky(sky), [sky])
  const code = useMemo(() => encodeSky(sky, tempo), [sky, tempo])
  const selected = sky.stars.find((s) => s.id === selectedId) ?? null

  // keep the audio engine reading the latest sky
  const skyRef = useRef(sky)
  skyRef.current = sky
  useEffect(() => { engine.getSky = () => skyRef.current }, [])
  useEffect(() => { engine.setTempo(tempo) }, [tempo])
  useEffect(() => () => engine.stop(), [])

  // the URL and local storage always hold the current song
  useEffect(() => {
    localStorage.setItem(CURRENT_KEY, code)
    const next = `#/sky/${code}`
    if (window.location.hash !== next) window.history.replaceState(null, '', next)
  }, [code])
  useEffect(() => {
    document.title = `${myth.name} · Skylyre`
  }, [myth.name])

  const say = useCallback((text, action) => {
    setToast({ text, action, key: uid() })
  }, [])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3800)
    return () => clearTimeout(t)
  }, [toast])

  const load = useCallback((nextSky, nextTempo) => {
    dispatch({ type: 'load', sky: nextSky })
    if (nextTempo) setTempo(nextTempo)
    setSelectedId(null)
  }, [])

  // someone pasted a share link into the address bar
  useEffect(() => {
    const onHash = () => {
      const c = readHash()
      if (!c || c === code) return
      try {
        const d = decodeSky(c)
        load(d.sky, d.tempo)
        say('Opened a shared sky')
      } catch {
        say('That link does not contain a sky. Check that it was copied in full.')
      }
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [code, load, say])

  const togglePlay = useCallback(() => {
    if (engine.playing) { engine.stop(); setPlaying(false) } else { engine.start(); setPlaying(true) }
  }, [])

  const dream = useCallback(() => {
    const d = dreamSky()
    load(d.sky, d.tempo)
  }, [load])

  const clear = () => {
    dispatch({ type: 'clear' })
    setSelectedId(null)
    say('Sky cleared', { label: 'Undo', run: () => dispatch({ type: 'undo' }) })
  }

  const copyLink = async (c) => {
    const url = `${window.location.origin}${window.location.pathname}#/sky/${c}`
    try {
      await navigator.clipboard.writeText(url)
      say('Link copied. Anyone who opens it hears this exact sky.')
    } catch {
      window.prompt('Copy this link:', url)
    }
  }

  const saveToAtlas = () => {
    if (atlas.some((e) => e.code === code)) { say('This sky is already in your atlas'); return }
    const next = [{ id: uid(), code, savedAt: Date.now() }, ...atlas]
    setAtlas(next)
    localStorage.setItem(ATLAS_KEY, JSON.stringify(next))
    say(`Saved “${myth.name}” to your atlas`, { label: 'Open atlas', run: () => setPanel('atlas') })
  }

  const deleteFromAtlas = (id) => {
    const next = atlas.filter((e) => e.id !== id)
    setAtlas(next)
    localStorage.setItem(ATLAS_KEY, JSON.stringify(next))
  }

  const record = async () => {
    setRecording(true)
    setPlaying(true)
    try {
      const blob = await engine.recordLoop()
      download(blob, `${slug(myth.name)}.${blob.type.includes('ogg') ? 'ogg' : 'webm'}`)
      say('Recorded one full turn of the sky')
    } catch (err) {
      say(err.message)
    } finally {
      setRecording(false)
      setPlaying(engine.playing)
    }
  }

  const image = async () => {
    try {
      const blob = await exportImage(svgRef.current, myth)
      download(blob, `${slug(myth.name)}.png`)
    } catch {
      say('The image could not be drawn in this browser.')
    }
  }

  // ---- keyboard ------------------------------------------------------------
  useEffect(() => {
    const onKey = (e) => {
      if (panel) return
      const tag = e.target.tagName
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return
      const k = e.key
      const mod = e.ctrlKey || e.metaKey
      if (mod && k.toLowerCase() === 'z') { e.preventDefault(); dispatch({ type: e.shiftKey ? 'redo' : 'undo' }); return }
      if (mod && k.toLowerCase() === 'y') { e.preventDefault(); dispatch({ type: 'redo' }); return }
      if (mod) return
      if (k === ' ' && tag !== 'BUTTON') { e.preventDefault(); togglePlay(); return }
      if (k === 'p') setTool('place')
      else if (k === 'l') setTool('link')
      else if (k === 'e') setTool('erase')
      else if (k === 'd') dream()
      else if (k === 'Escape') setSelectedId(null)
      else if (['1', '2', '3', '4'].includes(k)) {
        const i = Number(k) - 1
        setInst(i)
        if (selected) dispatch({ type: 'update', id: selected.id, patch: { inst: i } })
      } else if (selected && (k === 'Delete' || k === 'Backspace')) {
        dispatch({ type: 'remove', id: selected.id }); setSelectedId(null)
      } else if (selected && k.startsWith('Arrow')) {
        e.preventDefault()
        let { step, ring } = selected
        if (k === 'ArrowLeft') step = (step - 1 + STEPS) % STEPS
        if (k === 'ArrowRight') step = (step + 1) % STEPS
        if (k === 'ArrowUp') ring = Math.max(0, ring - 1)
        if (k === 'ArrowDown') ring = Math.min(RINGS - 1, ring + 1)
        dispatch({ type: 'move', id: selected.id, step, ring })
        engine.preview({ ...selected, ring }, sky.scale, sky.root)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [panel, selected, sky.scale, sky.root, togglePlay, dream])

  const closeGuide = () => {
    localStorage.setItem(SEEN_KEY, '1')
    setPanel(null)
  }

  return (
    <div className="app">
      <StarField playing={playing} reducedMotion={reducedMotion} />

      <header className="masthead">
        <h1 className="wordmark">Skylyre</h1>
        <p className="tagline">Draw constellations. The sky plays them back.</p>
        <nav className="top-actions">
          <button className="ghost-btn" onClick={() => setPanel('atlas')}>Atlas{atlas.length ? ` (${atlas.length})` : ''}</button>
          <button className="ghost-btn" onClick={() => setPanel('guide')}>How it plays</button>
        </nav>
      </header>

      <Palette
        tool={tool} setTool={setTool}
        inst={inst} setInst={setInst}
        mag={mag} setMag={setMag}
        selected={selected}
        onRestyle={(patch) => selected && dispatch({ type: 'update', id: selected.id, patch })}
      />

      <main className="stage">
        <Sky
          sky={sky}
          tool={tool}
          inst={inst}
          mag={mag}
          selectedId={selectedId}
          onSelect={setSelectedId}
          dispatch={dispatch}
          playing={playing}
          onTogglePlay={togglePlay}
          svgRef={svgRef}
          reducedMotion={reducedMotion}
        />
        {sky.stars.length === 0 && (
          <p className="stage-empty">Click any ring to light a star, or <button onClick={dream}>dream one up</button>.</p>
        )}
      </main>

      <Legend
        myth={myth}
        empty={sky.stars.length === 0}
        onSave={saveToAtlas}
        onShare={() => copyLink(code)}
        onRecord={record}
        onImage={image}
        recording={recording}
        open={legendOpen}
        onToggle={() => setLegendOpen((o) => !o)}
      />

      <Transport
        playing={playing}
        onTogglePlay={togglePlay}
        tempo={tempo}
        setTempo={setTempo}
        sky={sky}
        dispatch={dispatch}
        canUndo={history.past.length > 0}
        canRedo={history.future.length > 0}
        onDream={dream}
        onClear={clear}
      />

      {selected && (
        <p className="selection-chip" style={{ '--c': INSTRUMENTS[selected.inst].color }}>
          Selected: {INSTRUMENTS[selected.inst].name.toLowerCase()}
          <button onClick={() => { dispatch({ type: 'remove', id: selected.id }); setSelectedId(null) }}>Remove</button>
        </p>
      )}

      {panel === 'atlas' && (
        <Atlas
          saved={atlas}
          onLoad={(s, t) => { load(s, t); setPanel(null) }}
          onDelete={deleteFromAtlas}
          onShareCode={copyLink}
          onClose={() => setPanel(null)}
        />
      )}
      {panel === 'guide' && (
        <Guide
          onClose={closeGuide}
          onStart={() => {
            load(presetSky(PRESETS[0]), PRESETS[0].tempo)
            if (!engine.playing) togglePlay()
          }}
        />
      )}

      <div className="toast-slot" aria-live="polite">
        {toast && (
          <div className="toast" key={toast.key}>
            {toast.text}
            {toast.action && <button onClick={() => { toast.action.run(); setToast(null) }}>{toast.action.label}</button>}
          </div>
        )}
      </div>
    </div>
  )
}

function slug(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'skylyre'
}

function download(blob, name) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
