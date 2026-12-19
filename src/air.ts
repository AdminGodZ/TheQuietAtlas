// All art, effect anchors and hit areas share a 1672 × 941 coordinate system.
export const width = 1672
export const height = 941
type Pen = CanvasRenderingContext2D
const { sin, cos, PI } = Math
const amber = '#ffad42'
const bubbles = Array.from({ length: 66 }, () => ({
  x: Math.random(),
  y: Math.random(),
  speed: Math.random(),
  seed: Math.random() * 80,
}))

function glow(p: Pen, x: number, y: number, radius: number, opacity: number, color = amber) {
  const beam = p.createRadialGradient(x, y, 0, x, y, radius)
  beam.addColorStop(0, color)
  beam.addColorStop(1, color + '00')
  p.globalAlpha = opacity
  p.fillStyle = beam
  p.fillRect(x - radius, y - radius, radius * 2, radius * 2)
}

function breeze(p: Pen, time: number, atHome: boolean) {
  for (const [i, particle] of bubbles.entries()) {
    const { x, y, seed, speed } = particle
    const t = time * (0.55 + speed * 0.4) + seed
    const u = (t * 0.07) % 1
    if (i < 24) {
      const a = (atHome ? 745 + x * 1000 : 130 + x * 930) + 65 * sin(t) - 255 * u
      const b = 78 + y * 100 + u * 570 + 15 * cos(t * 2)
      p.save()
      p.translate(a, b)
      p.rotate(t * 1.1 + x * 3)
      p.scale(0.5 + 0.6 * speed, 0.18 + Math.abs(0.92 * sin(2.1 * t)))
      p.fillStyle = atHome ? '#ffb3bf' : '#ff994f'
      p.globalAlpha = 0.86 * sin(PI * u)
      p.beginPath()
      p.moveTo(-6, 0)
      p.bezierCurveTo(-2, -3, 3, -4, 6, 0)
      p.quadraticCurveTo(0, 4, -6, 0)
      p.fill()
      p.restore()
    } else {
      const a = 20 + 1650 * x + 36 * sin(t * 0.42)
      const b = 60 + 605 * y + 31 * sin(t * 0.56)
      const power = Math.pow(0.5 + 0.5 * cos(t * 1.75), 2) * (0.3 + 0.65 * speed)
      glow(p, a, b, 9 + 9 * speed, power * 0.34)
      glow(p, a, b, 1.7 + 1.7 * speed, power, '#fff2ac')
    }
  }
}

function cascade(p: Pen, time: number) {
  p.strokeStyle = '#cef4ff'
  for (const { x, seed, speed } of bubbles) {
    const t = (time * (1.09 + 0.2 * speed) + seed) % 1
    function drop(u: number) {
      return [711 + 41 * x - 33 * u ** 0.54 + sin(25 * u + seed) * 1.7, 518 + 192 * u * u] as const
    }
    p.lineWidth = 0.8 + 1.4 * speed
    p.globalAlpha = 0.28 * sin(t * PI)
    p.beginPath()
    p.moveTo(...drop(t))
    p.lineTo(...drop(Math.min(1, t + 0.057)))
    p.stroke()
    p.globalAlpha = (1 - t) * 0.48
    p.fillStyle = '#dcf4ff'
    p.fillRect(691 + (x - 0.43) * (55 + t * 60), 708 - 70 * t * (1 - t) * speed, 2, 1.5)
  }
  for (let i = 0; i < 4; i++) {
    const u = (time * 0.34 + i / 4) % 1
    p.globalAlpha = 0.26 * sin(PI * u)
    p.lineWidth = 1.25
    p.beginPath()
    p.ellipse(692, 710, 25 + u * 134, 4 + u * 19, 0, 0, PI * 2)
    p.stroke()
  }
}

function observatory(p: Pen, t: number) {
  cascade(p, t)
  glow(p, 1168, 256, 90, 0.29 + 0.1 * sin(t * 1.3))
  glow(p, 1168, 256, 28, 0.68 + 0.18 * sin(t * 1.4), '#ffeca1')
  for (const [x, y] of [
    [912, 528],
    [961, 411],
    [1173, 439],
    [1071, 450],
    [1292, 564],
    [1119, 571],
    [1206, 648],
    [1025, 667],
    [993, 709],
    [1321, 454],
  ] as const) {
    glow(p, x, y, 46, 0.27 + 0.074 * sin(t * 3 + x) + 0.04 * sin(t * 8 + y))
  }
  for (const [i, { x, y, seed }] of bubbles.entries()) {
    p.globalAlpha = 0.25 * (0.5 + 0.5 * sin(t * 2 + seed))
    p.fillStyle = '#ffbe61'
    p.fillRect(
      (i % 3 === 0 ? 997 : 1130) + x * 60 + 7 * sin(t * 2 + seed),
      815 + 105 * y,
      8 + 14 * x,
      1.8,
    )
  }
}

// A broken vertical reflection on the lake. Its source is intentionally independent of the lantern.
function reflection(p: Pen, t: number, anchor: number) {
  p.save()
  p.translate(anchor, 747)
  p.scale(0.48, 1.42)
  glow(p, 0, 0, 66, 0.27)
  p.restore()
  for (let i = 0; i < 53; i++) {
    const u = i / 52
    const w = sin(PI * u) ** 0.75
    const jitter = 11 * sin(i * 4 + t * 2.1) + 7 * sin(i * 11.1 + t * 1.3)
    const span = 1.8 + w * (11 + 8 * sin(i + t * 0.9))
    p.globalAlpha = (0.52 + 0.32 * sin(i * 5.3 + t * 1.1)) * w
    p.fillStyle = i % 3 ? '#ff9d30' : '#ffdd8e'
    p.fillRect(anchor + jitter - span, 680 + i * 2.78, 2 * span, 1.25 + 0.7 * sin(i * 2.1))
  }
}

export function scenery(id: string, reflections: number[] = []) {
  const canvas = document.querySelector<HTMLCanvasElement>('#' + id + ' canvas')!
  canvas.width = width
  canvas.height = height
  const p = canvas.getContext('2d')!
  let frame = 0
  let previous = -Infinity
  function draw(t: number) {
    p.clearRect(0, 0, width, height)
    p.save()
    p.globalCompositeOperation = 'lighter'
    if (id === 'observatory') observatory(p, t)
    else for (const x of reflections) reflection(p, t, x)
    p.globalCompositeOperation = 'source-over'
    breeze(p, t, id === 'observatory')
    p.restore()
  }
  function tick(ms: number) {
    if (ms - previous >= 1000 / 30 - 1) {
      draw(ms / 1000)
      previous = ms
    }
    frame = requestAnimationFrame(tick)
  }
  return (active: boolean, still: boolean) => {
    cancelAnimationFrame(frame)
    if (!active) return
    if (still) draw(0)
    else frame = requestAnimationFrame(tick)
  }
}
