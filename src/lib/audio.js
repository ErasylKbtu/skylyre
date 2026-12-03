// Web Audio engine: synthesised instruments, a look-ahead scheduler and loop recording.
import {
  STEPS, INSTRUMENTS, MAGNITUDES, ringToMidi, midiToFreq,
} from './music.js'

const LOOKAHEAD_MS = 25
const SCHEDULE_AHEAD = 0.12

function makeImpulse(ctx, seconds = 2.8, decay = 2.6) {
  const rate = ctx.sampleRate
  const length = Math.floor(rate * seconds)
  const buf = ctx.createBuffer(2, length, rate)
  for (let c = 0; c < 2; c++) {
    const data = buf.getChannelData(c)
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay)
    }
  }
  return buf
}

export class SkyEngine {
  constructor() {
    this.ctx = null
    this.playing = false
    this.tempo = 96
    this.getSky = () => ({ stars: [], links: [], scale: 'penta', root: 0 })
    this.onStep = () => {}
    this.marks = [] // {step, time} of scheduled steps, used to draw the beam
    this.timer = null
    this.nextStep = 0
    this.nextTime = 0
  }

  get stepDur() {
    return 60 / this.tempo / 2 // eighth notes
  }

  get loopDur() {
    return this.stepDur * STEPS
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume()
      return this.ctx
    }
    const AC = window.AudioContext || window.webkitAudioContext
    const ctx = new AC()
    this.ctx = ctx

    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -16
    comp.ratio.value = 4
    const master = ctx.createGain()
    master.gain.value = 0.8
    master.connect(comp)
    comp.connect(ctx.destination)

    // Shared effects: a dotted-eighth echo and a generated hall reverb
    const reverb = ctx.createConvolver()
    reverb.buffer = makeImpulse(ctx)
    const reverbGain = ctx.createGain()
    reverbGain.gain.value = 0.32
    reverb.connect(reverbGain).connect(master)

    const delay = ctx.createDelay(2)
    const feedback = ctx.createGain()
    const delayGain = ctx.createGain()
    feedback.gain.value = 0.33
    delayGain.gain.value = 0.22
    delay.connect(feedback).connect(delay)
    delay.connect(delayGain).connect(master)

