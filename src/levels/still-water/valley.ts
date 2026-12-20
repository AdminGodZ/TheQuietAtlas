import * as T from 'three'
import { tau, sin, cos, sequence } from '../../world/craft'
import { noiseMap, skyTime } from '../../world/materials'

// Full rings of mountain terrain around the lake. The near-facing slope of
// each ridge descends below the waterline so it also appears in the mirror.
export function valley(root: T.Group) {
  const family = new T.Group()
  family.name = 'Autumn watershed'
  root.add(family)
  const haze = { weatherNoise: { value: noiseMap }, clock: skyTime }
  const rng = sequence(1559)
  const sky = new T.Mesh(
    new T.SphereGeometry(49.8, 72, 44),
    new T.ShaderMaterial({
      uniforms: haze,
      side: T.BackSide,
      vertexShader: `varying vec3 ray;
   void main(){
    ray=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
      fragmentShader: `varying vec3 ray;uniform sampler2D weatherNoise;uniform float clock;
   void main(){
     vec3 d=normalize(ray);
     vec2 p=vec2(atan(d.z,d.x)/6.283185,d.y);
     vec2 wind=vec2(clock*.0011,0.);
     float c=texture2D(weatherNoise,p*vec2(3.,1.9)+wind).r;
     float w=texture2D(weatherNoise,p*vec2(8.,4.1)+wind*2.+.1*c).a;
     float sun=pow(max(0.,dot(d,normalize(vec3(-.78,.362,-.45)))),8.);
     vec3 sky=mix(vec3(.021,.052,.057),vec3(.003,.012,.025),smoothstep(.016,.812,d.y));
     vec3 edge=vec3(.091,.123,.126)*(.316+.58*c+.44*w);
     sky=mix(sky,edge,smoothstep(.37,.81,c*.68+w*.49)*.48);
     sky+=sun*vec3(.089,.065,.038)*(.612+.788*w);
     gl_FragColor=vec4(sky,1.);
     #include <colorspace_fragment>
   }`,
    }),
  )
  family.add(sky)
  for (let k = 0; k < 3; k++) {
    const geom = new T.BufferGeometry(),
      points: number[] = [],
      density: number[] = []
    const count = 1472
    const h = (a: number) =>
      3.22 +
      4.19 * k +
      1.56 * cos(7 * a + k * 3.67) +
      0.61 * sin(12 * a + 1.6 * k) +
      0.37 * sin(32 * a + k) +
      0.26 * cos(51 * a) +
      0.149 * sin(93 * a + 2 * k) +
      0.082 * sin(186 * a)
    function vertex(a: number, y: number, r: number, shade: number) {
      points.push(r * sin(a), y, r * cos(a))
      density.push(shade)
    }
    for (let n = 0; n < count; n++) {
      const a = (tau * n) / count,
        b = (tau * (n + 1)) / count,
        r = 27.61 + 7.268 * k
      const y = h(a),
        end = h(b),
        sh = 0.772 + 0.197 * cos(39 * a + 2 * k)
      vertex(a, y, r, sh)
      vertex(a, -0.4, r - 1, 0.721)
      vertex(b, end, r, sh + 0.031)
      vertex(b, end, r, sh + 0.031)
      vertex(a, -0.4, r - 1, 0.721)
      vertex(b, -0.4, r - 1, 0.734)
      const d = 0.33 + 1.567 * rng() ** 1.778
      if (k === 2 && rng() < 0.41) continue
      const w = (d / r) * (0.19 + 0.138 * rng())
      for (let i = 0; i < 5; i++) {
        const q = i / 5
        vertex(a, y + d * (q * 0.82 + 0.327), r - 0.031, 1.016)
        vertex(a + w * (1 - 0.75 * q), y + d * q * 0.89 - 0.221, r - 0.058, 0.814)
        vertex(a - w * (1 - 0.75 * q), y + d * q * 0.89 - 0.113, r - 0.058, 0.861)
      }
    }
    geom.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geom.setAttribute('density', new T.Float32BufferAttribute(density, 1))
    const mountain = new T.Mesh(
      geom,
      new T.ShaderMaterial({
        side: T.DoubleSide,
        uniforms: { ...haze, layer: { value: k } },
        vertexShader: `varying vec3 site;varying float lightness;attribute float density;
      void main(){site=position;lightness=density;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec3 site;varying float lightness;uniform float layer,clock;uniform sampler2D weatherNoise;
      void main(){
       if(dot(site.xz,cameraPosition.xz-site.xz)>0.)discard;
       vec2 p=vec2(atan(site.z,site.x)/6.283185,site.y*.023);
       float a=texture2D(weatherNoise,p*vec2(11.,4.)).r;
       float d=texture2D(weatherNoise,p*vec2(46.,9.)+.067*a).g;
       float m=texture2D(weatherNoise,p*vec2(4.,3.)+vec2(clock*.0028,.0)).r;
       float fog=(1.-smoothstep(.47,5.1+2.68*layer,site.y+1.84*(m-.5)))*.58+.36*smoothstep(.48,.85,m);
       vec3 color=mix(vec3(.003,.012,.014),vec3(.012,.037,.048),layer*.421);
       color*=lightness*(.892+.43*a+.226*d);
       color+=vec3(.012,.006,.0018)*smoothstep(.48,.78,a*.79+.37*d);
       color=mix(color,vec3(.027,.059,.067),min(.984,fog+.066*layer));
       color=mix(vec3(.014,.028,.029),color*.837,smoothstep(0.,2.321,site.y));
       gl_FragColor=vec4(color,1.);
       #include <colorspace_fragment>
      }`,
      }),
    )
    family.add(mountain)
  }
  family.traverse((obj) => (obj.raycast = () => {}))
  // Four transparent ribbons at different depths carry the low evening mist.
  const g = new T.PlaneGeometry(41.818, 2.943, 1, 1)
  for (let i = 0; i < 4; i++) {
    const r = 10.67 + 4.2 * (i % 2)
    const strip = new T.Mesh(
      g,
      new T.ShaderMaterial({
        uniforms: { ...haze, seed: { value: i * 0.146 } },
        side: T.DoubleSide,
        depthWrite: false,
        transparent: true,
        vertexShader: `varying vec2 p;varying vec3 site;
       void main(){p=uv;site=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(site,1.);}`,
        fragmentShader: `varying vec2 p;varying vec3 site;uniform sampler2D weatherNoise;uniform float seed,clock;
       void main(){
         if(dot(normalize(cameraPosition.xz),normalize(site.xz))>.38)discard;
         vec2 u=vec2(p.x*.921+clock*.003+seed,p.y*.326);
         float n=texture2D(weatherNoise,u).r;
         float f=texture2D(weatherNoise,u*vec2(3.8,1.3)+.147*n).a;
         float a=sin(3.14159*p.y)*sin(3.14159*p.x)*smoothstep(.38,.877,.663*n+.48*f);
         gl_FragColor=vec4(.065,.091,.094,a*.271);
       }`,
      }),
    )
    strip.rotation.y = i * Math.PI * 0.5 + 0.21
    strip.translateZ(-r)
    strip.position.y = 0.83
    strip.raycast = () => {}
    family.add(strip)
  }
  return family
}
