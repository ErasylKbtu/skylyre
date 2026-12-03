// Turns the live star chart into a PNG "atlas plate" with the constellation's name.
const PROPS = [
  'fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray',
  'opacity', 'font-family', 'font-size', 'font-style', 'font-weight', 'letter-spacing', 'text-anchor',
]

export async function exportImage(svg, myth) {
  const clone = svg.cloneNode(true)
  // copy computed styles, since CSS classes don't travel with a serialized SVG
  const src = svg.querySelectorAll('*')
  const dst = clone.querySelectorAll('*')
  src.forEach((el, i) => {
    const cs = getComputedStyle(el)
    const style = PROPS.map((p) => `${p}:${cs.getPropertyValue(p)}`).join(';')
    dst[i].setAttribute('style', style)
  })
  clone.querySelectorAll('.beam, .ghost, .comet, .hub-icon, .halo, title').forEach((n) => n.remove())
  clone.setAttribute('width', '1400')
  clone.setAttribute('height', '1400')
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')

  const xml = new XMLSerializer().serializeToString(clone)
  const img = new Image()
  const url = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml' }))
  await new Promise((resolve, reject) => {
    img.onload = resolve
    img.onerror = reject
    img.src = url
  })

  const canvas = document.createElement('canvas')
  canvas.width = 1600
  canvas.height = 1840
  const ctx = canvas.getContext('2d')
  const bg = ctx.createLinearGradient(0, 0, 0, canvas.height)
  bg.addColorStop(0, '#0c1b3d')
  bg.addColorStop(1, '#081430')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(img, 100, 80, 1400, 1400)
  URL.revokeObjectURL(url)

  ctx.textAlign = 'center'
  ctx.fillStyle = '#efe6d2'
  ctx.font = 'italic 600 84px "Bodoni Moda", Georgia, serif'
  ctx.fillText(myth.name, 800, 1610)
  ctx.fillStyle = '#d9b86c'
  ctx.font = '500 30px "Instrument Sans", system-ui, sans-serif'
  const facts = myth.facts.slice(0, 3).map((f) => `${f.k}: ${f.v}`).join('     ')
  ctx.fillText(facts, 800, 1680)
  ctx.globalAlpha = 0.6
  ctx.font = '500 24px "Instrument Sans", system-ui, sans-serif'
  ctx.fillText('Drawn and played with Skylyre', 800, 1760)

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
}
