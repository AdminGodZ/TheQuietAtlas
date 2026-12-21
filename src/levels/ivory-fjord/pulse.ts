import * as T from 'three'
import { waveSource } from '../../physics/waves'
import { posts, returns, type Survey } from './rules.ts'
import { numeral } from '../../world/isles/inscriptions'
import { clamp } from '../../world/motion'
import { skyTime } from '../../world/materials'

export const colors = [0x3efbec, 0xffad38] as const

// Each listening horn has two non-overlapping windows. The widening front
// and the two standing echoes are drawn in the water's own world space.
export function pulse(root: T.Group) {
  const radii = new T.Vector2()
  const wave = { value: 0 },
    power = { value: 0 }
  const mesh = new T.Mesh(
    new T.PlaneGeometry(51, 51, 88, 88).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: {
        radii: { value: radii },
        wave,
        power,
        t: skyTime,
        ice: { value: new T.Color(colors[0]) },
        brass: { value: new T.Color(colors[1]) },
      },
      vertexShader:
        waveSource() +
        `
        varying vec2 xy;
        uniform float t;
        void main(){
          xy=position.xz;
          vec4 loc=modelMatrix*vec4(position,1.);
          loc.y=.046+swellAt(loc.xz,t);
          gl_Position=projectionMatrix*viewMatrix*loc;
        }
      `,
      fragmentShader: `
        varying vec2 xy;
        uniform float wave,power;
        uniform vec2 radii;
        uniform vec3 ice,brass;
        void main(){
           float d=length(xy);
           float px=max(.047,fwidth(d));
           float h=d-radii.x;
           float f=d-radii.y;
           float nearEdge=1.-smoothstep(.028,.071+px,abs(h));
           float farEdge=1.-smoothstep(.026,.063+px,abs(abs(f)-.123));
           float band=1.-smoothstep(.02,.123+px,abs(wave-d));
           float pass=1.-smoothstep(wave,wave+.54,d);
           float fade=1.-smoothstep(.217,.551,f);
           vec3 color=mix(ice,brass,smoothstep(-.052,.052,h));
           float glow=.131*exp(-abs(h)*1.84)+.157*exp(-abs(f)*1.746);
           float light=.087+glow+.663*(nearEdge+farEdge)+.534*band;
           gl_FragColor=vec4(color*(.754+nearEdge+farEdge+band),clamp(light*power*fade*pass,0.,1.));
           #include <colorspace_fragment>
        }
      `,
    }),
  )
  mesh.name = 'Standing returns'
  mesh.visible = false
  mesh.raycast = () => {}
  root.add(mesh)
  return (i: number, t: number) => {
    mesh.visible = i >= 0
    if (i < 0) return
    const post = posts[i]!
    mesh.position.set(post.x, 0, post.z)
    radii.fromArray(post.ranges)
    // Display the envelope in slow motion, with absolute metre radii.
    wave.value = t * 15.37
    power.value = clamp(t * 5.46, 0, 1)
  }
}

// Two projected readings belong to the currently sounding mast. Keep
// their baseline parallel to the horizon even on a vertical inspection.
export function record(root: T.Group) {
  const sail = new T.Group()
  sail.name = 'Sounding figures'
  root.add(sail)
  const channels = colors.map((hue, lane) => {
    const body = new T.Group()
    sail.add(body)
    const w = 2.86,
      h = 1.286,
      r = 0.427
    const path = new T.Shape()
    path.moveTo(-w * 0.5, 0)
    path.lineTo(-w * 0.5 + r, h * 0.5)
    path.lineTo(w * 0.5 - r, h * 0.5)
    path.lineTo(w * 0.5, 0)
    path.lineTo(w * 0.5 - r, -h * 0.5)
    path.lineTo(-w * 0.5 + r, -h * 0.5)
    path.closePath()
    const shell = new T.ShapeGeometry(path)
    const dye = new T.MeshBasicMaterial({ color: hue })
    const border = new T.Mesh(shell, dye)
    const enamel = new T.Mesh(shell, new T.MeshBasicMaterial({ color: 0x051a34 }))
    enamel.scale.set(0.951, 0.88, 1)
    enamel.position.z = 0.021
    const bar = new T.Mesh(new T.PlaneGeometry(0.083, 0.84), dye)
    bar.rotation.z = -0.357
    bar.position.z = 0.051
    body.add(border, enamel, bar)
    const right = Array.from({ length: 5 }, (_, j) =>
      numeral(body, j + 1, 0.536, 0, 0.073, 0.326, 0xfffae3),
    )
    const left = Array.from({ length: 12 }, (_, j) =>
      numeral(body, j, j > 9 ? -0.681 : -0.547, 0, 0.073, j > 9 ? 0.243 : 0.347, hue),
    )
    return { body, dye, left, right, lane }
  })
  sail.traverse((m) => (m.raycast = () => {}))
  const normal = new T.Vector3()
  return (s: Survey, eye: T.Vector3, target: T.Vector3, scale: number) => {
    const p = posts[s.focus]
    sail.visible = !!p
    if (!p) return
    sail.position.set(p.x, 6.694, p.z)
    normal.subVectors(eye, target)
    const yaw = Math.atan2(normal.x, normal.z)
    sail.rotation.set(-Math.atan2(normal.y, Math.hypot(normal.x, normal.z)), yaw, 0, 'YXZ')
    sail.scale.setScalar(scale * 1.113)
    for (const { body, dye, left, right, lane } of channels) {
      const n = returns(s, s.focus * 2 + lane),
        goal = p.counts[lane]!
      // The cooler reading stays over the cool socket on either side.
      const flip = Math.cos(yaw - Math.atan2(p.x * 0.263, p.z)) < 0
      body.position.x = (flip ? -1 : 1) * (lane ? 1 : -1) * 1.427
      dye.color.set(n > goal ? 0xff401f : colors[lane]!).multiplyScalar(n === goal ? 1.91 : 0.91)
      right.forEach(({ node }, i) => (node.visible = i + 1 === goal))
      left.forEach(({ node, tone }, i) => {
        node.visible = i === n
        tone(1.713)
      })
    }
  }
}
