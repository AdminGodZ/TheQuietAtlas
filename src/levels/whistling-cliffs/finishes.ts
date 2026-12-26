import * as T from 'three'
import { header, lit, tiles } from './noon'

const spot = `
#include <begin_vertex>
here=position;
`
const whereabouts = `
#include <project_vertex>
vec4 placed=vec4(transformed,1.);
#ifdef USE_INSTANCING
placed=instanceMatrix*placed;
#endif
site=(modelMatrix*placed).xyz;
`
const vary = 'varying vec3 here,site;\n'

// Relief from three sides, so that no wall of the cliff is smeared.
const helpers = `
vec3 cover(sampler2D t,vec3 p,vec3 w){
  return w.x*texture2D(t,p.zy).rgb+w.y*texture2D(t,p.xz).rgb+w.z*texture2D(t,p.xy).rgb;
}
vec3 rough(vec3 p,vec3 w){
  vec3 a=texture2D(relief,p.zy).xyz*2.-1.,b=texture2D(relief,p.xz).xyz*2.-1.,c=texture2D(relief,p.xy).xyz*2.-1.;
  return w.x*vec3(0.,-a.y,a.x)+w.y*vec3(b.x,0.,-b.y)+w.z*vec3(c.x,-c.y,0.);
}
`

// The alpha of these colours is the share of the sky that a point can see.
const shade = `
#include <aomap_fragment>
float open=vColor.a;
float cave=grotto(site);
reflectedLight.indirectDiffuse*=open*(1.-.88*cave);
reflectedLight.indirectSpecular*=open*open;
reflectedLight.indirectDiffuse+=diffuseColor.rgb*bounced(site,face);
// The sea lights the undersides of everything, so shade is blue here.
reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.13,.21,.30)*clamp(.5-.5*face.y,0.,1.)*mix(.35,1.,open)*(1.-.9*cave);
`
const drown = `
outgoingLight=below(outgoingLight,site,vColor.a);
// Far rocks fade into the light over the sea.
outgoingLight=mix(outgoingLight,vec3(.56,.84,1.),.74*smoothstep(46.,112.,length(cameraPosition-site)));
#include <opaque_fragment>
`

function limestone(m: T.MeshStandardMaterial) {
  m.envMapIntensity = 0.25
  lit(m, 'chalk', (s) => {
    s.vertexShader =
      vary +
      s.vertexShader
        .replace('#include <begin_vertex>', spot)
        .replace('#include <project_vertex>', whereabouts)
    s.fragmentShader =
      vary +
      header +
      helpers +
      s.fragmentShader
        .replace(
          '#include <normal_fragment_maps>',
          `
      #include <normal_fragment_maps>
      vec3 face=transformDirectionByInverseViewMatrix(normal,viewMatrix);
      vec3 w=pow(abs(face),vec3(5.));w/=w.x+w.y+w.z;
      // Fine grain only where a pixel is small enough to hold it.
      float close=1.-smoothstep(.004,.022,length(fwidth(site)));
      vec3 bump=1.35*rough(site*.31,w)+.9*close*rough(site*1.13+.37,w);
      float grit=cover(grain,site*.31,w).r*mix(1.,.38+.7*cover(grain,site*1.13+.37,w).r,close);
      face=normalize(face+.62*bump);
      normal=normalize((viewMatrix*vec4(face,0.)).xyz);
      diffuseColor.rgb*=mix(.46,1.1,smoothstep(.5,.94,grit));
      float soak=1.-smoothstep(-.02,.2,site.y-tide);
      diffuseColor.rgb*=1.-.34*soak;
      roughnessFactor=mix(.94,.42,soak*step(tide,site.y));
      `,
        )
        .replace('#include <aomap_fragment>', shade)
        .replace('#include <opaque_fragment>', drown)
  })
}

