import * as T from 'three'
import { tau, panel, cos, sin, sequence } from '../craft'
import { skyTime, noiseMap } from '../materials'

interface Horizon {
  seed: number
  disk: [number, number, number, number]
  sun: [number, number, number]
  sky: [number, number, number]
  land: [number, number]
  hills: number
  stars: number
  clouds: number
}
export function sky(root: T.Group, settings: Horizon) {
  const { disk, land, stars, hills } = settings
  const r = sequence(settings.seed)
  const uniforms = {
    time: skyTime,
    cloud: { value: noiseMap },
    zenith: { value: new T.Color(settings.sky[0]) },
    mid: { value: new T.Color(settings.sky[1]) },
    edge: { value: new T.Color(settings.sky[2]) },
    direction: { value: new T.Vector3().fromArray(disk).normalize() },
    disc: { value: new T.Vector3().fromArray(settings.sun) },
    radius: { value: disk[3] },
    low: { value: new T.Color(land[0]) },
    high: { value: new T.Color(land[1]) },
    overcast: { value: settings.clouds },
    stars: { value: stars },
  }
  const vertexShader = `varying vec3 site;
 void main(){
   site=position;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`
  const code = `uniform float time,radius,stars,overcast;
 uniform vec3 edge,mid,zenith,direction,low,high,disc;
 uniform sampler2D cloud;
 varying vec3 site;
 float haze(vec2 uv){
    vec3 a=texture2D(cloud,uv).rgb;
    vec3 b=texture2D(cloud,uv*2.819+.073*a.rg).rgb;
    return .464*a.r+.297*b.r+.124*a.g+.103*b.b;
 }
 `
  const dome = new T.Mesh(
    new T.SphereGeometry(52, 84, 56),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms,
      vertexShader,
      fragmentShader:
        code +
        `
   void main(){
      vec3 n=normalize(site);
      float y=n.y,d=distance(n,direction);
      float u=atan(n.x,-n.z)/6.2831853;
      float alpha=exp(-4.9*d);
      vec2 p=vec2(4.*u-.0016*time,1.56*y);
      float a=haze(p+vec2(.36,.731));
      float b=haze(p*vec2(1.,4.86)+.169*a);
      float cloudy=smoothstep(.289,.813,.59*a+.46*b);
      vec3 col=mix(edge,mid,smoothstep(.012,.314,y));
      col=mix(col,zenith,smoothstep(.289,.714,y));
      col=mix(col,(.287*edge+.591*mid+.166*disc*alpha),cloudy*overcast);
      col+=disc*alpha*(.071+.211*cloudy);
      col+=(edge*.157+disc*alpha*.118)*smoothstep(.441,.811,b);
      col+=disc*.426*exp(-14.*d);
      col+=disc*(1.-smoothstep(radius-.001,radius+.0007,d))*(1.-.216*cloudy);
      vec2 t=vec2(u*716.,n.y*128.);
      vec3 sparkle=texture2D(cloud,(floor(t)+.5)/512.).rgb;
      float star=smoothstep(.741,.943,sparkle.b)*exp(-14.*dot(fract(t)-.5,fract(t)-.5));
      col+=star*stars*(.69+.31*cos(2.7*time+61.*sparkle.g))*smoothstep(.018,.21,n.y);
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
   }`,
    }),
  )
  dome.name = 'Distant sky'
  dome.raycast = () => {}
  root.add(dome)
  for (let k = 0; k < 4; k++) {
    const verts: number[] = [],
      tri: number[] = []
    const N = 1072,
      R = 23.263 + 6.812 * k
    for (let j = 0; j <= N; j++) {
      const a = (tau * j) / N
      const gap =
        1 -
        0.719 *
          Math.max(0, sin(a) * uniforms.direction.value.x + cos(a) * uniforms.direction.value.z) ** 10
      const shape =
        1.691 +
        k * 1.078 +
        (0.861 + 0.186 * k) * sin(a * 5 + 2 * k + settings.seed) +
        0.66 * cos(a * 9 + 3 * k) +
        0.462 * sin(a * 17 + 5 * k) +
        0.124 * sin(a * 49) +
        0.076 * cos(a * 91) +
        0.29 * r()
      const y = gap * Math.max(0.422, shape) * hills
      for (let l = 0; l <= 3; l++) {
        const rad = R + l * 0.641 + 0.314 * sin(17 * a)
        verts.push(sin(a) * rad, l === 0 ? -0.741 : y * Math.pow(l / 3, 0.617), cos(a) * rad)
        const idx = j * 4 + l
        if (j && l) tri.push(idx - 5, idx - 4, idx, idx - 5, idx, idx - 1)
      }
    }
    const bank = new T.Mesh(
      panel(verts, tri),
      new T.ShaderMaterial({
        side: T.DoubleSide,
        vertexShader,
        uniforms: { ...uniforms, layer: { value: k } },
        fragmentShader:
          code +
          `uniform float layer;
     void main(){
       vec2 n=normalize(site.xz);
       if(dot(n,cameraPosition.xz)>11.)discard;
       float a=atan(n.x,-n.y);
       float u=haze(vec2(a*2.167,site.y*.037));
       float f=pow(max(0.,dot(n,normalize(direction.xz))),9.);
       float fog=exp(-.816*max(0.,site.y-1.711*u));
       vec3 col=mix(low,high,layer*.292+.046*u);
       col*=.684+.606*u;
       col=mix(col,edge,fog*(.106+.072*layer));
       col+=disc*.061*f*(.374+.266*layer)*(.59+.571*fog);
       gl_FragColor=vec4(col,1.);
       #include <colorspace_fragment>
     }`,
      }),
    )
    bank.raycast = () => {}
    root.add(bank)
  }
}
