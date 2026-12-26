import { P,L,O,Q,C,E,B,grad,glow,u,star,around,at,save,inDish,blossom,line } from './kit.mjs'
const ink='#121c38',s1='#8f9bb4',s2='#66728f',s3='#47526f',s4='#bcc7d8',chalk='#ffffff',shade='#d3e1f0',carve='#f4f8ff'
const defs=[inDish,grad('sky',[[0,'#101d4a'],[.55,'#27458a'],[1,'#5a86bd']]),glow('moon',[[0,'#fffdf0'],[.7,'#fff0c4'],[1,'#f5d894']]),glow('halo',[[0,'#fff3cf',.75],[.55,'#bcd3f5',.3],[1,'#bcd3f5',0]]),grad('turf',[[0,'#3f9c80'],[.5,'#1f6f68'],[1,'#134650']])].join('')
// The hare as it lies on the hill, stroke by stroke: x, y and half its breadth.
const strokes=[
 [[407,742,8],[392,802,31],[326,853,26],[249,921,21],[194,1003,18],[143,1032,6]],
 [[505,790,8],[461,844,28],[387,888,23],[329,951,19],[298,1044,16],[253,1072,5]],
 [[852,726,11],[900,774,26],[985,792,23],[1072,776,18],[1140,757,6]],
 [[803,754,10],[834,823,23],[898,852,19],[970,870,6]],
 [[812,768,5],[735,785,16],[628,780,18],[515,760,15],[446,743,5]],
 [[882,611,13],[826,568,24],[760,540,23],[674,522,3]],
 [[915,614,13],[886,552,21],[835,517,19],[762,495,3]],
 [[259,839,3],[259,797,16],[296,737,28],[384,685,32],[502,689,29],[627,680,28],[747,644,29],[859,623,28],[942,636,26],[1007,674,21],[1049,713,8]],
 [[1049,718,6],[992,741,16],[929,738,19],[891,714,10]],
]
const f=n=>+n.toFixed(1),xy=q=>f(q[0])+' '+f(q[1])
const curve=s=>s.slice(1).map((q,i)=>{const p=s[i],a=s[i-1]||p,z=s[i+2]||q;return `C${xy([p[0]+(q[0]-a[0])/6,p[1]+(q[1]-a[1])/6])} ${xy([q[0]-(z[0]-p[0])/6,q[1]-(z[1]-p[1])/6])} ${xy(q)}`}).join('')
// A stroke of the brush between two of its sides: -1 is one edge, 1 the other.
const brush=(pts,from,to,fat=1.5)=>{const side=k=>pts.map((q,i)=>{const p=pts[i-1]||q,e=pts[i+1]||q,x=e[0]-p[0],y=e[1]-p[1],l=Math.hypot(x,y);return [q[0]-y/l*q[2]*k*fat,q[1]+x/l*q[2]*k*fat]}),a=side(from),b=side(to).reverse();return 'M'+xy(a[0])+curve(a)+'L'+xy(b[0])+curve(b)+'Z'}
// The lower side of every stroke lies in shadow.
const under=pts=>pts.at(-1)[0]>pts[0][0]?1:-1
const signs={
 fern:L('M0 62V-62M0 -30L-26 -52M0 -30L26 -52M0 2L-34 -22M0 2L34 -22M0 34L-34 10M0 34L34 10',carve,13),
 spiral:L('M2 2A9 9 0 0 1 -16 2A18 18 0 0 1 20 2A27 27 0 0 1 -34 2A35 35 0 0 1 4 -34',carve,12),
 moon:Q('M14 -40A40 40 0 1 0 14 40A34 34 0 1 1 14 -40Z',carve),
 ladder:L('M-20 -42V42M20 -42V42M-20 -24H20M-20 0H20M-20 24H20',carve,11),
 wheel:`<circle r="35" fill="none" stroke="${carve}" stroke-width="11"/>`+L('M0 -35V35M-35 0H35',carve,10),
}
// Eleven old stones, no two of them alike.
const lean=[0,3,-2,2,-3,2,0,-3,2,-2,3]
const stones=around(11,(a,x,y,i)=>{
 if(!i)return ''
 const w=[0,104,100,106,98,104,106,99,105,101,103][i],h=[0,58,62,56,60,57,58,61,57,63,57][i],r=i%2?1:-1
 return at(f(x),f(y),1,f(a+lean[i]),
  Q(`M${-w} ${h-6}C${-w-6} ${h*.2} ${-w+4} ${-h*.5} ${-w+10} ${-h+8}C${-w*.5} ${-h-8*r} ${w*.4} ${-h+6*r} ${w-10} ${-h+4}C${w+4} ${-h*.3} ${w-6} ${h*.4} ${w-14} ${h}C${w*.4} ${h+6*r} ${-w*.5} ${h-6*r} ${-w} ${h-6}Z`,s2,ink,14)+
  Q(`M${-w+4} ${h-24}C${-w+2} 0 ${-w+8} ${-h*.5} ${-w+14} ${-h+12}C${-w*.5} ${-h-4*r} ${w*.4} ${-h+10*r} ${w-14} ${-h+8}C${w-6} ${-h*.4} ${w-12} 0 ${w-20} ${h-34}C${w*.3} ${h-20} ${-w*.4} ${h-34} ${-w+4} ${h-24}Z`,s1)+
  Q(`M${-w+14} ${-h+12}C${-w*.5} ${-h-4*r} ${w*.4} ${-h+10*r} ${w-14} ${-h+8}L${w-26} ${-h+22}C${w*.3} ${-h+22} ${-w*.4} ${-h+10} ${-w+28} ${-h+26}Z`,s4)+
  L(`M${r*w*.62} ${-h+10}L${r*w*.5} ${-h*.3}L${r*w*.6} ${h*.1}`,s3,7)+E(-r*w*.62,h*.24,11,7,s3)+E(-r*w*.48,-h*.42,7,5,s3))})
