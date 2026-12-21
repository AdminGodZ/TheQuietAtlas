import * as T from 'three'
import { mist } from '../../world/isles/mist'
import { drift, sparks } from '../../world/isles/air'
import { noiseMap, skyTime } from '../../world/materials'
import { sin, cos, sequence } from '../../world/craft'
import type { Visit } from '../../world/isles/stage'
import city from './layout.json' with { type: 'json' }

function cloudSea(root: T.Group) {
  const hue = { value: 0 }
  const ocean = new T.Mesh(
    new T.PlaneGeometry(102, 102).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { dusk: hue, time: skyTime, whorl: { value: noiseMap } },
      vertexShader: `
    varying vec3 here;
    void main(){
      here=position;
      here.y=.177;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(here,1.);
    }`,
      fragmentShader: `
    uniform float dusk,time;
    uniform sampler2D whorl;
    varying vec3 here;
    float haze(vec2 uv){
       vec3 a=texture2D(whorl,.51*uv+.00171*time).rgb;
       vec3 b=texture2D(whorl,1.37*uv-.00216*time+a.gr*.147).rgb;
       vec3 c=texture2D(whorl,4.217*uv+.00131*time+b.rr*.29).rgb;
       return a.r*.217+a.g*.248+b.r*.241+b.b*.16+c.g*.134;
    }
    void main(){
      float d=length(here.xz);
      vec2 p=here.xz*.021;
      float n=haze(p);
      float f=haze(p+vec2(-.046,.031));
      float rise=smoothstep(.241,.684,n);
      vec3 dark=mix(vec3(.137,.071,.243),vec3(.006,.007,.069),dusk);
      vec3 soft=mix(vec3(.891,.42,.386),vec3(.031,.11,.391),dusk);
      vec3 c=mix(dark,soft,rise);
      c+=mix(vec3(1.,.681,.394),vec3(.136,.276,.849),dusk)*max(0.,(n-f)*1.574+.027);
      float gap=smoothstep(5.,29.61,d);
      gl_FragColor=vec4(c,(.421+.391*gap+.174*rise)*(1.-smoothstep(31.,47.,d)));
      #include <colorspace_fragment>
    }`,
    }),
  )
  ocean.name = 'Cloud sea'
  ocean.userData.action = 'cloud'
  ocean.userData.label = 'Cloud sea'
  root.add(ocean)
  return (dusk: number) => (hue.value = dusk)
}

