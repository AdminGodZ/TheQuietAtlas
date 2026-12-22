import * as T from 'three'

// Narrow bands of dawn and snow are reflected between the deliberately
// flat crown and pavilion facets. Sample them per spectral band on exit.
const optics = `
 varying vec3 basePoint;varying vec3 planes;
 float sharp(vec3 d,vec3 a,float power){
    return pow(clamp(dot(d,normalize(a)),0.,1.),power);
 }
 float stripe(float d,float width){
    float edge=max(.004,width*.231);
    return 1.-smoothstep(width-edge,width+edge,abs(d));
 }
 vec3 horizon(vec3 d){
   float h=d.y+.193*d.x;
   float u=dot(vec3(.769,.418,.471),d);
   float v=dot(vec3(-.186,.461,-.857),d);
   vec3 col=mix(vec3(.002,.004,.014),vec3(.186,.244,.419),smoothstep(.317,.914,h));
   col+=vec3(.051,.066,.097)*smoothstep(.231,.816,-h);
   col+=vec3(.926,1.283,1.641)*stripe(h+.076,.104)*smoothstep(-.316,.17,d.z);
   col+=vec3(2.483,2.226,2.136)*stripe(u+.13,.053)*smoothstep(-.517,.613,d.y);
   col+=vec3(1.636,1.813,2.256)*stripe(v-.456,.124)*smoothstep(-.371,.772,d.x);
   col+=vec3(.683,.811,1.723)*stripe(v+.237,.084)*smoothstep(-.176,.741,-d.z);
   col+=vec3(2.981,1.293,.268)*stripe(h-.146,.045)*smoothstep(-.399,.49,d.x);
   col+=vec3(.263,.416,1.187)*stripe(u-.53,.038);
   col+=vec3(3.243,3.671,4.731)*sharp(d,vec3(-.36,.591,.817),24.);
   col+=vec3(5.731,4.318,3.116)*sharp(d,vec3(.717,-.61,.549),61.);
   return col;
 }
 vec3 spectral(vec3 exitRay,vec3 separation){
    return vec3(horizon(normalize(exitRay+separation)).r,horizon(exitRay).g,horizon(normalize(exitRay-separation)).b);
 }
`
const faceted = (name: string) => ['Brilliant', 'Rosecut', 'Starheart'].includes(name)

