import * as T from 'three'
import { noiseMap } from '../../world/materials'
import { cells, goal, threads } from './rules'

export const yarn = [0xffbd2e, 0xfff3d6, 0x8ff0cf]

// Suns are embroidered in the shader. A small picture says which thread went
// into each square, and how much of its sun is finished.
function book() {
  const data = new Uint8Array(cells * cells * 4)
  const picture = new T.DataTexture(data, cells, cells)
  picture.needsUpdate = true
  return {
    picture,
    write(i: number, thread: number, part: number) {
      const a = thread + 1,
        b = Math.round(255 * part)
      if (data[i * 4] === a && data[i * 4 + 1] === b) return
      data[i * 4] = a
      data[i * 4 + 1] = b
      picture.needsUpdate = true
    },
  }
}
export function silk(old = false) {
  const marks = book()
  if (old) goal.forEach((on, i) => marks.write(i, on ? 0 : -1, 1))
  const m = new T.MeshStandardMaterial({ roughness: old ? 0.93 : 0.62, side: T.DoubleSide })
  m.customProgramCacheKey = () => (old ? 'old-sail' : 'sun-silk')
  m.onBeforeCompile = (s) => {
    s.uniforms.marks = { value: marks.picture }
    s.uniforms.fibres = { value: noiseMap }
    s.uniforms.yarn = { value: threads.map((_, i) => new T.Color(yarn[i])) }
    s.vertexShader =
      'varying vec2 sheet;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n sheet=uv;')
    s.fragmentShader =
      `varying vec2 sheet;uniform sampler2D marks,fibres;uniform vec3 yarn[3];
      ${old ? '#define OLD' : ''}
      ` +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
     #include <color_fragment>
     vec2 g=clamp(sheet,.0001,.9999)*${cells}.;
     vec2 q=fract(g)-.5;
     vec4 mark=texelFetch(marks,ivec2(floor(g)),0);
     vec3 lint=texture2D(fibres,sheet*vec2(2.31,2.12)).rgb;
     vec3 fine=texture2D(fibres,sheet*vec2(9.1,8.3)+.31).rgb;
     float rib=.5+.5*sin((sheet.x+sheet.y)*620.);
     float hem=min(min(sheet.x,1.-sheet.x),min(sheet.y,1.-sheet.y))*${cells}.;
     #ifdef OLD
       vec3 dye=mix(vec3(.4,.27,.155),vec3(.56,.41,.25),lint.r);
       if(!gl_FrontFacing) dye*=.82;
       float worn=smoothstep(.52,.78,lint.g+.24*fine.r);
       dye=mix(dye,vec3(.3,.19,.12),.42*worn);
       if(hem<.075*fine.g+.05*lint.b-.03) discard;
     #else
       vec3 dye=gl_FrontFacing?vec3(.58,.026,.016):vec3(.022,.082,.39);
     #endif
     vec2 near=abs(fract(g+.5)-.5);
     vec2 dash=step(.5,fract(g*5.));
     float chalk=max((1.-smoothstep(.007,.016,near.x))*dash.y,(1.-smoothstep(.007,.016,near.y))*dash.x);
     float d=length(q),a=atan(q.y,q.x);
     float ray=abs(fract(a*${(12 / (2 * Math.PI)).toFixed(6)})-.5)*2.;
     float tip=mix(.265,.415,ray*ray);
     float part=mark.g*.46;
     float body=1.-smoothstep(.152,.16,d);
     float rays=smoothstep(.186,.194,d)*(1.-smoothstep(tip-.012,tip,d));
     float sun=step(.5,mark.r*255.)*max(body,rays)*(1.-smoothstep(part-.02,part,d));
     float halo=step(.5,mark.r*255.)*(1.-smoothstep(.0,.03,abs(d-.173)))*step(d,part);
     vec3 stitch=yarn[int(clamp(mark.r*255.-.5,0.,2.))];
     float strands=.5+.5*sin(d<.156?(q.x+q.y)*150.:a*72.+sin(d*40.));
     #ifdef OLD
       vec3 gold=vec3(1.,.63,.13);
       dye=mix(dye,vec3(.17,.08,.05),.5*chalk+.75*halo);
       // Faded dye keeps a dark outline around every sun.
       dye=mix(dye,vec3(.24,.11,.05),step(.5,mark.r*255.)*.7*(1.-smoothstep(tip+.012,tip+.034,d)));
       dye=mix(dye,gold*(.7+.34*strands),sun*(.95-.2*worn));
       dye*=.82+.2*fine.g+.1*rib;
     #else
       dye*=.8+.2*rib+.17*lint.r;
       dye=mix(dye,vec3(1.,.8,.55),.34*chalk);
       dye=mix(dye,vec3(.93,.52,.07),1.-smoothstep(.05,.062,abs(hem-.045)));
       dye=mix(dye,vec3(.2,.02,.03),.5*halo);
       dye=mix(dye,stitch*(.62+.46*strands),sun);
     #endif
     diffuseColor.rgb*=dye;
   `,
      )
    if (!old)
      s.fragmentShader = s.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
     // Fresh thread glows for a moment while it is being sewn.
     totalEmissiveRadiance+=stitch*sun*(.09+1.6*mark.g*(1.-mark.g));`,
      )
  }
  return { material: m, marks }
}
