import * as T from 'three'
import { noiseMap, skyTime } from '../../world/materials'
import { nesting } from './nest'

// Broad wear and fine grain on top of the painted corners and the maps. The
// pattern belongs to the island, so the model shows the very same stains.
const wear: Record<string, string> = {
  Meadow: `
   float lawn=1.-vColor.a;
   float blade=texture2D(grain,q*vec2(1.7,2.3)).b;
   diffuseColor.rgb*=mix(.86+.28*fine.g,.74+.42*fine.g+.26*blade,lawn);
   diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.88,1.,.78),vec3(1.12,1.06,.86),wide.r),lawn);
   // Bare ground is sand: fine grit, soft ripples and here and there a small stone.
   vec4 grit=texture2D(grain,q*3.7);
   float ripple=sin((q.y*1.7+q.x*.5)*13.+7.*wide.r+5.*fine.g);
   diffuseColor.rgb*=mix(1.,.8+.3*grit.b+.1*fine.r+.045*ripple,1.-lawn);
   float pebble=smoothstep(.62,.7,texture2D(grain,q*1.9).b*(.7+.6*fine.b));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.42,.31)+.4*(grit.r-.4),pebble*(1.-lawn)*.5);`,
  Oak: `
   // Oiled oak glows. Its dark pores should not turn into soot.
   diffuseColor.rgb=pow(diffuseColor.rgb,vec3(.84))*vec3(1.1,1.06,1.);
   diffuseColor.rgb*=.84+.3*wide.r;
   roughnessFactor=clamp(roughnessFactor+.18*(fine.g-.5),.3,.95);`,
  Strata: `
   diffuseColor.rgb*=.78+.42*fine.g*(.6+.8*wide.r);`,
  Stone: `
   float lichen=smoothstep(.56,.72,.55*wide.r+.45*fine.g)*smoothstep(-.1,.6,up);
   diffuseColor.rgb*=.82+.34*fine.g;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.6,.36)*(.6+.6*fine.g),lichen*.32);`,
  Lime: `
   float streak=texture2D(grain,vec2((vSpot.x+vSpot.z)*.55,vSpot.y*.07)).g;
   diffuseColor.rgb*=.86+.22*fine.g-.16*smoothstep(.5,.8,streak)*(1.-abs(up));`,
  Tile: `
   float moss=smoothstep(.55,.72,.5*wide.r+.5*fine.g)*smoothstep(.2,.7,up);
   diffuseColor.rgb*=.8+.36*fine.g;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.44,.41,.2)*(.5+.8*fine.b),moss*.3);`,
  Leaf: `
   diffuseColor.rgb*=.84+.32*fine.g;`,
  Foliage: `
   // Every card carries a twig with seven leaves.
   vec2 card=vUv0*2.-1.;
   float cover=0.;vec3 leaf=vec3(1.);
   for(int i=0;i<7;i++){
    float k=float(i),side=mod(k,2.)*2.-1.;
    vec2 foot=vec2(-.8+.23*k,.06*sin(k*2.1));
    float lean=i==6?0.:side*(1.05-.07*k);
    vec2 d=vec2(cos(lean),sin(lean));
    vec2 o=card-foot;
    float along=dot(o,d)/(.62-.035*k),across=dot(o,vec2(-d.y,d.x));
    float wide=.215*pow(max(0.,sin(3.1416*pow(clamp(along,0.,1.),.78))),.8);
    float m=smoothstep(0.,.035,wide-abs(across));
    if(m>cover*.5){
     float rib=smoothstep(.0,.022,abs(across));
     leaf=mix(leaf,vec3(.88+.24*fract(k*.618))*mix(1.24,1.,rib)*(1.08-.22*along)*(across>0.?1.05:.93),step(.4,m));
    }
    cover=max(cover,m);
   }
   if(cover<.5)discard;
   diffuseColor.rgb*=leaf*vec3(1.2,1.16,1.);`,
  Mud: `
   diffuseColor.rgb*=.75+.5*fine.g;
   roughnessFactor=mix(.85,.22,smoothstep(.45,.62,wide.r+.2*(fine.r-.5)));`,
  Crumb: `
   diffuseColor.rgb*=.8+.4*fine.g;`,
  Leather: `
   float worn=smoothstep(.5,.75,.6*fine.g+.4*wide.r);
   diffuseColor.rgb*=.78+.36*fine.g;
   roughnessFactor=mix(.72,.42,worn);`,
  Gloss: `
   // Blue enamel is speckled, as on old camping ware.
   float cobalt=smoothstep(.24,.4,vColor.b)*smoothstep(1.8,3.,vColor.b/max(.02,vColor.r))*step(vColor.g*1.5,vColor.b);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.86,.92),cobalt*speckle(vHere*26.));`,
}
const glow: Record<string, string> = {
  // Light falls through leaves and into wax and old skin.
  Leaf: `outgoingLight+=diffuseColor.rgb*vec3(.5,.62,.2)*(.32+.5*pow(1.-abs(dot(normalize(vViewPosition),normal)),2.));`,
  Wax: `outgoingLight+=diffuseColor.rgb*vec3(.95,.62,.28)*(.16+.3*pow(1.-abs(dot(normalize(vViewPosition),normal)),1.5));`,
  Hide: `outgoingLight+=diffuseColor.rgb*vec3(.5,.36,.22)*.24*pow(1.-abs(dot(normalize(vViewPosition),normal)),2.);`,
  Cotton: `outgoingLight+=vec3(.16,.19,.23)*(1.-.5*max(0.,up));`,
  Brass: `outgoingLight+=diffuseColor.rgb*(.07+.1*max(0.,up));`,
  Foliage: `outgoingLight+=diffuseColor.rgb*vec3(.55,.66,.16)*(.34+.5*pow(1.-abs(dot(normalize(vViewPosition),normal)),2.));`,
  // A lens is all but invisible. It shows by its rim and by one bright bow of sky.
  Lens: `
   float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.);
   float bow=smoothstep(.16,.2,normal.y)*smoothstep(.42,.3,normal.y)*smoothstep(.5,.1,abs(normal.x+.12));
   outgoingLight=outgoingLight*.5+vec3(.8,.92,1.)*(.4*rim+.9*bow);
   diffuseColor.a=clamp(.02+.4*rim+.3*bow,0.,1.);`,
  // The old glass of the lighthouse is the only dark gloss out there.
  Gloss: `
   if(waking>0.&&distance(vSpot.xz,lamp[0].xz)<3.2&&vColor.r<.032&&vColor.b<.08)
    outgoingLight+=smoothstep(0.,3.,waking-(9.-vSpot.y))*vec3(2.2,1.1,.34);`,
  // In the evening somebody has lit the lamps behind every window.
  Pane: `
   float awake=smoothstep(0.,1.2,waking-distance(vSpot.xz,lamp[0].xz));
   outgoingLight+=awake*vec3(2.4,1.25,.4);diffuseColor.a=mix(diffuseColor.a,.92,awake);`,
  Glow: `outgoingLight=diffuseColor.rgb*(2.2+.7*sin(clock*7.+4.*sin(clock*3.1))+.8*sin(clock*13.))*.8;`,
}

