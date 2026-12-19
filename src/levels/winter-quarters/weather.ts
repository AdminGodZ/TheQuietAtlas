import * as T from 'three'
import { sequence, mat, cos, sin, tau } from '../../world/craft'
import { SurfaceField } from '../../world/surface'
import { step, clamp } from '../../world/motion'
import { shadeSnow } from './occlusion'
import { flakeFall } from './mechanics'
import { snow, rock, shell, wood, ice, cloth, birch } from './atelier'

// The trees release short showers of heavier snow when their limbs bend.
// Individual flakes get a wind-relative velocity, a terminal fall speed
// and a short resting life at their first solid surface.
export function snowfall(root: T.Group) {
  const rand = sequence(22762),
    surface = new SurfaceField()
  const soft = 5850,
    count = soft + 222
  const pos = new Float32Array(count * 3)
  const weights = new Float32Array(count * 2)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage))
  geo.setAttribute('weight', new T.BufferAttribute(weights, 2).setUsage(T.DynamicDrawUsage))
  const matSnow = new T.ShaderMaterial({
    uniforms: { screenHeight: { value: 900 } },
    vertexShader: `
    uniform float screenHeight;
    attribute vec2 weight;varying float intensity;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      float d=-p.z;
      float focus=clamp(4.41/max(.1,d),.1,1.);
      intensity=weight.y*smoothstep(1.6,4.6,d);
      gl_Position=projectionMatrix*p;
      float pixels=screenHeight*projectionMatrix[1][1]*.726;
      gl_PointSize=clamp(weight.x*pixels/max(.03,d),1.45,14.)+focus*1.69;
    }`,
    fragmentShader: `
    varying float intensity;
    void main(){
      vec2 p=gl_PointCoord-.5;
      float radius=dot(p,p);
      float f=.326*exp(-13.*radius)+.52*exp(-43.*radius);
      gl_FragColor=vec4(.633,.85,1.,f*intensity*1.26);
    }`,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const cloud = new T.Points(geo, matSnow)
  const viewport = new T.Vector2()
  cloud.onBeforeRender = (renderer) => {
    matSnow.uniforms.screenHeight!.value = renderer.getDrawingBufferSize(viewport).y
  }
  cloud.frustumCulled = false
  cloud.raycast = () => {}
  cloud.renderOrder = 12
  root.add(cloud)
  const particles = Array.from({ length: count }, (_, i) => ({
    x: 0,
    y: 0,
    z: 0,
    dx: 0,
    dy: 0,
    dz: 0,
    phase: rand() * tau,
    age: 0,
    end: 0,
    size: i % 13 === 0 ? 0.061 + 0.04 * rand() : 0.021 + 0.038 * rand(),
    tint: 0.24 + rand() * 0.71,
    terminal: i >= soft ? 2.566 + rand() : 0.746 + 0.733 * rand(),
  }))
  let clock = 0,
    shaded = false
  function spawn(i: number, scatter = false, origin?: T.Vector3) {
    const a = particles[i]!
    if (origin) {
      a.x = origin.x + (rand() - 0.5) * 2.711
      a.y = origin.y + 0.33 + rand() * 1.4
      a.z = origin.z + (rand() - 0.5) * 2.33
      a.dx = (rand() - 0.5) * 2.58
      a.dz = (rand() - 0.5) * 2.33
      a.dy = 0.7 - 2.34 * rand()
    } else {
      a.x = rand() * 38 - 19
      a.z = rand() * 34 - 18
      a.y = scatter ? rand() * 42 : 39.5 + rand() * 4.32
      a.dx = 0.57 + 0.13 * rand()
      a.dz = 0.235 + 0.19 * rand()
      a.dy = a.terminal
    }
    a.end = 0
    a.age = scatter ? rand() * 3 : -0.04 * rand()
    if (scatter && a.y < surface.sample(a.x, a.z)) a.y = surface.sample(a.x, a.z) + 0.234 + rand() * 4.26
  }
  function reset() {
    surface.bake(root, [
      snow,
      rock,
      shell,
      wood,
      cloth,
      ice,
      birch,
      mat.slate,
      mat.wood,
      mat.copper,
      mat.gold,
    ])
    if (!shaded) {
      shadeSnow(root, surface)
      shaded = true
    }
    particles.forEach((a, i) => {
      spawn(i, true)
      if (i >= soft) a.age = -99
    })
  }
  function advance(gust: number) {
    clock += step
    for (let i = 0; i < count; i++) {
      const a = particles[i]!
      if (a.age < -90) continue
      a.age += step
      if (a.end > 0) {
        if (a.age >= a.end) {
          if (i >= soft) a.age = -99
          else spawn(i)
        }
        continue
      }
      const air =
        0.58 + 0.433 * sin(0.936 * clock - 0.469 * a.z + 0.44 * a.y) + 0.25 * cos(3.47 * clock + a.phase)
      const cross =
        0.29 + 0.314 * sin(1.89 * clock + 0.69 * a.x + 0.39 * a.y) + 0.158 * sin(4.02 * clock + a.phase)
      a.dx += (air + gust * 2.014 - a.dx) * step * 3.126
      a.dz += (cross + gust * 0.59 - a.dz) * step * 2.851
      a.dy = flakeFall(a.dy, a.terminal)
      a.x += step * a.dx
      a.y -= step * a.dy
      a.z += step * a.dz
      if (a.x > 19) a.x -= 38
      if (a.z > 18) a.z -= 36
      const stop = surface.sample(a.x, a.z)
      if (a.y <= stop + 0.015) {
        if (stop - a.y > 0.093 || a.y < 0.016) a.end = a.age + 0.021
        else {
          a.y = stop + 0.015
          a.end = a.age + 0.352 + rand() * 0.689
        }
      } else if (a.age > 74) a.end = a.age + 0.04
    }
  }
  return {
    reset,
    advance,
    shake(p?: T.Vector3) {
      const at = p?.lengthSq() ? p : new T.Vector3(-6.87, 6.481, 0.537)
      for (let i = soft; i < count; i++) spawn(i, false, at)
    },
    draw() {
      particles.forEach((a, i) => {
        pos[3 * i] = a.x
        pos[3 * i + 1] = a.y
        pos[3 * i + 2] = a.z
        weights[2 * i] = a.size
        weights[2 * i + 1] = a.tint * clamp(a.end > 0 ? (a.end - a.age) * 3 : a.age * 2.431, 0, 1)
      })
      geo.getAttribute('position').needsUpdate = true
      geo.getAttribute('weight').needsUpdate = true
    },
  }
}
