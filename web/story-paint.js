import {pt,oval,line,curve,path,glint,butterfly,willow,leaf,book,ink,gold,cream,jade,red,clamp} from './theatre-ink.js';
import {L,isEn} from './lang.js';
import {translate,dialogueTranslation,wrapEnglish} from './english.js';

const kai='"Theatre Kai","KaiTi","STKaiti","Kaiti SC",serif';
const englishKai='"Palatino Linotype","Book Antiqua",Palatino,Georgia,serif';
const palettes={
  liangzhu:['#416a61','#d6c69b','#37483c'],
  wjiapo:['#874d3c','#d9ba85','#573b2d'],
  baishe:['#3c616a','#d2c797','#29424b']
};
const compact=()=>typeof matchMedia==='function'&&matchMedia('(max-width: 700px)').matches;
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
export function prop(c,type,x,y,t){
  switch(type){
  case 'book':
    path(c,[[x-62,y-72],[x+62,y-72],[x+69,y-64],[x-60,y-59]],'#865438',ink,2);
    for(const d of [-1,1])line(c,x+d*48,y-60,x+d*52,y-1,'#694a36',6);
    book(c,x,y-77,.91);break;
  case 'willow':willow(c,x,y,1,1.2);break;
  case 'basket':
    curve(c,[x-25,y-9],[x-24,y-52],[x+19,y-55],[x+26,y-12],ink,3);
    for(let i=0;i<5;i++)leaf(c,x+i*5-10,y-12-i%3*5,.75,i%2?1:-1);
    path(c,[[x-32,y-15],[x+33,y-15],[x+23,y+4],[x-22,y+4]],'#ad824f',ink,2.2);
    for(let j=-2;j<=2;j++)line(c,x+j*9-4,y-13,x+j*9+4,y+2,'#e0bd83',1.5);break;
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
  butterfly(c,x-42+Math.sin(t*1.2)*24*q,y+Math.cos(t*1.9)*14*q,1.55,'#528c84',t*1.2);
  butterfly(c,x+33+Math.cos(t*1.2)*26*q,y-24+Math.sin(t*2)*15*q,1.48,'#be756f',t*1.1+.5);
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
export function drawDialogue(c,id,card,config={}){
  if(isEn()) return drawDialogueEn(c,id,card,config);
  const pal=palettes[id]||palettes.liangzhu;
  const phone=compact(),choice=card.options||[],isVertical=!!(card.vertical||card.quote);
  const fontSize=phone?49:30,small=phone?35:21;
  const top=phone?50:65,margin=phone?34:30;
  let verticalText=card.quote||(card.vertical?card.text:''),prose=card.quote?card.text:(!card.vertical?card.text:'');
  const letters=[...verticalText],words=[...prose],total=letters.length+words.length;
  const shown=clamp(config.shown??total,0,total),ready=shown>=total;
  const unit=phone?45:32,cols=verseColumns(verticalText,phone?7:7),sideWidth=cols.length?(cols.length*(unit+5)+18):0;
  const width=isVertical&&!prose&&choice.length<=1?Math.max(phone?525:345,sideWidth+margin*2):
    phone?890:isVertical?570:640;
  const effective=choice.length>1?choice:[];
  const lead=fontSize+5;let rows=[];
  c.save();font(c,fontSize);
  const proseWidth=width-2*margin-sideWidth;
  rows=lines(c,prose,proseWidth);
  const textH=Math.max(rows.length*lead,cols.length?Math.max(...cols.map(col=>col.length))*unit:0);
  const itemH=phone?57:36;
  const buttonH=effective.length?effective.length*itemH+11:0;
  const height=Math.max(phone?125:108,margin+19+Math.max(sideWidth?textH:0,rows.length*lead+(sideWidth?buttonH:0))+(sideWidth?0:buttonH)+(phone?61:43));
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
      if(!on)line(c,r.x+5,r.y+r.h-2,r.x+r.w-5,r.y+r.h-2,'#9d896650',.8);
      actions.push(r);
    }
  }
  const footY=top+height-(phone?36:25),footH=phone?53:36;
  let fx=x+margin-5;
  function control(id,label,atRight=false){
    font(c,small);const w=c.measureText(label).width+22;
    const bx=atRight?x+width-margin-w+6:fx;
    c.fillStyle=id==='next'||id==='resume'?pal[0]:'#736957';c.fillText(label,bx+10,footY);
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
  const phone=compact(),choice=(card.options||[]).map(L);
  const width=phone?890:760,margin=phone?34:34,top=phone?50:65;
  const who=L(card.who||''),source=L(card.source||'');
  const englishSpeech=dialogueTranslation(card.text)||translate(card.text);
  const speech=englishSpeech||card.text;
  const bodyFont=phone?35:22,lead=bodyFont*1.35,small=phone?28:18;
  efont(c,bodyFont);
  const rows=englishSpeech?wrapEnglish(c,speech,width-2*margin):lines(c,speech,width-2*margin);
  const optionH=phone?52:42,optionFont=phone?29:20;
  let height=margin+small+18+rows.length*lead;
  if(choice.length)height+=14+choice.length*optionH;
  height+=phone?58:46;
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
      if(!on)line(c,r.x+5,r.y+r.h-2,r.x+r.w-5,r.y+r.h-2,'#9d896650',.8);
      actions.push(r);
    }
  }
  const footY=top+height-(phone?34:24),footH=phone?48:34;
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
  else control('next','Continue',true);
  c.restore();
  return {bounds:{x,y:top,w:width,h:height},buttons:actions};
}
export function drawTask(c,id,goal){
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

/* ---- poetry screen -------------------------------------------------------
   The couplet is the page. One hanging sheet carries the given line, three
   narrow slips carry the answers; source notes and instructions stay out of
   the way until the line is paired. */
function hangingScroll(c,x,y,w,h,pal){
  c.save();
  c.shadowColor='#1b140e66';c.shadowBlur=22;c.shadowOffsetY=10;
  const paper=c.createLinearGradient(x,y,x+w,y+h);
  paper.addColorStop(0,'#efe0bd');paper.addColorStop(.45,'#f6ead0');paper.addColorStop(1,'#dfc99f');
  c.fillStyle=paper;
  c.beginPath();
  c.moveTo(x+7,y+3);c.lineTo(x+w-9,y+1);c.lineTo(x+w-2,y+16);
  c.lineTo(x+w-4,y+h-13);c.lineTo(x+w-18,y+h-2);c.lineTo(x+10,y+h);
  c.lineTo(x+2,y+h-18);c.lineTo(x+3,y+12);c.closePath();c.fill();
  c.shadowColor='transparent';
  c.strokeStyle='#8e744b55';c.lineWidth=1.2;c.stroke();
  const rod=(yy)=>{
    const g=c.createLinearGradient(x-14,yy-6,x-14,yy+8);
    g.addColorStop(0,'#6d4a33');g.addColorStop(.45,'#a97c50');g.addColorStop(1,'#4d3325');
    c.fillStyle=g;c.fillRect(x-16,yy-6,w+32,13);
    c.fillStyle='#d8b174';c.fillRect(x-16,yy+5,w+32,1.6);
    oval(c,x-16,yy,4,4,'#8b6139');oval(c,x+w+16,yy,4,4,'#8b6139');
  };
  rod(y-2);rod(y+h+1);
  line(c,x+w-18,y+h+4,x+w-18,y+h+38,'#8f4a3f',1.6);
  oval(c,x+w-18,y+h+42,3.6,5.6,'#a45545');
  c.restore();
}
function answerSlip(c,x,y,w,h,pal,state){
  const lift=state==='selected'?-13:state==='hover'?-6:0;
  y+=lift;
  c.save();
  c.shadowColor='#17120b5c';c.shadowBlur=state==='selected'?18:10;c.shadowOffsetY=5;
  const g=c.createLinearGradient(x,y,x+w,y+h);
  g.addColorStop(0,state==='wrong'?'#cdbb95':'#f1e3c4');
  g.addColorStop(.6,state==='wrong'?'#c3b18c':'#f8eed6');
  g.addColorStop(1,state==='wrong'?'#ad9a74':'#e3cda1');
  c.fillStyle=g;c.fillRect(x,y,w,h);
  c.shadowColor='transparent';
  c.strokeStyle=state==='selected'?'#b8863f':state==='hover'?'#9d824f':'#9b835844';
  c.lineWidth=state==='selected'?2.4:1.3;c.strokeRect(x+1.5,y+1.5,w-3,h-3);
  c.strokeStyle='#7c5b3b';c.lineWidth=1;
  line(c,x+12,y-3,x+w-12,y-3,'#7c5b3b',2.4);
  oval(c,x+w/2,y-3,3.2,3.2,'#b58a53');
  // Hanging cord: two short threads and a loop above the rod.
  line(c,x+w/2-7,y-4,x+w/2-5,y-20,'#7e5c3c',1.1);
  line(c,x+w/2+7,y-4,x+w/2+5,y-20,'#7e5c3c',1.1);
  c.beginPath();c.arc(x+w/2,y-24,5.4,0,Math.PI*2);c.strokeStyle='#7e5c3c';c.lineWidth=1.2;c.stroke();
  if(state==='selected'){
    c.save();c.shadowColor='#e7bb69aa';c.shadowBlur=18;
    c.strokeStyle='#c79a4e';c.lineWidth=1.6;c.strokeRect(x+3,y+3,w-6,h-6);c.restore();
    c.fillStyle='#8a3f32';c.fillRect(x+w-30,y+h-30,22,22);
    c.fillStyle='#f5e6c8';c.font='13px '+kai;c.textAlign='center';c.textBaseline='middle';
    c.fillText('取',x+w-19,y+h-18);
  }
  if(state==='wrong'){
    c.globalAlpha=.55;c.fillStyle='#3c342b';
    c.beginPath();c.ellipse(x+w/2,y+h*.52,w*.34,h*.22,.3,0,Math.PI*2);c.fill();
    c.strokeStyle='#2e2820';c.lineWidth=3;
    line(c,x+w*.28,y+h*.28,x+w*.72,y+h*.72,'#2e2820',3);
    line(c,x+w*.72,y+h*.28,x+w*.28,y+h*.72,'#2e2820',3);
  }
  c.restore();
  return {x,y:y+h,w,h};
}
export function drawVerse(c,id,card,config={}){
  const pal=palettes[id]||palettes.liangzhu;
  const en=isEn();
  const options=(card.options||[]).slice(0,3);
  const wrong=config.wrong||new Set();
  const selected=config.selected??0,hover=config.hover??-1;
  const raw=card.quote||'',clean=raw.replace(/[，。；、]$/,''),tail=raw.slice(clean.length);
  const cols=verseColumns(clean,9);
  c.save();
  const veil=c.createRadialGradient(800,430,120,800,430,760);
  veil.addColorStop(0,'rgba(18,24,19,.34)');veil.addColorStop(1,'rgba(13,17,13,.56)');
  c.fillStyle=veil;c.fillRect(0,0,1600,900);

  const sx=150,sy=110,sw=322,sh=420;
  hangingScroll(c,sx,sy,sw,sh,pal);
  // A faint ink bamboo at the foot of the sheet keeps the empty silk alive.
  c.save();c.globalAlpha=.13;c.strokeStyle='#3f4a3a';c.lineWidth=2.4;
  for(const [bx,bh] of [[sx+58,118],[sx+86,86]]){
    c.beginPath();c.moveTo(bx,sy+sh-38);
    c.bezierCurveTo(bx-9,sy+sh-70,bx+7,sy+sh-98,bx-3,sy+sh-38-bh);
    c.stroke();
    for(let k=0;k<4;k++){
      const yy=sy+sh-58-k*22;
      c.beginPath();c.moveTo(bx,yy);c.quadraticCurveTo(bx+(k%2?26:-26),yy-8,bx+(k%2?40:-40),yy-20);c.stroke();
    }
  }
  c.restore();
  c.fillStyle='#6f6249';c.font=(en?'15px '+englishKai:'17px '+kai);c.textAlign='left';c.textBaseline='middle';
  c.fillText(L('祝英台'),sx+28,sy+30);
  const longest=Math.max(1,...cols.map(col=>col.length));
  const unit=Math.min(47,(sh-154)/Math.max(1,longest-1)), qsize=Math.max(30,unit-3);
  const topY=sy+88;
  c.font=qsize+'px '+kai;c.textAlign='center';c.textBaseline='middle';
  let drawn=0;
  for(let j=0;j<cols.length;j++){
    const col=cols[j],x=sx+sw-58-j*52;
    for(let i=0;i<col.length;i++){
      c.fillStyle='#332d25';c.fillText(col[i],x,topY+i*unit);
      drawn++;
    }
  }
  if(tail){
    c.fillStyle='#6c5f49';c.font='25px '+kai;
    c.fillText(tail,sx+sw-58-(cols.length-1)*52,topY+(cols[cols.length-1].length-1)*unit+34);
  }
  c.fillStyle='#8a3f32';c.fillRect(sx+sw-88,sy+sh-72,30,30);
  c.fillStyle='#f3e2c2';c.font='15px '+kai;c.textAlign='center';
  c.fillText('续',sx+sw-73,sy+sh-56);
  // Only after a wrong slip does the sheet offer a quiet clue.
  if(wrong.size&&config.hint){
    if(en){
      efont(c,14);c.textAlign='left';c.fillStyle='#f4e4c0';
      const hint=translate(config.hint)||config.hint;
      const hr=wrapEnglish(c,hint,sw-54);
      hr.slice(0,3).forEach((line,i)=>c.fillText(line,sx+22,sy+sh-118+i*18));
    }else{
      c.textAlign='left';c.fillStyle='#7b6a50';c.font='15px '+kai;
      let hy=sy+sh-118,row='';
      for(const ch of config.hint){
        if(row&&c.measureText(row+ch).width>sw-132){c.fillText(row,sx+22,hy);hy+=20;row='';}
        row+=ch;
      }
      if(row)c.fillText(row,sx+22,hy);
    }
  }

  const n=options.length,slipW=128,gap=26,total=n*slipW+(n-1)*gap;
  const startX=812,slipY=172,slipH=340;
  if(en){
    efont(c,13);c.fillStyle='#f4e4c0';c.textAlign='left';c.textBaseline='middle';
    c.fillText('Choose the matching line.',startX,88);
  }
  const boxes=[];
  for(let i=0;i<n;i++){
    const x=startX+i*(slipW+gap);
    const state=wrong.has(i)?'wrong':i===selected?'selected':i===hover?'hover':'idle';
    const box=answerSlip(c,x,slipY,slipW,slipH,pal,state);
    const chars=[...options[i]],size=chars.length>6?27:chars.length>4?31:35;
    c.font=size+'px '+kai;c.textAlign='center';c.textBaseline='middle';
    const step=size+7,startY=slipY+44+((slipH-90)-(chars.length-1)*step)/2+(state==='selected'?-13:state==='hover'?-6:0);
    for(let k=0;k<chars.length;k++){
      c.fillStyle=state==='wrong'?'#6b5f4c':'#37312a';
      c.fillText(chars[k],x+slipW/2,startY+k*step);
    }
    if(en){
      efont(c,11);c.fillStyle='#f4e4c0';c.textAlign='center';c.textBaseline='top';
      const cap=translate(options[i])||options[i];
      const cr=wrapEnglish(c,cap,slipW-10);
      cr.slice(0,3).forEach((line,k)=>c.fillText(line,x+slipW/2,118+k*13));
    }
    if(state!=='wrong')boxes.push({id:'option',x:box.x,y:box.y,w:box.w,h:box.h,label:options[i],index:i});
  }
  if(en){
    const poem=translate(raw);
    if(poem){
      efont(c,15);
      const pr=wrapEnglish(c,poem,560),ph=pr.length*20+18;
      c.fillStyle='#30241de8';c.fillRect(150,552,600,ph);
      c.strokeStyle='#bfa471';c.lineWidth=1;c.strokeRect(152,554,596,ph-4);
      c.fillStyle='#fff0cb';c.textAlign='left';c.textBaseline='top';
      pr.forEach((line,i)=>c.fillText(line,170,564+i*20));
    }
  }
  // A few petals drift across the page so the screen is never frozen.
  const time=config.time||0;
  for(let i=0;i<7;i++){
    const k=(i*37%100)/100,px=200+((time*(9+7*k)+i*211)%1200);
    const py=120+((i*97+time*(6+5*k))%430);
    c.save();c.translate(px,py);c.rotate(time*.5+i);
    c.fillStyle='rgba(214,158,151,.35)';
    c.beginPath();c.ellipse(0,0,4.6,1.5,0,0,Math.PI*2);c.fill();c.restore();
  }
  c.restore();
  return {bounds:{x:sx,y:sy,w:sw+total+120,h:sh},buttons:boxes};
}
/** The paired state: the finished couplet hangs as two columns, the reply is
 *  one short breath beside it, and the only word left on screen is "继续". */
export function drawPaired(c,id,card,config={}){
  const pal=palettes[id]||palettes.liangzhu;
  const en=isEn();
  const lines=(card.quote||'').replace(/[。；]$/,'').split('，').filter(Boolean);
  const reply=card.text||'';
  c.save();
  const veil=c.createRadialGradient(800,430,140,800,430,760);
  veil.addColorStop(0,'rgba(18,24,19,.26)');veil.addColorStop(1,'rgba(13,17,13,.48)');
  c.fillStyle=veil;c.fillRect(0,0,1600,900);
  const sx=126,sy=104,sw=308,sh=470;
  hangingScroll(c,sx,sy,sw,sh,pal);
  c.fillStyle='#6f6249';c.font=(en?'15px '+englishKai:'17px '+kai);c.textAlign='left';c.textBaseline='middle';
  c.fillText(L(card.who||'祝英台'),sx+28,sy+30);
  const unit=47,topY=sy+90;
  c.font='44px '+kai;c.textAlign='center';c.textBaseline='middle';
  // Right column is the answering line; left column the given one.
  for(let j=0;j<lines.length;j++){
    const col=[...lines[j]].filter(ch=>ch!=='，'),x=sx+sw-66-j*56;
    for(let i=0;i<col.length;i++){
      c.fillStyle=j===0?'#3a332a':'#322d26';
      c.fillText(col[i],x,topY+i*unit);
    }
  }
  c.fillStyle='#8a3f32';c.fillRect(sx+sw-92,sy+sh-76,32,32);
  c.fillStyle='#f3e2c2';c.font='16px '+kai;c.textAlign='center';
  c.fillText('合',sx+sw-76,sy+sh-59);
  if(en){
    const poem=translate(card.quote||'');
    if(poem){
      efont(c,13);
      const pr=wrapEnglish(c,poem,306),capY=sy+sh+28,capH=pr.length*17+12;
      c.fillStyle='#f4e4c0ee';c.fillRect(sx,capY,330,capH);
      c.strokeStyle='#9d7d4e';c.lineWidth=1;c.strokeRect(sx+3,capY+3,324,capH-6);
      c.fillStyle='#4a3a2a';c.textAlign='left';c.textBaseline='top';
      pr.forEach((line,i)=>c.fillText(line,sx+12,capY+6+i*17));
    }
  }

  // A light paper card keeps the reply readable against the painted grove.
  const cx=756,cy=206,cw=504,ch=292;
  c.save();c.shadowColor='#17120b55';c.shadowBlur=18;c.shadowOffsetY=7;
  const cardGrad=c.createLinearGradient(cx,cy,cx+cw,cy+ch);
  cardGrad.addColorStop(0,'#f4e8caee');cardGrad.addColorStop(.6,'#efe0bde8');cardGrad.addColorStop(1,'#dcc69cea');
  c.fillStyle=cardGrad;c.fillRect(cx,cy,cw,ch);c.shadowColor='transparent';
  c.strokeStyle='#8e744b55';c.lineWidth=1.3;c.strokeRect(cx+5,cy+5,cw-10,ch-10);
  c.restore();
  c.textAlign='left';c.textBaseline='middle';
  const max=430;let rows=[];
  const enReply=dialogueTranslation(reply)||translate(reply);
  if(en&&enReply){
    efont(c,20);rows=wrapEnglish(c,enReply,max);
  }else{
    c.font='27px '+kai;
    let row='';
    for(const ch of reply){
      if(row&&c.measureText(row+ch).width>max&&!/[。，？！、；：]/.test(ch)){rows.push(row);row='';}
      row+=ch;
    }
    if(row)rows.push(row);
  }
  c.fillStyle='#3d372d';
  const rx=cx+34,ry=cy+52;
  const lineH=en&&enReply?26:42;
  for(let i=0;i<rows.length;i++)c.fillText(rows[i],rx,ry+i*lineH);
  if(card.source){
    c.font=(en?'12px '+englishKai:'15px '+kai);c.fillStyle='#7b6b52';
    c.fillText(L(card.source),rx,cy+ch-34,en?430:undefined);
  }
  const bx=1090,by=560,bw=en?160:148,bh=46,nextLabel=L('继续');
  c.fillStyle=pal[0];c.fillRect(bx,by,bw,bh);
  c.strokeStyle='#d9b066';c.lineWidth=1.4;c.strokeRect(bx+3,by+3,bw-6,bh-6);
  c.fillStyle='#fff2cc';c.font=(en?'18px '+englishKai:'23px '+kai);c.textAlign='center';
  c.fillText(nextLabel,bx+bw/2,by+bh/2+1);
  c.restore();
  return {bounds:{x:sx,y:sy,w:sw,h:sh},buttons:[{id:'next',x:bx,y:by,w:bw,h:bh,label:nextLabel}]};
}
export function cueAt(c,x,y,verb,near,time,input='keyboard'){
  c.save();const far=x<100||x>1500;x=clamp(x,105,1495);
  const en=isEn(),v=L(verb);
  const label=far?(x===105?'‹  '+v:v+'  ›'):near?(input==='keyboard'?'J · ':(en?'Tap · ':'点按 · '))+v:v;
  const size=compact()?40:en?(near?24:20):(near?28:23);
  if(en)efont(c,size);else font(c,size);
  const w=c.measureText(label).width+26;
  c.textAlign='center';c.textBaseline='middle';
  if(near||far){c.fillStyle='#314741e8';c.fillRect(x-w/2,y-20,w,40);c.fillStyle='#f8e8c1';c.fillText(label,x,y);}
  else{c.lineWidth=3;c.strokeStyle='#ece2c3';c.strokeText(label,x,y);c.fillStyle='#3b5148';c.fillText(label,x,y);}
  glint(c,x,y+28,4+1.2*Math.sin(time*3),cream);c.restore();
}
