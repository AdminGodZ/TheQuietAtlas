import * as T from 'three'
import { noiseMap, skyTime } from '../../world/materials'
import { space } from './body'
import { pearl } from './pearl'

// There is no sky here and no sea, only one pale depth that meets itself. The
// dome has no radius: it is drawn in the direction one looks, behind everything.
export function expanse(root: T.Group, scene: T.Object3D | null) {
  const uniforms = { grain: { value: noiseMap }, time: skyTime }
  const dome = new T.Mesh(
    new T.SphereGeometry(40, 48, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec3 way;
      void main(){
        way=position;
        gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
      }`,
      fragmentShader: `uniform sampler2D grain;uniform float time;varying vec3 way;
      ${pearl}
      void main(){
        gl_FragColor=vec4(pearl(normalize(way)),1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  dome.name = 'Pale depth'
  dome.renderOrder = -10
  dome.frustumCulled = false
  dome.raycast = () => {}
  root.add(dome)

  // The shared lake already draws what the water mirrors and keeps the rings
  // that a touch leaves. This still skin lies on top of it and shows only those.
  const lake = scene?.getObjectByName('Lake') as T.Mesh<T.BufferGeometry, T.ShaderMaterial> | undefined
  if (!lake) return
  const theirs = lake.material.uniforms
  const skin = new T.Mesh(
    new T.PlaneGeometry(300, 300).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      // The sea below it keeps its depth: the atlas cuts the water out by that.
      depthWrite: false,
      uniforms: {
        ...uniforms,
        reflection: { value: theirs.reflection!.value },
        viewMirror: theirs.viewMirror!,
        splashes: theirs.splashes!,
        clock: theirs.time!,
        shore: space.shore,
        stir: space.stir,
      },
      vertexShader: `uniform mat4 viewMirror;varying vec4 projection;varying vec3 abroad;
      void main(){
        vec4 w=modelMatrix*vec4(position,1.);
        abroad=w.xyz;projection=viewMirror*vec4(w.x,0.,w.z,1.);
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
      fragmentShader: `uniform sampler2D grain,reflection;uniform float time,clock,stir;uniform vec4 splashes[8];uniform vec2 shore;
      varying vec4 projection;varying vec3 abroad;
      ${pearl}
      void main(){
        vec3 eye=cameraPosition-abroad;
        float range=length(eye);
        vec3 d=-eye/range;
        vec2 p=abroad.xz;
        float near=1.-smoothstep(26.,70.,range+.4*length(p));
        // Hardly a breath of wind.
        vec2 a=texture2D(grain,p*vec2(.021,.034)+vec2(.0031,.0022)*time).rg-.5;
        vec2 b=texture2D(grain,p*vec2(.093,.127)-vec2(.0052,.0071)*time).gr-.5;
        vec2 slope=a*.022+b*.016;
        float crest=0.;
        for(int i=0;i<8;i++){
          float age=clock-splashes[i].z;
          if(age<0.||age>3.5||splashes[i].w<=0.)continue;
          vec2 r=p-splashes[i].xy;
          float l=length(r),off=l-1.7*age;
          float w=exp(-off*off*4.)*pow(1.-age/3.5,2.);
          slope+=r/max(.05,l)*w*sin(off*13.)*.09;
          crest+=w*cos(off*13.);
        }
        vec2 at=projection.xy/projection.w*.5+.5;
        vec2 side=normalize(vec2(-d.z,d.x));
        at+=vec2(dot(slope,side),dot(slope,normalize(d.xz)))*vec2(.55,1.)*min(1.,18./range);
        vec3 far=pearl(normalize(vec3(d.x+slope.x*.6,-d.y,d.z+slope.y*.6)));
        vec3 seen=texture2D(reflection,clamp(at,.001,.999)).rgb;
        // The reflection is a small picture. Soften it a little with the distance.
        vec2 blur=vec2(.0012,.0034);
        seen=.4*seen+.3*texture2D(reflection,clamp(at+blur,.001,.999)).rgb+.3*texture2D(reflection,clamp(at-blur*.8,.001,.999)).rgb;
        float glance=pow(1.-max(0.,-d.y),2.);
        // Clear water, a little green where one looks straight down into it.
        vec3 deep=vec3(.62,.90,.88);
        vec3 c=mix(far,mix(deep,seen,.58+.34*glance),near);
        // Whoever looks down sees the inside of a shell: slow, broad bands of colour,
        // and rings that run outwards from the island and grow faint.
        float look=smoothstep(.45,.95,-d.y);
        vec2 q=max(abs(p)-shore,0.);
        float off=length(q)+min(max(abs(p.x)-shore.x,abs(p.y)-shore.y),0.);
        // The noise is only used where it is smooth.
        float m=textureLod(grain,p*.0021+vec2(.0004,.0002)*time,3.6).r;
        float n=textureLod(grain,p*vec2(.0046,.0032)+.10*m-vec2(.0003,.0005)*time,3.4).g;
        float depth=m*6.5+n*4.2+off*.05+.25*stir;
        vec3 sheen=.5+.5*cos(6.2832*(vec3(.02,.36,.68)+depth));
        vec3 shell=mix(vec3(.86,.89,.88),vec3(.95,.92,.89),smoothstep(.35,.65,n))*(.85+.23*sheen);
        // Growth lines, finer than the bands.
        float w=fwidth(depth)*9.;
        shell*=1.+.022*cos(depth*44.)*(1.-smoothstep(.3,1.2,w));
        c=mix(c,shell,look*.80);
        float ring=cos(off*2.3-time*.55)*exp(-off*.16)*smoothstep(-.4,.6,off);
        c+=vec3(.060,.056,.052)*ring*near*(.35+.65*look);
        c+=vec3(.16,.15,.14)*crest*near;
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  // It must not look into the mirror while the mirror is being drawn.
  const blank = new T.DataTexture(new Uint8Array(4), 1, 1)
  blank.needsUpdate = true
  skin.onBeforeRender = (renderer) => {
    const mirror = theirs.reflection!.value as T.Texture
    skin.material.uniforms.reflection!.value = renderer.getRenderTarget()?.texture === mirror ? blank : mirror
    skin.material.uniformsNeedUpdate = true
  }
  skin.name = 'Still water'
  skin.position.y = 0.075
  skin.renderOrder = 1
  skin.frustumCulled = false
  skin.raycast = () => {}
  root.add(skin)
  return skin
}
