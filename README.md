# Skylyre — play the night sky

**Skylyre is a star chart that works as a musical instrument.** You draw constellations on a round chart, like the ones in old celestial atlases. A beam sweeps around the chart like a lighthouse, and every star it touches plays a note. When you finish a constellation, Skylyre gives it a name and a short legend based on its shape and sound.

- **Live app:** https://erasylkbtu.github.io/skylyre/
- **Source code:** https://github.com/ErasylKbtu/skylyre

## The idea

Most music apps look like a piano roll or a grid of buttons. Skylyre hides a step sequencer inside a map of the night sky:

| On the chart | In the music |
|---|---|
| **Angle**: where the star sits around the circle | **When** it plays. One full turn is 4 bars (32 eighth notes). |
| **Ring**: how far the star is from the centre | **Which note** it plays. Closer to the centre is higher. Every ring belongs to the chosen scale, so a note can never be wrong. |
| **Color** | **Voice**: Glass bell, Ember pluck, Moss organ or Comet chime. All four are synthesized live. |
| **Size** (Faint, Clear, Brilliant) | **Volume** |
| **Line between two stars** | **Glide**: a soft voice that slides from one star's note to the other's. A small comet visibly travels along the line. |

Every sky also gets a generated **myth**, for example *"The Patient Tortoise… Fishermen say it fell out of a net at the bottom of a well and climbed back up out of embarrassment."* The text is seeded by the sky itself, so the same constellation always gets the same legend.

## Features

- **Interactive chart (SVG):** click to light a star, drag it to move it, link stars into constellations, erase stars or single lines. A ghost star shows the note before you place it.
- **Real-time audio engine (Web Audio API):** four synthesized instruments (additive bell, filtered pluck, detuned organ, FM chime), a generated-hall reverb, a tempo-synced echo, and a look-ahead scheduler. The beam is drawn from the audio clock, so picture and sound never drift apart.
- **Harmony controls:** 6 scales (major and minor pentatonic, Dorian, Lydian, Hirajōshi, whole tone), 12 keys, and tempo from 50 to 180 bpm.
- **Generated myths:** a name, a 3–4 sentence legend, and facts about the sky ("Best heard after a long rain", "Rises in October").
- **"Dream a sky":** generates a random sky that still sounds good: a bass line, a melody that moves through the rings, and a few sparkles.
- **Atlas:** save skies to your browser (localStorage), with engraved thumbnails. Includes 4 starter skies.
- **Share links:** the whole song is packed into the URL (about 2 characters per star), so sending a link sends the music. No server needed.
- **Export:** *Record audio* captures one full turn as a `.webm` file (MediaRecorder). *Download image* saves a printable PNG plate with the constellation's name.
- **Undo/redo** with up to 100 steps of history, and **autosave** of the current sky.
- **Keyboard support:** `Space` play, `P` `L` `E` tools, `1`–`4` voices, arrow keys nudge the selected star, `Delete` removes it, `Ctrl+Z` undo, `D` dream a sky.
- **Responsive:** a three-column layout on desktop, and a stacked layout with a collapsible legend on phones. Touch drawing works through pointer events.
- **Accessibility:** visible focus rings, ARIA radio groups, and `prefers-reduced-motion` support.

## Tech stack

- React 19 (hooks, `useReducer` with undo/redo history, refs for the 60 fps beam), Vite 8
- Web Audio API: oscillators, FM synthesis, `ConvolverNode`, `DelayNode`, `MediaStreamAudioDestinationNode`
- Hand-drawn SVG graphics; no UI or chart libraries. The only runtime dependencies are `react` and `react-dom`.
- GitHub Actions deploys the app to GitHub Pages on every push.

## Project structure

```
src/
  App.jsx               app state, keyboard shortcuts, URL/localStorage sync, export
  components/
    Sky.jsx             the playable chart: rings, beam, stars, lines, comets, pointer input
    StarField.jsx       twinkling background and shooting stars
    Palette.jsx         tools, voices, brightness
    Transport.jsx       play, tempo, scale, key, undo/redo, dream, clear
    Legend.jsx          the parchment panel with the generated myth
    Atlas.jsx, Guide.jsx, Thumb.jsx
  lib/
    audio.js            synth voices, scheduler, glides, recorder
    music.js            scales, rings to notes, polar geometry
    myth.js             seeded name and legend generator
    codec.js            sky to URL encoding and back
    presets.js          starter skies and "Dream a sky"
    skyReducer.js       edit actions plus undo/redo history
    exportImage.js      SVG to PNG plate
```

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173/skylyre/
npm run build    # production build in dist/
```

---

## The prompt

This project was generated with AI (Claude Code). The teacher allowed full use of AI.

### My original request

> Generate completely new React application with AI.
> Requirements: Project idea has to be original, fun and as non-basic as possible. The application must be fully functional, interactive, visually appealing, responsive and deployed.
> Submission: 1. Deployed application link 2. Github link with your project code and a Readme file with your project idea description and your exact prompt.
>
> нужно сделать задание на реакте преподаватель дает полное право использовать ии так что можешь себя не ограничевать в силах создай новый файл внутри ректпрожект и там сделай это задание и подготовь полный промт

### Full prompt (the detailed version the app was built from)

```
Build an original, fun and non-basic React application called "Skylyre": a star chart that is
also a musical instrument. Use React 19 + Vite, with no UI libraries. Deploy it to GitHub Pages.