export function sparkle(m: T.MeshStandardMaterial) {
  const k = m.name
  if (k === 'Frost') m.emissiveIntensity = 1.13
  if (k === 'Sunfire') m.emissiveIntensity = 0.86
  if (k === 'FlameEye') m.emissiveIntensity = 4.173
  if (k === 'Bird' || k === 'Satin') m.side = T.DoubleSide
  if (k === 'Aurora') {
    // Light travels along the coloured inclusions as the quills turn.
    m.side = T.DoubleSide
    m.customProgramCacheKey = () => 'phoenix-inlay'
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        vec3 reflected = reflect(-normalize(vViewPosition), normal);
        float arc = .5 + .5 * sin(7. * reflected.y + 4. * reflected.x);
        outgoingLight = .61 * outgoingLight + diffuseColor.rgb * (.44 + .93 * arc);
        #include <opaque_fragment>`,
      )
    }
  }
  const high = faceted(k),
    metal = k === 'WhiteGold'
  if (k === 'Quartz' || k === 'Diamond') {
    m.envMapIntensity = 0.737
    m.roughness = 0.166
    m.customProgramCacheKey = () => 'opal-' + k
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
     vec3 viewDir=normalize(vViewPosition);
     vec3 nrm=normalize(normal);
     vec3 ref=transformDirectionByInverseViewMatrix(reflect(-viewDir,nrm),viewMatrix);
     float fringe=pow(1.-clamp(abs(dot(nrm,viewDir)),.0,1.),2.7);
     float prism=abs(dot(ref,normalize(vec3(.626,-.248,.373))));
     float beam=1.-smoothstep(.021,.103,abs(prism-.311));
     vec3 iridescence=.5+.5*cos(9.1*ref.y+21.*ref.z+vec3(.01,2.46,4.372));
     outgoingLight=outgoingLight*(.573+.676*prism)+beam*vec3(.331,.381,.59)+(.26*fringe+.064)*iridescence;
     #include <opaque_fragment>`,
      )
    }
  }
  if (!high && !metal) return
  m.envMapIntensity = 0.613
  m.customProgramCacheKey = () => 'crown-gem-' + k
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      (high ? 'attribute vec3 corner;' : 'const vec3 corner=vec3(0.);') +
      'varying vec3 basePoint;varying vec3 planes;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
 #include <project_vertex>
 basePoint=(modelMatrix*vec4(transformed,1.)).xyz; planes=corner;
 `,
      )
    s.fragmentShader =
      optics +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
 vec3 eye=normalize(cameraPosition-basePoint);
 vec3 n=normalize(transformDirectionByInverseViewMatrix(normal,viewMatrix));
 vec3 r=reflect(-eye,n);
 float f=clamp(abs(dot(n,eye)),.001,1.);
 float rim=pow(1.-f,3.19);
 vec3 sky=horizon(r);
 float fire=sharp(r,vec3(-.736,.641,.414),169.)+sharp(r,vec3(.341,.386,.761),141.);
 ${
   high
     ? `
 // Air to a high-index stone, with a pair of internal reflections.
 vec3 q=refract(-eye,n,.414);
 vec3 b=normalize(vec3(.217,-.193,-.491)-n*vec3(.611,.893,-.233));
 vec3 e=reflect(q,b);
 vec3 axis=normalize(cross(q,b)+vec3(.031,.001,.002));
 float split=.013+.026*(1.-f);
 vec3 ray=spectral(e,axis*split);
 vec3 ray2=horizon(reflect(q,normalize(n*vec3(-1.,1.,-1.)+vec3(.319,.104,-.117))));
 vec3 gem=diffuseColor.rgb;
 vec3 reflected=.97*sky+.034;
 vec3 back=(.683*ray+.246*ray2+.018)*gem;
 vec3 cut=mix(back,reflected,.363+.481*rim);
 // Project the internal ray onto a second cut on the back. Its three
 // candidate normals are offset from the incident facet in tangent space.
 vec3 u=normalize(cross(n,vec3(.017,1.,.109)));
 vec3 w=cross(n,u);
 vec3 footprint=planes + .096*vec3(dot(u,q),dot(w,q),dot(w+u,q));
 float inside=min(footprint.x,min(footprint.y,footprint.z));
 vec2 dir=footprint.x<footprint.y&&footprint.x<footprint.z?vec2(-.721,.176):footprint.y<footprint.z?vec2(.361,.671):vec2(.514,-.667);
 vec3 facet=normalize(n+dir.x*u+dir.y*w);
 vec3 alt=reflect(q,facet);
 float falloff=1.-smoothstep(.063,.143,max(max(fwidth(planes.x),fwidth(planes.y)),fwidth(planes.z)));
 float spread=(1.-smoothstep(.089,.106,inside))*.572*falloff;
 vec3 prism=spectral(alt,axis*(.022+.038*rim));
 cut=mix(cut,.783*prism+.263*cut,spread);
 float bevel=min(planes.x,min(planes.y,planes.z));
 float border=(1.-smoothstep(.008,.067,bevel))*falloff;
 cut+=border*(.083+.431*sharp(r,vec3(.116,.05,.591),6.))*vec3(.96,.876,.741);
 float angle=dot(alt,vec3(-.169,.247,.851));
 cut+=vec3(2.816,1.232,.14)*stripe(angle-.347,.022)*(.31+.691*spread);
 cut+=vec3(.134,.296,1.17)*stripe(angle+.112,.037)*spread;
 vec3 glint= .214*vec3(1.426,1.656,2.171)*sharp(r,vec3(-.031,.143,1.),41.);
 cut=mix(cut,cut*vec3(.733,.836,1.197),.441);
 float brilliance=clamp(dot(gem,vec3(.231,.426,.343)),.06,1.);
 cut*=.261+brilliance*1.206;
 cut*=mix(vec3(.51,.487,.603),vec3(1.341,1.286,1.263),smoothstep(.177,.883,length(cut)));
 // A glancing internal reflection exposes a neighbouring facet rather
 // than the back of the same stone. Preserve a deep charcoal interior.
 vec3 plane=normalize(vec3(n.y*.347+.531,n.z+n.x*.871,n.x-.617));
 vec3 low=horizon(reflect(e,plane));

 float leak=sharp(q,vec3(.133,.363,-1.),12.);
 cut=mix(cut,cut*(.616+.797*low),.583);
 cut+=vec3(.029,.022,.018)*leak;
 // Fire from the narrow facets at the meeting of two girdles.
 float rayX=dot(alt,vec3(.171,.384,.691))+.11*(planes.z-planes.x);
 float rayY=dot(r,vec3(.147,-.361,.491))+.237*footprint.y;
 cut+=vec3(2.931,1.116,.336)*stripe(rayX-.113,.013);
 cut+=vec3(.321,.411,2.616)*stripe(rayY-.437,.011);
 float f1=stripe(rayY+.161,.034)*stripe(rayX-.416,.241);
 float f2=stripe(rayY-.399,.129)*stripe(rayX-.451,.136);
 cut+=vec3(1.8,2.09,2.34)*(f1+f2);
 cut+=glint*(.247+.8*brilliance)+vec3(1.71,1.41,1.173)*fire;
 // A cool body colour in the deeper facets, with clear white highlights.
 float depth = 1.-smoothstep(.13,1.54,max(cut.r,max(cut.g,cut.b)));
 vec3 shade = mix(vec3(.69,.62,1.32),vec3(.37,.92,1.58),.5+.5*r.y);
 cut *= mix(vec3(1.),shade,depth*.81);
 ${k === 'Starheart'
   ? 'outgoingLight = cut * vec3(1.87,.72,.16) + totalEmissiveRadiance * (.21+.62*rim);'
   : `outgoingLight=mix(outgoingLight,cut,${k === 'Rosecut' ? '.836' : '.936'});`}
 `
     : `
 outgoingLight=outgoingLight*.421+sky*.437+.16*rim+fire*.746;`
 }
 #include <opaque_fragment>
 `,
      )
  }
}

export function bevels(group: T.Object3D) {
  group.traverse((obj) => {
    if (!(obj instanceof T.Mesh) || !faceted(obj.material.name)) return
    const g = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone()
    const count = g.attributes.position!.count
    const a = new Uint8Array(count * 3)
    for (let j = 0; j < count; j++) a[j * 3 + (j % 3)] = 1
    g.setAttribute('corner', new T.BufferAttribute(a, 3))
    obj.geometry = g
  })
}
