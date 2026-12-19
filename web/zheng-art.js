import {clamp, oval, line, path, curve, glint} from './theatre-ink.js';
import {isEn, L} from './lang.js';
import {englishFont} from './english.js';

const ivory = '#fff1c9';
const gilt = '#d7ad68';
const green = '#254842';
const ebony = '#311e1b';

export function drawLabel(c, value, x, y, size, color, align = 'left', maxWidth = 1600) {
  c.font = size + 'px ' + (isEn() ? englishFont : '"Theatre Kai",KaiTi,STKaiti,serif');
  c.fillStyle = color;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillText(value, x, y, maxWidth);
}

// The same five-petal inlay marks the tuning pegs and the moving notes.
function blossom(c, x, y, radius, dye, center) {
  c.save();
  c.translate(x, y);
  for (let petal = 0; petal < 5; petal++) {
    oval(c, 0, -radius * .57, radius * .34, radius * .47, dye);
    c.rotate(2 * Math.PI / 5);
  }
  oval(c, 0, 0, radius * .29, radius * .29, center);
  c.restore();
}

function plumSprig(c, x, y, scale, stem, petal) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  curve(c, [0, 0], [18, -20], [13, -47], [36, -63], stem, 2);
  curve(c, [14, -28], [20, -36], [35, -32], [41, -44], stem, 1.4);
  curve(c, [23, -49], [20, -55], [13, -58], [11, -70], stem, 1.2);
  for (const [dx, dy, radius] of [[12,-67,6],[35,-62,5],[28,-35,8],[10,-18,4],[41,-44,3]]) {
    blossom(c, dx, dy, radius, petal, stem);
  }
  c.restore();
}

function scallop(c, x, y, w, h, step, fill, stroke) {
  const left = x + step, right = x + w - step, top = y + step, bottom = y + h - step;
  path(c, [[left,y],[right,y],[x+w,top],[x+w,bottom],[right,y+h],[left,y+h],[x,bottom],[x,top]],
    fill, stroke, 1.5);
}

export function drawChoice(c, rect, label, selected, hover) {
  const {x,y,w,h} = rect;
  const ink = selected ? '#913b2e' : hover ? '#39665b' : green;
  scallop(c, x, y, w, h, 9, ink, '#a98650');
  scallop(c, x+4, y+4, w-8, h-8, 7, null, selected || hover ? '#f0ca80' : '#b8ac8066');
  if (selected) {
    glint(c, x+17, y+h/2, 3, ivory);
    glint(c, x+w-17, y+h/2, 3, ivory);
  }
  const size = h>70 ? 35 : isEn() ? 21 : 25;
  drawLabel(c, L(label), x+w/2, y+h/2, size, ivory, 'center', w-(selected ? 49 : 25));
}

export function drawSheet(c, sheet, title, small, result) {
  const {x,y,w} = sheet;
  const h = sheet.h + (result ? (small ? 29 : 38) : 0);
  const paper = c.createLinearGradient(x,y,x+w,y+h);
  paper.addColorStop(0, '#d5b989');
  paper.addColorStop(.08, '#f4e4c1');
  paper.addColorStop(.55, '#fff2d4');
  paper.addColorStop(1, '#e0c597');
  c.save();
  c.shadowColor = '#2e181d77';
  c.shadowOffsetY = 6;
  c.shadowBlur = 15;
  c.fillStyle = paper;
  c.fillRect(x,y,w,h);
  c.restore();
  scallop(c,x+13,y+10,w-26,h-20,10,null,'#aa895562');
  for (const side of [x+4,x+w-4]) {
    const spindle = c.createLinearGradient(side-6,0,side+6,0);
    spindle.addColorStop(0,'#573224');
    spindle.addColorStop(.4,'#b98449');
    spindle.addColorStop(1,'#3c2824');
    line(c,side,y-2,side,y+h+2,spindle,11);
    for (const end of [y,y+h]) line(c,side-5,end,side+5,end,green,6);
  }
  plumSprig(c,x+w-79,y+76,.71,'#79512c91','#ab483898');
  const left = x + (small ? 45 : 34);
  drawLabel(c,L(title),left,y+(small ? 56 : 47),small ? 45 : isEn() ? 29 : 36,'#843628','left',w-148);
}

