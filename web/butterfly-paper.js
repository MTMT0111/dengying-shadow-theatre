import {isEn} from './lang.js';
const outline='M0 -78 Q7 -79 9 -72 Q18 -125 66 -155 C79 -168 92 -151 80 -144 Q73 -141 69 -148 Q30 -128 15 -65 Q9 -54 16 -41 C43 -95 114 -141 194 -150 Q238 -155 265 -174 Q286 -126 255 -102 Q277 -63 241 -41 Q250 -4 200 9 Q180 18 156 21 Q220 38 192 75 Q211 100 167 117 Q148 140 117 131 Q100 137 106 175 Q106 194 88 189 Q69 181 82 149 Q87 138 65 132 C38 122 21 83 12 54 Q8 118 0 118';
const holes=[
'M38 -50 Q88 -118 175 -132 Q108 -98 77 -62 Q59 -43 38 -50Z',
'M177 -87 C203 -119 239 -115 231 -86 C224 -64 189 -50 171 -55 Q154 -61 177 -87Z',
'M42 -23 Q95 -75 144 -83 Q107 -45 88 -39 Q61 -23 42 -23Z',
'M75 2 Q124 -24 209 -30 Q183 -8 128 -2 Q94 5 75 2Z',
'M40 34 Q106 14 164 53 Q96 38 70 51 Q54 48 40 34Z',
'M82 91 Q108 55 140 74 Q145 103 109 108 Q90 109 82 91Z',
'M29 45 Q57 65 66 112 Q33 92 29 45Z'
];

// The game, the souvenir and the cutting template share these same half-wing paths.
const centres=[[87,-92],[198,-85],[94,-56],[143,-13],[101,35],[113,89],[45,79]];
const cutouts=holes.map(d=>new Path2D(d));
const stencil=mask=>holes.filter((d,i)=>mask&(1<<i)).join('');
const shapes=new Map();
function wing(mask){
  if(!shapes.has(mask))shapes.set(mask,new Path2D(outline+'Z'+stencil(mask)));
  return shapes.get(mask);
}
const ornament=new Path2D('M17 -25 Q98 -158 258 -161 Q268 -131 241 -102 Q260 -63 229 -45 Q234 -12 155 6 M33 13 Q153 1 175 46 M28 73 Q53 149 98 121 Q143 136 159 105 Q203 89 164 50 M13 -56 Q22 -118 71 -153 M96 134 Q77 169 93 181 M91 18 Q149 19 184 55 M179 -116 Q119 -87 116 -66 M49 56 Q119 30 156 68 M212 -49 Q244 -68 237 -90');
const florets=new Path2D();
for(const [x,y,r] of [[141,-46,11],[204,-133,8],[233,-139,6],[50,7,9],[161,87,9],[94,166,7]]){
  for(let i=0;i<6;i++){
    const a=Math.PI*i/3;
    const xx=x+r*Math.sin(a),yy=y+r*Math.cos(a);
    florets.moveTo(xx+r*.61,yy);florets.arc(xx,yy,r*.61,0,2*Math.PI);
  }
}
for(let i=0;i<6;i++){florets.moveTo(7,-28+i*19);florets.arc(4,-28+i*19,3,0,Math.PI*2)}
for(let i=0;i<9;i++){const x=94+i*9,y=11+Math.sin(i*.54)*3;florets.moveTo(x+2,y);florets.arc(x,y,2,0,Math.PI*2)}

