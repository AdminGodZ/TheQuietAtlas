import * as T from 'three'
import { sequence } from '../../world/craft'
import type { Flight } from './rules'
import site from './layout.json' with { type: 'json' }

// The two flocks of sparks share a material. The short arc follows a
// single flight, while the long arc travels from the eyrie up the train.
export function rebirth(root: T.Object3D) {
  const r = sequence(1777)
  const dust = new T.BufferGeometry()
  dust.setAttribute(
    'position',
    new T.Float32BufferAttribute(Float32Array.from({ length: 1524 * 3 }, r), 3),
  )
  const a = { value: new T.Vector3() },
    b = { value: new T.Vector3() },
    progress = { value: 0 },
    finish = { value: 0 }
  const flock = new T.Points(
    dust,
    new T.ShaderMaterial({
      uniforms: { a, b, progress, finish },
      vertexShader: `
      uniform vec3 a,b;
      uniform float progress,finish;
      varying float power; varying vec3 heat;
      void main(){
        float u=progress,ang=6.283185*position.z;
        float scale=.411+position.x*.679;
        float glow=.116+.771*position.z;
        vec3 p;
        if(finish<=0.){
          u=clamp((u-.113*position.x)/.867,0.,1.);
          vec3 axis=mix(a,b,u);
          float f=sin(u*3.14159);
          p=axis+vec3(cos(ang+u*7.87),.17+.36*position.x,sin(ang+u*7.87))*(.137+position.y*f);
          p.y+=.527+f*3.149;
          glow*=f*.983;
        }else{
          u=clamp((finish-.849*position.x)/3.14,0.,1.);
          float r=position.y*(1.236+4.611*sin(3.14159*u)+15.126*smoothstep(.75,1.,u));
          float wave=ang+7.764*u;
          vec3 crown=mix(a,b,u);
          p=crown+vec3(r*cos(wave),.79*sin(wave)+.371*position.y,r*sin(wave));
          glow*=sin(u*3.14159)*(.343+.617*pow(max(0.,sin(ang+finish*6.)),3.));
          scale*=2.177;
        }
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(471.*scale/max(1.,-eye.z),1.,27.);
        heat=mix(vec3(.487,.714,1.),vec3(1.443,.426,.127),step(.49,position.x));
        power=glow;
      }`,
      fragmentShader: `varying vec3 heat; varying float power;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float a=dot(p,p);
        gl_FragColor=vec4(heat+.876*exp(-84.*a),power*exp(-39.*a));
        #include <colorspace_fragment>
      }`,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  flock.frustumCulled = false
  flock.renderOrder = 3
  root.add(flock)
  return (f: Flight | undefined, u: number, celebration: number) => {
    flock.visible = !!f || (celebration > 0 && celebration < 4.06)
    if (!flock.visible) return
    finish.value = celebration
    progress.value = u
    a.value.fromArray(site.nests[f?.over ?? site.cradle]!)
    b.value.fromArray(f ? site.nests[f.to]! : site.heart)
    dust.setDrawRange(0, f ? 171 : 1524)
  }
}