export function drawMoon(c, strength) {
  // The second and third painted sets already carry their own light sources.
  const x = 995, y = 198;
  const glow = c.createRadialGradient(x,y,32,x,y,149);
  glow.addColorStop(0,'#ffe6ad80');
  glow.addColorStop(1,'#f7c48f00');
  c.save();
  c.globalAlpha = strength;
  oval(c,x,y,150,150,glow);
  const moon = c.createLinearGradient(x,y-48,x,y+48);
  moon.addColorStop(0,'#fff5cc');
  moon.addColorStop(1,'#f5d7aa');
  oval(c,x,y,48,48,moon,'#f9e3b4',1);
  curve(c,[x-124,y+28],[x-65,y+40],[x-30,y+19],[x+21,y+29],'#d5a8a460',3);
  curve(c,[x-93,y+33],[x-22,y+35],[x-13,y+25],[x+48,y+36],'#e4bab499',1.5);
  c.restore();
}

export function drawInstrument(c, clock, lights) {
  // Two curved hardwood trestles and a pierced apron under the soundbox.
  oval(c,772,696,169,5,'#30191935');
  for (const x of [657,878]) {
    const sign = x < 760 ? -1 : 1;
    for (const depth of [-1,1]) {
      const endX = x+sign*11+depth*13, endY = 690+depth*5;
      curve(c,[x+depth*9,582],[x+depth*12,612],[endX-sign*10,669],[endX,endY],ebony,10);
      line(c,endX-7,endY,endX+8,endY,ebony,5);
      line(c,endX-3,endY-7,endX+3,endY-7,gilt,1.6);
      line(c,x+depth*9,598,endX,677,'#aa673b',1.3);
    }
    for (const direction of [-1,1]) {
      curve(c,[x,620],[x+direction*8,596],[x+direction*21,605],[x+direction*36,585],ebony,6);
      curve(c,[x,620],[x+direction*8,596],[x+direction*21,605],[x+direction*36,585],gilt,1.1);
    }
  }
  line(c,644,590,897,590,ebony,8);
  line(c,646,588,895,588,'#c88d53',1.3);
  const lacquer = c.createLinearGradient(0,552,0,589);
  lacquer.addColorStop(0,'#985532');
  lacquer.addColorStop(.5,'#643628');
  lacquer.addColorStop(1,'#321d20');
  path(c,[[601,565],[643,551],[895,551],[937,558],[931,578],[893,585],[639,585],[608,578]],
    lacquer,ebony,2.5);
  path(c,[[606,565],[637,553],[892,553],[928,559],[897,569],[630,574]],'#9d6036','#da9d59',1);
  for (let k=0;k<12;k++) {
    const height = 555+k*1.53;
    const bridge = 702+k*7.6;
    line(c,634,height,899,height-3,'#eed3a0',.8);
    path(c,[[bridge-3,height-1],[bridge,height-6],[bridge+3,height-1]],ebony,null);
    oval(c,bridge,height-6,1.3,1,'#f8dead');
  }
  for (const x of [615,913]) blossom(c,x,569,5,'#dfb06d',ebony);
  for (let x=635;x<900;x+=15) {
    path(c,[[x,579],[x+5,576],[x+10,579],[x+5,582]],null,'#c08e54',.8);
  }
  line(c,628,583,905,583,'#906742',1.2);
  // Each plucked string rings from its own bridge. A sweep retains all
  // five decays instead of jumping a single sparkle between registers.
  for (let i=0;i<5;i++) {
    const age=clock-lights[i];
    if(age<0||age>.58)continue;
    const energy=Math.exp(-6*age), y=556+i*3.4, peg=710+i*16;
    const dy=calm.matches?0:energy*3.5*Math.sin(age*(68+i*6));
    curve(c,[peg,y],[peg+60,y-1+dy],[850,y-2+dy],[899,y-3],ivory,1.4*energy);
    glint(c,peg,y-4,energy*5.5,ivory);
  }
}

