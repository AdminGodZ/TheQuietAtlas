import type { Group } from 'three'
import { sky } from '../../world/isles/sky'

// A morning made of paper as well: washed blue at the top, torn hills along the
// horizon with their white edges showing, and clouds pasted in between.
const torn = `
float ridge(float u,float k){
  return .62*textureLod(cloud,vec2(u*(1.7+k),.13+.31*k),4.).r+.24*textureLod(cloud,vec2(u*(4.1+k),.71+.17*k),3.5).g+.035*textureLod(cloud,vec2(u*23.,.3*k),1.).g;
}
void main(){
  vec3 n=normalize(site);
  float y=n.y,u=atan(n.x,-n.z)/6.2831853;
  float pulp=texture2D(cloud,vec2(u*19.,y*7.)).g;
  float wash=haze(vec2(u*2.,y*1.3));
  float mirrored=step(cameraPosition.y,0.);
  vec3 col=mix(mix(edge,mid,.75*mirrored),mid,smoothstep(.0,.26,y+.05*wash));
  col=mix(col,zenith,smoothstep(.2,.78,y+.09*wash));
  float d=distance(n,direction);
  col+=disc*(.34*exp(-3.1*d)+.4*exp(-13.*d));
  // The water mirrors the colours of the sky and leaves its paper clouds out.
  for(int i=0;i<3;i++){
    float k=float(i);
    vec2 p=vec2(u*(3.4+k*1.3)+.21*k+time*.0011*(1.+k),y*(5.2-k*.9)-.41*k);
    float shape=.62*texture2D(cloud,p*vec2(1.,.8)).r+.3*texture2D(cloud,p*vec2(2.7,2.1)+.3).r+.06*texture2D(cloud,p*11.).g;
    float band=smoothstep(.05,.14,y-.045*k)*(1.-smoothstep(.16+.05*k,.27+.05*k,y));
    float a=shape*band;
    float paper=smoothstep(.505,.509,a);
    float under=smoothstep(.47,.52,a)*(1.-paper);
    col*=1.-.07*under*(1.-stars)*(1.-mirrored);
    vec3 sheet=mix(edge,vec3(1.),.62)*(.95+.09*pulp)*(.93+.1*smoothstep(.5,.62,a));
    col=mix(col,mix(sheet,mid*1.2,.55*stars),paper*overcast*(1.-mirrored));
  }
  for(int i=0;i<3;i++){
    float k=float(i);
    float top=(.092-.026*k)*(.35+1.5*ridge(u,2.-k));
    float cut=top-y+.0016*(pulp-.5);
    float fibre=smoothstep(0.,.0008,cut)*(1.-smoothstep(.0021+.0022*pulp,.0032+.003*pulp,cut));
    vec3 tone=mix(high,low,k*.5)*(.94+.12*pulp+.1*wash);
    col=mix(col*(1.-.05*smoothstep(-.012,0.,cut)*step(cut,0.)),tone,smoothstep(0.,.0008,cut));
    col=mix(col,mix(vec3(1.),mid,.3*stars),fibre*.82*(1.-mirrored));
  }
  vec2 t=vec2(u*716.,y*128.);
  vec3 sparkle=texture2D(cloud,(floor(t)+.5)/512.).rgb;
  col+=smoothstep(.741,.943,sparkle.b)*exp(-14.*dot(fract(t)-.5,fract(t)-.5))*stars*smoothstep(.03,.2,y)*(1.-.9*mirrored);
  col*=mix(1.28,1.,stars);
  gl_FragColor=vec4(mix(col,col*vec3(.55,.9,1.),mirrored),1.);
  #include <colorspace_fragment>
}`
export const morning = (root: Group) =>
  sky(
    root,
    {
      seed: 318,
      disk: [-17, 12.8, 2.6, 0.03],
      sun: [0.5, 0.42, 0.28],
      sky: [0x74c2e6, 0xb4e2ee, 0xfdf1dc],
      land: [0x8fc4c4, 0xc3dfe4],
      hills: 0,
      stars: 0,
      clouds: 1,
      night: {
        sky: [0x101d45, 0x2c4377, 0xf0a880],
        land: [0x1c2c57, 0x4a5f91],
        sun: [0.5, 0.3, 0.22],
        stars: 0.9,
        clouds: 0.6,
      },
    },
    torn,
  )
