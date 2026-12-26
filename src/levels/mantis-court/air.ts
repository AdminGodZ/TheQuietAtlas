import * as T from 'three'
import { sequence } from '../../world/random'
import { dusk, sunset, uniforms } from './dusk'
import { dome, halls } from './house'

// Pollen in the last light, and the light itself where it comes through the panes.
export function air(root: T.Object3D) {
  const random = sequence(640)
  const vary = (a: number, b: number) => a + (b - a) * random()
  const at: number[] = [],
    own: number[] = []
  const [first, second] = halls as [(typeof halls)[0], (typeof halls)[0]]
  for (let i = 0; i < 620; i++) {
    const f = [first, second, dome, dome][i % 4]!
    const p = f.site(vary(-4.5, 4.5), 0.2 + 6.4 * random() ** 1.5, vary(-2.4, 5))
    at.push(p.x, p.y, p.z)
    own.push(random(), random(), random())
  }
  const dust = new T.BufferGeometry()
  dust.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  dust.setAttribute('own', new T.Float32BufferAttribute(own, 3))
  const motes = new T.Points(
    dust,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `attribute vec3 own;uniform float clock;uniform vec3 setting;varying float glow;
      void main(){
        float t=clock*.12+own.x*40.;
        vec3 p=position+vec3(sin(t*1.7+own.y*6.),.7*sin(t*1.1+own.z*6.),cos(t*1.3+own.x*6.))*(.3+.4*own.y);
        vec4 q=viewMatrix*modelMatrix*vec4(p,1.);
        vec3 eye=normalize(p-cameraPosition);
        glow=(.22+1.1*pow(max(0.,dot(eye,setting)),5.))*(.55+.45*sin(clock*(.7+own.z)+own.x*30.));
        gl_Position=projectionMatrix*q;
        gl_PointSize=clamp((.022+.03*own.y*own.y)*projectionMatrix[1][1]*1000./-q.z,1.3,16.);
      }`,
      fragmentShader: `varying float glow;
      void main(){
        float d=length(gl_PointCoord-.5)*2.;
        float a=exp(-d*d*4.5)-.011;
        if(a<=0.)discard;
        gl_FragColor=vec4(vec3(1.,.8,.52)*a*glow,1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  motes.name = 'Pollen'
  motes.frustumCulled = false
  motes.renderOrder = 6
  motes.raycast = () => {}
  root.add(motes)

  // Each beam is a ribbon that turns round its own axis to face the camera.
  const position: number[] = [],
    way: number[] = [],
    side: number[] = [],
    index: number[] = []
  const fall = sunset.clone().negate().setY(-0.42).normalize()
  const from = [
    ...[-3.4, -1.9, -0.2, 1.4, 3.1].map((u, i) =>
      dome.site(u, 6.1 - 0.35 * Math.abs(u) + 0.3 * (i % 2), -4.1 + 0.09 * u * u),
    ),
    ...[-2.0, 0.2, 2.3].map((u) => second.site(u, 6.2, -1.9)),
    ...[-1.4, 1.1].map((u) => first.site(u, 5.2, -1.8)),
  ]
  from.forEach((p, i) => {
    const long = 6.4 + 1.6 * random(),
      wide = vary(0.35, 0.85),
      base = position.length / 3
    for (const t of [0, 1])
      for (const s of [-1, 1]) {
        position.push(p.x, p.y, p.z)
        way.push(fall.x * long * t, fall.y * long * t, fall.z * long * t)
        side.push(s, t, wide * (1 + 0.6 * t), i * 0.37 + random() * 0.1)
      }
    index.push(base, base + 1, base + 3, base, base + 3, base + 2)
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('way', new T.Float32BufferAttribute(way, 3))
  g.setAttribute('side', new T.Float32BufferAttribute(side, 4))
  g.setIndex(index)
  const beams = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      vertexShader: `attribute vec3 way;attribute vec4 side;varying vec4 own;varying float turned;
      void main(){
        vec3 p=position+way,axis=normalize(way+vec3(0.,-1e-4,0.)),dir=normalize(${
          'vec3(' +
          fall
            .toArray()
            .map((n) => n.toFixed(4))
            .join(',') +
          ')'
        });
        vec3 eye=normalize(cameraPosition-p);
        vec3 across=normalize(cross(dir,eye));
        turned=1.-abs(dot(dir,eye));
        p+=across*side.x*side.z;
        own=side;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
      fragmentShader: `${dusk}
      varying vec4 own;varying float turned;
      void main(){
        // Seen from the end a beam is thinner than a pixel. Keep what is read off it in bounds.
        float soft=max(0.,1.-own.x*own.x),along=clamp(own.y,0.,1.);
        float bars=.6+.4*sin(own.x*7.+own.w*20.)*sin(own.x*3.1+own.w*9.);
        float smoke=texture2D(grain,vec2(own.x*.12+own.w,along*.3-clock*.004)).r;
        float a=soft*soft*bars*smoothstep(0.,.12,along)*pow(1.-along,1.4)*(.35+.9*smoke)*smoothstep(.0,.25,turned);
        gl_FragColor=vec4(vec3(1.,.6,.44)*a*.17*(1.-night),1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  beams.name = 'Shafts of light'
  beams.frustumCulled = false
  beams.renderOrder = 5
  beams.raycast = () => {}
  root.add(beams)
}
