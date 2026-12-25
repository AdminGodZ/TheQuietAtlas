import * as T from 'three'
import { phase } from '../../world/isles/travel'
import { clamp } from '../../world/motion'
import { eyes, middle, reach, spots } from './gaze'
import { sheet } from './painting'
import { paintings, type Painting } from './rules'

const { sin, cos, PI } = Math
const up = new T.Vector3(0, 1, 0)
// The creature peels off the island on the painter's side of it. Held this far
// in front and drawn smaller, it covers its own picture to the pixel.
const ahead = 13

// Each one bends its own way. The mesh is the sheet of its painting, in metres.
const bends: Record<Painting, string> = {
  // The wings beat from the shoulder, and their tips follow late.
  crane: `
    float side=position.x-.44,span=max(0.,abs(side)-.75),far=span/11.;
    float lift=life.y*(sin(life.x-1.25*far)*(.34+.62*far)+.12);
    transformed.x=.44+sign(side)*(min(abs(side),.75)+span*cos(lift));
    transformed.z=span*sin(lift);
    tone=1.-.24*max(0.,-lift);`,
  // A fish swims with its whole length, most of all with the tail.
  carp: `
    float tail=clamp((6.8-position.y)/14.,0.,1.);
    float sway=life.y*sin(life.x-4.3*tail);
    transformed.x+=sway*(.18+1.5*tail*tail);
    transformed.z+=life.y*1.3*tail*cos(life.x-4.3*tail);
    tone=.93+.07*sway;`,
  // The sheet rolls up around the tower, with a slow wave along the coils.
  dragon: `
    float wave=sin(position.x*.62+position.y*.31-life.x);
    float bow=8./max(.0001,life.y);
    float turn=position.x/bow;
    float rim=bow+life.y*(.42*wave);
    transformed.x=rim*sin(turn);
    transformed.z=rim*cos(turn)-bow;
    transformed.y+=life.y*(.36*sin(position.x*.5-life.x*.8)+.1*position.x);
    tone=1.+.07*wave*life.y;`,
}

const basis = new T.Matrix4(),
  right = new T.Vector3(),
  face = new T.Vector3(),
  goal = new T.Vector3(),
  heading = new T.Vector3(),
  aim = new T.Quaternion()
// Point the top of a picture along a line of flight and show its face to
// the camera as well as that allows.
function fly(along: T.Vector3, look: T.Vector3) {
  face.copy(look).addScaledVector(along, -look.dot(along)).normalize()
  right.crossVectors(along, face)
  return aim.setFromRotationMatrix(basis.makeBasis(right, along, face))
}

