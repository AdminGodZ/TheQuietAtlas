import * as T from 'three'
import { tau, sin, cos, panel, sequence } from '../../world/craft'
import { skyTime, noiseMap } from '../../world/materials'

// Three receding skylines give independent parallax when orbiting. Only
// the far side is drawn, including when the widest lens crosses a ridge.
export function valley(root: T.Group) {
  const rand = sequence(27112)
  const uniforms = { cells: { value: noiseMap }, time: skyTime }
  const vertex = `varying vec3 site;
 void main(){
   site=position;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`
  const code = `uniform sampler2D cells;
 uniform float time;
 varying vec3 site;
 vec3 sun=normalize(vec3(-.683,.123,-1.));
 float haze(vec2 q){
    vec3 a=texture2D(cells,q).rgb;
    vec3 b=texture2D(cells,q*vec2(2.61,1.698)+a.rg*.117).rgb;
    return a.r*.537+b.r*.219+a.g*.121+.123*b.b;
 }`
  const sky = new T.Mesh(
    new T.SphereGeometry(52, 72, 40),
    new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      depthWrite: true,
      vertexShader: vertex,
      fragmentShader:
        code +
        `
   void main(){
      vec3 d=normalize(site);
      float y=d.y;
      vec2 u=vec2(atan(d.x,d.z)/6.2831853*4.-time*.0021,y);
      float c=haze(u*vec2(1.,2.17));
      float high=haze(u*vec2(1.36,6.1)+c*.17);
      float glow=length(d-sun);
      float horizon=exp(-2.976*glow);
      vec3 color=mix(vec3(.667,.849,.784),vec3(.123,.521,.678),smoothstep(.057,.42,y));
      color=mix(color,vec3(.067,.231,.354),smoothstep(.38,.793,y));
      color=mix(color,vec3(1.092,.636,.316),horizon*.82);
      color+=vec3(.413,.418,.327)*smoothstep(.462,.779,c*.793+high*.437);
      color*=.806+.169*high+.076*c;
      color+=vec3(.484,.342,.137)*(.29+high)*horizon;
      color+=vec3(1.491,.776,.218)*exp(-11.*glow);
      color+=vec3(2.528,1.64,.968)*(1.-smoothstep(.034,.035,glow));
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
   }`,
    }),
  )
  sky.name = 'Morning over the pass'
  sky.raycast = () => {}
  root.add(sky)
  for (let k = 0; k < 3; k++) {
    const points: number[] = [],
      ids: number[] = []
    const n = 1512,
      d = 22 + 11 * k
    const peaks = Array.from({ length: 31 }, (_, i) => ({
      a: (tau * (i + rand() * 0.771)) / 31,
      height: 1.39 + rand() * (3.1 + k * 3.68),
      width: 0.028 + rand() * 0.093,
    }))
    for (let i = 0; i <= n; i++) {
      const a = (i * tau) / n
      const opening = 1 - Math.max(0, cos(a - 3.741)) ** 23
      let y = 0.069 + 0.419 * k
      for (const p of peaks) {
        const r = Math.atan2(sin(a - p.a), cos(a - p.a)) / p.width
        y = Math.max(y, p.height / (1 + r * r * r * r))
      }
      y =
        0.61 +
        y * (0.134 + 0.866 * opening) +
        0.32 * k +
        0.136 * sin(73 * a) +
        0.228 * sin(9 * a + k) +
        rand() * 0.189
      for (let j = 0; j <= 4; j++) {
        const radius = d + (j - 2) * 1.122 + sin(17 * a + k) * 0.55 + cos(49 * a) * 0.32
        const h = y * [0, 0.134, 0.397, 0.851, 1][j]! - (j === 0 ? 0.38 : 0)
        points.push(sin(a) * radius, h, cos(a) * radius)
        if (i && j) {
          const m = i * 5 + j
          ids.push(m, m - 1, m - 6, m, m - 6, m - 5)
        }
      }
    }
    const layer = new T.Mesh(
      panel(points, ids),
      new T.ShaderMaterial({
        side: T.DoubleSide,
        uniforms: { ...uniforms, layer: { value: k } },
        vertexShader: vertex,
        fragmentShader:
          code +
          `uniform float layer;
      void main(){
        vec2 x=normalize(site.xz);
        if(dot(cameraPosition.xz,x)>13.)discard;
        float backlight=pow(max(0.,dot(x,normalize(sun.xz))),8.);
        float y=site.y;
        float n=haze(site.xz*.041+vec2(time*.002,y*.051));
        float m=haze(vec2(atan(x.x,x.y)*5.,y*.036)+n*.134);
        vec3 near=mix(vec3(.018,.074,.066),vec3(.068,.154,.119),m);
        vec3 far=mix(vec3(.142,.289,.287),vec3(.247,.401,.387),m);
        float air=exp(-.613*max(0.,y+.18-2.*n));
        vec3 color=mix(near,far,layer*.5);
        color+=vec3(.066,.092,.099)*air*(.43+.586*layer);
        color+=vec3(.734,.489,.221)*backlight*(.134+.31*layer)*(.52+.45*air+.29*n);
        color*=.826+.345*n;
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
      }),
    )
    layer.name = 'Limestone pass ' + k
    layer.raycast = () => {}
    root.add(layer)
  }
}
