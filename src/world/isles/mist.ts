import * as T from 'three'
import { noiseMap, skyTime } from '../materials'
import { sequence, type Point } from '../craft'

export interface Veil {
  origin: Point
  spread: Point
  count: number
  height: number
  width: number
  tint: number
  shade: number
  amount: number
  speed: number
  seed: number
  lift?: number
  night?: [number, number]
}
// Lit, feather-edged billows. Project each patch into camera space, then
// evolve its fine erosion at a different speed to the wide rolling front.
export function mist(root: T.Object3D, v: Veil) {
  const box = new T.InstancedBufferGeometry(),
    quad = new T.PlaneGeometry(1, 1)
  box.setAttribute('position', quad.getAttribute('position'))
  box.setAttribute('uv', quad.getAttribute('uv'))
  box.setIndex(quad.index)
  const data: number[] = [],
    r = sequence(v.seed)
  for (let j = 0; j < v.count; j++) data.push(r(), r(), r(), r())
  box.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(data), 4))
  box.instanceCount = v.count
  const breeze = { value: 0 },
    amount = { value: v.amount }
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      spread: { value: new T.Vector3(...v.spread) },
      span: { value: new T.Vector2(v.width, v.height) },
      speed: { value: v.speed },
      lift: { value: v.lift ?? 0 },
      breeze,
      amount,
      grain: { value: noiseMap },
      time: skyTime,
      tint: { value: new T.Color(v.tint) },
      shade: { value: new T.Color(v.shade) },
    },
    vertexShader: `attribute vec4 seed; uniform vec3 spread; uniform vec2 span;uniform float speed,lift,breeze,time;
    varying vec2 p,uvAir;varying float alpha,age;
    void main(){
       float t=time*speed*(.72+seed.w*.41)+seed.x;
       age=fract(t);
       vec3 d=(vec3(age,seed.y,seed.z)*2.-1.)*spread;
       d.x+=age*breeze*.27;
       d.y+=.147*sin(t*13.+seed.y*41.)+age*lift;
       vec4 q=modelViewMatrix*vec4(d,1.);
       q.xy+=position.xy*span*(.684+.823*seed.w)*(.762+age*.361);
       p=uv-.5;
       alpha=smoothstep(.0,.166,age)*(1.-smoothstep(.692,1.,age))*smoothstep(1.1,6.7,-q.z);
       uvAir=seed.yz+p*vec2(.73,.41);
       gl_Position=projectionMatrix*q;
    }`,
    fragmentShader: `uniform float time,amount;uniform vec3 tint,shade;uniform sampler2D grain;
     varying vec2 p,uvAir;varying float alpha,age;
     void main(){
       vec3 a=texture2D(grain,uvAir-vec2(time*.018,.0)).rgb;
       vec3 b=texture2D(grain,uvAir*2.236+a.gr*.14+vec2(.0,time*.026)).rgb;
       float v=.464*a.r+.284*a.g+.147*b.r+.105*b.g;
       float high=smoothstep(-.35,.23,p.y+v*.67-.23);
       vec3 c=mix(shade,tint,high);
       float fade=1.-smoothstep(.121,.507,length(p));
       float cloud=smoothstep(.169,.719,v+.121*high);
       gl_FragColor=vec4(c,amount*fade*alpha*cloud);
       #include <colorspace_fragment>
     }`,
  })
  const clouds = new T.Mesh(box, mat)
  clouds.position.fromArray(v.origin)
  clouds.name = 'Passing clouds'
  clouds.raycast = () => {}
  clouds.frustumCulled = false
  root.add(clouds)
  const sunset = v.night?.map((x) => new T.Color(x))
  const day = sunset ? [new T.Color(v.tint), new T.Color(v.shade)] : undefined
  return (strength: number, factor = 1, dusk = 0) => {
    if (sunset && day) {
      mat.uniforms.tint!.value.lerpColors(day[0], sunset[0], dusk)
      mat.uniforms.shade!.value.lerpColors(day[1], sunset[1], dusk)
    }
    breeze.value = strength
    amount.value = v.amount * factor
  }
}
