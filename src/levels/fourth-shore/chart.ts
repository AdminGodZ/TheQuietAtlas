import * as T from 'three'

// The chart of the stars on the scales of the traveller, drawn once. Red holds the
// fine lines, green the stars. Across: the angle around the body. Down: from the
// head to the tip of the tail.
export function starChart() {
  const n = 2048
  const paper = document.createElement('canvas')
  paper.width = paper.height = n
  const c = paper.getContext('2d')!
  c.fillStyle = '#000'
  c.fillRect(0, 0, n, n)
  let seed = 7
  const any = () => {
    seed = Math.imul(seed, 48271) & 0x7fffffff || 1
    return seed / 0x7fffffff
  }
  c.globalCompositeOperation = 'lighter'
  const line = (width: number, strength: number, draw: () => void) => {
    c.strokeStyle = `rgb(${Math.round(255 * strength)},0,0)`
    c.lineWidth = width
    c.beginPath()
    draw()
    c.stroke()
  }
  // Circles around a pole on the tail, hours, and the path of the sun.
  const x = n / 2,
    y = n * 0.62
  for (let i = 1; i < 12; i++)
    line(i % 3 ? 2.2 : 4.5, i % 3 ? 0.45 : 0.85, () => c.ellipse(x, y, i * 118, i * 96, 0, 0, Math.PI * 2))
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2
    line(i % 6 ? 2 : 4, i % 6 ? 0.4 : 0.8, () => {
      c.moveTo(x + Math.cos(a) * 118, y + Math.sin(a) * 96)
      c.lineTo(x + Math.cos(a) * 1500, y + Math.sin(a) * 1220)
    })
  }
  line(5, 0.9, () => c.ellipse(x + 170, y - 90, 520, 400, 0.3, 0, Math.PI * 2))
  const star = (sx: number, sy: number, r: number) => {
    const g = c.createRadialGradient(sx, sy, 0, sx, sy, r * 1.5)
    g.addColorStop(0, 'rgba(0,255,0,1)')
    g.addColorStop(0.35, 'rgba(0,220,0,.9)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = g
    c.beginPath()
    c.arc(sx, sy, r * 1.5, 0, 7)
    c.fill()
    if (r < 9) return
    c.fillStyle = 'rgb(0,255,0)'
    c.beginPath()
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2,
        far = i % 4 === 0 ? r * 2.5 : i % 2 === 0 ? r * 1.35 : r * 0.42
      c.lineTo(sx + Math.cos(a) * far, sy + Math.sin(a) * far)
    }
    c.fill()
  }
  // Pictures in the sky that no astronomer on this side would know.
  for (let k = 0; k < 34; k++) {
    let sx = any() * n,
      sy = any() * n,
      a = any() * 6.3
    const many = 3 + Math.floor(any() * 4)
    for (let i = 0; i < many; i++) {
      const r = 7 + any() ** 2 * 15
      star(sx, sy, r)
      a += (any() - 0.5) * 2.2
      const l = 70 + any() * 120,
        tx = sx + Math.cos(a) * l,
        ty = sy + Math.sin(a) * l
      if (i + 1 < many)
        line(3.4, 0.8, () => {
          c.moveTo(sx + Math.cos(a) * r * 2.2, sy + Math.sin(a) * r * 2.2)
          c.lineTo(tx - Math.cos(a) * 22, ty - Math.sin(a) * 22)
        })
      sx = tx
      sy = ty
    }
  }
  for (let k = 0; k < 620; k++) star(any() * n, any() * n, 2.2 + any() ** 3 * 5)
  const map = new T.CanvasTexture(paper)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 8
  return map
}