const carved=[[1,'spiral'],[2,'ladder'],[9,'wheel'],[10,'moon']].map(([i,k])=>{const a=i*360/11;return at(f(627+Math.sin(a*Math.PI/180)*402),f(640-Math.cos(a*Math.PI/180)*402),1,f(a+lean[i]),`<g transform="rotate(${f(-a-lean[i])})">${signs[k]}</g>`)})
const leaf=(x,y,a,s=1)=>B([[x,y],[x+30*s*Math.cos(a),y+30*s*Math.sin(a)-14*s],[x+64*s*Math.cos(a),y+64*s*Math.sin(a)-14*s],[x+92*s*Math.cos(a),y+92*s*Math.sin(a)]],54*s,'#58b98a','#2c8069',ink,.8,11)
const poppy=(x,y,s,a)=>at(x,y,s,a,Q('M0 30C-60 34 -84 -14 -62 -54C-40 -72 -16 -62 0 -46C16 -62 40 -72 62 -54C84 -14 60 34 0 30Z','#f2473f',ink,14)+Q('M0 30C-34 32 -56 6 -50 -22C-30 -8 -14 -6 0 -20C14 -6 30 -8 50 -22C56 6 34 32 0 30Z','#c22436')+C(0,6,15,ink)+C(0,6,6,'#ffd36a'))
save('hare-hill','hh',defs,[
 // The ring of old stones
 C(627,640,452,ink),C(627,640,446,s3),stones,carved,
 // The tall stone on top of the hill
 O('M524 330C512 230 526 126 552 60C570 24 664 14 696 50C728 126 742 230 730 330Z',s2,ink),Q('M536 320C524 230 538 134 562 70C578 42 634 32 658 46C640 140 640 230 650 330Z',s1),Q('M562 70C578 40 664 28 690 58C668 72 600 72 556 96Z',s4),L('M712 150L690 196L706 246',s3,8),E(556,276,11,15,s3),E(700,286,9,12,s3),
 at(620,186,1.12,0,signs.fern),
 C(627,640,364,ink),C(627,640,352,u('sky')),
 `<g clip-path="${u('hole')}">`,
  C(610,474,330,u('halo')),star(382,520,20,20,'#fff',.25),star(866,436,24,24,'#fff',.25),star(446,392,13,13,'#fff',.3),star(792,344,14,14,'#fff',.3),star(930,560,13,13,'#fff',.3),
  C(610,474,166,ink),C(610,474,155,u('moon')),
  Q('M520 420C560 380 606 392 612 424C616 456 566 470 540 456C520 448 512 436 520 420Z','#e3c48a'),Q('M636 372C664 366 690 384 688 400C680 414 650 408 640 396Z','#e3c48a'),Q('M660 470C700 452 742 470 744 500C730 526 690 520 676 502Z','#e3c48a'),E(574,520,26,17,'#e3c48a'),E(640,440,10,7,'#e3c48a'),
  // The hill
  O('M230 900C330 730 470 640 640 640C800 640 930 740 1030 900V1040H230Z',u('turf'),ink,12),
  L('M330 812C420 730 520 684 640 676M400 900C460 860 520 846 590 846M690 900C760 890 820 910 880 940M560 940C600 930 640 930 690 944','#9fe0c0',9,' opacity=".55"'),
 '</g>',
 // The hare gets up and leaps out of the ring
 strokes.map(s=>`<path d="${brush(s,-1,1)}" fill="none" stroke="${ink}" stroke-width="28" stroke-linejoin="round"/>`),
 strokes.map(s=>P(brush(s,-1,1),chalk)+P(brush(s,under(s)*.12,under(s)),shade)),
 C(944,652,21,ink),C(937,645,7,'#fff'),
 // May blossom and poppies at the foot of it all
 leaf(430,1120,2.9),leaf(480,1170,2.5,.9),leaf(824,1120,.25),leaf(776,1172,.62,.9),leaf(560,1190,2.2,.8),leaf(696,1190,.95,.8),
 poppy(396,1080,.82,-16),poppy(858,1080,.82,16),
 blossom(486,1122,.72,8,'#ffffff','#ffd3de',ink),blossom(770,1122,.72,-14,'#ffffff','#ffd3de',ink),blossom(558,1160,.62,30,'#fdf3f6','#ffc3d3',ink),blossom(698,1160,.62,-30,'#fdf3f6','#ffc3d3',ink),blossom(628,1130,.84,0,'#ffffff','#ffd3de',ink),
],104)