CONCEPT
- The main screen is a round chart in the style of an old engraved star atlas: Prussian-blue sky,
  thin gold engraved rings and spokes, roman numerals I–IV for the four bars.
- The chart is a hidden circular step sequencer:
  * 32 angular slots (eighth notes, 4 bars): the angle of a star = when it plays.
  * 9 concentric rings: the distance from the centre = which note of the chosen scale it plays
    (centre = highest). Label each ring with its note name; the tonic rings are solid.
  * A beam rotates clockwise from the top like a lighthouse. Each star flares and sounds when the
    beam touches it.
- Star color = instrument (4 synthesized voices made with the Web Audio API: Glass bell (additive
  sine partials), Ember pluck (triangle + saw through a closing low-pass), Moss organ (detuned
  saws + sub), Comet chime (2-operator FM)). Star size = volume (Faint / Clear / Brilliant).
- Lines between stars are audible: the sound slides from the first star the beam reaches to the
  second, and a small glowing comet travels along the line in time with the slide.
- The centre hub is the play/pause button.

INTERACTION
- Tools: Place (click a ring to add a star, drag to move it, snapping to the grid), Link (click
  stars one after another to chain lines; clicking an existing link removes it), Erase (stars
  or individual lines).
- A ghost star with its note name shows where the next star will land. Placing or moving a
  star plays a preview note.
- Undo/redo history (reducer-based), keyboard shortcuts (Space, P/L/E, 1-4, arrows to nudge the
  selected star, Delete, Ctrl+Z / Ctrl+Shift+Z, D).
- Transport: play/pause, tempo 50-180 bpm, 6 scales (major/minor pentatonic, Dorian, Lydian,
  Hirajōshi, whole tone), 12 keys, "Dream a sky" (random but musical: bass on strong beats,
  a melody that moves through the rings, sparkles, linked melody), Clear (with an Undo toast).

GENERATED MYTH
- Every constellation gets a name ("The Patient Tortoise") and a 3-4 sentence legend in an old
  atlas tone, plus facts: stars, lines, mode, mood, how much of the night it fills, "best heard",
  "rises in". Derive the name from the dominant instrument and the average pitch, and seed the
  text with a hash of the sky so the same sky always gets the same myth.
- Show it in a parchment panel framed like an atlas title box, beside the chart.

KEEPING AND SHARING
- Encode the whole sky (stars, links, scale, key, tempo) into a compact URL-safe string in the
  hash (#/sky/...). The URL always reflects the current sky, and opening a link loads it.
- Atlas: save skies to localStorage with engraved SVG thumbnails; load, copy link, delete.
  Include 4 hand-made starter skies.
- "Record audio" records exactly one turn of the sky (plus the reverb tail) through
  MediaRecorder and downloads it. "Download image" renders the chart plus the myth name into
  a PNG.
- Autosave the current sky. Show a short guide on the first visit, with small diagrams
  explaining "the beam is time / rings are notes / lines glide".

DESIGN
- Fonts: Bodoni Moda (italic display, engraved atlas feel) + Instrument Sans (UI).
- Colors: night #0c1b3d, gold #d9b86c, moonlight #efe6d2, parchment #ece2c9, ink #1c2b4a;
  instrument colors pale blue, amber, moss green, lavender.
- Twinkling background stars and occasional shooting stars while music plays. Keep motion
  purposeful and respect prefers-reduced-motion.
- Responsive: a three-column layout on desktop (tools | chart | legend, transport at the bottom);
  on phones, the chart goes full width and the legend becomes collapsible. Pointer events for
  touch drawing.
- Accessible: focus rings, ARIA radio groups, labelled controls.

QUALITY
- Schedule audio with a look-ahead scheduler on the AudioContext clock, and draw the beam from
  the same clock so sound and picture stay in sync. Never let one failing note stop playback.
- Write a README with the idea, features, tech stack, structure, how to run it, and this prompt.
```
