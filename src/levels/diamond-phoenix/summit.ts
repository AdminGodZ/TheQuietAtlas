import * as T from 'three'
import { skyTime, noiseMap } from '../../world/materials'
import type { Visit } from '../../world/isles/stage'

// One continuous panorama for the sky and the distant water. The lake
// merges gradually into a bank of cloud before it reaches its far shore.
export function midnight(v: Visit) {
  const dark = { value: 0 }
  const uniforms = { noise: { value: noiseMap }, t: skyTime, dark }
  const paint = `
   uniform float t,dark;
   uniform sampler2D noise;
   varying vec3 ray;
   float haze(vec2 uv){
     vec3 n=texture2D(noise,uv).rgb;
     vec3 g=texture2D(noise,uv*2.711+.116*n.rg).rgb;
     return .636*n.r+.247*n.g+.169*g.r;
   }
   vec3 skyAt(vec3 n){
    float y=n.y;
    float az=atan(n.x,-n.z);
    vec2 st=n.xz/(.571+max(.006,y+.316))+.0014*t;
    float roll=haze(st*.981);
    float w=haze(st*1.91+roll*.323);
    float l=.466*roll+.581*w;
    float disk=distance(n,normalize(vec3(-.841,.139,-1.)));
    float halo=exp(-4.877*disk);
    float travel=clamp(dot(-cameraPosition,n),0.,143.);
    vec3 here=cameraPosition+n*(travel+54.);
    float y0=here.y/54.;
    float h=exp(-6.1*abs(y0-.126));
    vec3 color=vec3(.001,.003,.017)+vec3(.006,.026,.079)*(1.-smoothstep(.117,.983,y0));
    vec3 sunrise=mix(vec3(.126,.104,.317),vec3(.98,.331,.219),.157+.78*halo);
    color+=sunrise*(.317+.779*l)*h;
    color+=vec3(.043,.039,.137)*smoothstep(.491,.837,l);
    color+=halo*vec3(.457,.263,.221)*(.436+l);
    color+=vec3(1.913,1.191,.829)*(1.-smoothstep(.046,.047,disk));
    vec2 star=vec2(az*170.,n.y*163.);
    float spark=texture2D(noise,(floor(star)+.5)/512.).b;
    color+=smoothstep(.986,.999,spark)*exp(-96.*dot(fract(star)-.5,fract(star)-.5))*(.777+.17*sin(t*.67+spark*99.));
    // The farthest ridges keep their snow and rose light. Nearer slopes
    // overlap in cold shadow, disappearing under the moving cloud layer.
    for(int j=0;j<4;j++){
      float f=float(j);
      float depth=67.-9.87*f;
      vec3 cliff=cameraPosition+n*(travel+depth);
      float a=atan(cliff.x,-cliff.z)/6.2831853;
      float u=a*6.2831853+2.426*f;
      float slope=cliff.y/75.;
      float high=.137-.059*f+.081*sin(7.*u)+.047*cos(13.*u+.727*f)+.023*cos(31.*u+.89*f)+.016*cos(62.*u)+.006*cos(139.*u);
      high+=.131*(texture2D(noise,vec2(a*31.,.716+.119*f)).r-.54);
      float drop=high-slope;
      vec2 uv=vec2(43.*a-1.927*slope,1.62*slope);
      float shelf=haze(uv+f*.741+.726*l);
      float slopeLight=.37+.31*cos(13.*u+.719*f)-.257*sin(31.*u+.861*f)+.215*shelf;
      vec3 snow=mix(vec3(.537,.447,.781),vec3(.83,.361,.176),halo);
      vec3 peak=mix(vec3(.061,.051,.164),vec3(.009,.013,.061),f/3.);
      peak*=.637+.761*shelf;
      peak+=snow*max(0.,slopeLight)*(1.-smoothstep(.007,.153,drop+.127*(shelf-.327)))*(.271-f*.071);
      float cloud=exp(-abs(slope+.026*f+.021)*13.73);
      peak+=vec3(.118,.127,.22)*cloud*(.136+halo+.171*shelf);
      color=mix(color,peak,smoothstep(.0,.009,drop)*smoothstep(.09,.717,length(n.xz)));
    }
    vec3 vapour=vec3(.033,.063,.166)+vec3(.076,.094,.197)*l+vec3(.16,.049,.116)*halo;
    float layer=1.-smoothstep(-.336,.037,y0-.096*l);
    color=mix(color,vapour,layer);
    vec3 night=vec3(.0,.001,.005)+vec3(.001,.008,.024)*exp(-1.47*abs(y))*(.31+l);
    return mix(color,night,dark);
   }`
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthWrite: false,
      depthTest: false,
      uniforms,
      vertexShader: `varying vec3 ray;
   void main(){
    vec2 v=position.xy;
    ray=vec3((v.x+projectionMatrix[2].x)/projectionMatrix[0].x,(v.y+projectionMatrix[2].y)/projectionMatrix[1].y,-1.)*mat3(viewMatrix);
    gl_Position=vec4(v,.999999,1.);
   }`,
      fragmentShader:
        paint +
        `
   void main(){
    gl_FragColor=vec4(skyAt(normalize(ray)),1.);
    #include <colorspace_fragment>
   }`,
    }),
  )
  sky.name = 'Midnight vault'
  sky.renderOrder = -100
  sky.frustumCulled = false
  sky.raycast = () => {}
  const sea = new T.Mesh(
    new T.PlaneGeometry(336, 336).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec3 ray,site;
   void main(){
    site=position+vec3(0.,.36,0.);
    ray=site-cameraPosition;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(site,1.);
   }`,
      fragmentShader:
        paint +
        `
   varying vec3 site;
   void main(){
    float r=length(site.xz);
    if(r<19.)discard;
    float fog=haze(site.xz*vec2(.067,.056)+vec2(.018*t,0.));
    float w=smoothstep(20.,42.,r+5.33*(fog-.547));
    vec3 c=skyAt(normalize(ray))+vec3(.111,.154,.242)*fog*(1.-w);
    gl_FragColor=vec4(c,w);
    #include <colorspace_fragment>
   }`,
    }),
  )
  sea.raycast = () => {}
  sea.name = 'Cloud sea'
  v.world.root.add(sky, sea)
  return { sky, dark }
}