export function living(root: T.Group, map: T.Texture) {
  const sheetMesh = new T.PlaneGeometry(sheet.wide, sheet.high, 120, 72)
  const cast = paintings.map((name, i) => {
    const life = { value: new T.Vector2(0, 0) }
    const cell = { value: (2 - i) / 3 }
    const material = new T.MeshBasicMaterial({
      map,
      side: T.DoubleSide,
      transparent: true,
      alphaTest: 0.32,
      color: 0xe9eef2,
    })
    material.customProgramCacheKey = () => 'alive ' + name
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { life, cell })
      shader.vertexShader =
        'uniform vec2 life;uniform float cell;varying float tone;\n' +
        shader.vertexShader
          .replace('#include <uv_vertex>', '#include <uv_vertex>\n  vMapUv.y=(vMapUv.y)/3.+cell;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + bends[name])
      shader.fragmentShader =
        'varying float tone;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          '#include <map_fragment>\n  diffuseColor.rgb*=tone;',
        )
    }
    const mesh = new T.Mesh(sheetMesh, material)
    mesh.name = 'Painted ' + name
    mesh.frustumCulled = false
    mesh.visible = false
    mesh.renderOrder = 3
    mesh.raycast = () => {}
    root.add(mesh)
    const look = eyes[i]!.clone().sub(middle).normalize()
    const start = middle.clone().addScaledVector(look, ahead)
    const flat = new T.Quaternion().setFromRotationMatrix(
      basis.makeBasis(
        right.crossVectors(up, look).normalize().clone(),
        face.crossVectors(look, right).clone(),
        look,
      ),
    )
    return { mesh, material, life, start, flat, small: (reach - ahead) / reach, yaw: spots[i]!.yaw }
  })
  const [crane, carp, dragon] = cast as [(typeof cast)[0], (typeof cast)[0], (typeof cast)[0]]

  function glide(p: (typeof cast)[0], k: number, size: number) {
    p.mesh.position.lerpVectors(p.start, goal, k)
    p.mesh.quaternion.slerpQuaternions(p.flat, aim, k)
    p.mesh.scale.setScalar(T.MathUtils.lerp(p.small, size, k))
  }
  const acts: Record<Painting, (age: number, eye: T.Vector3, still: boolean) => void> = {
    crane(age, eye, still) {
      // Round and round the island, always seen a little from below.
      const a = still ? -2.3 : crane.yaw + 0.29 * (age - 4.9)
      goal.set(11.6 * sin(a), 11 + 0.6 * sin(age * 0.43), 10.2 * cos(a) - 3.2)
      heading.set(cos(a), 0.1 * cos(age * 0.43), -sin(a)).normalize()
      fly(heading, right.copy(eye).sub(goal).normalize().multiplyScalar(0.8).addScaledVector(up, 0.5))
      glide(crane, phase(age, 1.5, 4.9), 0.25)
      const soar = 0.55 + 0.45 * sin(age * 0.37)
      crane.life.value.set(
        still ? 1.1 : age * (3.2 + 1.3 * (1 - phase(age, 4, 7))),
        phase(age, 0.8, 1.9) * (0.42 + 0.58 * soar),
      )
      crane.mesh.position.y += 0.35 * sin(crane.life.value.x + 2.4) * phase(age, 1.5, 4.9)
    },
    carp(age, eye, still) {
      // Down into the lake, and up again every few seconds where one can see it.
      const first = age < 3.7
      const lap = still ? 0.5 : ((age - 3.7) % 7.4) / 1.9
      const turn = Math.floor((age - 3.7) / 7.4)
      const bearing = first ? carp.yaw : jump.at
      if (!first && turn !== jump.turn) {
        jump.turn = turn
        jump.at = Math.atan2(eye.x - middle.x, eye.z - middle.z) + [-0.42, 0.36, -0.1, 0.62][turn % 4]!
        jump.way = turn % 2 ? -1 : 1
      }
      const u = first ? 1 : lap
      const along = 5.4 * (u - 0.5) * jump.way
      const c = cos(bearing),
        s = sin(bearing)
      goal.set(14.2 * s + along * c, 13.8 * u * (1 - u) - 1.35, 14.2 * c - along * s)
      heading.set(c * 5.4 * jump.way, 13.8 * (1 - 2 * u), -s * 5.4 * jump.way).normalize()
      fly(heading, right.copy(eye).sub(goal).normalize())
      const k = first ? phase(age, 1.5, 3.7) : 1
      glide(carp, k, 0.27)
      if (first) carp.mesh.position.y += 5.2 * sin(PI * k)
      carp.life.value.set(age * 7.3, phase(age, 0.8, 1.7) * 0.72)
      carp.mesh.visible &&= u <= 1
    },
    dragon(age, _eye, still) {
      const k = phase(age, 1.7, 5.2)
      // Head first, fast at the beginning and then at its ease.
      const spin = still ? -0.5 : -0.9 * clamp(age - 2.5, 0, 7.4) - 0.31 * Math.max(0, age - 9.9)
      // Once around the roofs of the tower.
      aim.setFromAxisAngle(up, dragon.yaw + spin)
      goal.set(5.1 * sin(dragon.yaw + spin), 8.7 + 0.35 * sin(age * 0.8), 5.1 * cos(dragon.yaw + spin) - 1.07)
      glide(dragon, k, 0.64)
      dragon.life.value.set(age * 2.1, k)
    },
  }
  const jump = { turn: -1, at: 0, way: 1 }
  return {
    reset() {
      jump.turn = -1
    },
    // Seconds since each picture came together, or less than nothing.
    draw(ages: readonly number[], eye: T.Vector3, still: boolean) {
      cast.forEach(({ mesh, material }, i) => {
        const age = ages[i]!
        mesh.visible = age > 0.55
        if (!mesh.visible) return
        material.opacity = phase(age, 0.55, 1.15)
        acts[paintings[i]!](age, eye, still)
      })
    },
    // Where the carp breaks the surface, for the rings it leaves there.
    splash(age: number, last: number) {
      if (age < 3.7 || jump.turn < 0) return undefined
      const beat = (t: number) => ((((t - 3.7) % 7.4) + 7.4) % 7.4) / 1.9
      const now = beat(age),
        then = beat(last)
      const side = then < 0.1 && now >= 0.1 ? -0.4 : then < 0.9 && now >= 0.9 ? 0.4 : 0
      if (!side) return undefined
      const along = 5.4 * side * jump.way
      return [14.2 * sin(jump.at) + along * cos(jump.at), 14.2 * cos(jump.at) - along * sin(jump.at)] as const
    },
  }
}