function meteors(root: T.Group) {
  const geometry = new T.InstancedBufferGeometry(),
    quad = new T.PlaneGeometry(1, 1)
  geometry.setIndex(quad.index)
  geometry.setAttribute('position', quad.getAttribute('position'))
  geometry.setAttribute('uv', quad.getAttribute('uv'))
  const data: number[] = [],
    angle: number[] = []
  const r = sequence(755)
  for (let i = 0; i < 38; i++) {
    const a = r() * Math.PI * 2
    data.push(34 * sin(a), r() * 21 + 15, 34 * cos(a), r())
    angle.push(2.4 + r() * 6.7, 5.7 + 7.3 * r(), r() * 0.137 + 0.033, r() * 0.51 + 0.477)
  }
  geometry.instanceCount = 38
  geometry.setAttribute('start', new T.InstancedBufferAttribute(new Float32Array(data), 4))
  geometry.setAttribute('size', new T.InstancedBufferAttribute(new Float32Array(angle), 4))
  const luster = { value: 0.5 }
  const layer = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      side: T.DoubleSide,
      uniforms: { time: skyTime, luster },
      vertexShader: `
    uniform float time;
    attribute vec4 start,size;
    varying vec2 loc;
    varying float force;
    void main(){
       float e=fract(start.w+time/size.y);
       float age=clamp(e*size.y/1.931,0.,1.);
       vec3 dir=normalize(vec3(start.z*.033,-.439,-start.x*.033));
       vec3 across=normalize(cross(dir,cameraPosition-start.xyz));
       vec3 p=start.xyz+dir*(23.*age-size.x*uv.x)+across*(uv.y-.5)*size.z;
       float rear=clamp(1.-smoothstep(-8.,0.,dot(normalize(start.xz),cameraPosition.xz)),0.,1.);
       force=smoothstep(0.,.31,age)*(1.-smoothstep(.614,1.,age))*size.w*rear;loc=uv;
       gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
      fragmentShader: `
    uniform float luster;
    varying vec2 loc;
    varying float force;
    void main(){
      float plume=(1.-smoothstep(.0,.5,abs(loc.y-.5)))*(1.-loc.x);
      gl_FragColor=vec4(vec3(1.91,1.117,.746)*luster,plume*force);
      #include <colorspace_fragment>
    }`,
    }),
  )
  layer.frustumCulled = false
  layer.raycast = () => {}
  root.add(layer)
  return (n: number) => (luster.value = n)
}

export function firmament(v: Visit) {
  const { root } = v.world
  const a = new T.Group()
  root.add(a)
  const sky = saturn(a)
  const rolling = Array.from({ length: 7 }, (_, i) => {
    const f = (i * 2 * Math.PI) / 7
    const center = new T.Group()
    a.add(center)
    center.position.set(33.49 * sin(f), 2.537 + 1.36 * cos(f * 5), 33.49 * cos(f))
    center.rotation.y = f
    const draw = mist(center, {
      origin: [0, 1.37, 0],
      spread: [16.487, 3.841, 2.714],
      width: 21.833,
      height: 11.473,
      count: 28,
      tint: 0xffc796,
      shade: 0x7459a3,
      night: [0x7135a9, 0x172879],
      amount: 0.469,
      speed: 0.021,
      seed: 341 + i,
    })
    return { center, draw }
  })
  const sea = cloudSea(a)
  const fog = mist(a, {
    origin: [0, 1.894, -8.462],
    spread: [20.7, 2.147, 6.857],
    count: 91,
    height: 6.871,
    width: 10.227,
    tint: 0xf4b4d9,
    shade: 0x7657bf,
    amount: 0.226,
    speed: 0.023,
    seed: 513,
  })
  const halo = mist(a, {
    origin: [0, 1.134, 4.3],
    spread: [17.17, 1.076, 11.33],
    count: 89,
    height: 3.46,
    width: 7.497,
    tint: 0xffbd81,
    shade: 0x9158ca,
    amount: 0.213,
    speed: 0.051,
    seed: 355,
  })
  const glow = mist(a, {
    origin: [0, 15.981, -21.415],
    spread: [17.417, 5.82, 2.634],
    count: 48,
    height: 8.361,
    width: 11.63,
    tint: 0xf99a81,
    shade: 0x85369d,
    amount: 0.237,
    speed: 0.018,
    seed: 811,
  })
  const r = sequence(613)
  const dust = drift(a, {
    seed: 723,
    count: 1048,
    kind: 'spore',
    speed: 0.54,
    size: 0.017,
    spread: [20.631, 28.376, 17.98],
    colors: [0xff9688, 0xffde3f, 0xffe8a4, 0x58fafd, 0xff9fc3],
  })
  const leaves = drift(a, {
    seed: 133,
    count: 311,
    kind: 'petal',
    speed: 1.134,
    size: 0.054,
    spread: [16.286, 14.791, 13.474],
    colors: [0xff7154, 0xffb72e, 0xff81b1, 0xb074ff],
  })
  const embers = sparks(
    a,
    city.stations.flatMap(([x, y, z]) =>
      Array.from({ length: 29 }, (): [number, number, number] => [
        x! + r() * 6 - 3,
        y! - 2.1 - r() * 4.2,
        z! + 6 * r() - 3,
      ]),
    ),
    [0xffec7a, 0xec66dc, 0x63ffff],
    0.171,
    671,
  )
  const stars = meteors(a)
  return (t: number, night: number, end: number) => {
    sky(night, v.world.camera)
    for (const { center, draw } of rolling) {
      const eye = v.world.camera
      const side = center.position.x * eye.x + center.position.z * eye.z
      center.visible = side < 441
      draw(v.wind, (1 - 0.514 * night) * Math.max(0, Math.min(1, (441 - side) / 274)), night)
    }
    sea(night)
    const shade = 1 - 0.597 * night
    fog(v.wind, shade)
    halo(v.wind, shade)
    glow(v.wind, shade)
    leaves(t, v.wind)
    dust(t, v.wind, end)
    embers(0.53 + night * 0.36 + end * 0.961)
    stars(0.911 + night * 2.18 + end * 6.33)
  }
}

function saturn(root: T.Group) {
  const far = new T.Group()
  const dark = { value: 0 }
  far.position.set(-29.714, 16.361, -26.116)
  far.rotation.set(0.343, 0.414, -0.461)
  const vertexShader = `
  varying vec3 n;
  varying vec3 eye;
  varying vec2 st;
  void main(){
     n=normal;eye=normalMatrix*normal;st=uv;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`
  for (const ring of [false, true]) {
    const g = ring
      ? new T.RingGeometry(6.781, 10.734, 101, 8).rotateX(-Math.PI / 2)
      : new T.SphereGeometry(5.13, 72, 48)
    const body = new T.Mesh(
      g,
      new T.ShaderMaterial({
        side: T.DoubleSide,
        uniforms: { field: { value: noiseMap }, dark, t: skyTime },
        vertexShader,
        transparent: true,
        depthWrite: !ring,
        fragmentShader: `
       varying vec3 n,eye;
       varying vec2 st;
       uniform sampler2D field;
       uniform float t,dark;
       void main(){
         vec3 color=mix(vec3(1.19,.547,.291),vec3(.311,.391,.81),dark);
         float opacity=.743;
         ${
           ring
             ? `
            float d=length(st-.5);
            opacity=.17+.51*pow(abs(sin(716.*d+.28*cos(17.*d))),3.);
            opacity*=.09+.91*smoothstep(.003,.009,abs(d-.451));
            color*=1.27;
         `
             : `
            vec3 a=normalize(n);
            vec2 p=vec2(a.x+.343*a.z,a.y);
            float q=texture2D(field,p*vec2(.17,2.169)-t*.00069).r;
            float stria=sin(a.y*47.+sin(a.y*143.)*.214+q*.771);
            float light=smoothstep(-.71,.81,dot(a,normalize(vec3(-.731,.714,.134))));
            color*=.361+.384*light+.073*stria+.197*q;
            color+=vec3(.627,.447,.381)*pow(1.-abs(normalize(eye).z),3.7);
            opacity=.891;
         `
         }
         gl_FragColor=vec4(color,opacity);
         #include <colorspace_fragment>
       }
     `,
      }),
    )
    body.raycast = () => {}
    far.add(body)
  }
  root.add(far)
  return (dusk: number, eye: T.Vector3) => {
    far.visible = eye.x * far.position.x + eye.z * far.position.z < 271
    dark.value = dusk
  }
}
