import * as T from 'three'
import { cos, Craft, mat, PI, sequence, sin, tau } from './craft'
import { mapleLeaf } from './garden'

export function shoreline(parent: T.Group) {
  const reeds = new Craft(parent, 'Water lilies')
  const rand = sequence(52)
  const pad = new T.CircleGeometry(1, 19, 0.16, tau - 0.38)
  const petal = new T.SphereGeometry(1, 6, 5)
  for (const [x, z] of [
    [-6.2, 2.36],
    [-5.65, 5.19],
    [-6.65, 4.42],
    [6.38, -1.24],
    [3.62, -4.25],
    [-4.5, -3.26],
  ] as const) {
    for (let i = 0; i < 12; i++) {
      const theta = i * 2.399,
        r = Math.sqrt(i) * 0.38
      const a = x + cos(theta) * r,
        b = z + sin(theta) * r
      const width = 0.12 + rand() * 0.204
      reeds.part(
        pad,
        [a, 0.012 + i * 0.002, b],
        [width, width * 0.9, 1],
        0x30452c + Math.floor(rand() * 30) * 256,
        mat.leaf,
        [-PI / 2, 0, theta],
      )
      if (i % 7 === 0) {
        for (let j = 0; j < 10; j++) {
          const t = (j * tau) / 10
          reeds.part(
            petal,
            [a + 0.049 * cos(t), 0.072, b + 0.049 * sin(t)],
            [0.037, 0.089, 0.029],
            j % 2 ? 0xffdeb8 : 0xffb297,
            mat.leaf,
            [0, -t, -0.97],
          )
        }
        reeds.part(petal, [a, 0.094, b], [0.052, 0.048, 0.052], 0xffad45, mat.glow)
      }
    }
  }
  reeds.build()
}

export function weather(parent: T.Object3D) {
  const rand = sequence(692)
  const falling = new T.InstancedMesh(
    mapleLeaf(),
    new T.MeshStandardMaterial({ side: T.DoubleSide, emissive: 0x301204 }),
    112,
  )
  const carrier = new T.Object3D()
  const states = Array.from({ length: falling.count }, (_, i) => {
    return {
      x: -6.6 + rand() * 6.51,
      y: 5 + rand() * 1.84,
      z: (rand() - 0.3) * 6.73,
      s: rand() * 0.045 + 0.026,
      phase: rand() * tau,
      life: i < 53 ? rand() : 2,
      speed: rand() * 0.072 + 0.064,
    }
  })
  falling.frustumCulled = false
  falling.name = 'Falling leaves'
  // Visual details must never intercept a click on the mechanisms behind them.
  falling.raycast = () => {}
  parent.add(falling)
  const pos = []
  for (let i = 0; i < 235; i++) pos.push((rand() - 0.5) * 21, rand() ** 1.6 * 6 + 0.19, rand() * 13 - 6)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  const motes = new T.Points(
    g,
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: { t: { value: 0 } },
      vertexShader: `uniform float t;varying float strength;
  void main(){
    float s=position.y*9.+position.z;
    vec3 p=position+vec3(.38*sin(s+t*.71),.21*cos(t*1.31+s),.32*sin(t+s));
    vec4 view=modelViewMatrix*vec4(p,1.);
    strength=pow(.5+.5*cos(t*1.3+s*7.),3.)*.83;
    gl_Position=projectionMatrix*view;
    gl_PointSize=clamp(248./(-view.z),4.,30.);
  }`,
      fragmentShader: `varying float strength;
  void main(){
    float r=length(gl_PointCoord-.5)*2.;
    float b=pow(max(0.,1.-r),3.);
    gl_FragColor=vec4(1.6,1.17,.55,strength*(.65*b+3.5*pow(b,4.)));
  }`,
    }),
  )
  motes.raycast = () => {}
  parent.add(motes)
  return {
    shake() {
      for (const s of states.slice(53)) s.life = rand() * 0.11
    },
    step(
      t: number,
      dt: number,
      wind: number,
      home: boolean,
      leaves: boolean,
      winter: boolean,
      localMotes = false,
    ) {
      motes.visible = !winter && !localMotes
      motes.material.uniforms.t!.value = t
      falling.visible = leaves
      if (!leaves) return
      falling.position.x = home ? 0.4 : 0
      falling.scale.x = home ? -1 : 1
      if (falling.userData.cherry !== home) {
        falling.userData.cherry = home
        for (let i = 0; i < falling.count; i++)
          falling.setColorAt(
            i,
            new T.Color(home ? 0xffc8db : i % 3 === 0 ? 0xffb21c : i % 3 === 1 ? 0xff5b19 : 0xce3611),
          )
        falling.instanceColor!.needsUpdate = true
      }
      for (const [i, s] of states.entries()) {
        s.life += dt * s.speed * (1 + wind * 0.47)
        if (i < 53) s.life %= 1
        const u = s.life,
          theta = s.phase + t * 1.55
        carrier.position.set(
          s.x + 0.47 * sin(theta) + (home ? 1.85 : 2.7) * u,
          s.y * (1 - u) + 0.16 * sin(theta * 1.47),
          s.z + 0.52 * cos(theta) + 3.3 * u,
        )
        carrier.rotation.set(theta * 0.97, s.phase + 0.6 * t, cos(theta))
        carrier.scale.setScalar(u >= 1 ? 0 : s.s * Math.min(1, u * 10, (1 - u) * 12))
        carrier.updateMatrix()
        falling.setMatrixAt(i, carrier.matrix)
      }
      falling.instanceMatrix.needsUpdate = true
    },
  }
}
