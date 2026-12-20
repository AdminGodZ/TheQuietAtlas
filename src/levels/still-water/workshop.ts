import * as T from 'three'
import { almanac } from './dial'
import { skyTime } from '../../world/materials'
import { action, cos, v, radiance } from '../../world/craft'
import { copyPose, pointOn } from '../../physics/world'
import type { Models } from './assets'
import type { Harbor } from './simulation'
import dims from './dimensions.json' with { type: 'json' }

export function workshop(parts: Models, root: T.Group) {
  const contents = new T.Group()
  contents.name = 'Workshop furnishings'
  root.add(contents)
  const piece = (name: string) => parts.piece(name, contents)
  const studio = piece('Workshop')
  const alcove = piece('Alcove')
  const moon = almanac(contents)
  steam(studio)
  piece('CabinetL')
  piece('CabinetR')
  const drawers = Array.from({ length: 4 }, (_, i) =>
    action(piece('Drawer' + i), 'drawer-' + i, 'Cabinet drawer'),
  )
  const pot = action(piece('Teapot'), 'tea', 'Teapot')
  action(piece('Cradle'), 'bob-0', 'Cradle')
  const balls = Array.from({ length: 5 }, (_, i) => action(piece('Pendulum'), 'bob-' + i, 'Pendulum'))
  const cords = new T.InstancedMesh(
    new T.CylinderGeometry(0.0057, 0.0057, 1, 5),
    new T.MeshStandardMaterial({ color: 0xecc482, metalness: 0.5, roughness: 0.36 }),
    10,
  )
  cords.name = 'Suspension wires'
  cords.raycast = () => {}
  cords.frustumCulled = false
  contents.add(cords)
  const { pivot, length, spacing } = dims.cradle
  const axis = v(0, 1, 0),
    temp = new T.Object3D()
  const lamp = new T.PointLight(0xff9a38, 6.1, 5.89)
  lamp.position.set(-0.92, 2.192, -0.78)
  root.add(lamp)
  const glimmer = radiance(alcove as T.Group, [0, 1.711, -1.315], 1.8, 0xffab35, 0.647)
  // Only the bob ends move. The overhead suspension pins stay on the rail.
  return {
    contents,
    alcove,
    almanac: moon.frame,
    draw(sim: Harbor, lit: boolean, t: number) {
      moon.update(sim.shaft)
      lamp.intensity = (lit ? 5.33 : 3.79) * (1 + 0.034 * cos(t * 3.734))
      glimmer.visible = lit
      copyPose(sim.kettle, pot)
      sim.drawers.forEach(({ body }, i) => copyPose(body, drawers[i]!))
      for (const [j, b] of sim.pendulums.entries()) {
        copyPose(b, balls[j]!)
        const center = pointOn(b, v(0, -length + 0.136, 0))
        for (let i = 0; i < 2; i++) {
          const fixed = v(pivot[0]! + (j - 2) * spacing, pivot[1]!, (i ? 1 : -1) * 0.305 + pivot[2]!)
          temp.position.lerpVectors(fixed, center, 0.5)
          const dir = fixed.sub(center)
          temp.scale.y = dir.length()
          temp.quaternion.setFromUnitVectors(axis, dir.normalize())
          temp.updateMatrix()
          cords.setMatrixAt(j * 2 + i, temp.matrix)
        }
      }
      cords.instanceMatrix.needsUpdate = true
    },
  }
}

// The ribbon of vapour starts at the liquid, then cools and spreads as it rises.
function steam(studio: T.Object3D) {
  const g = new T.BufferGeometry()
  const coords: number[] = [],
    phase: number[] = []
  for (const x of dims.tea.cups) {
    for (let i = 0; i < 32; i++) {
      coords.push(x, 1.171, 0.679)
      phase.push(i / 32)
    }
  }
  g.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  g.setAttribute('phase', new T.Float32BufferAttribute(phase, 1))
  const pixels = { value: 860 }
  const puffs = new T.Points(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { pixels, time: skyTime },
      vertexShader: `uniform float time,pixels;attribute float phase;varying float alpha;
     void main(){
        float q=fract(phase+.47*time+position.x);
        float t=time*2.644+position.x*15.;
        vec3 p=position;
        p.y+=.521*q;
        p.x+=.083*q*sin(t-9.*q)+.058*q*q;
        p.z+=.046*sin(t*.8-7.7*q)*q;
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        alpha=.023*(1.-smoothstep(.11,1.,q))*smoothstep(.0,.158,q);
        gl_PointSize=clamp(pixels*projectionMatrix[1][1]*(.031+.093*q)/(-eye.z),1.,92.);
     }`,
      fragmentShader: `varying float alpha;
     void main(){
       float fog=1.-smoothstep(.0,.49,length(gl_PointCoord-.5));
       gl_FragColor=vec4(.97,.908,.795,alpha*fog);
     }`,
    }),
  )
  puffs.raycast = () => {}
  const size = new T.Vector2()
  puffs.onBeforeRender = (r) => {
    pixels.value = r.getDrawingBufferSize(size).y
  }
  studio.add(puffs)
}
