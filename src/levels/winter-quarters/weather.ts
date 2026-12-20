import * as T from 'three'
import { sequence, mat, cos, sin, tau } from '../../world/craft'
import type { Workings } from './workings'
import { river } from './river'
import { hearths, skyTime } from '../../world/materials'
import { SurfaceField } from '../../world/surface'
import { step, clamp } from '../../world/motion'
import { shadeSnow } from './occlusion'
import { flakeFall } from './mechanics'
import { snow, rock, shell, wood, ice, rime, cloth, birch } from './atelier'

// The trees release short showers of heavier snow when their limbs bend.
// Individual flakes get a wind-relative velocity, a terminal fall speed
// and a short resting life at their first solid surface.
export function snowfall(root: T.Group, lamps: T.PointLight[]) {
  const centre = new T.Vector3()
  const flux = [0.087, 0.136, 0.103, 0.125]
  const rand = sequence(22762),
    surface = new SurfaceField(352)
  const soft = 5680,
    count = soft + 222
  const pos = new Float32Array(count * 3)
  const weights = new Float32Array(count * 2)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage))
  geo.setAttribute('weight', new T.BufferAttribute(weights, 2).setUsage(T.DynamicDrawUsage))
  const matSnow = new T.ShaderMaterial({
    uniforms: { screenHeight: { value: 900 }, hearths, skyTime, focus: { value: 30 } },
    vertexShader: `
    uniform float screenHeight,focus,skyTime;
    uniform vec4 hearths[4];
    attribute vec2 weight;
    varying float intensity,blur;
    varying vec3 colour;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      float d=-p.z;
      float warm=0.;
      for(int i=0;i<4;i++){
         vec3 delta=position-hearths[i].xyz;
         warm+=hearths[i].w/(.23+.562*dot(delta,delta));
      }
      float gleam=pow(.5+.5*sin(2.84*skyTime+position.x*5.3+position.y*.766+weight.x*157.),6.);
      float near=smoothstep(1.5,4.9,d);
      blur=smoothstep(3.,16.,abs(focus-d))*smoothstep(.03,.112,weight.x);
      colour=mix(vec3(.687,.837,1.),vec3(1.87,.918,.351),smoothstep(.048,.823,warm));
      intensity=near*weight.y*(1.+.258*gleam+.384*warm)*(1.-blur*.52);
      gl_Position=projectionMatrix*p;
      float pixels=screenHeight*projectionMatrix[1][1]*.732;
      gl_PointSize=clamp(weight.x*pixels/max(.03,d)+blur*screenHeight*.0095,1.61,29.);
    }`,
    fragmentShader: `
    varying float intensity,blur;
    varying vec3 colour;
    void main(){
      vec2 p=gl_PointCoord-.5;
      float radius=dot(p,p);
      float f=.282*exp(-13.*radius)+.693*exp(-37.*radius);
      f=mix(f,.36*(1.-smoothstep(.061,.239,radius)),blur);
      gl_FragColor=vec4(colour,f*intensity);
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
    size: i % 19 === 0 ? 0.068 + 0.061 * rand() : 0.019 + 0.038 * rand(),
    tint: 0.332 + rand() * 0.656,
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
      a.y = scatter ? rand() * 24 : 21.15 + rand() * 4.32
      a.dx = 0.57 + 0.13 * rand()
      a.dz = 0.235 + 0.19 * rand()
      a.dy = a.terminal
    }
    a.end = 0
    a.age = scatter ? rand() * 3 : -0.04 * rand()
    if (scatter && a.y < surface.sample(a.x, a.z))
      a.y = surface.sample(a.x, a.z) + 0.234 + rand() * 4.26
  }
  function reset() {
    clock = 0
    const material = new Set<T.Material>()
    root.traverseVisible((mesh) => {
      if (
        mesh instanceof T.Mesh &&
        mesh.material instanceof T.MeshStandardMaterial &&
        mesh.material.name
      )
        material.add(mesh.material)
    })
    surface.bake(root, [
      ...material,
      rime,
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
  function advance(gust: number, sim: Workings) {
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
        0.58 +
        0.433 * sin(0.936 * clock - 0.469 * a.z + 0.44 * a.y) +
        0.25 * cos(3.47 * clock + a.phase)
      const cross =
        0.29 +
        0.314 * sin(1.89 * clock + 0.69 * a.x + 0.39 * a.y) +
        0.158 * sin(4.02 * clock + a.phase)
      a.dx += (air + gust * 2.014 - a.dx) * step * 3.126
      a.dz += (cross + gust * 0.59 - a.dz) * step * 2.851
      a.dy = flakeFall(a.dy, a.terminal)
      a.x += step * a.dx
      a.y -= step * a.dy
      a.z += step * a.dz
      if (a.x > 19) a.x -= 38
      if (a.z > 18) a.z -= 36
      let stop = surface.sample(a.x, a.z)
      if (a.y < 0.134 && Math.abs(a.x - river(a.z)) < 1.08 && Math.abs(a.z) < 7.64)
        stop = Math.max(stop, sim.physics.surface(a.x, a.z))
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
    draw(visor: boolean, distance: number) {
      matSnow.uniforms.focus!.value = distance
      lamps.forEach((lamp, i) => {
        lamp.getWorldPosition(centre)
        hearths.value[i]!.set(
          centre.x,
          centre.y,
          centre.z,
          !visor && i === 1 ? 0 : lamp.intensity * flux[i]!,
        )
      })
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
