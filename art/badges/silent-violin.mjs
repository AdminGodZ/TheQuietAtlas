import { P,L,O,Q,C,E,line,mirror,grad,glow,u,at,save,inDish } from './kit.mjs'
const ink='#1d1026',g1='#ffe9a0',g2='#f2b544',g3='#a5601f',ivory='#fff3da',bone='#e6c296',red='#d8433a',dark='#8f1f33'
const defs=[inDish,
 grad('sea',[[0,'#f7b267'],[.24,'#7fbfa4'],[.55,'#1f8f8e'],[1,'#0b4a5e']]),
 grad('rim',[[0,g1],[.5,g2],[1,g3]]),
 grad('left',[[0,'#ffb04a'],[.55,'#f58a2e'],[1,'#e0641f']]),grad('right',[[0,'#e98330'],[.55,'#cf5a20'],[1,'#a93a1c']]),
 grad('finger',[[0,'#fffaf0'],[.62,ivory],[.8,'#f3a08a'],[.93,red]]),grad('shade',[[0,bone],[.62,'#dcae7e'],[.8,'#cf6a58'],[.93,dark]]),
 glow('sun',[[0,'#fff7cf'],[1,'#ffd36a',0]]),glow('eye',[[0,'#7a6a86'],[1,'#120b1a']])].join('')
