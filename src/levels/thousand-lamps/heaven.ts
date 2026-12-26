import * as T from 'three'
import { cos, sin, tau } from '../../world/craft'
import { noiseMap } from '../../world/materials'
import { clouds, shared } from './dusk'

const far = 84
// The last minute of the sun: a band of apricot on the horizon, cream above it,
// and then a clear blue that grows deeper towards the top.
export function heaven(root: T.Group) {
  const opened = { value: 0 }
  const dome = new T.Mesh(
    new T.SphereGeometry(far, 72, 48),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { ...shared(), opened },
      vertexShader: `varying vec3 site;
      void main(){site=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `${clouds}
      uniform float opened;
      varying vec3 site;
      float dots(vec2 p,float size,float rare){
        vec2 c=floor(p),f=fract(p)-.5;
        vec4 r=texture2D(grain,(c+.5)/512.);
        vec4 q=texture2D(grain,(c.yx+31.5)/512.);
        vec2 off=(vec2(r.b,q.b)-.5)*.7;
        float d=length(f-off);
        float bright=pow(max(0.,(q.b*.6+r.b*.4-rare)/(1.-rare)),2.2);
        float twinkle=.78+.22*sin(clock*(1.3+3.*r.b)+q.b*70.);
        return bright*twinkle*exp(-d*d/(size*size));
      }
      void main(){
        vec3 n=normalize(site);
        float y=n.y;
        float side=dot(normalize(n.xz+1e-4),normalize(west.xz));
        // Colours of the hour, from the horizon to the zenith.
        vec3 shadow=mix(vec3(.86,.66,.55),vec3(.05,.075,.2),late);
        vec3 belt=mix(vec3(1.12,.74,.44),vec3(.07,.088,.25),late);
        vec3 pale=mix(vec3(.74,.8,.86),vec3(.026,.044,.17),late);
        vec3 deep=mix(vec3(.2,.42,.86),vec3(.006,.012,.055),late);
        vec3 zenith=mix(vec3(.055,.17,.52),vec3(.0025,.005,.024),late);
        vec3 c=mix(shadow,belt,smoothstep(-.015,.115,y+.012*side));
        c=mix(c,pale,smoothstep(.06,.24,y));
        c=mix(c,deep,smoothstep(.16,.5,y));
        c=mix(c,zenith,smoothstep(.45,.95,y));
        // The other side, where the sun went down.
        float ember=smoothstep(-.1,1.,side)*exp(-7.5*max(0.,y))*(1.-.97*late);
        c=mix(c,vec3(1.7,1.02,.46),ember*.75);
        // Thin high ice, combed by the wind.
        vec2 p=n.xz/(y+.24);
        float a=texture2D(grain,p*vec2(.052,.15)+clock*.0006).r;
        float b=texture2D(grain,p*vec2(.16,.62)+.1*a-clock*.0009).r;
        float veil=smoothstep(.5,.78,.56*a+.5*b)*smoothstep(.03,.2,y)*(1.-smoothstep(.4,.8,y));
        c+=veil*mix(vec3(.42,.33,.25),vec3(.014,.018,.04),late)*(1.-opened);
        // Stars: a handful at dusk, thousands at night.
        float u=atan(n.x,n.z);
        vec2 polar=vec2(u,asin(clamp(y,-1.,1.)));
        // Stars sit on the faces of a cube, so that they stay round everywhere.
        vec3 m=abs(n);
        vec2 grid=m.z>max(m.x,m.y)?n.xy/m.z:m.x>m.y?n.zy/m.x+3.:n.xz/m.y+7.;
        float gate=smoothstep(.1,.42,y+.3*late);
        float big=dots(grid*26.,.05,mix(.72,.52,late));
        float small=dots(grid*64.+7.,.085,mix(.93,.42,late));
        float dust=dots(grid*128.+3.,.15,.3)*late;
        vec3 star=mix(vec3(1.,.86,.72),vec3(.75,.86,1.),fract(u*37.));
        c+=star*gate*(2.6*big+1.*small+.34*dust)*smoothstep(.12,.7,late);
        // The river of stars stands upright over the summit once the clouds open.
        vec3 across=normalize(vec3(.9,.3,.34));
        float line=dot(n,across);
        // Two directions along the river, so that nothing in it is drawn out.
        vec2 bed=vec2(dot(n,normalize(cross(across,vec3(0.,0.,1.)))),line);
        float broad=texture2D(grain,bed*.33+.13).r;
        float cloudy=texture2D(grain,bed*.8+.12*broad).g;
        float fine=texture2D(grain,bed*2.3+.09*cloudy).r;
        float bent=line+.13*(broad-.5);
        float river=exp(-pow(bent/.21,2.)),heart=exp(-pow(bent/.1,2.));
        // Dust lies in front of the middle and branches off to one side.
        float dark=smoothstep(.44,.62,.55*cloudy+.45*fine+.12*(broad-.5))*exp(-pow((bent-.018)/.085,2.));
        vec3 milk=vec3(.045,.06,.17)*river*(.5+cloudy)+vec3(.27,.19,.2)*heart*(.25+1.25*cloudy*fine*2.);
        milk*=1.-.86*dark;
        // Far more stars there than anywhere else.
        milk+=vec3(.8,.85,1.)*river*(1.-.7*dark)*(.75*dots(grid*150.+11.,.17,.25)+.9*dots(grid*88.+5.,.12,.35));
        c+=milk*opened*smoothstep(-.02,.3,y);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  dome.name = 'Evening sky'
  dome.renderOrder = -3
  dome.raycast = () => {}
  root.add(dome)
  return (open: number) => (opened.value = open)
}

// Ridged noise, sharpened at the crests and eaten away in the gullies.
function relief(seed: number) {
  const size = 256
  const values = new Float32Array(size * size)
  let s = seed
  for (let i = 0; i < values.length; i++) {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0
    values[i] = s / 4294967296
  }
  const at = (x: number, y: number) => {
    const i = Math.floor(x),
      j = Math.floor(y)
    const u = (x - i) ** 2 * (3 - 2 * (x - i)),
      v = (y - j) ** 2 * (3 - 2 * (y - j))
    const g = (a: number, b: number) =>
      values[(((a % size) + size) % size) + (((b % size) + size) % size) * size]!
    return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v
  }
  return (x: number, y: number, octaves = 7) => {
    let sum = 0,
      weight = 1,
      gain = 1,
      f = 1
    for (let k = 0; k < octaves; k++) {
      const n = 1 - Math.abs(2 * at(x * f + 17.3 * k, y * f - 9.1 * k) - 1)
      const r = n * n * weight
      sum += r * gain
      weight = Math.min(1, r * 1.9)
      gain *= 0.5
      f *= 2.07
    }
    return sum
  }
}

interface Peak {
  angle: number
  away: number
  width: number
  height: number
  seed: number
}
// Great mountains around the horizon, each a piece of land of its own.
export function peaks(root: T.Group) {
  const range: Peak[] = [
    { angle: 3.02, away: 73, width: 23, height: 21, seed: 11 },
    { angle: 3.5, away: 64, width: 16, height: 13, seed: 12 },
    { angle: 3.92, away: 72, width: 21, height: 17, seed: 13 },
    { angle: 2.5, away: 66, width: 18, height: 15.5, seed: 14 },
    { angle: 2.02, away: 73, width: 20, height: 18, seed: 15 },
    { angle: 1.4, away: 68, width: 18, height: 12, seed: 16 },
    { angle: 0.78, away: 73, width: 24, height: 15, seed: 17 },
    { angle: 0.08, away: 70, width: 20, height: 11, seed: 18 },
    { angle: 5.62, away: 72, width: 23, height: 16, seed: 19 },
    { angle: 4.95, away: 67, width: 19, height: 13.5, seed: 20 },
    { angle: 4.42, away: 73, width: 20, height: 15, seed: 21 },
  ]
  const position: number[] = [],
    index: number[] = [],
    depth: number[] = []
  const n = 84,
    m = 34
  for (const { angle, away, width, height, seed } of range) {
    const ridge = relief(seed * 7919)
    const base = position.length / 3
    const x0 = sin(angle) * away,
      z0 = cos(angle) * away
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const u = (i / n) * 2 - 1,
          v = (j / m) * 2 - 1
        const px = u * width,
          pz = v * 8.5
        const r = ridge(px * 0.085 + seed, pz * 0.1)
        const tent = Math.max(0, 1 - Math.abs(u + 0.12 * v) ** 1.25) * Math.max(0, 1 - Math.abs(v) ** 1.5)
        const y = height * tent * (0.34 + 0.52 * r) - 2.2
        // The land faces the monastery, v running away from it.
        const ox = px * cos(angle) + (pz * 1 + 4) * sin(angle),
          oz = -px * sin(angle) + (pz * 1 + 4) * cos(angle)
        const at = new T.Vector3(x0 + ox, y, z0 + oz)
        const flat = Math.hypot(at.x, at.z)
        if (flat > far - 1.5) at.multiply(new T.Vector3((far - 1.5) / flat, 1, (far - 1.5) / flat))
        position.push(at.x, at.y, at.z)
        depth.push((away - 60) / 14)
        if (i && j) {
          const k = base + j * (n + 1) + i
          index.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1)
        }
      }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('depth', new T.Float32BufferAttribute(depth, 1))
  g.setIndex(index)
  g.computeVertexNormals()
  const land = new T.Mesh(
    g,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: shared(),
      vertexShader: `attribute float depth;varying vec3 site,face;varying float away;
      void main(){site=position;face=normal;away=depth;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `${clouds}
      varying vec3 site,face;varying float away;
      void main(){
        // A camera far outside must not look through the back of a mountain.
        if(dot(normalize(site.xz),cameraPosition.xz)>16.)discard;
        vec3 n=normalize(face);
        if(n.y<0.)n=-n;
        vec4 a=texture2D(grain,site.xy*.071+site.z*.05);
        vec4 b=texture2D(grain,site.xy*.31+site.zx*.17);
        n=normalize(n+.42*vec3(a.r-.5,0.,a.g-.5)+.3*vec3(b.g-.5,0.,b.r-.5));
        float snow=smoothstep(.3,.62,n.y+.35*(a.g-.5)+.012*site.y);
        float sun=max(0.,dot(n,west));
        vec3 shade=mix(vec3(.15,.21,.36),vec3(.42,.57,.86),snow)*(.56+.56*n.y);
        // The light climbs as the sun sinks, and leaves the last tops together.
        float line=mix(1.5,30.,smoothstep(1.,0.,rose));
        float ray=smoothstep(line,line+3.4,site.y+2.*(a.r-.5));
        vec3 lit=mix(vec3(.78,.47,.27),vec3(1.5,1.04,.66),snow)*(.3+1.05*sun);
        vec3 c=mix(shade*mix(1.,.2,late),lit,ray*rose);
        vec3 air=mix(vec3(.72,.66,.68),vec3(.045,.064,.18),late);
        c=mix(c,air,mix(.34,.52,clamp(away,0.,1.))*mix(1.25,.8,smoothstep(1.,16.,site.y)));
        float top=cloudTop(site.xz);
        c=mix(c,mix(cloudTint(top,.4),haze*mix(1.,.24,late),.45),smoothstep(top+4.2,top-.2,site.y+2.*(a.r-.5)));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  land.name = 'Distant peaks'
  land.raycast = () => {}
  root.add(land)
}

// The sea of clouds. Fine near the monastery and coarse at the horizon.
export function sea(root: T.Group) {
  const rings = 150,
    parts = 300
  const position: number[] = [],
    index: number[] = []
  for (let j = 0; j <= rings; j++) {
    const f = j / rings
    const r = 2 + 34 * f + (far - 37) * f ** 3.2
    for (let i = 0; i < parts; i++) {
      const a = (tau * (i + 0.5 * (j % 2))) / parts
      position.push(cos(a) * r, 0, sin(a) * r)
      if (j) {
        const p = (j - 1) * parts + i,
          q = (j - 1) * parts + ((i + 1) % parts)
        index.push(p, p + parts, q + parts, p, q + parts, q)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setIndex(index)
  const surface = new T.Mesh(
    g,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: shared(),
      vertexShader: `${clouds}
      varying vec3 site;
      void main(){
        site=position;
        site.y=cloudTop(site.xz);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(site,1.);
      }`,
      fragmentShader: `${clouds}
      varying vec3 site;
      void main(){
        float away=length(cameraPosition-site);
        float near=smoothstep(75.,18.,away);
        vec3 form=cloudForm(site.xz);
        // Finer heads of vapour, only where they can be seen.
        vec2 drift=vec2(clock*.03,0.);
        vec3 d=puff(site.xz+drift+form.x*.6,1.15,.05);
        vec3 e=puff(site.xz-drift*1.6+d.x*.5,2.7,.08);
        vec3 full=form+near*(.17*d+.055*e);
        float h=full.x;
        vec3 n=normalize(vec3(-full.y,1.,-full.z));
        float lit=clamp(.42+.72*dot(n,normalize(west+vec3(0.,.1,0.)))-.2*n.y,0.,1.);
        vec3 c=cloudTint(h,lit);
        // Hollows see less of the sky.
        c*=.78+.26*smoothstep(.12,.75,d.x+.35*(form.x+.6));
        vec3 eye=normalize(cameraPosition-site);
        c+=crest*.12*pow(1.-max(0.,dot(eye,n)),3.)*mix(vec3(1.),vec3(.2,.26,.42),late);
        float r=length(site.xz);
        vec3 edge=mix(vec3(.86,.68,.58),vec3(.05,.07,.19),late);
        c=mix(c,edge,smoothstep(26.,82.,r)*.9);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  surface.name = 'Sea of clouds'
  surface.frustumCulled = false
  surface.raycast = () => {}
  root.add(surface)
}

// Wisps in front of the rock, where the flat edge of the sea would show.
export function wisps(root: T.Group) {
  const spots: [number, number, number, number, number][] = [
    [-9.2, 0.5, 5.2, 7.4, 2.1],
    [-4.6, 0.1, 7.3, 7.8, 1.7],
    [1.6, 0.15, 7.6, 8.2, 1.7],
    [7.4, 0.35, 5.7, 7.2, 1.9],
    [12.6, 0.6, 4.7, 7, 2.2],
    [-14.6, 0.7, 1.6, 7, 2.3],
    [15, 0.5, 0.3, 7.4, 2.2],
    [-9.3, 1.9, -1.6, 6.2, 2.3],
    [8, 1.9, -1.9, 6.6, 2.5],
    [-4.5, 0.6, -7.4, 8, 2.2],
    [4.5, 0.5, -7.2, 8, 2.2],
    [-9.4, 6.4, -2.4, 4.4, 1.1],
    [8.2, 8.2, -2.6, 4.8, 1.2],
    [6.4, 12.4, -3.6, 5.2, 1.1],
  ]
  const quad = new T.PlaneGeometry(1, 1)
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', quad.getAttribute('position'))
  g.setAttribute('uv', quad.getAttribute('uv'))
  g.setIndex(quad.index)
  g.setAttribute(
    'spot',
    new T.InstancedBufferAttribute(new Float32Array(spots.flatMap((s) => s.slice(0, 3))), 3),
  )
  g.setAttribute(
    'span',
    new T.InstancedBufferAttribute(new Float32Array(spots.flatMap((s) => s.slice(3))), 2),
  )
  g.instanceCount = spots.length
  const mesh = new T.Mesh(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { ...shared(), grain: { value: noiseMap } },
      vertexShader: `attribute vec3 spot;attribute vec2 span;varying vec2 p,q;varying float up;
      uniform float clock;
      void main(){
        vec3 o=spot+vec3(.5*sin(clock*.05+spot.x),.09*sin(clock*.07+spot.z),0.);
        vec4 v=modelViewMatrix*vec4(o,1.);
        v.xy+=position.xy*span*1.35;
        p=uv-.5;q=spot.xz*.13+uv*vec2(.16,.075)*span.x*.16;
        up=spot.y;
        gl_Position=projectionMatrix*v;
      }`,
      fragmentShader: `${clouds}
      varying vec2 p,q;varying float up;
      void main(){
        float a=texture2D(grain,q*1.7+clock*.0021).r;
        float b=texture2D(grain,q*4.6-clock*.0035+.13*a).r;
        float body=smoothstep(.34,.72,.6*a+.46*b-.12*p.y);
        float fade=smoothstep(.5,.1,length(p*vec2(1.,1.12)));
        vec3 c=cloudTint(.6+p.y*1.4,.35+.5*b);
        float thin=up>4.?.3:.62;
        gl_FragColor=vec4(c,thin*body*fade);
        #include <colorspace_fragment>
      }`,
    }),
  )
  mesh.name = 'Wisps'
  mesh.frustumCulled = false
  mesh.renderOrder = 4
  mesh.raycast = () => {}
  root.add(mesh)
}