const dyes = ['#ffdb82','#a9e7cf','#ffab8a','#a9d8f5','#ffc1bb'];
function inlaidWood(c, rect) {
  const {x,y,w,h}=rect;
  const wood=c.createLinearGradient(0,y,0,y+h);
  wood.addColorStop(0,'#7d4329');
  wood.addColorStop(.23,'#4b261d');
  wood.addColorStop(.8,'#381c19');
  wood.addColorStop(1,'#9e5830');
  c.save();
  c.shadowColor='#180d11a8';
  c.shadowBlur=12;
  c.shadowOffsetY=5;
  scallop(c,x,y,w,h,23,wood,ebony);
  c.restore();
  scallop(c,x+6,y+6,w-12,h-12,20,null,'#c59457');
  const bed = c.createLinearGradient(0,y+9,0,y+h-10);
  bed.addColorStop(0,'#1a302f');
  bed.addColorStop(.48,'#22443e');
  bed.addColorStop(1,'#132727');
  scallop(c,x+65,y+8,w-130,h-16,14,bed,'#a67c47');
  for (const dir of [-1,1]) {
    c.save();
    c.translate(dir<0 ? x+w : x,y);
    c.scale(dir,1);
    plumSprig(c,14,132,.95,'#c59355','#e6c591');
    line(c,60,13,60,h-13,'#e0b677',1);
    for (const at of [35,h-35]) {
      oval(c,33,at,8,8,ebony,gilt,1.3);
      blossom(c,33,at,6,gilt,ebony);
    }
    c.restore();
  }
  for (let k=0;k<13;k++) {
    const sy=y+48+k*5.6;
    line(c,x+68,sy,x+w-68,sy,k%4===0?'#d9b67744':'#d9b67723',.9);
  }
}

export function drawMusicStand(c, rect, lanes, state) {
  inlaidWood(c, rect);
  const {x,y,w,h}=rect;
  const {time,pulses,next,notes,progress,title,notice,score,remaining,small,missedLane}=state;
  const start=y+49;
  for (const [i,lane] of lanes.entries()) {
    const hx=lane.x, ry=lane.y, dye=dyes[i];
    const age=time-pulses[i];
    const wave=age>=0&&age<.7 ? Math.exp(-6*age) : 0;
    if (next===i || missedLane===i) {
      const hue=missedLane===i?'#f56643':'#f3c36f';
      const focus=c.createRadialGradient(hx,ry-10,5,hx,ry-10,72);
      focus.addColorStop(0,hue+'58');
      focus.addColorStop(1,hue+'00');
      oval(c,hx,ry-10,78,60,focus);
    }
    const bend=calm.matches?0:Math.sin(age*56)*wave*11;
    curve(c,[hx,start],[hx-bend,start+19],[hx+bend,ry-25],[hx,ry-10],wave>.1?dye:dye+'68',1.5);
    path(c,[[hx-28,ry+8],[hx-9,ry-6],[hx+9,ry-6],[hx+28,ry+8],[hx+14,ry+8],[hx,ry+3],[hx-14,ry+8]],
      '#7e4429',gilt,1.3);
    const radius=(small?14:12)+wave*9;
    oval(c,hx,ry,radius,radius,missedLane===i?'#963c2b':'#18352e',dye,next===i?2.7:1.5);
    if (wave>.03) {
      for(const sign of [-1,1]) {
        curve(c,[hx+sign*12,ry],[hx+sign*32,ry-12*wave],[hx+sign*53,ry+10*wave],[hx+sign*80,ry],dye,1.6);
      }
      if (missedLane!==i) glint(c,hx,ry,4+wave*4,ivory);
    }
    drawLabel(c,(i+1)+'  '+L(lane.name),hx,y+h-28,small ? 31 : 23,dye,'center');
  }
  for (const note of notes) {
    const lane=lanes[note.lane], dye=dyes[note.lane];
    const sy=lane.y-(lane.y-start)*note.fraction;
    const size=(note.first?11:8)+(small?2:0);
    line(c,lane.x,sy-10,lane.x,sy-4,dye,2);
    oval(c,lane.x,sy,size+1,size+1,'#182423b5');
    blossom(c,lane.x,sy,size,dye,note.high?'#633427':ivory);
  }
  const size=small?28:20;
  drawLabel(c,title,x+90,y+28,size,ivory,'left',269);
  drawLabel(c,notice,x+w/2-44,y+28,size,missedLane>=0?'#ffb192':'#ffce88','center',268);
  drawLabel(c,score,x+w-161,y+28,size,ivory,'right',274);
  drawLabel(c,remaining,x+w-89,y+28,size,gilt,'right',66);
  line(c,x+83,y+h-9,x+w-83,y+h-9,'#775331',2);
  const timeX=x+83+(w-166)*clamp(progress,0,1);
  line(c,x+83,y+h-9,timeX,y+h-9,'#f9d689',2.3);
  glint(c,timeX,y+h-9,3.2,ivory);
}



