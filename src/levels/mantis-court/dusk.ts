import * as T from 'three'
import { noiseMap, skyTime } from '../../world/materials'
import { waveSource } from '../../physics/waves'
import { picture } from '../../world/detail'

// Where the sun goes down, behind the dome and to its right.
export const sunset = new T.Vector3(0.235, 0.078, -0.97).normalize()
export const uniforms = {
  clock: skyTime,
  grain: { value: noiseMap },
  setting: { value: sunset },
  // Grows to one in the finale, when night falls and the panes are whole.
  night: { value: 0 },
  // The clock of the water. Whatever floats rides the same swell.
  tide: { value: 0 },
}
export const swell = `uniform float tide;${waveSource()}`

// The sky as a function of direction. The panes and the pond mirror the same one.
export const dusk = `
uniform float clock,night;uniform sampler2D grain;uniform vec3 setting;
float sq(float x){return x*x;}
// At night it has gone below the trees, and only the glow of it is left.
vec3 sinking(){return normalize(setting-vec3(0.,.16*night,0.));}
vec3 heaven(vec3 d){
  float y=d.y,side=clamp(.5+.5*dot(d.xz/(length(d.xz)+1e-4),normalize(setting.xz)),0.,1.);
  // Apricot over the sun, blush around it, plum above and a cool violet opposite.
  vec3 low=mix(vec3(.47,.27,.39),vec3(1.45,.74,.44),side*side*side);
  vec3 mid=mix(vec3(.19,.105,.28),vec3(.72,.25,.32),side*side);
  vec3 high=mix(vec3(.026,.022,.09),vec3(.07,.034,.13),side);
  vec3 c=mix(low,mid,smoothstep(.0,.19,y));
  c=mix(c,high,smoothstep(.09,.56,y));
  return c+vec3(.07,.02,.045)*exp(-sq((y-.1)*12.))*(1.-side);
}
float wisps(vec2 p){
  vec3 a=texture2D(grain,p).rgb,b=texture2D(grain,p*vec2(2.3,3.1)+.05*a.rg+.31).rgb;
  return .5*a.r+.24*b.r+.16*a.g+.1*b.g;
}
vec3 dusk(vec3 d,float fine){
  vec3 c=heaven(d);
  float y=max(d.y,0.);
  // Long feathers of high cloud, lit from below.
  vec2 p=d.xz/(y+.115);
  p=vec2(p.x*.9+p.y*.32,p.y*1.02-p.x*.3);
  float w=wisps(p*vec2(.034,.112)+vec2(clock*.0009,.17));
  float veil=smoothstep(.47,.74,w)*smoothstep(.015,.11,y)*(1.-.9*smoothstep(.17,.42,y));
  float thick=smoothstep(.6,.86,w);
  float a=distance(d,sinking());
  vec3 lit=mix(vec3(.95,.42,.46),vec3(1.9,1.,.58),exp(-1.5*a));
  c=mix(c,mix(lit,vec3(.3,.13,.28),thick*.8),veil*.7*fine);
  float bank=smoothstep(.5,.66,wisps(vec2(atan(d.x,-d.z)*.41,y*1.9)+vec2(.41,.07)))*exp(-sq((y-.125)*17.));
  c=mix(c,vec3(.46,.2,.34)+vec3(.62,.24,.08)*exp(-2.2*a),bank*.6*fine);
  c+=vec3(1.4,.7,.33)*exp(-5.2*a)*.62+vec3(1.6,.95,.52)*exp(-22.*a);
  return mix(c,vec3(.035,.03,.085)+.12*c,night);
}
vec3 disc(vec3 d){return vec3(7.,4.8,3.)*(1.-smoothstep(.028,.0305,distance(d,sinking())))*(1.-night);}
`

