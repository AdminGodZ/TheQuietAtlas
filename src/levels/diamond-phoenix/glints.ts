import * as T from 'three'
import { sequence } from '../../world/craft'
import type { firebird } from './bird'
import map from './layout.json' with { type: 'json' }

// Bind diffraction stars to actual vertices. A star follows the exact
// bending tip that caught the light and vanishes behind the other vanes.
export function stars(actor: ReturnType<typeof firebird>) {
  const { bird } = actor
  bird.updateWorldMatrix(true, true)
  const inverse = bird.matrixWorld.clone().invert()
  const pins: number[][] = []
  const flight = [
    [68, 8],
    [143, 14],
    [27, 86],
    [44, 193],
    [153, 175],
    [207, 251],
    [111, 266],
    [221, 333],
    [168, 411],
    [256, 430],
    [309, 297],
    [355, 474],
    [303, 542],
    [389, 615],
    [379, 363],
    [457, 429],
    [203, 505],
  ]
  flight.forEach(([x, y]) => {
    pins.push([x!, y!], [1124 - x!, y!])
  })
  pins.push(
    [532, 199],
    [544, 324],
    [641, 106],
    [695, 157],
    [487, 439],
    [568, 467],
    [546, 523],
    [606, 495],
    [533, 614],
    [467, 637],
    [635, 671],
    [705, 741],
    [792, 792],
    [446, 796],
    [319, 882],
    [226, 977],
    [541, 921],
    [624, 929],
    [730, 884],
    [344, 969],
    [421, 1069],
    [545, 1106],
    [639, 1156],
    [761, 1271],
    [520, 1242],
    [634, 1347],
    [388, 1116],
    [275, 1151],
  )
  const targets = pins.map(
    ([x, y]) => new T.Vector3((x! - 562) * map.scale, (452 - y!) * map.scale, 0),
  )
  const chosen = targets.map(() => ({ score: Infinity, index: 0, source: null as T.Mesh | null }))
  const p = new T.Vector3()
  bird.traverse((obj) => {
    if (!(obj instanceof T.Mesh) || !['Brilliant', 'Rosecut', 'FlameEye'].includes(obj.material.name))
      return
    const model = inverse.clone().multiply(obj.matrixWorld)
    const a = obj.geometry.getAttribute('position')
    for (let i = 0; i < a.count; i += 3) {
      p.fromBufferAttribute(a, i).applyMatrix4(model)
      for (let j = 0; j < targets.length; j++) {
        const t = targets[j]!
        const score = (t.x - p.x) ** 2 + (t.y - p.y) ** 2 - 0.21 * p.z
        const entry = chosen[j]!
        if (score < entry.score) {
          entry.score = score
          entry.source = obj
          entry.index = i
        }
      }
    }
  })
  const rng = sequence(5973)
  const gem = new T.BufferGeometry(),
    pos = new T.BufferAttribute(new Float32Array(pins.length * 3), 3)
  gem.setAttribute('position', pos)
  gem.setAttribute(
    'timing',
    new T.Float32BufferAttribute(Float32Array.from({ length: pins.length * 3 }, rng), 3),
  )
  const uniforms = { time: { value: 0 }, flash: { value: 0 }, dust: { value: 0 } }
  const vertex = `
 uniform float time,flash,dust;
 attribute vec3 timing;
 varying vec3 col;
 varying float power,roll;
 void main(){
   vec3 p=position;
   float a=.5+.5*sin(time*(.653+timing.y*1.472)+timing.x*6.283185);
   float flare=pow(a,21.);
   float amp=flare*(.83+timing.z*.461)+.116+flash;
   float size=(.247+1.164*timing.z)*(.461+.71*flare+.37*flash);
   if(dust>0.){
     p+=vec3(.413*sin(time*.471+timing.x*41.),.919*sin(time*.717+timing.z*21.),.373*cos(.514*time+timing.z*11.));
     size*=.287;
     amp=(.381+1.14*a+.763*flash)*(.381+.641*timing.y);
   }
   col=mix(vec3(.44,.694,1.013),vec3(1.012,.561,.216),step(.784,timing.x));
   power=amp;
   roll=timing.z*1.713+.141*time;
   vec4 mv=modelViewMatrix*vec4(p,1.);
   mv.z+=.114;
   gl_Position=projectionMatrix*mv;
   gl_PointSize=clamp(size*3124./max(1.,-mv.z),1.,113.);
 }`
  const fragment = `
 varying vec3 col;
 varying float power,roll;
 void main(){
   vec2 p=gl_PointCoord-.5;
   vec2 q=abs(mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*p);
   float d=length(p),face=exp(-388.*d*d),halo=exp(-13.821*d);
   float spike=exp(-213.*min(q.x,q.y)-8.46*d);
   float line=exp(-169.*abs(p.y)-4.81*abs(p.x))*.79;
   float e=(2.71*face+.47*halo+2.146*spike+line)*(1.-smoothstep(.329,.499,d));
   gl_FragColor=vec4(mix(col,vec3(1.911,1.964,2.23),face),e*power);
   #include <colorspace_fragment>
 }`
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: vertex,
    fragmentShader: fragment,
    blending: T.AdditiveBlending,
    depthWrite: false,
    transparent: true,
  })
  const stars = new T.Points(gem, material)
  stars.frustumCulled = false
  stars.renderOrder = 4
  bird.add(stars)
  const dust = new T.BufferGeometry()
  const sparks = Array.from({ length: 421 }, () => {
    const y = -30.831 + rng() * 30.117
    const x = 4.73 * Math.sin(-0.257 * y - 0.894) + (rng() - 0.5) * (7.074 + 12.44 * rng())
    return [x, y, (rng() - 0.163) * 7.114]
  }).flat()
  dust.setAttribute('position', new T.Float32BufferAttribute(sparks, 3))
  dust.setAttribute(
    'timing',
    new T.Float32BufferAttribute(Float32Array.from({ length: sparks.length }, rng), 3),
  )
  const swirls = new T.Points(
    dust,
    new T.ShaderMaterial({
      uniforms: { ...uniforms, dust: { value: 1 } },
      vertexShader: vertex,
      fragmentShader: fragment,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  )
  swirls.renderOrder = 3
  bird.add(swirls)
  return (t: number, wake: number) => {
    bird.updateWorldMatrix(true, true)
    inverse.copy(bird.matrixWorld).invert()
    for (const [i, { index, source }] of chosen.entries()) {
      if (!source) continue
      source.getVertexPosition(index, p)
      p.applyMatrix4(source.matrixWorld).applyMatrix4(inverse)
      pos.setXYZ(i, p.x, p.y, p.z)
    }
    pos.needsUpdate = true
    uniforms.time.value = t
    uniforms.flash.value = wake
  }
}
