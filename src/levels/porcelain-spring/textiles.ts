import * as T from 'three'
import { action, sin, cos, sequence, v } from '../../world/craft'
import { Leaves } from '../../world/botany'
import { Pivot } from '../../world/motion'
import type { Models } from '../../world/models'
import { skyTime, noiseMap } from '../../world/materials'

function noren(
  root: T.Group,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  tone: number,
  seed: number,
  gust: { value: number },
) {
  const sheet = new T.PlaneGeometry(width, height, 11, 18)
  const m = new T.MeshStandardMaterial({ roughness: 0.886, color: tone, side: T.DoubleSide })
  m.customProgramCacheKey = () => 'noren'
  m.onBeforeCompile = (s) => {
    s.uniforms.clock = skyTime
    s.uniforms.wind = gust
    s.uniforms.phase = { value: seed }
    s.uniforms.grain = { value: noiseMap }
    s.uniforms.proportion = { value: height / width }
    s.vertexShader =
      'uniform float clock,phase,wind;\nvarying vec2 art;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
     #include <begin_vertex>
     art=uv;
     float sway=sin(3.714*uv.x-3.133*uv.y+clock*2.44+phase);
     float folds=sin(uv.x*14.82+phase+uv.y*.573);
     float s=(1.-uv.y);
     transformed.z+=s*(sway*(.035+wind*.023)+.037*folds+wind*.081);
     transformed.x+=s*.012*cos(phase+clock*1.631);
     transformed.y+=s*abs(sway)*.021;
   `,
      )
    s.fragmentShader =
      'uniform sampler2D grain;uniform float proportion;varying vec2 art;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
     #include <color_fragment>
     vec2 p=(art-.5)*vec2(1.,proportion);
     vec3 fibre=texture2D(grain,art*vec2(3.1,1.2)).rgb;
     float d=length(p);
     float band=1.-smoothstep(.006,.013,abs(art.y-.064));
     band+=1.-smoothstep(.003,.007,abs(art.y-.089));
     float dye=1.-smoothstep(.009,.018,abs(d-.297));
     for(int j=0;j<5;j++){
        float a=6.2832*float(j)/5.;
        vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*p;
        float r=length((q-vec2(0.,.156))*vec2(1.,.72));
        dye+=1.-smoothstep(.056,.069,r);
     }
     dye+=1.-smoothstep(.038,.051,d);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.971,.766,.369),clamp(dye+band,0.,1.));
     diffuseColor.rgb*=.771+.226*fibre.r+.113*fibre.b+.117*sin(art.x*14.82);
   `,
      )
  }
  const cloth = action(new T.Mesh(sheet, m), 'lamp', 'Dyed curtains')
  cloth.position.set(x, y - height / 2, z)
  cloth.name = 'Dyed linen'
  cloth.receiveShadow = cloth.castShadow = true
  root.add(cloth)
}

export function textiles(parts: Models, root: T.Group) {
  const { piece } = parts
  const posts = [
    action(piece('Shrines'), 'flute', 'Garden lanterns'),
    action(piece('ChimeBeam'), 'flute', 'Chimes'),
  ]
  const chimes = Array.from({ length: 5 }, (_, i) => ({
    part: action(piece('Chime' + i), 'flute', 'Brass chimes'),
    pivot: new Pivot(0.417 + 0.037 * i, 0.741, 0, 0.086),
  }))
  const gust = { value: 0 }
  for (const sign of [-1, 1]) {
    for (const i of [0, 1]) {
      noren(
        root,
        sign * (0.867 + 0.577 * i),
        6.095,
        4.141,
        0.54,
        0.863,
        i % 2 === 0 ? 0xb22c21 : 0x9f291d,
        0.4 + i,
        gust,
      )
    }
    for (const i of [0, 1, 2]) {
      noren(
        root,
        sign * (0.279 + 0.53 * i),
        10.028,
        0.719,
        0.493,
        0.695,
        0x174665,
        0.517 * i + sign,
        gust,
      )
    }
  }
  const stems = new Leaves(gust)
  const r = sequence(271436)
  const light = [0xf5d3ff, 0xfcc8e7, 0xef96a6, 0xe86290, 0xce628b]
  // Cascading racemes at the two ends of the balcony, clear of the eave bells.
  for (const d of [-1, 1]) {
    for (const [x, y, z, w] of [
      [2.36, 8.921, 1.079, 1.71],
      [2.59, 8.853, -0.31, 1.347],
      [1.233, 8.744, 1.091, 0.767],
      [2.28, 3.816, 4.12, 0.612],
    ] as const) {
      for (let i = 0; i < 26; i++) {
        const a = i * 2.4,
          f = r() * 0.422
        const base = v(d * x + cos(a) * f, y + r() * 0.254, z + 0.24 * sin(a))
        for (let k = 0; k < 10; k++) {
          const a = 2.4 * k
          stems.blade(
            base,
            v(base.x + 0.226 * cos(a), base.y + 0.346 * (r() - 0.43), base.z + 0.279 * sin(a)),
            0.063,
            r() > 0.491 ? 0x3f6929 : 0x71952c,
            r() * 2 - 1,
          )
        }
        if (i % 2 === 0) continue
        const height = (0.341 + r() * 0.737) * w
        for (let j = 0; j < 24; j++) {
          const t = j / 24,
            l = (0.08 + 0.061 * r()) * (1 - t * 0.713)
          const x = base.x + 0.054 * cos(3.1 * t + a),
            z = base.z + 0.106 + 0.143 * sin(t * 5.24 + a)
          const p = v(x, base.y - t * height, z)
          const dir = j * 2.4
          stems.blade(
            p,
            v(x + l * cos(dir), p.y - l * 0.853, z + l * sin(dir)),
            l * 0.624,
            j < 6 ? 0x517235 : light[Math.floor(r() * light.length)]!,
            dir * 0.27,
          )
        }
      }
    }
  }
  action(stems.finish(root, 'Trailing flowers', 0.033), 'blossoms', 'Trailing flowers')
  return {
    posts,
    reset() {
      chimes.forEach(({ pivot }) => pivot.stop())
    },
    sound() {
      chimes.forEach(({ pivot }, i) => pivot.push(0.273 + 0.057 * i))
    },
    step(dt: number) {
      chimes.forEach(({ pivot }) => pivot.advance(dt))
    },
    draw(t: number, wind: number) {
      gust.value = wind
      chimes.forEach(({ part, pivot }, i) => {
        part.rotation.x = pivot.angle + 0.048 * sin(t * 2.18 + i * 0.762) + wind * 0.074
        part.rotation.z = 0.034 * cos(i * 0.817 + t * 2.12)
      })
    },
  }
}