// Register lights to the moon, hanging lanterns and lattice in each painting.
// Only the wash of light moves. The original courtyard stays in place.
const courtyards=[
  [[133,411,112],[427,412,111],[995,198,208],[1086,542,150],[1521,476,85]],
  [[132,358,160],[424,135,120],[1159,81,187],[1363,306,119],[1557,366,144]],
  [[323,460,110],[529,202,108],[733,361,106],[1060,273,145],[1325,277,128]]
];
const calm=matchMedia('(prefers-reduced-motion: reduce)');
function radiance(c,x,y,r,intensity){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'#ffeb9e');g.addColorStop(.41,'#f5ac56a8');g.addColorStop(1,'#ec693000');
  c.save();c.globalAlpha*=intensity;c.globalCompositeOperation='screen';
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore();
}

function swallow(c,x,y,k,roll,t){
  c.save();c.translate(x,y);c.scale(k,k);c.rotate(roll);
  const ink='#312137',feather='#563251',light='#fac880';
  // The shoulders turn independently. The pinions trail behind the wrist.
  const beat=t*13, shoulder=Math.sin(beat), tip=Math.sin(beat-.68);
  for(const d of [-1,1]){
    const wrist=4+d*14*shoulder, end=d*33*tip, spread=d*(4+5*Math.cos(beat));
    c.beginPath();c.moveTo(-5,-2);c.quadraticCurveTo(4,wrist,-22,end);
    c.quadraticCurveTo(-17,end+spread,-15,end+spread*.45);
    c.quadraticCurveTo(-12,end*.75,-16,end*.78);
    c.quadraticCurveTo(-11,wrist*.55,-2,3);c.closePath();
    c.fillStyle=d<0?ink:feather;c.fill();c.lineWidth=1.2;c.strokeStyle=ink;c.stroke();
    if(Math.abs(tip)>.37)curve(c,[-4,0],[-7,wrist*.54],[-10,end*.57],[-17,end*.89],light,.9);
  }
  path(c,[[10,-2],[17,-1],[10,1],[7,5],[-6,4],[-26,12],[-13,1],[-31,-5],[-7,-2],[1,-4]],ink,ink,1.2);
  oval(c,5,-1,6,5,ink);oval(c,7,-2,1,1,light);
  curve(c,[7,2],[4,5],[-2,4],[-6,2],'#ffae77',2.1);
  c.restore();
}

export function drawResonance(c,act,clock,lights,flock){
  const age=clock-flock;
  for(const [i,[x,y,r]] of courtyards[act].entries()){
    const a=clock-lights[i], wave=Math.exp(-2.65*a);
    const idle=calm.matches?0:.1+.044*Math.sin(1.7*clock+i*1.8);
    radiance(c,x,y,r,idle+.67*wave);
    if(a>1.5||calm.matches)continue;
    // Five ascending arcs start at the soundboard and open under the eaves.
    for(let j=0;j<4;j++){
      const u=(a-j*.042)/(1.27+j*.02);
      if(u<0||u>1)continue;
      const sx=738+i*19, k=1-(1-u)**2;
      const px=sx+(i-2)*86*k+Math.sin(u*5+j*.43)*u*32;
      const py=551-(171+i*28)*k+67*u*u-21*Math.sin(j+u*5)*u;
      c.save();c.globalAlpha*=Math.sin(u*Math.PI)**.55;
      c.translate(px,py);c.rotate(j*1.7+u*4+i);
      if(j===0)blossom(c,0,0,10-4*u,'#fff0b9','#ad5531');
      else{
        c.beginPath();c.moveTo(0,7);c.bezierCurveTo(-8,-1,-3,-12,0,-7);
        c.bezierCurveTo(5,-11,7,1,0,7);c.fillStyle=j%2?'#ffbeae':'#ffd981';c.fill();
        c.strokeStyle='#b85a4e';c.lineWidth=.75;c.stroke();
      }
      c.restore();
    }
  }
  if(age<0||age>=3.5||calm.matches)return;
  // All five strings in one breath draw two swallows over the moon gate.
  for(let i=0;i<2;i++){
    const u=(age-i*.26)/3.22;
    if(u<=0||u>=1)continue;
    const x=act===2?895+475*u:528+746*u;
    const y=(act===2?340:311)-134*Math.sin(Math.PI*u)+i*42+20*Math.sin(u*11+i);
    c.save();c.globalAlpha*=Math.min(1,u*7,(1-u)*6);
    swallow(c,x,y,(i?.79:1.04)*(.86+.17*Math.sin(u*Math.PI)),.44*(2*u-1)+.28*Math.cos(u*11+i),age+i*.6);
    c.restore();
  }
}