const helpers = `
uniform sampler2D grain;
uniform float clock;
varying vec3 vHere;varying vec2 vUv0;
float speckle(vec3 p){
 vec3 i=floor(p),f=fract(p);
 float s=0.;
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){
  vec3 g=vec3(x,y,z),c=i+g;
  vec3 r=fract(sin(vec3(dot(c,vec3(127.1,311.7,74.7)),dot(c,vec3(269.5,183.3,246.1)),dot(c,vec3(113.5,271.9,124.6))))*43758.5453);
  float size=.05+.3*r.x*r.x*r.x;
  s=max(s,smoothstep(size,size*.72,length(g+r-f)));
 }
 return s;
}
`
const vibrant = new Set(['Gloss', 'Steel', 'Brass', 'Lens', 'Pane', 'Lamp'])

/** Called once for every material in the model file. */
export function dress(m: T.MeshStandardMaterial) {
  const key = m.name
  // Another island gives its own meaning to some of these names.
  m.transparent = false
  m.depthWrite = true
  m.opacity = 1
  m.side = T.FrontSide
  m.envMapIntensity = vibrant.has(key) ? 1.6 : 0.9
  if (key === 'Pane' || key === 'Lens') {
    m.transparent = true
    m.depthWrite = false
    m.opacity = key === 'Lens' ? 0.05 : 0.2
    m.envMapIntensity = key === 'Lens' ? 0.6 : 2.4
  }
  if (key === 'Leaf' || key === 'Foliage' || key === 'Cloth') m.side = T.DoubleSide
  m.onBeforeCompile = (shader) => {
    shader.uniforms.grain = { value: noiseMap }
    shader.uniforms.clock = skyTime
    shader.vertexShader =
      'varying vec3 vHere;varying vec2 vUv0;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 vHere=position*length(modelMatrix[0].xyz);${key === 'Foliage' ? 'vUv0=vMapUv;' : ''}`,
      )
    nesting(shader, undefined, { Foliage: 1, Leaf: 0.42 }[key] ?? 0)
    shader.fragmentShader =
      helpers +
      shader.fragmentShader
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
     float up=transformDirectionByInverseViewMatrix(normal,viewMatrix).y;
     // Most slopes one sees fall towards the front, so the pattern runs down them.
     vec2 q=vSpot.xz-vSpot.y*vec2(.41,.93);
     vec4 wide=texture2D(grain,q*.07);
     vec4 fine=texture2D(grain,q*.43+wide.rg*.06);
     // At a slanting edge the painted colour can dip below nothing.
     diffuseColor.rgb=max(diffuseColor.rgb,vec3(0.));
     ${wear[key] ?? ''}`,
        )
        .replace('#include <opaque_fragment>', `${glow[key] ?? ''}\n#include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'nest-' + key
}
