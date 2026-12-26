import { P,L,O,Q,C,E,line,mirror,grad,u,at,save,inDish } from './kit.mjs'
const ink='#1d2645',cr='#fff9ec',cr2='#e6d8bb',t1='#e8b06a',t2='#c98a48',t3='#a5672f',r1='#ee5444',r2='#c0322f',r3='#8c2026',g1='#ffcf5a',g2='#d99a26',w1='#35b6bf',w2='#17869c',n1='#33488a',n2='#22306a'
const defs=[inDish,grad('sky',[[0,'#8fdde4'],[1,'#e9f8ee']]),grad('cloth',[[0,'#f0604c'],[1,'#c0322f']])].join('')
// Everything is cut from card: a white edge of paper runs around each piece.
const cut=(d,c,w=15)=>`<path d="${d}" fill="${cr}" stroke="${ink}" stroke-width="${w*2+20}" stroke-linejoin="round"/><path d="${d}" fill="${c}" stroke="${cr}" stroke-width="${w*2}" stroke-linejoin="round" paint-order="stroke"/>`
const disc=(x,y,r)=>`M${x-r} ${y}A${r} ${r} 0 0 1 ${x+r} ${y}A${r} ${r} 0 0 1 ${x-r} ${y}Z`
const wave=(x,y,s=1)=>at(x,y,s,0,C(0,0,104,ink)+C(0,0,94,cr)+C(0,0,76,w1)+C(0,0,54,cr)+C(0,0,38,w2)+C(0,0,17,cr))
const boat=(x,y,s,rot,a,b,c)=>at(x,y,s,rot,cut('M0-120L88 8H-88Z',a,11)+P('M0-120L88 8H0Z',b)+cut('M-160-34L-88 8H88L160-34L96 82H-96Z',a,11)+P('M0 8H88L160-34L96 82H0Z',b)+P('M-160-34L-88 8L-96 82Z',c)+L('M0 8V82',c,6))
const pane=(x,y,w,h)=>P(`M${x} ${y+w/2}A${w/2} ${w/2} 0 0 1 ${x+w} ${y+w/2}V${y+h}H${x}Z`,g1,line(ink,9))
// A row of gabled houses for a crown.
const house=(x,w,top,c,d,gable)=>[cut(gable==='step'?`M${x} 420V${top+92}H${x+w*.2}V${top+46}H${x+w*.36}V${top}H${x+w*.64}V${top+46}H${x+w*.8}V${top+92}H${x+w}V420Z`:gable==='bell'?`M${x} 420V${top+100}C${x+w*.26} ${top+96} ${x+w*.16} ${top+22} ${x+w*.34} ${top+20}Q${x+w/2} ${top-16} ${x+w*.66} ${top+20}C${x+w*.84} ${top+22} ${x+w*.74} ${top+96} ${x+w} ${top+100}V420Z`:`M${x} 420V${top+96}L${x+w/2} ${top}L${x+w} ${top+96}V420Z`,c,10),P(`M${x+w*.72} ${top+110}H${x+w}V420H${x+w*.72}Z`,d),pane(x+w/2-19,top+66,38,58)]
save('paper-harbour','ph',defs,[
 house(292,156,150,'#7fd0b4','#5cb096','peak'),house(806,156,150,'#8fb0ea','#6b8dcc','peak'),
 house(412,152,94,'#f3a69a','#d9857c','step'),house(690,152,94,'#ffd36a','#e2ae40','bell'),
 // The tower of the gate in the middle of them.
 cut('M548 420V112H706V420Z','#f3ead6',10),P('M660 118H706V420H660Z',cr2),cut('M532 114L627 0L722 114Z',n1,10),P('M627 0L722 114H627Z',n2),C(627,170,32,cr,line(ink,9)),L('M627 152V172L640 180',ink,8),
 // Paper waves with two folded boats.
 boat(136,772,.74,-7,r1,r2,r3),boat(1118,772,.74,7,g1,g2,'#a87416'),
 mirror(()=>[wave(78,902,.84),wave(218,902,.84),wave(148,968,.88),wave(288,968,.88),wave(74,1034,.88),wave(218,1034,.92),wave(140,1098,.9)]),
 // A cover of red cloth, stitched with thread, and gold foil inside.
 C(627,640,452,ink),C(627,640,440,u('cloth')),`<circle cx="627" cy="640" r="406" fill="none" stroke="${r3}" stroke-width="16"/><circle cx="627" cy="640" r="406" fill="none" stroke="${cr}" stroke-width="12" stroke-dasharray="46 24.86" stroke-linecap="round"/>`,C(627,640,372,g1),C(627,640,360,ink),C(627,640,354,u('sky')),
 `<g clip-path="${u('hole')}">`,mirror(r=>[Array.from({length:9},(_,i)=>{const a=(i*20-90+(r?0:0))*Math.PI/180,b=a+.17,R=420,f=n=>n.toFixed(0);return P(`M627 600L${f(627-Math.cos(a)*R)} ${f(600+Math.sin(a)*R)}L${f(627-Math.cos(b)*R)} ${f(600+Math.sin(b)*R)}Z`,'#fff3c4')})]),'</g>',
 // The jumper and the scarf.
 cut('M430 1130C436 980 500 900 627 900C754 900 818 980 824 1130Z',cr),mirror(r=>[950,1002,1054,1106].map(y=>L(`M627 ${y+8}C560 ${y+8} 490 ${y} ${470-(y-950)*.24} ${y-10}`,r?n2:n1,24,' style="stroke-linecap:butt"'))),
 cut('M462 872C550 926 704 926 792 872L806 930C710 984 544 984 448 930Z',r1,9),P('M627 912C690 912 750 898 792 872L806 930C750 962 690 970 627 970Z',r2),L('M520 906L510 950M734 906L744 950',g1,12),
 // Round ears with red hatching.
 [[330,392,-1],[924,392,1]].map(([x,y,s])=>[cut(disc(x,y,142),t1),s>0?P(`M${x} ${y-142}A142 142 0 0 1 ${x} ${y+142}Z`,t2):'',C(x,y,100,s>0?r2:r1,line(ink,9)),[-54,-18,18,54].map(k=>L(`M${x+k-34} ${y+Math.sqrt(8100-k*k)*.72}L${x+k+34} ${y-Math.sqrt(8100-k*k)*.72}`,s>0?r3:r2,10))]),
 // The head is one sheet with a crease down the middle.
 `<g transform="translate(69 40) scale(.89)">`,
 cut('M627 392C520 384 424 430 392 530C366 624 400 720 470 790C530 850 580 896 627 906C674 896 724 850 784 790C854 720 888 624 862 530C830 430 734 384 627 392Z',t1),
 P('M627 392C734 384 830 430 862 530C888 624 854 720 784 790C724 850 674 896 627 906Z',t2),
 mirror(r=>[P('M627 392C612 392 598 393 586 395C604 520 600 700 584 868C600 884 614 902 627 906Z',r?cr2:cr),
  P('M392 530C366 624 400 720 470 790C530 850 560 880 584 890C540 790 440 760 392 530Z',r?t3:t2),
  L('M470 452L452 486M508 436L494 472M546 428L536 462M440 742L468 760M478 786L502 800',r?'#6e4020':t3,11),
  // The eye, drawn with a brush.
  C(494,618,74,cr),C(498,622,60,ink),C(474,596,21,cr),C(520,648,10,'#8fb0ea'),L('M430 580C454 538 520 524 562 556M428 590L402 574M438 562L416 540',ink,13),
  // Whiskers of thread.
  ...['M548 806C450 790 330 790 236 744','M544 832C450 838 340 856 250 850'].map(d=>L(d,ink,20)+L(d,cr,9)),
 ]),
 C(627,856,54,ink),C(627,856,43,r1),P('M627 813A43 43 0 0 1 627 899Z',r2),E(612,838,11,8,cr),
 '</g>',
 
 // The open book it looks out of, with a path printed on both pages.
 mirror(r=>[O('M627 1046C520 960 330 930 150 960L128 1190C320 1160 520 1180 627 1262Z',r?r2:r1,ink,20),
  P('M627 1030C520 944 340 914 176 938V966C340 942 520 972 627 1058Z',cr2,line(ink,12)),
  O('M627 1056C520 970 340 940 176 966L160 1158C330 1130 520 1152 627 1232Z',r?'#f3ead6':cr,ink,12),
  P('M250 966C236 1000 240 1030 262 1044C310 1050 352 1020 366 968C330 962 290 962 250 966Z',r?'#ffd98a':'#a9dfc8'),
  P('M468 1000C452 1050 470 1110 520 1130C560 1150 600 1176 627 1196V1056C590 1030 530 1010 468 1000Z',r?'#8fd3da':'#f6b9ad'),
  L('M250 1088C330 1072 420 1080 500 1112C540 1130 580 1156 627 1190',cr,48),L('M250 1088C330 1072 420 1080 500 1112C540 1130 580 1156 627 1190',r1,13,' stroke-dasharray="30 26"'),
  C(256,1086,34,cr,line(ink,9)),C(256,1086,17,r?n1:r1),
  // Paws over the edge of the page.
  O('M438 966C452 930 520 930 538 968C546 1010 520 1034 488 1030C456 1026 432 1004 438 966Z',r?t2:t1,ink,12),L('M470 996V1022M500 998V1024',ink,9)]),
 L('M627 1058V1230',cr2,9),
],108)