export function butterfly(c,x,y,scale,mask,{fold=0,tilt=0,beat=1,gold=false,edit=false,selected=-1}={}){
  c.save();c.translate(x,y);c.rotate(tilt);c.scale(scale,scale);c.lineJoin='round';
  const ink=c.createLinearGradient(-6,-166,145,189);
  if(gold){ink.addColorStop(0,'#ffda6b');ink.addColorStop(1,'#e08717')}
  else{ink.addColorStop(0,'#981910');ink.addColorStop(.41,'#c0361b');ink.addColorStop(1,'#7f1816')}
  const shape=wing(mask);
  for(const side of [1,-1]){
    if(side===-1&&fold>=1)continue;
    c.save();c.scale(beat*(side===1?1:-Math.cos(Math.PI*fold)),1);
    c.fillStyle=ink;c.fill(shape,'evenodd');
    c.strokeStyle=gold?'#743312':edit?'#7c1d11':'#ffde8f';
    c.lineWidth=edit?1.6:5;c.stroke(shape);
    c.save();c.clip(shape,'evenodd');c.strokeStyle=gold?'#8d3f15':'#f9b76b';c.lineWidth=edit?1.7:3.4;
    c.stroke(ornament);c.fillStyle=gold?'#984a18':'#ffca7f';c.fill(florets);c.restore();
    if(edit){
      for(const [i,p] of cutouts.entries()){
        const pick=selected===i;
        if((mask&(1<<i))&&!pick)continue;
        c.fillStyle=pick?'#fff1a755':'#eb905944';c.fill(p);
        c.strokeStyle=pick?'#fff5a3':'#ffe4ac';c.lineWidth=pick?5:2.7;c.setLineDash(pick?[]:[5,5]);c.stroke(p);
      }
    }
    c.restore();
  }
  c.restore();
}
export function paperChip(c,id,x,y,scale,folded,age){
  const [a,b]=centres[id];
  for(const dir of folded?[1]:[-1,1]){
    c.save();c.globalAlpha=1-age*age;
    c.translate(x+dir*(a*scale+Math.sin(age*4)*25),y+b*scale+402*age*age);
    c.rotate(dir*age*2.8);c.scale(dir*scale*Math.cos(age*6.5),scale);
    c.translate(-a,-b);c.fillStyle='#ad261d';c.fill(cutouts[id]);
    c.strokeStyle='#ffb456';c.lineWidth=1.3;c.stroke(cutouts[id]);c.restore();
  }
}
export function locateCut(x,y,fold){
  if(fold>.5&&x<0)return -1;
  x=Math.abs(x);
  let best=34,hit=-1;
  for(const [i,[a,b]] of centres.entries()){
    const d=Math.hypot(x-a,y-b);
    if(d<best){best=d;hit=i}
    if(pickCtx.isPointInPath(cutouts[i],x,y))return i;
  }
  return hit;
}
const pickCtx=typeof document!=='undefined'?document.createElement('canvas').getContext('2d'):null;

export function printButterfly(mask){
  const sheet=document.getElementById('cutSheet'),en=isEn();
  const d=outline+'Z'+stencil(mask);
  sheet.innerHTML=`<h1>${en?'Lantern Shadows · My Butterfly':'灯影录　 /　 梁祝 · 我的蝶笺'}</h1>
    <p>${en?'Fold the left half behind along the dashed line. Cut out the enclosed shapes first, then the outline. Keep the fold intact and open the paper gently.':'沿虚线把左半张纸折到背面。先剪掉翅膀里的封闭图形，再沿外轮廓剪出半只蝶，保留折边，轻轻展开。用彩纸时，把折好的纸样和彩纸折边对齐，一起剪。'}</p>
    <svg viewBox="-290 -220 580 475" width="100%"><path fill="none" stroke="#222" d="${outline} ${stencil(mask)}"/><path d="M0 -210V218" stroke="#555" stroke-dasharray="5 5"/><text x="-16" y="32" text-anchor="middle" font-size="13" writing-mode="tb">${en?'FOLD':'折 边 勿 剪'}</text></svg>
    <div><svg width="26%" viewBox="-295 -200 590 408"><g fill-rule="evenodd" fill="#792619"><path d="${d}"/><path transform="scale(-1 1)" d="${d}"/></g></svg>
    <p>${en?'Hold it up to the light. How many openings did each cut make?':'一刀剪下去，为什么透出两处光？<br>把蝶举到窗前，和屏幕上的它对一对。'}<br><small>${en?'Original design · Inspired by The Butterfly Lovers':'《灯影录》原创对称折剪练习　·　故事取意《梁祝》'}</small></p></div>`;
  document.body.classList.add('printingWings');
  window.addEventListener('afterprint',()=>document.body.classList.remove('printingWings'),{once:true});
  window.print();
}
