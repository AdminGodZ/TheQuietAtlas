import * as T from 'three'
import { hollows as list } from './places'

// The mouths of the hollows, cut out of the polished flank. art/fourth-shore/geode.py
// draws the same line around the crystals.
const most = list.length
export const hollows = {
  value: list.map(({ at, turn }) => new T.Vector4(...at, turn)),
}
export const bore = `
uniform vec4 hollows[${most}];
float mouth(float a){return 1.+.055*sin(2.*a+.7)+.04*sin(3.*a+2.1)+.022*sin(5.*a);}
`
export const hollowed = `
{
  vec3 way=nature.y>.5?into:across;
  for(int i=0;i<${most};i++){
    vec3 q=here.xyz-hollows[i].xyz;
    int k=int(hollows[i].w+.5);
    if(abs(q[k])>.03)continue;
    q[k]=0.;
    float u=dot(q,way)*2.;
    float s=1.-max(0.,dot(q,q)*4.-u*u)/${(0.92 ** 2).toFixed(4)};
    if(s<.015)continue;
    vec2 p=vec2(nature.y>.5?-u:u,here.w+${(1.56).toFixed(2)})/vec2(.92,.56)/sqrt(s);
    if(length(p)<mouth(atan(p.y,p.x))-.01)discard;
  }
}`
