import {pt,oval,line,curve,path,glint,willow,book,ink,gold,cream,jade,red,clamp} from './theatre-ink.js';
import {silkWings} from './story-garden.js';
import {L,isEn} from './lang.js';
import {translate,dialogueTranslation,wrapEnglish} from './english.js';

const kai='"Theatre Kai","KaiTi","STKaiti","Kaiti SC",serif';
const englishKai='"Palatino Linotype","Book Antiqua",Palatino,Georgia,serif';
const palettes={
  liangzhu:['#416a61','#d6c69b','#37483c'],
  wjiapo:['#874d3c','#d9ba85','#573b2d'],
  baishe:['#3c616a','#d2c797','#29424b']
};
const compact=()=>typeof matchMedia==='function'&&matchMedia('(max-width: 900px), (max-height: 505px)').matches;
function font(c,n){c.font=n+'px '+kai;}
function efont(c,n){c.font=n+'px '+englishKai;}
function lines(c,text,max){
  const output=[];let row='';
  for(const ch of text){
    if(ch==='\n'){output.push(row);row='';continue;}
    if(row&&c.measureText(row+ch).width>max&&!/[。，？！、；：”！]/.test(ch)){output.push(row);row='';}
    row+=ch;
  }
  if(row)output.push(row);
  return output;
}
function scroll(c,x,y,w,h,palette){
  const left=x-w/2,right=x+w/2;
  c.save();c.shadowColor='#21180f43';c.shadowBlur=11;c.shadowOffsetY=4;
  const p=new Path2D();
  p.moveTo(left+4,y+2);p.quadraticCurveTo(x-w*.11,y-1,right-6,y+1);
  p.lineTo(right-2,y+12);p.lineTo(right-3,y+h-6);
  p.quadraticCurveTo(x+w*.18,y+h+1,left+7,y+h-2);p.lineTo(left+1,y+h-12);p.closePath();
  const wash=c.createLinearGradient(left,y,right,y+h);
  wash.addColorStop(0,'#e3c89e');wash.addColorStop(.12,'#f5e4bf');wash.addColorStop(.76,'#f3e4c7');wash.addColorStop(1,'#d6bc8e');
  c.fillStyle=wash;c.fill(p);c.shadowColor='transparent';
  c.save();c.clip(p);paperGrain(c,left,y,w,h);
  cutButterfly(c,right-54,y+31,.36,-.22,'#88483766');c.restore();
  c.strokeStyle='#644c3580';c.lineWidth=1.5;c.stroke(p);
  line(c,left+22,y+10,right-22,y+10,'#b49e756e',.9);
  line(c,left+32,y+h-9,right-24,y+h-9,'#b49e756e',.9);
  const ends=[left+7,right-7];
  for(const xx of ends){
    const v=c.createLinearGradient(xx-5,0,xx+5,0);
    v.addColorStop(0,'#886943');v.addColorStop(.4,palette[1]);v.addColorStop(.72,'#ab8c61');v.addColorStop(1,'#795c39');
    c.fillStyle=v;c.fillRect(xx-4,y-1,8,h+2);
    line(c,xx-5,y+2,xx+5,y+2,palette[2],2);line(c,xx-5,y+h-2,xx+5,y+h-2,palette[2],2);
  }
  c.restore();
}
function shape(c,d,fill,stroke='#4e392f',width=2){
  const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p);}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p);}
}
let monkBack, monkArm;
function stamp(w,h,draw){
  const paper=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');
  paper.width=w;paper.height=h;const c=paper.getContext('2d');c.lineJoin='round';c.lineCap='round';draw(c);return paper;
}
function rosette(c,x,y,r,n=6){
  c.save();c.translate(x,y);
  for(let j=0;j<n;j++){c.rotate(Math.PI*2/n);oval(c,r*.57,0,r*.28,r*.11,'#e9c783');}oval(c,0,0,r*.12,r*.12,'#f3ce88');c.restore();
}
function pivot(c,x,y,r){
  oval(c,x,y,r+1,r+1,'#56392d','#392a25',.8);
  oval(c,x,y,r,r,'#bb8b47','#edc782',.8);
  oval(c,x-.7,y-.9,1.25,1.25,'#ead09c');oval(c,x+.55,y+.5,.8,.8,'#59422e');
}
function lotusCut(c,x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);
  // The centre and outer petals are separately punched openings in the hide.
  shape(c,'M0 4 Q-4 0 0 -8 Q4 -1 0 4Z M-2 5 Q-8 5 -11 -3 Q-4 -3 -2 5Z M2 5 Q8 5 11 -3 Q4 -3 2 5Z','#000',null);
  shape(c,'M-6 9 Q-11 10 -15 5 Q-10 4 -6 9Z M6 9 Q11 10 15 5 Q10 4 6 9Z','#000',null);
  c.restore();
}
function leatherGrain(c,w,h){
  c.save();c.globalCompositeOperation='source-atop';
  let seed=87321;
  function frac(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  for(let i=0;i<w*h*.13;i++){
    c.fillStyle=i%3?'rgba(49,27,22,.14)':'rgba(248,215,149,.27)';
    c.fillRect(frac()*w,frac()*h,.4+frac()*.93,.35+frac()*.91);
  }
  c.restore();
}
function monkCut(){
  // The robe, beads, crozier, face and moving offering arm are separate cuts.
  monkBack=stamp(210,335,c=>{
    shape(c,'M72 303 Q93 295 112 299 L119 313 108 317 67 317 Q58 313 72 303Z','#373c37');
    shape(c,'M123 303 Q147 296 157 306 Q171 317 149 318 L115 316Z','#314342');
    const robe='M94 91 Q114 88 130 97 L152 123 Q153 168 160 206 L180 292 Q165 304 143 309 Q108 311 85 304 L59 305 43 290 66 227 67 167 63 129Z';
    shape(c,robe,'#a46636');
    c.save();c.clip(new Path2D(robe));
    shape(c,'M96 96 L114 93 85 172 65 254 59 303 40 290 59 190Z','#d89956');
    shape(c,'M134 94 Q128 186 80 287 Q122 306 172 281 L181 307 56 321 54 289 100 170Z','#83503c');
    for(let i=0;i<6;i++){
      curve(c,[78+i*12,105],[116+i*5,162],[61+i*17,272],[55+i*24,312],i%2?'#d5a659':'#684a36',i%2?2.1:1.3);
    }
    for(let i=0;i<5;i++){
      curve(c,[49,153+i*31],[86,182+i*27],[130,161+i*32],[163,171+i*32],'#d7a25e',2.2);
      for(let j=0;j<3;j++)rosette(c,76+j*27+(i%2)*3,181+i*23,4.7,4);
    }
    shape(c,'M41 281 Q106 309 174 275 L177 285 Q111 318 39 292Z','#c9a16b',null);
    const dye=c.createLinearGradient(50,0,172,0);
    dye.addColorStop(0,'#53332571');dye.addColorStop(.19,'#cba76c0a');
    dye.addColorStop(.49,'#efbd6a32');dye.addColorStop(.74,'#5c312342');dye.addColorStop(1,'#4a302b51');
    c.fillStyle=dye;c.fillRect(36,91,147,223);
    // A separately edged binding lies diagonally across the patchwork robe.
    shape(c,'M132 93 Q120 150 95 194 Q78 229 58 267 L53 285 66 291 Q99 224 123 181 Q148 131 150 108Z','#704032','#4b352b',2);
    curve(c,[143,102],[134,162],[88,217],[63,283],'#e6b272',1.65);
    curve(c,[135,97],[122,166],[83,218],[56,280],'#bb915c',1.25);
    for(let i=0;i<15;i++){
      const u=i/14,xx=140-82*u+5*Math.sin(u*Math.PI),yy=111+165*u;
      shape(c,'M'+xx+' '+yy+'q-5 1 -6 5 q4 1 6 -5Z','#edc283',null);
    }
    shape(c,robe,null,'#45372d',4.6);
    c.save();c.globalCompositeOperation='destination-out';
    for(const [x,y,s] of [[87,157,.54],[110,181,.54],[86,215,.68],[113,235,.74],[139,227,.73],[89,263,.66],[123,272,.79],[152,262,.61]]){
      lotusCut(c,x,y,s);
    }
    for(let j=0;j<27;j++){
      const u=j/26,xx=47+129*u,yy=289+14*Math.sin(u*Math.PI)-8*u;
      oval(c,xx,yy,1.45,1.9,'#000');
    }
    c.restore();
    c.restore();
    shape(c,'M94 99 L77 90 82 74 110 69 115 96','#bd9865');
    const face='M115 71 Q129 48 112 32 Q98 20 83 24 Q64 28 60 46 L58 58 49 68 47 72 57 75 54 81 60 84 Q63 96 77 97 L91 89 98 78Z';
    const skin=c.createLinearGradient(53,58,119,63);
    skin.addColorStop(0,'#ecc48a');skin.addColorStop(.44,'#d1a16b');skin.addColorStop(.80,'#b9865a');skin.addColorStop(1,'#877054');
    shape(c,face,skin,'#583c2c',2.4);
    shape(c,'M63 47 Q70 41 80 43 Q72 45 65 50Z','#5c422e',null);
    shape(c,'M59 53 Q67 47 76 49 Q67 55 60 55Z','#392f29',null);
    shape(c,'M57 78 Q62 76 68 78 L58 81Z','#915545',null);
    shape(c,'M60 83 Q67 85 73 82 Q82 79 86 77 Q78 86 75 98 L67 113 67 106 61 112 64 101 58 104 Q62 94 60 83Z','#b5a180','#594e42',1.2);
    for(let j=0;j<4;j++)curve(c,[62+j*3,87],[66+j*2,92],[63+j*3,98],[62+j*2,105-j*.4],'#e2caa3',.85);
    curve(c,[62,60],[66,59],[75,59],[79,55],'#806344',1.0);
    curve(c,[82,67],[76,68],[72,70],[68,74],'#9d7550',.96);
    curve(c,[76,44],[80,40],[87,42],[91,45],'#8c6745',.86);
    shape(c,'M57 51 Q65 43 81 44 Q72 42 69 43 Q63 43 57 51Z','#eee0b8','#7c664d',.65);
    oval(c,98,63,4.5,8,'#c89563','#876645',1.3);
    curve(c,[100,60],[95,56],[94,65],[98,67],'#876344',1);
    for(const [x,y] of [[76,32],[83,30],[90,31],[82,36],[88,36],[94,35]])oval(c,x,y,1.25,1.25,'#a07b55');
    for(let j=0;j<13;j++){const u=j/12;oval(c,78+45*u,100+30*Math.sin(Math.PI*u),3.5,4.1,'#44372d','#ba8f56',1);}
    // The staff runs down to the same ground as the robe.
    line(c,154,315,159,46,'#534331',4.1);line(c,155,314,160,47,'#cfaa61',1.1);
    shape(c,'M160 67 Q141 57 147 41 Q150 35 155 39 Q146 47 154 54 Q144 31 160 20 Q177 33 167 53 Q176 44 170 38 Q186 46 174 59 L162 67Z',null,'#bfa061',3);
    for(let j=0;j<3;j++){oval(c,144+j*12,61+(j%2)*4,4.1,7,null,'#d2ac60',2.2);}
    rosette(c,159,38,7,5);oval(c,159,68,4,4,'#cf9b53');
    shape(c,'M125 111 Q142 115 156 150 Q163 157 162 172 Q155 181 141 179 L116 147Z','#926448');
    shape(c,'M134 173 Q137 167 141 158 L146 150 153 148 156 152 163 150 162 154 157 157 162 156 160 160 154 161 148 172 145 177Z','#d8ad78','#6b4c37',1.1);
    pivot(c,128,122,3.4);pivot(c,146,161,2.6);
    leatherGrain(c,210,335);
  });
  monkArm=stamp(126,82,c=>{
    shape(c,'M107 8 Q75 17 57 28 L29 28 28 48 Q49 55 80 50 L115 35Z','#a7633f');
    shape(c,'M50 27 Q43 39 45 50 L28 48 28 28Z','#bfa365');
    shape(c,'M28 31 L19 29 13 27 8 26 9 30 2 28 2 32 10 37 24 43 31 41Z','#d7b382','#795c43',1.4);
    curve(c,[49,29],[71,28],[89,17],[107,12],'#edbe77',1.65);
    curve(c,[46,48],[72,51],[94,34],[109,32],'#633e30',1.8);
    c.save();c.globalCompositeOperation='destination-out';
    for(let i=0;i<3;i++)lotusCut(c,58+i*15,39-i*5,.42);
    for(let i=0;i<4;i++)oval(c,32+i*2,31+i*3,1,1,'#000');
    c.restore();
    pivot(c,28,38,2.4);pivot(c,67,39,2.2);pivot(c,109,23,5.2);
    leatherGrain(c,126,82);
  });
}
export function monk(c,x,feet,h,t,pressure){
  if(!monkBack)monkCut();const s=h/317;
  c.save();c.translate(x,feet);c.scale(s,s);c.globalAlpha*=.96;
  const angle=-.12-pressure*.23+.018*Math.sin(t*1.4);
  const wristX=-81*Math.cos(angle)-15*Math.sin(angle),wristY=-203-81*Math.sin(angle)+15*Math.cos(angle);
  // Chest/rear rod and front-wrist rod remain behind their own pierced pieces.
  for(const [ax,ay,ex] of [[-7,-221,26],[52,-156,98],[wristX,wristY,wristX-44]]){
    line(c,ax,ay,ex,281,'#4b403a67',1.35);line(c,ax+.6,ay,ex+.6,281,'#c1aa6f74',.7);
  }
  c.drawImage(monkBack,-101,-317);
  c.save();c.translate(0,-203);c.rotate(angle);c.drawImage(monkArm,-109,-23);
  const bowlX=-101,bowlY=3;
  shape(c,'M-124 -10 Q-103 -16 -80 -10 Q-83 5 -92 9 L-110 9 Q-121 3 -124 -10Z','#ab8450','#4c3b2b',2);
  oval(c,bowlX,bowlY-14,22,4.5,'#5b473a','#d0ac65',2);
  for(let i=0;i<4;i++)rosette(c,-116+i*10,-4,2.4,4);
  c.restore();c.restore();
}
// The loop at the top of the carrying braid is the grip, 89 above
// the ground. Use the same basket for picking up, walking and offering.
function gatheringBasket(c,x,y){
  c.save();c.translate(x,y);
  const brown='#542819',amber='#d99943';
  for(const d of [-1,1]){
    const left=[d*31,-21],middle=[d*24,-54],knot=[d*3,-87];
    curve(c,left,middle,[d*6,-63],knot,brown,4.4);
    curve(c,left,middle,[d*6,-63],knot,amber,1.8);
  }
  oval(c,0,-87,4.8,5.3,'#a03322',brown,1.3);
  line(c,-5,-86,4,-87,cream,1.2);
  oval(c,0,-23,36,8,'#553621',brown,2);
  for(let i=-3;i<=3;i++){
    c.save();c.translate(i*7,-22);
    c.rotate(i*.24+(i%2)*.28);c.scale(.7,1-Math.abs(i)*.08);
    shape(c,'M0 1 Q-16 -6 -7 -13 Q-17 -19 -5 -20 Q-7 -29 0 -33 Q8 -26 6 -19 Q20 -15 8 -10 Q14 -4 0 1Z',
      i%2?'#597557':'#295849',brown,1.4);
    line(c,0,0,0,-27,'#cec876',1.4);
    for(let j=1;j<=3;j++)line(c,0,-j*6,(j%2?1:-1)*6,-j*6-5,'#cec876',1.1);
    c.restore();
  }
  const bowl=new Path2D('M-35 -22 Q0 -16 35 -22 Q31 1 19 1 Q0 4 -19 1 Q-31 0 -35 -22Z');
  c.fillStyle='#ad5e2e';c.fill(bowl);c.save();c.clip(bowl);
  for(let j=-8;j<=8;j++){
    line(c,j*7,-23,j*7+15,4,'#edb959',2.8);
    line(c,j*7,-23,j*7-15,4,'#5e351e',2.3);
  }
  c.restore();c.strokeStyle=brown;c.lineWidth=2;c.stroke(bowl);
  curve(c,[-36,-23],[-27,-19],[26,-19],[36,-23],brown,5.4);
  curve(c,[-36,-23],[-27,-19],[26,-19],[36,-23],'#efb764',2.2);
  line(c,-19,0,19,0,brown,3);
  oval(c,0,-16,6,6,'#942c1d',brown,1.4);rosette(c,0,-16,6,5);
  c.restore();
}

export function prop(c,type,x,y,t){
  switch(type){
  case 'book':
    path(c,[[x-62,y-72],[x+62,y-72],[x+69,y-64],[x-60,y-59]],'#865438',ink,2);
    for(const d of [-1,1])line(c,x+d*48,y-60,x+d*52,y-1,'#694a36',6);
    book(c,x,y-77,.91);break;
  case 'willow':willow(c,x,y,1,1.2);break;
  case 'basket':
    gatheringBasket(c,x,y);break;
  case 'sleeve':
    shape(c,'M'+(x-35)+' '+(y-19)+'q18 -12 32 -9l36 8 -9 18 -25 -5 -37 3z','#657d7f',ink,2);
    line(c,x+3,y-4,x+10,y-10,cream,2);line(c,x+15,y-9,x+20,y-13,cream,2);
    curve(c,[x+18,y-12],[x+29,y-24],[x+24,y-8],[x+38,y-15],cream,1.4);break;
  case 'hearth':
    oval(c,x-17,y-4,24,8,'#725441',ink,2);oval(c,x-17,y-8,23,6,'#c8b487',ink,1.6);
    oval(c,x+24,y+1,21,7,'#735846',ink,2);oval(c,x+24,y-3,20,5,'#d2bf90',ink,1.4);break;
  case 'blossom':
    for(let i=0;i<5;i++)oval(c,x+Math.cos(i*1.26)*8,y-9+Math.sin(i*1.26)*8,7,7,'#e5a1a8',ink,1);
    line(c,x,y-4,x+3,y+7,jade,2);oval(c,x,y-9,4,4,gold);break;
  case 'stela':
    path(c,[[x-25,y],[x+27,y],[x+20,y-8],[x+8,y-9],[x+8,y-39],[x+15,y-43],[x+14,y-47],[x-13,y-47],[x-14,y-43],[x-7,y-39],[x-7,y-9],[x-19,y-8]],'#676f67','#444f48',2);
    path(c,[[x-14,y-49],[x-11,y-63],[x,y-70],[x+12,y-63],[x+15,y-49]],'#b7b399','#50594b',2);
    oval(c,x,y-56,4,6,'#eab575');break;
  }
}
export function pairedWings(c,x,y,t,spread){
  const q=1+spread*.3;
  silkWings(c,x-42+Math.sin(t*1.2)*24*q,y+Math.cos(t*1.9)*14*q,1.18,-.45,0,.4+.6*Math.abs(Math.cos(t*10)));
  silkWings(c,x+33+Math.cos(t*1.2)*26*q,y-24+Math.sin(t*2)*15*q,1.10,.35,1,.45+.55*Math.abs(Math.cos(t*9+1)));
}
export function goldenVeil(c,x,y,t,open,side){
  const strength=1-open,top=y-247;
  c.save();
  for(let j=0;j<3;j++){
    const width=17+j*12, yy=top+j*7,fall=(strength*.86+.14)*(178+j*14);
    const pen=j===1?'#b3894e':'#f1d595';
    curve(c,[x+side*(16+j*5),yy],[x+side*(width+86),yy+39],[x+side*(width+53),yy+65],[x+side*2,y-36-fall*.04],pen,1.5+strength*1.1);
    c.globalAlpha=.29+.61*strength;
    curve(c,[x+side*(width+12),yy+15],[x-side*(width+48),yy+49],[x+side*(width+16),yy+120],[x+side*(width+11),yy+fall],pen,1.45);
  }
  c.globalAlpha=.35+.42*strength;
  for(let j=0;j<3;j++)oval(c,x,y+1,19+j*14+open*20,3+j*1.8,null,'#e1bb73',1.2);
  c.restore();
}
function stageCard(c,palette,x,y,w,h){
  scroll(c,x+w/2,y,w,h,palette);
}
function hit(id,x,y,w,h,label,index){
  return {id,x,y,w,h,label,index};
}
function letter(c,ch,x,y,age,size){
  if(!ch)return;
  c.fillStyle='#3b3229';c.fillText(ch,x,y);
  if(age>=0&&age<1){c.save();c.globalAlpha=.24*(1-age);c.fillStyle='#926e44';c.fillText(ch,x+.5*(1-age),y-1.4*(1-age));c.restore();}
}
function verseColumns(text,perLine){
  const out=[];let row=[];
  for(const ch of text){
    if(ch==='\n'||row.length>=perLine){if(row.length)out.push(row);row=[];if(ch==='\n')continue;}
    row.push(ch);
    if(/[。！？；，]/.test(ch)){out.push(row);row=[];}
  }
  if(row.length)out.push(row);return out;
}
function chooseSide(faces,x,y,w,h){
  const margin=55,places=[margin,1600-w-margin];
  const cost=left=>faces.reduce((sum,p)=>{
    const dx=Math.max(left-p.x,0,p.x-(left+w)),dy=Math.max(y-p.y,0,p.y-y-h);
    return sum+Math.max(0,178-Math.hypot(dx,dy))**2;
  },0)+(left===margin?Math.max(0,800-x):Math.max(0,x-800))*.12;
  return cost(places[0])<=cost(places[1])?places[0]:places[1];
}
// Keep the middle of a landscape phone clear for faces and hand gestures.
// The spoken line lives above the actors, the thumb targets below their feet.
const wideTouch=matchMedia('(orientation: landscape) and (pointer: coarse)');
function phoneDialogue(c,card,config){
  const en=isEn(),type=en?efont:font,buttons=[];
  const options=card.options?.length>1&&!config.history ? card.options : [];
  const speaker=L(card.who);
  const text=[card.quote&&L(card.quote),en?dialogueTranslation(card.text)||card.text:card.text]
    .filter(Boolean).join(' ');
  c.save();
  c.textAlign='left';c.textBaseline='middle';
  type(c,en?34:37);
  const nameW=c.measureText(speaker).width+50;
  const leading=en?44:53,max=1240-nameW;
  type(c,en?36:44);
  const rows=(en?wrapEnglish:lines)(c,text,max);
  const width=Math.min(max,Math.max(...rows.map(row=>c.measureText(row).width)));
  const w=nameW+width+88,x=Math.min(800-w/2,1380-w),h=rows.length*leading+44,y=26;
  const wash=c.createLinearGradient(x,0,x+w,0);
  wash.addColorStop(0,'#f7e3bb00');wash.addColorStop(.035,'#f5e4c7f2');
  wash.addColorStop(.965,'#fff2d9f2');wash.addColorStop(1,'#f7e3bb00');
  c.fillStyle=wash;c.fillRect(x,y,w,h);
  c.fillStyle='#253d35';
  rows.forEach((row,i)=>c.fillText(row,x+44+nameW,y+22+leading*(i+.5),width));
  type(c,en?34:37);
  c.fillStyle='#80382c';c.fillText(speaker,x+44,y+h/2);
  line(c,x+nameW+19,y+h/2-20,x+nameW+19,y+h/2+20,'#9d6b45',2);

  const size=126,top=742,cy=top+size/2;
  let left=50;
  function control(id,forward=false){
    const bx=forward?1550-size:left,cx=bx+size/2;
    buttons.push(hit(id,bx,top,size,size,id));
    oval(c,cx,cy,49,49,forward?'#882f21f0':'#132f2ded');
    if(id==='leave'){
      c.textAlign='center';c.fillStyle=cream;type(c,en?32:34);
      c.fillText(en?'Exit':'暂离',cx,cy,84);
    }else{
      const d=forward?1:-1;
      line(c,cx-d*19,cy,cx+d*19,cy,cream,4);
      path(c,[[cx,cy-16],[cx+d*20,cy],[cx,cy+16]],null,cream,4,false);
    }
    left+=size;
  }
  if(config.previous)control('previous');
  if(config.detachable!==false&&!config.history)control('leave');
  if(!options.length)control(config.history?'resume':'next',true);
  else{
    const gap=22,bw=(1550-left-gap*options.length)/options.length;
    type(c,en?34:41);c.textAlign='center';
    options.forEach((option,i)=>{
      const bx=left+gap+i*(bw+gap),cx=bx+bw/2,label=L(option);
      buttons.push(hit('option',bx,top,bw,size,label,i));
      const picked=i===(config.selected??0);
      path(c,[[bx,cy],[bx+16,cy-51],[bx+bw-16,cy-51],[bx+bw,cy],
        [bx+bw-16,cy+51],[bx+16,cy+51]],picked?'#1b4942f5':'#fff0cfee',null);
      c.fillStyle=picked?'#fff2d4':'#29473d';
      const words=en?wrapEnglish(c,label,bw-46):[label];
      words.forEach((row,k)=>c.fillText(row,cx,cy+(k-(words.length-1)/2)*39,bw-42));
    });
  }
  c.restore();
  return {bounds:{x,y,w,h},buttons};
}
export function drawDialogue(c,id,card,config={}){
  if(wideTouch.matches)return phoneDialogue(c,card,config);
  if(isEn()) return drawDialogueEn(c,id,card,config);
  const pal=palettes[id]||palettes.liangzhu;
  const phone=compact(),choice=card.options||[],isVertical=!!(card.vertical||card.quote);
  const fontSize=phone?49:30,small=phone?35:21;
  const top=phone?50:95,margin=phone?34:30;
  let verticalText=card.quote||(card.vertical?card.text:''),prose=card.quote?card.text:(!card.vertical?card.text:'');
  const letters=[...verticalText],words=[...prose],total=letters.length+words.length;
  const shown=clamp(config.shown??total,0,total),ready=shown>=total;
  const unit=phone?45:32,cols=verseColumns(verticalText,phone?7:7),sideWidth=cols.length?(cols.length*(unit+5)+18):0;
  const width=isVertical&&!prose&&choice.length<=1?Math.max(phone?525:345,sideWidth+margin*2):
    phone?890:isVertical?570:choice.length>1?640:clamp(words.length*31+margin*2,364,640);
  const effective=choice.length>1?choice:[];
  const lead=fontSize+5;let rows=[];
  c.save();font(c,fontSize);
  const proseWidth=width-2*margin-sideWidth;
  rows=lines(c,prose,proseWidth);
  const textH=Math.max(rows.length*lead,cols.length?Math.max(...cols.map(col=>col.length))*unit:0);
  const itemH=phone?104:46;
  const buttonH=effective.length&&!config.history?effective.length*itemH+11:0;
  const height=Math.max(phone?125:108,margin+19+Math.max(sideWidth?textH:0,rows.length*lead+(sideWidth?buttonH:0))+(sideWidth?0:buttonH)+(phone?123:49));
  // At narrow widths the host's pause plaque occupies the upper-right corner.
  // The upper-left paper stays entirely inside the painted, letterboxed stage.
  const x=phone?36:chooseSide(config.faces||[],config.speakerX??800,top,width,height);
  stageCard(c,pal,x,top,width,height);
  c.textAlign='left';c.textBaseline='middle';font(c,small);c.fillStyle=pal[0];
  c.fillText(card.who,x+margin,top+(phone?33:25));
  const labelW=c.measureText(card.who).width;
  if(card.source){font(c,phone?28:18);c.fillStyle='#75654e';c.fillText(card.source,x+margin+labelW+13,top+(phone?34:25),width-margin*2-labelW-12);}
  const inkY=top+(phone?78:59);
  font(c,fontSize);let drawn=0;
  for(let j=0;j<cols.length;j++){
    c.textAlign='center';
    for(let i=0;i<cols[j].length;i++){
      const ch=cols[j][i];if(drawn<shown)letter(c,ch,x+width-margin-unit*.4-j*(unit+5),inkY+i*unit,shown-drawn-1,fontSize);
      drawn++;
    }
  }
  c.textAlign='left';
  for(let i=0;i<rows.length;i++){
    const row=rows[i];const visible=[...row].slice(0,Math.max(0,Math.floor(shown-drawn))).join('');
    c.fillStyle='#39342c';c.fillText(visible,x+margin,inkY+i*lead,proseWidth);drawn+=[...row].length;
  }
  const actions=[];
  if(ready&&!config.history&&effective.length){
    const yy=inkY+rows.length*lead+(rows.length?6:-10);
    for(let i=0;i<effective.length;i++){
      const r=hit('option',x+margin-5,yy+i*itemH-9,proseWidth+2,itemH,effective[i],i);
      const on=i===(config.selected||0),hot=i===config.hover;
      c.fillStyle=on?pal[0]:hot?'#7b6a5024':'#7b6a500a';c.fillRect(r.x,r.y,r.w,r.h-2);
      c.fillStyle=on?'#fff0d0':pal[2];font(c,phone?39:27);c.fillText(effective[i],r.x+18,r.y+r.h/2,r.w-27);
      if(on){c.fillStyle='#d4b16d';c.fillRect(r.x+4,r.y+4,3,r.h-10);}
      else line(c,r.x+5,r.y+r.h-2,r.x+r.w-5,r.y+r.h-2,'#9d896650',.8);
      actions.push(r);
    }
  }
  const footY=top+height-(phone?55:27),footH=phone?104:44;
  let fx=x+margin-5;
  function control(id,label,atRight=false){
    // Leave keeps its verb. The common page-turn gestures use ink arrows.
    font(c,small);const w=Math.max(phone?94:54,c.measureText(label).width+22);
    const bx=atRight?x+width-margin-w+6:fx;
    c.fillStyle=id==='next'||id==='resume'?pal[0]:'#736957';
    if(id==='previous'||id==='next'){
      const forward=id==='next',dx=forward?1:-1;
      c.save();c.translate(bx+w/2,footY);c.scale(dx*(phone?1.48:1),phone?1.48:1);
      line(c,-12,0,9,0,c.fillStyle,1.8);
      for(let i=0;i<(forward&&!ready?2:1);i++){
        const x=11+i*8;
        path(c,[[x-9,-7],[x+1,0],[x-9,7],[x-4,0]],c.fillStyle,null);
      }
      c.restore();
    }else c.fillText(label,bx+10,footY);
    actions.push(hit(id,bx,footY-footH/2,w,footH,label));
    if(!atRight)fx+=w+(phone?14:7);
  }
  if(config.previous)control('previous','上句');
  if(config.detachable!==false&&!config.history)control('leave','暂离');
  if(config.history)control('resume','回到当前',true);
  else if(!ready||!effective.length)control('next',!ready?'写全':'继续',true);
  c.restore();
  return {bounds:{x,y:top,w:width,h:height},buttons:actions};
}
function drawDialogueEn(c,id,card,config={}){
  const pal=palettes[id]||palettes.liangzhu;
  const phone=compact(),choice=card.options?.length>1&&!config.history?card.options.map(L):[];
  const width=phone?940:760,margin=34,top=phone?125:95;
  const who=L(card.who||''),source=L(card.source||'');
  const englishSpeech=dialogueTranslation(card.text)||translate(card.text);
  const speech=englishSpeech||card.text;
  const bodyFont=phone?35:22,lead=bodyFont*1.35,small=phone?28:18;
  efont(c,bodyFont);
  const rows=englishSpeech?wrapEnglish(c,speech,width-2*margin):lines(c,speech,width-2*margin);
  const optionH=phone?104:48,optionFont=phone?32:22;
  let height=margin+small+18+rows.length*lead;
  if(choice.length)height+=14+choice.length*optionH;
  height+=phone?120:55;
  height=Math.max(phone?170:150,height);
  const x=chooseSide(config.faces||[],config.speakerX??800,top,width,height);
  stageCard(c,pal,x,top,width,height);
  c.textAlign='left';c.textBaseline='middle';
  efont(c,small);c.fillStyle=pal[0];
  c.fillText(who,x+margin,top+(phone?33:25));
  const whoW=c.measureText(who).width;
  if(source){efont(c,phone?22:14);c.fillStyle='#75654e';
    c.fillText(source,x+margin+whoW+13,top+(phone?34:25),width-margin*2-whoW-24);}
  const inkY=top+(phone?76:54);
  efont(c,bodyFont);c.fillStyle='#39342c';
  rows.forEach((row,i)=>c.fillText(row,x+margin,inkY+i*lead,width-2*margin));
  const actions=[];
  if(choice.length){
    const yy=inkY+rows.length*lead+10;
    for(let i=0;i<choice.length;i++){
      const r=hit('option',x+margin-5,yy+i*optionH-9,width-2*margin+10,optionH,choice[i],i);
      const on=i===(config.selected||0),hot=i===config.hover;
      c.fillStyle=on?pal[0]:hot?'#7b6a5024':'#7b6a500a';c.fillRect(r.x,r.y,r.w,r.h-2);
      c.fillStyle=on?'#fff0d0':pal[2];efont(c,optionFont);
      c.fillText(choice[i],r.x+16,r.y+r.h/2,r.w-24);
      if(on){c.fillStyle='#d4b16d';c.fillRect(r.x+4,r.y+4,3,r.h-10);}
      else line(c,r.x+5,r.y+r.h-2,r.x+r.w-5,r.y+r.h-2,'#9d896650',.8);
      actions.push(r);
    }
  }
  const footY=top+height-(phone?55:27),footH=phone?104:44;
  let fx=x+margin-5;
  function control(id,label,atRight=false){
    efont(c,small);const w=c.measureText(label).width+22;
    const bx=atRight?x+width-margin-w+6:fx;
    c.fillStyle=id==='next'||id==='resume'?pal[0]:'#736957';c.fillText(label,bx+10,footY);
    actions.push(hit(id,bx,footY-footH/2,w,footH,label));
    if(!atRight)fx+=w+(phone?14:7);
  }
  if(config.previous)control('previous','Previous');
  if(config.detachable!==false&&!config.history)control('leave','Step Away');
  if(config.history)control('resume','Return',true);
  else if(!choice.length)control('next','Continue',true);
  c.restore();
  return {bounds:{x,y:top,w:width,h:height},buttons:actions};
}
export function drawTask(c,id,goal){
  if(!goal || (typeof matchMedia==='function' && matchMedia('(orientation: portrait) and (pointer: coarse)').matches))return;
  const pal=palettes[id]||palettes.liangzhu;
  const en=isEn(),text=L(goal),size0=compact()?43:en?20:22;
  c.save();let size=size0;
  if(en)efont(c,size);else font(c,size);
  let width=c.measureText(text).width+54;
  if(width>1390){size*=1390/width;if(en)efont(c,size);else font(c,size);width=c.measureText(text).width+54;}
  const fontY=compact()?58:44;
  const x=48,y=fontY;
  c.fillStyle='#f0dfbde8';c.beginPath();c.moveTo(x,y-23);c.lineTo(x+width,y-23);c.lineTo(x+width-11,y+22);c.lineTo(x,y+22);c.closePath();c.fill();
  c.fillStyle=pal[0];c.fillRect(x,y-23,3,45);c.textAlign='left';c.textBaseline='middle';c.fillText(text,x+18,y,width-30);
  c.restore();
}

/* The given line is mounted as a silk scroll. The answer slips share their
   drawing coordinates with both pointer and keyboard feedback. */
let fibres;
function paperGrain(c,x,y,w,h){
  if(!fibres){
    const tile=stamp(112,112,ctx=>{
      let seed=4121;
      const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      for(let i=0;i<650;i++){
        const px=noise()*112,py=noise()*112;
        ctx.fillStyle=i%3?'#59381917':'#fff9da88';
        ctx.fillRect(px,py,.6+noise()*3,.5+noise()*.65);
      }
    });
    fibres=c.createPattern(tile,'repeat');
  }
  c.fillStyle=fibres;c.fillRect(x,y,w,h);
}
// Symmetrical cut-paper wings. The teardrops and scallops let the mount show through.
let wing;
function cutButterfly(c,x,y,scale,angle,color){
  wing??=new Path2D('M0 3 Q7 -26 41 -28 Q41 -15 35 -8 L41 -7 Q34 3 21 7 Q29 14 20 22 L14 20 L9 25 Q4 19 0 8 Z M6 -1 Q15 -14 31 -18 Q22 -6 6 -1 Z M11 1 Q22 -5 30 -5 Q21 2 11 3 Z M6 8 Q12 11 16 17 Q9 16 6 8 Z');
  c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);c.fillStyle=color;
  c.fill(wing,'evenodd');c.scale(-1,1);c.fill(wing,'evenodd');
  line(c,0,-6,0,12,color,2.5);
  curve(c,[0,-3],[-1,-11],[-7,-12],[-7,-17],color,1.1);
  curve(c,[0,-3],[1,-11],[7,-12],[7,-17],color,1.1);c.restore();
}
let blossomPrint;
function floweringBranch(c,x,y){
  // Carved veins expose the paper through the ink, like a two-colour woodblock.
  blossomPrint??=stamp(151,220,b=>{
    const ink='#647969';
    curve(b,[4,215],[47,172],[22,118],[85,51],ink,2);
    curve(b,[22,186],[51,158],[81,166],[119,130],ink,1.7);
    curve(b,[43,118],[37,96],[21,81],[29,58],ink,1.4);
    const leafShape=new Path2D('M0 0 Q4 -12 24 -14 Q23 -2 0 0 Z M3 -2 L19 -11 L8 -3 Z');
    for(const [lx,ly,a] of [[15,198,-.5],[29,164,2.95],[35,145,-.2],[45,115,3.6],[55,92,-.12],[71,69,2.9],[75,156,-.26],[95,147,-1.15],[30,86,2.9]]){
      b.save();b.translate(lx,ly);b.rotate(a);b.fillStyle=ink;b.fill(leafShape,'evenodd');b.restore();
    }
    for(const [fx,fy,r] of [[87,49,9],[112,133,7],[29,57,5],[73,65,5]]){
      b.save();b.translate(fx,fy);b.fillStyle='#aa6552';
      for(let i=0;i<5;i++){b.rotate(2*Math.PI/5);b.beginPath();b.ellipse(0,-r*.65,r*.46,r*.7,0,0,2*Math.PI);b.fill();}
      oval(b,0,0,r*.23,r*.23,'#dbb775');b.restore();
    }
  });
  c.save();c.globalAlpha=.62;c.drawImage(blossomPrint,x,y);c.restore();
}
function seal(c,ch,x,y,side){
  c.save();c.fillStyle='#963d30';c.fillRect(x,y,side,side);
  c.strokeStyle='#edcca0';c.lineWidth=1;c.strokeRect(x+3,y+3,side-6,side-6);
  c.textAlign='center';c.textBaseline='middle';font(c,side*.68);c.fillStyle='#fae7c5';c.fillText(ch,x+side/2,y+side*.52);c.restore();
}
function verseVeil(c){
  const g=c.createLinearGradient(0,0,0,900);
  g.addColorStop(0,'#182f2bd6');g.addColorStop(.38,'#202e29b8');g.addColorStop(1,'#14282278');
  c.fillStyle=g;c.fillRect(0,0,1600,900);
}
function mount(c,x,y,w,h){
  c.save();c.shadowColor='#17201ec9';c.shadowBlur=24;c.shadowOffsetY=9;
  const wash=c.createLinearGradient(x,y,x+w,y+h);wash.addColorStop(0,'#f6e9c9');
  wash.addColorStop(.56,'#f6eacf');wash.addColorStop(1,'#dcc394');
  c.fillStyle=wash;c.fillRect(x,y,w,h);c.shadowColor='transparent';paperGrain(c,x,y,w,h);
  c.strokeStyle='#9477417d';c.lineWidth=1;c.strokeRect(x+10,y+11,w-20,h-22);
  for(const yy of [y-5,y+h-7]){
    const rod=c.createLinearGradient(0,yy,0,yy+13);rod.addColorStop(0,'#203f3a');rod.addColorStop(.32,'#54736a');rod.addColorStop(.6,'#36574e');rod.addColorStop(1,'#182e2a');
    c.fillStyle=rod;c.fillRect(x-14,yy,w+28,13);
    for(const xx of [x-16,x+w+10]){c.fillStyle='#ac8251';c.fillRect(xx,yy-2,6,17);c.fillStyle='#f3d391';c.fillRect(xx+1,yy,2,12);}
  }
  c.restore();
}
function verseScroll(c,poem,paired){
  const x=166,y=122,w=308,h=452;
  mount(c,x,y,w,h);
  line(c,x+w-57,y+29,x+w-57,y+149,'#a5895490',1);
  c.save();c.translate(x+14,y+h-7);
  if(paired)c.scale(.62,.62);
  floweringBranch(c,0,-220);
  cutButterfly(c,73,-202,.55,-.37,'#306051ab');
  cutButterfly(c,108,-229,.33,.31,'#99493596');
  c.restore();
  const cols=poem.replace(/[。，；]$/u,'').split('，');
  for(const [column,text] of cols.entries()){
    const glyphs=[...text],step=Math.min(57,300/Math.max(1,glyphs.length-1));
    const px=x+w*(paired?.64:.56)-column*68;
    const start=y+Math.max(58,(h-(glyphs.length-1)*step)*.43);
    c.fillStyle='#273b34';c.textAlign='center';c.textBaseline='middle';font(c,Math.min(52,step));
    glyphs.forEach((ch,i)=>c.fillText(ch,px,start+i*step));
  }
  seal(c,paired?'合':'续',x+w-55,y+h-62,35);
}
function answerSlip(c,label,index,state){
  const x=779+index*207,y=167+(state==='selected'?-12:state==='hover'?-5:0),w=162,h=370;
  c.save();
  const hookX=x+w/2,hookY=111;
  line(c,hookX,hookY,x+23,y+3,'#ba9a65',1.8);
  line(c,hookX,hookY,x+w-23,y+3,'#ba9a65',1.8);
  oval(c,hookX,hookY,4.3,4.3,'#ba9a65','#493d30',1.1);
  c.shadowColor='#17201eb5';c.shadowBlur=16;c.shadowOffsetY=6;
  const wash=c.createLinearGradient(x,y,x+w,y+h);
  wash.addColorStop(0,state==='wrong'?'#c8c2a4':'#ffefd0');wash.addColorStop(1,state==='wrong'?'#aaa993':'#e6d2a9');
  c.fillStyle=wash;c.fillRect(x,y,w,h);c.shadowColor='transparent';paperGrain(c,x,y,w,h);
  c.fillStyle=state==='selected'?'#974c3d':'#31544b';c.fillRect(x,y,w,20);
  c.strokeStyle='#c5a46c';c.lineWidth=1;c.beginPath();
  for(let j=0;j<8;j++){
    const cx=x+10+j*20;
    c.moveTo(cx-8,y+6);c.lineTo(cx,y+14);c.lineTo(cx+8,y+6);
  }
  c.stroke();
  c.strokeStyle=state==='selected'?'#986440':'#96804c78';c.lineWidth=state==='selected'?2:1;
  c.strokeRect(x+6,y+27,w-12,h-34);
  const glyphs=[...label],step=Math.min(46,229/Math.max(1,glyphs.length-1)),mid=x+w/2;
  c.textAlign='center';c.textBaseline='middle';font(c,Math.min(41,step));
  c.fillStyle=state==='wrong'?'#687063':'#273c34';
  glyphs.forEach((ch,i)=>c.fillText(ch,mid,y+h/2+1+(i-(glyphs.length-1)/2)*step));
  if(state==='wrong'){
    line(c,mid-9,y+h-36,mid+9,y+h-20,'#873e36',3);
    line(c,mid+9,y+h-36,mid-9,y+h-20,'#873e36',3);
  }else{
    c.fillStyle=state==='selected'?'#8a4136':'#7b7156';efont(c,20);c.fillText(String(index+1),mid,y+h-27);
  }
  c.restore();return hit('option',x,y,w,h,label,index);
}
function textRows(c,rows,x,y,lineHeight){
  rows.forEach((row,i)=>c.fillText(row,x,y+i*lineHeight));
}
function verseNotes(c,card,config){
  const x=165,y=637,w=1194,en=isEn(),reading=config.reading;
  const label=en?(reading?'Hide notes':'Read notes'):(reading?'收译':'译');
  const toggle=hit('reading',x,559,170,compact()?104:65,label);
  c.save();c.fillStyle='#294b43';c.fillRect(x,586,154,38);
  c.strokeStyle='#bfa271';c.strokeRect(x+3,589,148,32);
  c.fillStyle='#f4e5c4';c.textAlign='center';c.textBaseline='middle';
  if(en)efont(c,compact()?27:20);else font(c,compact()?30:23);
  c.fillText(label,x+77,605);
  if(reading){
    const poem=translate(card.quote)||card.quote;
    const leading=compact()?35:28;
    efont(c,compact()?31:23);const given=wrapEnglish(c,poem,435);
    const captions=card.options.map(line=>wrapEnglish(c,translate(line)||line,182));
    const rowCount=Math.max(given.length,...captions.map(r=>r.length));
    const h=Math.max(88,35+rowCount*leading);
    c.fillStyle='#f4e8ce';c.fillRect(x,y,w,h);paperGrain(c,x,y,w,h);
    c.fillStyle='#386056';c.fillRect(x,y,5,h);c.textBaseline='top';
    c.textAlign='left';c.fillStyle='#334a40';textRows(c,given,x+28,y+18,leading);
    captions.forEach((rows,i)=>{
      const left=779+i*207;
      line(c,left-10,y+15,left-10,y+h-15,'#a8916573',1);
      c.textAlign='center';textRows(c,rows,left+81,y+18,leading);
    });
  }
  if(config.wrong.size && config.hint){
    const hint=L(config.hint),left=567,width=788;
    if(en)efont(c,23);else font(c,25);
    const rows=en?wrapEnglish(c,hint,width-44):lines(c,hint,width-44);
    const top=553,h=rows.length*26+14;
    c.fillStyle='#263f39ed';c.fillRect(left,top,width,h);
    c.fillStyle='#d1ad72';c.fillRect(left,top,3,h);
    c.textAlign='left';c.textBaseline='top';c.fillStyle='#f3e3be';
    textRows(c,rows,left+19,top+7,26);
  }
  c.restore();return toggle;
}
export function drawVerse(c,id,card,config={}){
  c.save();verseVeil(c);verseScroll(c,card.quote,false);
  const wrong=config.wrong||new Set(),buttons=[];
  for(const [index,label] of card.options.entries()){
    const state=wrong.has(index)?'wrong':index===config.hover?'hover':index===config.selected?'selected':'idle';
    const button=answerSlip(c,label,index,state);
    if(state!=='wrong')buttons.push(button);
  }
  buttons.push(verseNotes(c,card,{...config,wrong}));
  c.restore();return {bounds:null,buttons};
}
export function drawPaired(c,id,card){
  c.save();verseVeil(c);verseScroll(c,card.quote,true);
  const en=isEn(),shortScreen=compact(),x=735,w=568,text=L(card.text);
  const size=shortScreen?34:en?26:31,leading=en?size+8:size+15;
  if(en)efont(c,size);else font(c,size);
  const rows=en?wrapEnglish(c,text,w-100):lines(c,text,w-100);
  const h=(shortScreen?224:164)+rows.length*leading,y=330-h/2;
  mount(c,x,y,w,h);cutButterfly(c,x+w-58,y+45,.44,-.22,'#874f3d99');
  c.textAlign='left';c.textBaseline='top';c.fillStyle='#7d4838';
  if(en)efont(c,21);else font(c,23);c.fillText(L(card.who),x+38,y+27);
  line(c,x+38,y+62,x+w-36,y+62,'#ac90626e',1);
  c.fillStyle='#304138';if(en)efont(c,size);else font(c,size);
  textRows(c,rows,x+38,y+82,leading);
  const bh=shortScreen?104:48,bw=shortScreen?160:132,bx=x+w-bw-35,by=y+h-bh-16,label=L('继续');
  if(card.source){
    if(en)efont(c,16);else font(c,18);
    c.fillStyle='#6b624c';c.fillText(L(card.source),x+38,by+16,w-230);
  }
  c.fillStyle='#913f33';c.fillRect(bx,by,bw,bh);c.strokeStyle='#e4bb80';c.strokeRect(bx+3,by+3,bw-6,bh-6);
  if(en)efont(c,22);else font(c,25);c.fillStyle='#ffefd4';c.textAlign='center';c.textBaseline='middle';
  c.fillText(label,bx+bw/2,by+bh/2);
  if(en){
    const poem=L(card.quote);efont(c,22);c.textAlign='left';c.textBaseline='top';
    const caption=wrapEnglish(c,poem,276),ch=20+caption.length*27;
    c.fillStyle='#f3e6c9';c.fillRect(166,588,308,ch);
    c.fillStyle='#334b40';textRows(c,caption,182,598,27);
  }
  c.restore();return {bounds:null,buttons:[hit('next',bx,by,bw,bh,label)]};
}
// A speech seal hovers above a person and an open hand marks a prop.
// The verb appears once the player is in reach, or if they linger.
const talkSign=new Path2D('M-11 -8H11V6H2L-5 11V6H-11Z M-6 -3H6 M-6 1H2');
const takeSign=new Path2D('M-9 2L-4 7V-6Q-2 -10 0 -7V0L3 -2L10 1L8 10H-3L-10 5Q-12 2 -9 2ZM3 -9L6 -12M5 -6H10');
export function cueAt(c,x,y,verb,near,time,input='keyboard',talk=false,age=99){
  c.save();const far=x<100||x>1500;x=clamp(x,105,1495);
  if(!near&&!far&&age<5.5){
    const scale=compact()?1.55:1;
    c.translate(x,y+Math.sin(time*2.7)*3);c.scale(scale,scale);
    c.lineJoin='round';c.lineCap='round';
    c.shadowColor='#3d1b1166';c.shadowBlur=5;
    oval(c,0,0,20,20,'#86331deb','#fff1bf',1.9);c.shadowBlur=0;
    oval(c,0,0,16.4,16.4,null,'#fdd389',.85);
    c.strokeStyle='#ffebbf';c.lineWidth=1.9;c.stroke(talk?talkSign:takeSign);
    glint(c,0,y>620?-24:24,4,'#ffedb4');
    c.restore();return;
  }
  const en=isEn(),v=L(verb);
  const label=far?(x===105?'‹  '+v:v+'  ›'):near&&input==='keyboard'?'J · '+v:v;
  const size=compact()?40:en?(near?24:20):(near?28:23);
  if(en)efont(c,size);else font(c,size);
  const w=c.measureText(label).width+26;
  c.textAlign='center';c.textBaseline='middle';
  const hw=w/2+8,hh=size*.5+9;
  x=clamp(x,hw+14,1586-hw);
  c.translate(x,y);
  path(c,[[-hw,0],[-hw+10,-hh],[hw-10,-hh],[hw,0],[hw-10,hh],[-hw+10,hh]],near?'#8a291ded':'#15392fed','#e7be77',1.4);
  c.fillStyle='#fff0c9';c.fillText(label,0,0);
  glint(c,0,y>620?-hh:hh,5+1.2*Math.sin(time*3),cream);
  c.restore();
}
