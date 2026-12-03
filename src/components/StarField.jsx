import { useEffect, useMemo, useState } from 'react'
import { mulberry32, uid } from '../lib/random.js'

// The distant sky behind the chart: twinkling dust and the odd shooting star.
export default function StarField({ playing, reducedMotion }) {
  const dust = useMemo(() => {
    const rand = mulberry32(7)
    return Array.from({ length: 170 }, (_, i) => ({
      i,
      x: rand() * 100,
      y: rand() * 100,
      r: rand() < 0.08 ? 1.6 : rand() * 0.9 + 0.3,
      d: 2 + rand() * 5,
      delay: -rand() * 6,
    }))
  }, [])
  const [shots, setShots] = useState([])

  useEffect(() => {
    if (!playing || reducedMotion) return
    const id = setInterval(() => {
      if (Math.random() < 0.55) return
      const shot = { key: uid(), x: 10 + Math.random() * 70, y: Math.random() * 40, a: 20 + Math.random() * 25 }
      setShots((s) => [...s.slice(-3), shot])
      setTimeout(() => setShots((s) => s.filter((x) => x.key !== shot.key)), 1400)
    }, 2600)
    return () => clearInterval(id)
  }, [playing, reducedMotion])

  return (
    <div className="starfield" aria-hidden="true">
      <svg width="100%" height="100%">
        {dust.map((s) => (
          <circle
            key={s.i}
            cx={`${s.x}%`}
            cy={`${s.y}%`}
            r={s.r}
            className="dust"
            style={{ animationDuration: `${s.d}s`, animationDelay: `${s.delay}s` }}
          />
        ))}
      </svg>
      {shots.map((s) => (
        <span key={s.key} className="shooting" style={{ left: `${s.x}%`, top: `${s.y}%`, '--a': `${s.a}deg` }} />
      ))}
    </div>
  )
}