// The body seen from above, left half.
const body='M627 426C566 424 492 446 478 520C470 566 486 588 484 616L460 634C500 658 522 700 520 744C518 784 498 808 446 832L470 852C462 872 448 884 440 916C420 1010 506 1078 627 1078Z'
// Sand lies in lines on the wood. The dots are grains that have not found their place.
const sand=(d,w=17)=>L(d,'#7c3413',w+12)+L(d,'#ffdf9c',w)+L(d,'#fffdf0',w*.42,' stroke-dasharray="2 15"')
const grains=s=>s.map(([x,y,r=6])=>C(x,y,r,'#ffe6ae')).join('')
// One finger of the great claw, from the palm at the bottom to the tip.
const outer='C120 1000 26 820 40 610C54 396 190 190 452 66',inner='C330 196 224 344 196 520'
const teeth=[[196,520],[184,600],[186,684],[204,766],[238,842],[288,912]]
const bumps=teeth.slice(1).map(([x,y],i)=>{const [a,b]=teeth[i],mx=(a+x)/2+34,my=(b+y)/2-6;return `Q${mx} ${my} ${x} ${y}`}).join('')
const finger=`M250 1120${outer}${inner}${bumps}L372 1010Z`
// A string that has rolled itself up.
const curl=(x,y,r,k)=>{let d='';for(let i=0;i<=22;i++){const t=i/22,q=r*(1-.8*t),w=t*3.3*Math.PI;d+=(i?'L':'M')+(x+k*Math.cos(w)*q).toFixed(1)+' '+(y+Math.sin(w)*q).toFixed(1)}return L(d,ink,16)+L(d,g1,7)}
save('silent-violin','silent-violin',defs,[
 // The evening sea
 C(627,640,420,ink),C(627,640,408,u('rim')),C(627,640,382,ink),C(627,640,372,u('sea')),
 `<g clip-path="url(#ID-hole)">`,C(627,330,210,u('sun')),
 mirror(()=>[L('M300 560C340 548 372 562 410 548M262 700C318 684 352 706 414 690M286 850C330 834 360 854 398 842M330 960C364 948 392 966 424 954M420 1040','#bff0dc',9,' opacity=".6"')]),'</g>',
 // The claw that holds it
 mirror(r=>[O(finger,u('finger'),ink,20),
  P(`M250 1120${outer}C250 210 122 402 112 616C104 806 190 962 318 1066Z`,r?'#f1d3a6':'#fffdf6',' opacity=".75"'),
  P(`M452 66${inner}${bumps}L372 1010L340 1046C214 930 150 780 158 606C166 420 268 214 452 66Z`,u('shade'),' opacity=".55"')]),
 // The violin
 '<g transform="translate(627 1080) scale(1.17) translate(-627 -1080)">',
 mirror(r=>[O(body,g3,ink,16),
  P('M627 446C572 446 510 464 498 524C490 566 506 594 504 622L494 634C526 664 542 704 540 746C538 790 520 816 482 836L492 850C482 876 468 890 460 920C444 1000 520 1058 627 1058Z',u(r?'right':'left')),
  L('M627 460C578 460 524 476 512 528C505 568 520 596 518 624M556 746C554 794 538 822 502 842M476 924C464 990 528 1044 627 1044','#5a1f12',6),
  // sound holes
  L('M560 684C574 666 592 684 578 702C560 724 562 772 550 808C542 834 514 824 522 806',ink,17),C(575,687,11,ink),C(530,813,11,ink)]),
 // Two figures of sand that only a violin can draw
 mirror(()=>[sand('M514 556C578 590 606 660 604 742C602 818 566 862 482 878'),sand('M488 1000C508 984 522 962 526 930')]),
 E(627,964,64,46,'none',' stroke="#7c3413" stroke-width="29"'),E(627,964,64,46,'none',' stroke="#ffdf9c" stroke-width="17"'),E(627,964,64,46,'none',' stroke="#fffdf0" stroke-width="7" stroke-dasharray="2 15" stroke-linecap="round"'),
 grains([[560,900],[694,908],[548,1022],[712,1016],[612,1034,5],[660,1032,5],[628,890,5],[560,640,5],[697,650,5],[640,800,5]]),'</g>',
 // neck, fingerboard and what is left of the strings
 O('M585 250H669L688 520H566Z','#3a2430',ink,16),P('M627 250H669L688 520H627Z','#1f1220'),
 [600,618,636,654].map((x,i)=>L(`M${x} 236C${x+(i%2?9:-9)} 300 ${x+(i%2?-10:10)} 330 ${x+(i-1.5)*7} 384`,g1,7)),
 curl(603,430,31,1),curl(650,482,29,-1),
 // peg box, pegs and scroll
 [[-1,196,-14],[1,176,12],[-1,250,10],[1,234,-10]].map(([s,y,a])=>at(627+s*78,y,1,a,L(`M${-s*30} 0H${s*8}`,ink,26)+L(`M${-s*30} 0H${s*8}`,'#6b4a56',10)+E(s*30,0,35,24,s<0?'#5a3c4a':'#38222e',line(ink,14))+E(s*26,-6,16,7,'#a98a98')+C(s*66,0,10,ivory,line(ink,9)))),
 O('M588 262C584 206 588 160 594 128H660C666 160 670 206 666 262Z',u('left'),ink,16),P('M627 128H660C666 160 670 206 666 262H627Z',u('right')),
 P('M606 246C604 204 606 176 610 158H644C648 176 650 204 648 246Z','#3a1420'),
 [612,622,632,642].map(x=>L(`M${x} 172V246`,g1,5)),
 C(627,92,62,ink),C(627,92,50,u('left')),P('M627 42A50 50 0 0 1 627 142Z',u('right')),
 L('M590 104A38 38 0 1 1 640 126A25 25 0 1 1 640 78A13 13 0 0 1 634 101',ink,9),C(629,92,7,ink),
 // The palm, red as old lacquer, with its gold
 mirror(r=>[O('M627 1096A456 456 0 0 1 258 906Q196 872 104 922C150 1090 330 1250 627 1250Z',r?dark:red,ink,20),
  P('M627 1096A456 456 0 0 1 258 906Q196 872 122 928C146 962 170 990 200 1016C300 1100 440 1150 627 1152Z',r?'#b83036':'#f0705a'),
  L('M214 1060C290 1066 306 1136 392 1136C470 1138 500 1192 627 1184',g2,11),L('M330 1168C400 1164 440 1206 510 1208C560 1210 590 1222 627 1220',g2,8),
  [[176,936],[232,962],[284,1004],[342,1046],[406,1080],[474,1106],[546,1122]].map(([x,y])=>C(x,y,10,g1,line(ink,7)))]),
 C(627,1126,28,ink),C(627,1126,19,u('rim')),C(620,1119,6,'#fffbe6'),
],104)