    this.bus = ctx.createGain()
    this.bus.connect(master)
    this.bus.connect(reverb)
    this.bus.connect(delay)
    this.delay = delay
    this.master = master
    this.out = comp
    this.updateDelay()
    return ctx
  }

  updateDelay() {
    if (this.delay) this.delay.delayTime.value = this.stepDur * 1.5
  }

  setTempo(bpm) {
    this.tempo = bpm
    this.updateDelay()
  }

  // ---- instruments -------------------------------------------------------
  voice(instId, freq, time, gainAmt, dest = this.bus) {
    const ctx = this.ctx
    const out = ctx.createGain()
    out.connect(dest)
    const g = out.gain
    const peak = 0.22 * gainAmt

    const osc = (type, f) => {
      const o = ctx.createOscillator()
      o.type = type
      o.frequency.value = f
      return o
    }

    if (instId === 'glass') {
      const a = osc('sine', freq)
      const b = osc('sine', freq * 2.76)
      const bg = ctx.createGain()
      bg.gain.setValueAtTime(0.35, time)
      bg.gain.exponentialRampToValueAtTime(0.001, time + 0.6)
      a.connect(out)
      b.connect(bg).connect(out)
      g.setValueAtTime(0, time)
      g.linearRampToValueAtTime(peak, time + 0.008)
      g.exponentialRampToValueAtTime(0.0008, time + 2.6)
      a.start(time); b.start(time); a.stop(time + 2.7); b.stop(time + 2.7)
    } else if (instId === 'ember') {
      const a = osc('triangle', freq)
      const b = osc('sawtooth', freq * 1.003)
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.Q.value = 2
      lp.frequency.setValueAtTime(Math.min(9000, freq * 9), time)
      lp.frequency.exponentialRampToValueAtTime(Math.max(200, freq * 1.2), time + 0.35)
      const bg = ctx.createGain()
      bg.gain.value = 0.25
      a.connect(lp); b.connect(bg).connect(lp); lp.connect(out)
      g.setValueAtTime(0, time)
      g.linearRampToValueAtTime(peak * 1.3, time + 0.004)
      g.exponentialRampToValueAtTime(0.0008, time + 0.9)
      a.start(time); b.start(time); a.stop(time + 1); b.stop(time + 1)
    } else if (instId === 'moss') {
      const a = osc('sawtooth', freq * 0.997)
      const b = osc('sawtooth', freq * 1.004)
      const c = osc('sine', freq / 2)
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = Math.min(2400, freq * 3)
      const cg = ctx.createGain()
      cg.gain.value = 0.8
      a.connect(lp); b.connect(lp); c.connect(cg).connect(out); lp.connect(out)
      const len = this.stepDur * 3
      g.setValueAtTime(0, time)
      g.linearRampToValueAtTime(peak * 0.5, time + 0.12)
      g.setValueAtTime(peak * 0.5, time + len)
      g.exponentialRampToValueAtTime(0.0008, time + len + 1.2)
      ;[a, b, c].forEach((o) => { o.start(time); o.stop(time + len + 1.3) })
    } else {
      // comet: two-operator FM chime
      const car = osc('sine', freq)
      const mod = osc('sine', freq * 3.5)
      const modGain = ctx.createGain()
      modGain.gain.setValueAtTime(freq * 2.2, time)
      modGain.gain.exponentialRampToValueAtTime(freq * 0.05, time + 0.8)
      mod.connect(modGain).connect(car.frequency)
      car.connect(out)
      g.setValueAtTime(0, time)
      g.linearRampToValueAtTime(peak * 0.9, time + 0.003)
      g.exponentialRampToValueAtTime(0.0008, time + 1.6)
      car.start(time); mod.start(time); car.stop(time + 1.7); mod.stop(time + 1.7)
    }
  }

  // A soft sine that slides between two linked stars: the sound of a constellation line.
  glide(fromFreq, toFreq, time, dur) {
    const ctx = this.ctx
    const o = ctx.createOscillator()
    o.type = 'sine'
    o.frequency.setValueAtTime(fromFreq, time)
    o.frequency.exponentialRampToValueAtTime(toFreq, time + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, time)
    g.gain.linearRampToValueAtTime(0.035, time + dur * 0.3)
    g.gain.linearRampToValueAtTime(0, time + dur)
    o.connect(g).connect(this.bus)
    o.start(time)
    o.stop(time + dur + 0.05)
  }

  preview(star, scale, root) {
    const ctx = this.ensure()
    const freq = midiToFreq(ringToMidi(star.ring, scale, root))
    this.voice(INSTRUMENTS[star.inst].id, freq, ctx.currentTime + 0.01, MAGNITUDES[star.mag].gain)
  }

  // ---- transport ---------------------------------------------------------
  start() {
    const ctx = this.ensure()
    if (this.playing) return
    this.playing = true
    this.nextStep = 0
    this.nextTime = ctx.currentTime + 0.08
    this.marks = []
    this.timer = setInterval(() => this.tick(), LOOKAHEAD_MS)
    this.tick()
  }

  stop() {
    this.playing = false
    clearInterval(this.timer)
    this.timer = null
    this.marks = []
  }

  tick() {
    const ctx = this.ctx
    while (this.nextTime < ctx.currentTime + SCHEDULE_AHEAD) {
      try {
        this.scheduleStep(this.nextStep % STEPS, this.nextTime)
      } catch (err) {
        console.error(err) // never let one bad note stall the whole sky
      }
      this.marks.push({ step: this.nextStep, time: this.nextTime })
      this.nextTime += this.stepDur
      this.nextStep += 1
    }
    if (this.marks.length > 64) this.marks.splice(0, this.marks.length - 64)
  }

  scheduleStep(step, time) {
    const { stars, links, scale, root } = this.getSky()
    const byId = new Map(stars.map((s) => [s.id, s]))
    for (const s of stars) {
      if (s.step !== step) continue
      const freq = midiToFreq(ringToMidi(s.ring, scale, root))
      this.voice(INSTRUMENTS[s.inst].id, freq, time, MAGNITUDES[s.mag].gain)
    }
    for (const l of links) {
      const g = glideFor(l, byId)
      if (!g || g.from.step !== step) continue
      this.glide(
        midiToFreq(ringToMidi(g.from.ring, scale, root)),
        midiToFreq(ringToMidi(g.to.ring, scale, root)),
        time,
        g.steps * this.stepDur,
      )
    }
  }

  // Where is the beam right now, in fractional steps?
  beamPosition() {
    if (!this.playing || !this.ctx) return null
    const now = this.ctx.currentTime
    let current = null
    for (const m of this.marks) {
      if (m.time <= now) current = m
      else break
    }
    if (!current) return { pos: 0, step: -1 }
    const pos = current.step + Math.min(1, (now - current.time) / this.stepDur)
    return { pos: pos % STEPS, step: current.step }
  }

  // Record one full turn of the sky (plus the reverb tail) to an audio file.
  async recordLoop() {
    const ctx = this.ensure()
    if (!window.MediaRecorder) throw new Error('This browser cannot record audio.')
    const dest = ctx.createMediaStreamDestination()
    this.out.connect(dest)
    const rec = new MediaRecorder(dest.stream)
    const chunks = []
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data)
    const done = new Promise((resolve) => { rec.onstop = resolve })
    const wasPlaying = this.playing
    if (wasPlaying) this.stop()
    rec.start()
    this.start()
    await new Promise((r) => setTimeout(r, (this.loopDur + 2.2) * 1000))
    rec.stop()
    await done
    this.out.disconnect(dest)
    if (!wasPlaying) this.stop()
    return new Blob(chunks, { type: rec.mimeType || 'audio/webm' })
  }
}

// A line between two stars slides from the one the beam meets first to the other.
export function glideFor(link, byId) {
  const a = byId.get(link.a)
  const b = byId.get(link.b)
  if (!a || !b) return null
  const d = (b.step - a.step + STEPS) % STEPS
  if (d === 0) return null
  if (d <= STEPS / 2) return { from: a, to: b, steps: d }
  return { from: b, to: a, steps: STEPS - d }
}

export const engine = new SkyEngine()