export function drawTrialStrings(c,r,clock,lights,keys){
  const {x,y,w,h}=r,step=w/5;
  c.save();c.translate(x,y+h/2);
  const base=c.createLinearGradient(0,-h*.34,0,h*.34);
  base.addColorStop(0,'#61342aef');base.addColorStop(.35,'#3b221ced');base.addColorStop(1,'#281a18f5');
  scallop(c,-9,-h*.32,w+18,h*.64,13,base,'#bc8852');
  for(const sign of [-1,1]){
    line(c,6,sign*h*.264,w-6,sign*h*.264,'#eab865',1.2);
    line(c,9,sign*h*.225,w-9,sign*h*.225,'#9d6641',.9);
  }
  for(let i=0;i<5;i++){
    const a=clock-lights[i], hit=Math.exp(-5*a),cx=step*(i+.5);
    const tension=calm.matches?0:Math.sin(55*a)*hit*7;
    const R=Math.min(h*.338,step*.336);
    for(const dir of [-1,1]){
      curve(c,[cx,dir*6],[cx+step*.14,dir*6+tension],[cx+step*.32,dir*6+tension*.7],
        [cx+step*.5,dir*6],gilt,1.5);
      curve(c,[cx,dir*6],[cx-step*.14,dir*6-tension],[cx-step*.32,dir*6-tension*.7],
        [cx-step*.5,dir*6],gilt,1.5);
    }
    c.save();c.translate(cx,0);
    oval(c,0,0,R,R,hit>.2?'#9c3826':'#163834','#46211a',4);
    const dye=dyes[i];
    oval(c,0,0,R-.6,R-.6,null,dye,1.9);
    for(let j=0;j<8;j++){
      c.rotate(Math.PI*.25);
      oval(c,0,-R*.78,R*.115,1.2,dye);
    }
    if(keys)drawLabel(c,String(i+1),0,0,R*1.03,ivory,'center');
    else blossom(c,0,0,R*.59,dye,'#693825');
    if(hit>.02)radiance(c,0,0,R*2,hit*.77);
    c.restore();
  }
  c.restore();
}

export function drawDuet(c,duet,r,clock,lights,small){
  c.save();
  drawTrialStrings(c,r,clock,lights,true);
  for(let i=0;i<5;i++)drawLabel(c,L('宫商角徵羽'[i]),r.x+r.w*(i+.5)/5,r.y+r.h-7,small?29:22,dyes[i],'center');
  const x=r.x+r.w/2,step=r.w/5;
  if(duet.active>=0){
    const at=r.x+step*(duet.active+.5);
    const y=r.y+r.h/2;
    const hue=duet.answering?'#ffe3a3':'#efafbe';
    oval(c,at,y,60,60,null,hue,4);
    blossom(c,at,y-60,14,hue,'#b84331');
  }
  c.shadowColor='#210e0b';c.shadowBlur=8;
  const line=duet.title+'    '+duet.line;
  const size=small?36:29;
  c.font=size+'px '+(isEn()?englishFont:'"Theatre Kai",KaiTi,serif');
  c.lineWidth=5;c.strokeStyle='#411e17ca';c.textAlign='center';c.textBaseline='middle';
  c.strokeText(line,x,157,820);
  drawLabel(c,line,x,157,size,ivory,'center',820);
  const w=duet.phrase.length;
  for(let i=0;i<w;i++){
    const px=x+(i-(w-1)/2)*48;
    oval(c,px,202,16,16,'#1a302fb8',gilt,1.7);
    if(duet.step==='call'?i<duet.index:!duet.answering||i<duet.index)
      blossom(c,px,202,14,duet.step==='call'?'#ffb4a1':'#ffe1a4','#b84331');
  }
  c.restore();
}