function sand(m: T.MeshStandardMaterial) {
  m.envMapIntensity = 0.2
  lit(m, 'sand', (s) => {
    s.vertexShader =
      vary +
      s.vertexShader
        .replace('#include <begin_vertex>', spot)
        .replace('#include <project_vertex>', whereabouts)
    s.fragmentShader =
      vary +
      header +
      s.fragmentShader
        .replace(
          '#include <normal_fragment_maps>',
          `
      #include <normal_fragment_maps>
      vec3 face=transformDirectionByInverseViewMatrix(normal,viewMatrix);
      float away=length(cameraPosition-site);
      float close=1.-smoothstep(8.,30.,away);
      // Ripples of sand under water, blown dimples above it.
      float wet=smoothstep(.05,-.35,site.y);
      vec2 q=site.xz+.5*texture2D(noises,site.xz*.09).rg;
      float row=q.x*8.2+q.y*4.1+3.4*texture2D(noises,site.xz*.13).g;
      vec2 comb=vec2(.89,.45)*cos(row)*.24*wet;
      vec3 r1=texture2D(relief,site.xz*.43).xyz*2.-1.,r2=texture2D(relief,site.xz*1.9).xyz*2.-1.;
      face=normalize(face+vec3(comb.x+.26*r1.x+.3*close*r2.x,0.,comb.y-.26*r1.y-.3*close*r2.y));
      normal=normalize((viewMatrix*vec4(face,0.)).xyz);
      float grit=texture2D(noises,site.xz*2.7).b;
      diffuseColor.rgb*=.86+.24*grit+.06*sin(row)*wet;
      float soak=smoothstep(.16,.02,site.y-tide)*step(tide,site.y);
      diffuseColor.rgb*=1.-.22*soak;
      roughnessFactor=mix(.97,.28,soak);
      `,
        )
        .replace('#include <aomap_fragment>', shade)
        .replace('#include <opaque_fragment>', drown)
  })
}

// Leaves, petals and cloth. Here alpha is how far the wind moves a corner.
function leafy(m: T.MeshStandardMaterial, name: string, reach: number, glow: number) {
  m.side = T.DoubleSide
  m.envMapIntensity = 0.3
  lit(m, name, (s) => {
    s.vertexShader =
      vary +
      'uniform float clock;\nuniform sampler2D noises;\n' +
      s.vertexShader
        .replace(
          '#include <begin_vertex>',
          `
      #include <begin_vertex>
      here=position;
      vec4 root=vec4(position,1.);
      #ifdef USE_INSTANCING
      root=instanceMatrix*root;
      #endif
      root=modelMatrix*root;
      float gust=textureLod(noises,root.xz*.021-vec2(.019,.006)*clock,0.).r;
      float flutter=sin(clock*3.1+root.x*2.3+root.y*3.1+root.z*1.7);
      transformed+=vec3(.75*gust+.09*flutter,-.16*gust+.05*flutter,.13*flutter)*color.a*${reach.toFixed(3)};
      `,
        )
        .replace('#include <project_vertex>', whereabouts)
    s.fragmentShader =
      vary +
      header +
      s.fragmentShader
        .replace(
          '#include <aomap_fragment>',
          `
      #include <aomap_fragment>
      vec3 face=transformDirectionByInverseViewMatrix(normal,viewMatrix);
      reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,1.,.55)*${glow.toFixed(3)}*max(0.,-dot(face,sunward));
      reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.2,.2,.16)*clamp(.5-.5*face.y,0.,1.);
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          'outgoingLight=below(outgoingLight,site,1.);\n#include <opaque_fragment>',
        )
  })
}

// Wood, straw, clay and field stones. They may stand in the water.
function plain(m: T.MeshStandardMaterial, name: string) {
  m.envMapIntensity = 0.35
  const fibres = name === 'Wood' || name === 'Bark' ? 'vec3(5.1,.62,5.1)' : 'vec3(2.6)'
  lit(m, 'plain-' + (name === 'Wood' || name === 'Bark'), (s) => {
    s.vertexShader =
      vary +
      s.vertexShader
        .replace('#include <begin_vertex>', spot)
        .replace('#include <project_vertex>', whereabouts)
    s.fragmentShader =
      vary +
      header +
      helpers +
      s.fragmentShader
        .replace(
          '#include <normal_fragment_maps>',
          `
      #include <normal_fragment_maps>
      vec3 face=transformDirectionByInverseViewMatrix(normal,viewMatrix);
      vec3 w=pow(abs(face),vec3(4.));w/=w.x+w.y+w.z;
      vec3 at=here*${fibres};
      float grit=cover(grain,at,w).r;
      face=normalize(face+.42*rough(at,w));
      normal=normalize((viewMatrix*vec4(face,0.)).xyz);
      diffuseColor.rgb*=.62+.52*smoothstep(.1,.8,grit);
      `,
        )
        .replace(
          '#include <aomap_fragment>',
          `
      #include <aomap_fragment>
      float dim=1.-.85*grotto(site);
      reflectedLight.indirectDiffuse*=dim;
      reflectedLight.indirectDiffuse+=diffuseColor.rgb*(bounced(site,face)*.6+vec3(.25,.22,.17)*dim*clamp(.5-.5*face.y,0.,1.));
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          'outgoingLight=below(outgoingLight,site,1.);\n#include <opaque_fragment>',
        )
  })
}