// A drowned park on the far shore: rows of old trees with mist between them.
const park = `
float crowns(float u,float scale,float seed){
  float h=0.;
  // Woods and clearings, and slim poplars only here and there.
  vec3 lie=texture2D(grain,vec2(u*.041+seed,seed*1.7)).rgb,fine=texture2D(grain,vec2(u*.13-seed,seed+.6)).rgb;
  float wood=.3+1.35*smoothstep(.3,.68,.6*lie.r+.4*fine.g),slender=mix(.985,.66,smoothstep(.5,.66,.55*lie.b+.45*fine.r));
  for(int k=0;k<3;k++){
    float x=u*scale*(1.+.63*float(k))+seed*7.3+float(k)*.37;
    float i=floor(x);
    vec3 r=texture2D(grain,vec2((i+.5)/512.,seed)).rgb;
    float f=fract(x)-.5-.5*(fract(r.g*5.3)-.5);
    float slim=step(slender,fract(r.b*3.7));
    float w=mix(.66,.17,slim)*(.75+.5*r.b),t=mix(.55,1.25,slim)*(.4+.85*fract(r.b*7.))*wood;
    float body=sqrt(max(0.,1.-sq(f/w)));
    h=max(h,t*body*(1.-.13*texture2D(grain,vec2(u*9.,seed+.3)).g));
  }
  return h;
}
// A little round temple stands between the trees.
float temple(float u,float y,float at,float size){
  vec2 p=vec2(u-at,y)/size;
  float x=abs(p.x);
  float cap=step(.62,p.y)*step(length(vec2(p.x*1.05,(p.y-.62)*1.12)),.5);
  float beam=step(x,.56)*step(.54,p.y)*step(p.y,.64);
  float posts=step(x,.5)*step(p.y,.56)*step(.6,abs(cos(p.x*15.7)));
  float top=step(x,.035)*step(p.y,1.24)*step(1.,p.y);
  float steps=step(x,.68)*step(p.y,.08);
  return max(max(cap,beam),max(max(posts,top),steps));
}
vec3 shore(vec3 c,vec3 d,float soft){
  float u=atan(d.x,-d.z),y=max(d.y,0.);
  float a=distance(d,setting);
  vec3 air=heaven(vec3(d.x,.035,d.z));
  float edge=max(soft,.0005);
  for(int k=0;k<4;k++){
    float n=float(k),far=1.-n/3.;
    float hill=mix(.004,.027,far)+mix(.002,.011,far)*sin(u*(2.6+n)+n*2.1+.6)+.0035*far*sin(u*(8.+2.*n)+n);
    float top=max(.0015,hill)+crowns(u,mix(20.,58.,far),.13+.21*n)*mix(.026,.0075,far);
    vec3 land=mix(vec3(.12,.05,.125),air*vec3(.6,.55,.66),.16+.66*far);
    land+=vec3(.7,.3,.13)*exp(-3.4*a)*(.2+.55*far);
    if(k==2){
      float t=temple(u,y,-.93,.05)+temple(u,y,.62,.034);
      c=mix(c,mix(land,vec3(.66,.42,.46),.3),min(1.,t));
    }
    // Mist gathers at the foot of every row.
    land=mix(land,air*mix(.72,1.,far),(1.-smoothstep(0.,top*.95+.001,y))*(.5+.36*far));
    land=mix(land,vec3(.02,.018,.05)+land*.1,night);
    c=mix(land,c,smoothstep(top-edge,top+edge,y));
  }
  return c;
}
`

// The dome of the sky, and the pond far out, where it only mirrors it.
export function heavens(root: T.Object3D) {
  const sky = new T.Mesh(
    new T.SphereGeometry(52, 64, 48),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms,
      vertexShader: `varying vec3 site;void main(){site=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `${dusk}${park}
      varying vec3 site;
      float star(vec2 p){
        vec2 i=floor(p),f=fract(p)-.5;
        vec3 r=texture2D(grain,(i+.5)/512.).rgb;
        return smoothstep(.93,.99,r.b)*exp(-46.*dot(f,f))*(.6+.4*sin(clock*2.1+r.g*50.));
      }
      void main(){
        vec3 d=normalize(site);
        vec3 c=dusk(d,1.)+disc(d);
        float u=atan(d.x,-d.z);
        c+=vec3(.95,.82,.9)*star(vec2(u*96.,d.y*110.))*smoothstep(.2,.5,d.y)*(.3+2.6*night);
        gl_FragColor=vec4(shore(c,d,fwidth(d.y)),1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  sky.name = 'Distant sky'
  sky.renderOrder = -5
  // A film over the lake. Near by it only takes light away, as peat does, so that
  // the water is a black mirror. Far out it is the mirror.
  const grid = new T.PlaneGeometry(108, 108, 120, 120).rotateX(-Math.PI / 2)
  const at = grid.getAttribute('position')
  const spread = (x: number) => 12.5 * (x / 54) + 41.5 * (x / 54) ** 7
  for (let i = 0; i < at.count; i++) at.setXYZ(i, spread(at.getX(i)), 0, spread(at.getZ(i)))
  const pond = new T.Mesh(
    grid,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader: `${swell}
      varying vec3 site;
      void main(){
        site=position;
        float far=smoothstep(11.5,20.,length(site.xz));
        site.y+=.003+mix(swellAt(site.xz,tide),.06,far);
        gl_Position=projectionMatrix*viewMatrix*vec4(site,1.);
      }`,
      fragmentShader: `${dusk}${park}
      varying vec3 site;
      void main(){
        vec3 eye=site-cameraPosition;
        float far=length(site.xz),range=length(eye);
        if(far>52.)discard;
        vec3 r=eye/range;
        float graze=1.-abs(r.y);
        r.y=-r.y;
        vec2 p=site.xz;
        // Slow, wide ripples that only stretch what they mirror.
        vec2 w=texture2D(grain,p*.013+clock*vec2(.0016,.0023)).rg+texture2D(grain,p*.031-clock*vec2(.002,.0013)).gb-1.;
        vec2 f=texture2D(grain,p*.11-clock*vec2(.004,.003)).rg-.5;
        float open=smoothstep(12.8,19.,far+2.*w.x);
        float dark=.74*(1.-graze*graze)+.16;
        vec4 peat=vec4(vec3(.009,.004,.014)*dark,dark);
        if(open<=0.){gl_FragColor=vec4(peat.rgb/dark,dark);return;}
        float calm=smoothstep(.36,.62,texture2D(grain,p*.0061+.2).r);
        r.y=abs(r.y*(1.+.16*w.x+.2*f.x*calm)+.004*f.x)+.002;
        r.x+=.02*w.y;
        // The mirror of the shore is as far below the line as the shore is above it.
        vec3 q=normalize(site+normalize(r)*(sqrt(max(0.,2704.-far*far))+.01));
        vec3 c=shore(dusk(q,.8),q,.045);
        // Under the sun the ripples break it into a road of light.
        float road=exp(-sq((atan(r.x,-r.z)-atan(setting.x,-setting.z))*(9.+22.*abs(r.y))));
        c+=vec3(2.6,1.5,.85)*road*smoothstep(.02,.16,f.y+.3*w.y)*(1.-night);
        c*=mix(vec3(.16,.12,.2),vec3(.84,.78,.84),pow(graze,3.6));
        c+=heaven(vec3(r.x,.04,r.z))*.07*smoothstep(.1,.3,f.y)*calm;
        c=mix(c,heaven(vec3(site.x,1.4,site.z)/52.)*.93,.75*smoothstep(36.,52.,far));
        gl_FragColor=mix(peat,vec4(c,1.),open);
        gl_FragColor.rgb/=max(gl_FragColor.a,.001);
        #include <colorspace_fragment>
      }`,
    }),
  )
  pond.name = 'Far pond'
  pond.renderOrder = -4
  pond.frustumCulled = false
  // The mirror looks up from below. It has no use for the water itself.
  pond.onBeforeRender = (_r, _s, camera) =>
    grid.setDrawRange(0, camera === picture.eye || camera.parent ? Infinity : 0)
  for (const m of [sky, pond]) {
    m.raycast = () => {}
    root.add(m)
  }
}