// Everything that lives in the sea cave gets its light from the water.
function dweller(m: T.MeshStandardMaterial, glows: boolean) {
  m.envMapIntensity = 0.15
  lit(m, glows ? 'glow' : 'dweller', (s) => {
    s.vertexShader =
      vary +
      'uniform float clock;\n' +
      s.vertexShader
        .replace(
          '#include <begin_vertex>',
          glows
            ? `
      #include <begin_vertex>
      here=position;
      // The pale tips of the arms drift most.
      float loose=smoothstep(.12,.85,dot(color.rgb,vec3(.33)));
      transformed+=loose*vec3(.03,.008,.024)*sin(vec3(.9,1.3,.8)*clock+position.zxy*9.);
      `
            : `
      #include <begin_vertex>
      here=position;
      // Bats sway a little in their sleep.
      transformed.xz+=vec2(.022,.016)*smoothstep(2.3,1.7,position.y)*sin(vec2(.8,1.1)*clock+floor(position.zx*6.));
      `,
        )
        .replace('#include <project_vertex>', whereabouts)
    s.fragmentShader =
      vary +
      header +
      s.fragmentShader
        .replace(
          '#include <aomap_fragment>',
          `
      #include <aomap_fragment>
      vec3 face=transformDirectionByInverseViewMatrix(normal,viewMatrix);
      reflectedLight.indirectDiffuse*=.4;
      reflectedLight.indirectDiffuse+=diffuseColor.rgb*(1.6*bounced(site,face)+vec3(.16,.2,.22));
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          (glows
            ? `
      float breath=.75+.25*sin(clock*.7+here.x*2.+here.z*3.);
      outgoingLight+=diffuseColor.rgb*(.35+1.5*dot(diffuseColor.rgb,vec3(.33)))*breath;
      `
            : '') + 'outgoingLight=below(outgoingLight,site,1.);\n#include <opaque_fragment>',
        )
  })
}

// Old paint has gone into the rock: it only takes light away from it.
function stain(m: T.MeshStandardMaterial) {
  m.transparent = true
  m.depthWrite = false
  m.blending = T.MultiplyBlending
  m.premultipliedAlpha = true
  m.polygonOffset = true
  m.polygonOffsetFactor = m.polygonOffsetUnits = -2
  lit(m, 'stain', (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      'gl_FragColor=vec4(diffuseColor.rgb,1.);\n',
    )
  })
}

// Rose salt lets the light in and gives a little of it back.
function salt(m: T.MeshStandardMaterial) {
  m.roughness = 0.24
  m.envMapIntensity = 1.2
  lit(m, 'salt', (s) => {
    s.vertexShader =
      vary +
      s.vertexShader
        .replace('#include <begin_vertex>', spot)
        .replace('#include <project_vertex>', whereabouts)
    s.fragmentShader =
      vary +
      header +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 face=transformDirectionByInverseViewMatrix(normal,viewMatrix);
      vec3 eye=normalize(cameraPosition-site);
      float cloud=texture2D(noises,here.xy*1.7+here.z).r;
      float deep=pow(1.-abs(dot(face,eye)),1.4);
      outgoingLight+=diffuseColor.rgb*vec3(1.,.42,.46)*(.32+.5*cloud+.55*deep);
      #include <opaque_fragment>
      `,
      )
  })
}

export function finish(m: T.MeshStandardMaterial) {
  const { name } = m
  if (name === 'Grain') {
    tiles.grain.value = m.map
    tiles.relief.value = m.normalMap
  } else if (name === 'Ripples') {
    tiles.ripples.value = m.map
    tiles.waves.value = m.normalMap
  } else if (name === 'Chalk') limestone(m)
  else if (name === 'Sand') sand(m)
  else if (name === 'Leaf') leafy(m, 'leaf', 0.09, 0.5)
  else if (name === 'Petal') leafy(m, 'petal', 0.09, 0.6)
  else if (name === 'Banner') leafy(m, 'banner', 0.3, 0.55)
  else if (name === 'Salt') salt(m)
  else if (['Wood', 'Bark', 'Straw', 'Clay', 'Walling', 'Shell'].includes(name)) plain(m, name)
  else if (name === 'Dweller' || name === 'Glow') dweller(m, name === 'Glow')
  else if (name === 'Paint') stain(m)
  else if (name === 'Resin') m.roughness = 0.16
  else if (name === 'Plume') m.side = T.DoubleSide
}
