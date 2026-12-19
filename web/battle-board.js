import {clamp,line,oval,path,curve,light,glint,stick,cream,gold,jade,red} from './theatre-ink.js';
import {floor} from './theatre-base.js';
import {chargeEnd} from './battle-foes.js';
import {L,isEn} from './lang.js';
import {englishFont} from './english.js';

const bronze='#65442d', brass='#e0bf83', riverWax='#86c6ae', cinnabar='#df8263';
const combatInk={hurt:'#ffc0aa',guard:'#b3eed8','armour-break':'#ffdf98'};
const skillInkTone={charging:'#ecd6ac',cooldown:'#ead2bd',ready:'#b3eed8'};
function calligraphy(c,text,x,y,size,align='center',colour='#fff0c9',limit=1600){
  c.save();c.font=size+'px '+(isEn()?englishFont:'"Theatre Kai", KaiTi, STKaiti, "Songti SC", serif');
  c.textAlign=align;c.textBaseline='middle';c.lineJoin='round';
  const label=L(text);
  c.strokeStyle='#211712ab';c.lineWidth=Math.max(1.8,size*.086);c.strokeText(label,x,y,limit);
  c.fillStyle=colour;c.fillText(label,x,y,limit);
  const width=Math.min(limit,c.measureText(label).width);c.restore();
  return width;
}

// A cut paper corner, repeated at the ends of the painted lacquer tablets.
let paperLeaf;
function petal(c,x,y,dir){
  c.save();c.translate(x,y);c.scale(dir,1);
  paperLeaf??=new Path2D('M0 0 Q5 -8 14 0 Q5 8 0 0 Z M4 0 Q7 -3 11 0 Q7 3 4 0 Z');
  c.fillStyle=brass;
  for(const a of [-.78,0,.78]){
    c.save();c.rotate(a);c.fill(paperLeaf,'evenodd');c.restore();
  }
  c.restore();
}
function tablet(c,x,y,w,h,warm=false){
  const wash=c.createLinearGradient(0,y,0,y+h);
  wash.addColorStop(0,warm?'#64291fee':'#20433eef');
  wash.addColorStop(1,warm?'#391f1cf0':'#102826eb');
  const rim=(d,fill,stroke)=>{
    const a=x+d,z=x+w-d,t=y+d,v=y+h-d,s=14-d*.5;
    path(c,[[a+s,t],[z-s,t],[z,t+s],[z,v-s],[z-s,v],[a+s,v],[a,v-s],[a,t+s]],fill,stroke,1.2);
  };
  rim(0,wash,'#bb8f57');rim(5,null,'#eac88365');
  for(const dir of [-1,1])petal(c,dir===1?x+8:x+w-8,y+h/2,dir);
}

// A tapered length of dyed silk. Both the full thread and its empty tail remain visible on the set.
function silk(c,x,y,w,h,fill,lag,tone){
  c.save();c.translate(x,y);c.beginPath();c.moveTo(0,0);
  c.bezierCurveTo(5,-h*.54,10,-h*.56,w*.25,-h*.55);
  c.bezierCurveTo(w*.71,-h*.48,w*.90,-h*.40,w,0);
  c.bezierCurveTo(w*.89,h*.51,w*.64,h*.54,w*.22,h*.56);
  c.bezierCurveTo(8,h*.58,5,h*.48,0,0);c.closePath();
  c.strokeStyle='#382a20';c.lineWidth=3.4;c.stroke();
  c.strokeStyle=brass;c.lineWidth=1.65;c.stroke();
  c.fillStyle='#44372e';c.fill();c.clip();
  if(lag>fill){c.fillStyle='#e7bd8f';c.fillRect(0,-h,w*clamp(lag,0,1),2*h);}
  const dye=c.createLinearGradient(0,-h*.6,0,h*.7);
  dye.addColorStop(0,'#f6e4b7');dye.addColorStop(.30,tone);dye.addColorStop(.74,tone);
  dye.addColorStop(1,tone===riverWax?'#437868':'#98523c');
  c.fillStyle=dye;c.fillRect(0,-h,w*clamp(fill,0,1),2*h);c.restore();
}
function arc(c,x,y,r,start,end,colour,width){
  if(end<=start)return;
  c.beginPath();c.arc(x,y,r,start,end);c.strokeStyle=colour;c.lineWidth=width;c.stroke();
}
function heroCord(c,b,x,y,width){
  c.save();c.translate(x,y);
  const energy=clamp(b.energy/100,0,1),ready=b.skillState==='ready';
  // The long thread carries vitality. An incomplete gilt hoop carries the stored energy;
  // the woven motif catches light when its technique is available.
  silk(c,13,0,width,8,b.hp/b.maxHp,b.hpLag/b.maxHp,riverWax);
  const from=.28*Math.PI,to=1.99*Math.PI;
  arc(c,0,0,15.5,from,to,'#44332a',5.8);
  arc(c,0,0,15.5,from,to,'#a18c65',2.7);
  arc(c,0,0,15.5,from,from+(to-from)*energy,'#f1c771',3.3);
  const notch=from+(to-from)*b.cost/100;
  line(c,13*Math.cos(notch),13*Math.sin(notch),17.8*Math.cos(notch),17.8*Math.sin(notch),bronze,1.4);
  const ember=ready?'#ffe5a1':'#b19c73';
  if(b.fire){
    c.beginPath();c.moveTo(-6,9);c.bezierCurveTo(-9,-1,-5,-10,7,-11);
    c.bezierCurveTo(9,-3,5,6,-6,9);c.fillStyle=ready?'#749e77':'#585c49';c.fill();
    c.lineWidth=1.8;c.strokeStyle=ember;c.stroke();
    curve(c,[-7,11],[-3,4],[2,-4],[6,-8],ember,1.2);
    line(c,-2,3,4,2,ember,.9);line(c,0,-1,-2,-5,ember,.9);
  }else{
    oval(c,0,-1,8.5,7,null,bronze,3.9);oval(c,0,-1,8.5,7,null,ember,2.1);
    curve(c,[-6,4],[-10,13],[-13,5],[-15,9],bronze,3.4);
    curve(c,[-6,4],[-10,13],[-13,5],[-15,9],'#c56851',1.9);
  }
  const knot=b.dodgeCD>.04?'#6b6451':'#a8cbb4';
  curve(c,[-6,14],[-10,23],[-15,14],[-17,23],bronze,2.9);
  curve(c,[-6,14],[-10,23],[-15,14],[-17,23],brass,1);
  oval(c,-18.3,25.4,2.3,3,knot,bronze,1.15);
  c.restore();
}
function bossCord(c,e,x,y,width){
  c.save();c.translate(x,y);c.scale(-1,1);
  silk(c,0,0,width,8,e.hp/e.max,e.lag/e.max,cinnabar);
  // Bronze bindings divide the boss's thread into the same three passages as its movements.
  for(let j=1;j<3;j++){
    const xx=width*j/3;line(c,xx-1.1,-3.3,xx+1.1,3.3,bronze,2.8);
    line(c,xx-.4,-3.3,xx+1.4,3.0,brass,.85);
  }
  const body=12;
  oval(c,-body,0,10.4,9.6,'#674530',bronze,2.7);
  oval(c,-body,0,9.8,9.1,null,brass,1.25);
  if(e.key==='fire-bull'){
    for(const sign of [-1,1]){
      c.save();c.translate(-body+sign*5,-7);c.scale(sign,1);
      c.beginPath();c.moveTo(-.4,2);c.bezierCurveTo(4,-1,6,-4,7,-8);
      c.bezierCurveTo(9,-2,6,2,2.5,4);c.closePath();
      c.fillStyle='#cfaa72';c.fill();c.strokeStyle=bronze;c.lineWidth=1;c.stroke();c.restore();
    }
  }else{
    line(c,-body-8,-6,-body-11,-10,brass,1.1);line(c,-body+8,-6,-body+11,-10,brass,1.1);
    curve(c,[-body,9],[-body,14],[-body-5,12],[-body-5,16],brass,1.3);
  }
  // The first, second and third copper rivets light in succession.
  for(let j=0;j<3;j++)oval(c,-body+(j-1)*4.3,j===1?-3:2.2,1.75,1.85,j<=e.form?'#f5d196':'#92725b');
  c.restore();
}
function heroTablet(c,b,x,y){
  c.save();c.translate(x,y);
  const fighting=b.outcome==='active'&&!b.open;
  const h=fighting?82:64;
  tablet(c,0,-h/2,338,h);
  const barY=fighting?8:12;
  c.save();c.translate(49,barY-4);c.scale(1.22,1.22);
  heroCord(c,b,0,0,205);c.restore();
  calligraphy(c,'气血 '+b.hp+' / '+b.maxHp,72,barY-24,20,'left',b.hp<=25?'#ffb795':cream,170);
  if(fighting){
    const summary='K  '+b.skillBadge;
    calligraphy(c,summary,72,barY+14,19,'left',skillInkTone[b.skillState],174);
    const delay=b.dodgeCD>0;
    const mode='L  '+(isEn()?'Dodge':'闪');
    calligraphy(c,mode+(delay?'  '+Math.ceil(b.dodgeCD):''),304,barY-24,19,'right',delay?'#d0b59c':'#b9e3cc',94);
    const cleared=b.foes.length-b.alive().length;
    for(let i=0;i<b.foes.length;i++){
      const lit=i<cleared;
      oval(c,295-i*14,barY+14,4.4,4.4,lit?brass:'#153b37',brass,1.4);
    }
  }
  c.restore();
}
function bossTablet(c,boss,x,y){
  c.save();c.translate(x,y);
  tablet(c,0,-44,378,88,true);
  calligraphy(c,boss.name,34,-16,21,'left',cream,204);
  calligraphy(c,boss.hp+' / '+boss.max,341,-16,21,'right',cream,97);
  bossCord(c,boss,323,10,286);
  if(boss.guard){
    for(let j=0;j<3;j++){
      const xx=312-j*16;
      path(c,[[xx-5,24],[xx,21],[xx+5,24],[xx+4,30],[xx,34],[xx-4,30]],
        j<boss.guard?brass:'#57483a',bronze,1.2);
    }
  }
  c.restore();
}
function caption(c,text,y,size,colour,width){
  const mask=c.createLinearGradient(800-width*.7,0,800+width*.7,0);
  mask.addColorStop(0,'#131a1900');mask.addColorStop(.34,'#131a199e');
  mask.addColorStop(.66,'#131a199e');mask.addColorStop(1,'#131a1900');
  oval(c,800,y,width*.7,size*1.04,mask);
  const span=calligraphy(c,text,800,y,size,'center',colour,width);
  for(const dir of [-1,1]){
    const x=800+dir*(span/2+19);
    glint(c,x,y,3.7,brass);
    curve(c,[x+dir*8,y],[x+dir*26,y-7],[x+dir*36,y+5],[x+dir*56,y-2],brass,1.4);
  }
}
const coarse=()=>typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches;
function touchHud(c,b){
  if(b.outcome!=='active'||b.transition)return;
  // A held finger covers the target itself. Let a small ring above it fill
  // until the cast, and leave a quick tap completely clear.
  const charge=b.castProgress;
  if(charge>.2&&b.skillState==='ready'){
    const e=b.heldTarget,x=b.screen(e.x),y=e.y-(e.h||30)-61;
    oval(c,x,y,20,20,'#23160c9c',bronze,2);
    arc(c,x,y,18,-Math.PI/2,Math.PI*(2*charge-.5),cream,4);
    glint(c,x,y,6,cream);
  }
  // The portrait readout lives outside the set. On landscape keep only the
  // two silk cords, clear of the pause button and both thumb controls.
  if(matchMedia('(orientation:portrait)').matches)return;
  const boss=b.boss;
  c.save();c.translate(82,74);c.scale(1.97,1.97);
  heroCord(c,b,0,0,175);
  if(boss){
    bossCord(c,boss,622,0,175);
    for(let i=0;i<boss.guard;i++)oval(c,612-i*12,12,3.4,3.4,brass,bronze,1.5);
  }
  c.restore();
  const en=isEn();
  let prompt='';
  if(b.open)prompt=b.fire?(en?'Take fan':'收扇'):(en?'Take ring':'收圈');
  else if(b.phase==='crests'&&b.act===0&&b.age<3)prompt=b.fire?(en?'Tap flame':'点火印'):(en?'Tap tide':'点潮眼');
  else if(b.act===0&&b.age<2.6&&!b.stats.attacks&&!b.heldTarget&&!b.queue)
    prompt=en?'Tap foe · Hold to cast':'点敌 · 长按出招';
  if(prompt)caption(c,prompt,79,34,cream,365);
}
export function hud(c,b){
  if(coarse())return touchHud(c,b);
  const boss=b.boss,notice=b.combatNotice;
  const active=b.outcome==='active';
  const text=b.cue(false);
  heroTablet(c,b,40,821);
  if(boss)bossTablet(c,boss,1182,820);
  if(!active||!text)return;
  const colour=notice?combatInk[notice.kind]:cream;
  caption(c,text,822,26,colour,570);
}
// The hoops trace the same arc as the moving ring. Keep the trail behind the tip
// so the player can read the point of contact against a cluster of enemies.
export function techniqueInk(c,b,hand){
  c.save();
  if(!b.fire){
    const r=b.flying,a=r.recall;
    let x=b.screen(r.x),y=r.y;
    for(let i=1;i<=10;i++){
      const age=a.age-i*.014,pos=b.recallAt(age,hand);
      const nx=b.screen(pos.x),ny=pos.y;
      c.globalAlpha=(11-i)*.085;
      line(c,x,y,nx,ny,gold,11-i);line(c,x,y+5,nx,ny+5,cream,2);
      if(i%4===0)oval(c,nx,ny,22-i*.7,14,null,cream,2.8);
      x=nx;y=ny;
      if(age<=0)break;
    }
    c.restore();return;
  }
  const p=b.plunge,t=clamp((p.age-.12)/.19,0,1),recovery=clamp((p.age-.36)/.16,0,1);
  const angle=-1.55+2.85*t*t-2.22*recovery;
  c.save();c.translate(hand.x,hand.y);c.scale(p.dir,1);
  c.globalAlpha=.87*(1-recovery);
  for(let i=0;i<3;i++)arc(c,0,0,149-i*9,Math.max(-1.55,angle-2+i*.27),angle,i===1?cream:gold,i===1?4:2);
  c.restore();
  stick(c,hand,p.dir,angle);
  if(p.impact){
    const u=clamp((p.age-.31)/.21,0,1),reach=54+107*Math.sqrt(u);
    c.translate(b.screen(p.impact),floor);c.globalAlpha=1-u;
    oval(c,0,-4,reach,reach*.097,null,gold,3);
    for(const dir of [-1,1]){
      c.save();c.scale(dir,1);
      curve(c,[0,-3],[53,-9],[reach,-77],[reach,-31],cream,3);
      curve(c,[reach,-31],[reach,-10],[reach-40,-23],[reach-17,-36],cream,2);
      glint(c,reach*.76,-39-u*40,8,gold);
      c.restore();
    }
  }
  c.restore();
}
export function verdict(c,b){
  const won=b.outcome==='victory',fade=won?1:clamp(b.age*2.1,0,1);
  const small=coarse();
  c.save();c.globalAlpha*=fade;
  c.translate(800,small?235:248);
  if(small){
    const scale=matchMedia('(orientation:portrait)').matches?2.3:1.52;
    c.scale(scale,scale);
  }
  tablet(c,-268,-74,536,148,!won);
  const width=calligraphy(c,won?'得胜':'败阵',0,-20,isEn()?42:49);
  for(const dir of [-1,1]){
    const x=dir*(width/2+24);
    curve(c,[x,-20],[x+dir*27,-28],[x+dir*47,-11],[x+dir*73,-22],brass,1.55);
    glint(c,x+dir*79,-22,3.4,brass);
  }
  const sub=won?(b.fire?'芭蕉息火，山路重开':'金圈归掌，海潮已平'):small?(isEn()?'Tap to retry':'轻点再战'):'点击戏幕或按回车重试';
  if(won||b.age>=.65)calligraphy(c,sub,0,34,23,'center','#f9e1bc',455);
  c.restore();
}
export function drawDeparture(c,b,e){
  const t=clamp((b.time-e.started)/e.life,0,1),x=b.screen(e.x),y=e.y;
  if(t===1)return;
  const ease=1-(1-t)*(1-t),travel=e.boss?34:60;
  b.sprite(c,e.key,x+e.dir*travel*ease,y-22*Math.sin(t*Math.PI)+10*t,e.h,
    e.face>0,e.dir*(e.boss?.28:.47)*ease,Math.max(0,1-t*t));
  c.save();c.globalAlpha*=Math.sin(t*Math.PI);
  const count=e.boss?9:6,cy=y-e.h*.48;
  for(let i=0;i<count;i++){
    const angle=Math.PI*2*i/count+(b.fire?.42:.12),radius=14+(e.boss?104:66)*ease;
    const px=x+Math.cos(angle)*radius,py=cy+Math.sin(angle)*radius*.62-28*t;
    if(b.fire){
      c.save();c.translate(px,py);c.rotate(angle+t*1.25);
      path(c,[[-5,1],[0,-3],[9,-1],[2,3]],i%2?gold:red,brass,.75);c.restore();
    }else{
      curve(c,[px-6,py+3],[px-1,py+4],[px+1,py-5],[px+6,py-2],i%2?jade:cream,1.9);
      oval(c,px+7,py-3,1.2,1.2,brass);
    }
  }
  c.restore();
}
export function crest(c,x,y,o,t,fire){
  c.save();c.translate(x,y+Math.sin(t*2.1)*2.6);
  if(fire){
    c.beginPath();c.moveTo(-2,19);c.bezierCurveTo(-19,14,-20,1,-12,-9);
    c.bezierCurveTo(-14,0,-8,3,-8,3);c.bezierCurveTo(0,-7,6,-19,5,-30);
    c.bezierCurveTo(22,-19,10,-6,14,-3);c.bezierCurveTo(17,-5,20,-10,20,-12);
    c.bezierCurveTo(27,4,14,19,-2,19);c.closePath();
    c.fillStyle='#b75636';c.fill();c.strokeStyle='#6c3c29';c.lineWidth=2.6;c.stroke();
    c.strokeStyle='#e6b765';c.lineWidth=1.15;c.stroke();
    c.beginPath();c.moveTo(0,15);c.bezierCurveTo(-8,11,-10,7,-4,0);
    c.bezierCurveTo(-4,6,0,5,0,5);c.bezierCurveTo(5,0,7,-8,7,-11);
    c.bezierCurveTo(14,1,9,12,0,15);c.fillStyle='#f1cb79';c.fill();
    const flicker=(t*.77)%1;
    oval(c,7+Math.sin(t*3.4)*5,-31-11*flicker,1.3,2.3,'#e8bd75');
  }else{
    // Overlapping open crescents read as a whirl in the tide, including at stalling water.
    c.rotate(-.18+.11*Math.sin(t*1.5));
    for(let i=0;i<2;i++){
      c.save();c.rotate(i*Math.PI);c.beginPath();
      c.moveTo(-30,9);c.bezierCurveTo(-13,5,-15,-16,5,-17);
      c.bezierCurveTo(18,-18,24,-10,20,-5);c.bezierCurveTo(19,-14,6,-15,-1,-7);
      c.bezierCurveTo(-9,4,-13,14,-30,9);c.closePath();
      c.fillStyle=i?'#66a494':'#438678';c.fill();c.strokeStyle='#644d34';c.lineWidth=2.5;c.stroke();
      c.strokeStyle='#e3c289';c.lineWidth=1.15;c.stroke();c.restore();
    }
    oval(c,0,0,4.3,4.3,'#e7c985','#715736',1.2);
  }
  if(o.high){oval(c,0,28,1.1,2.3,'#e2c389');oval(c,0,34,1.1,2.1,'#ba9763');}
  c.restore();
}
export function foeHealth(c,x,y,e,near){
  if(e.boss||(!near&&e.hp>=e.max&&!e.tele))return;
  const w=58;
  silk(c,x-w/2,y-7,w,4.2,e.hp/e.max,e.lag/e.max,cinnabar);
  if(e.armour>0){
    for(let i=0;i<e.armour;i++)oval(c,x-w/2+7+i*7,y-14,1.7,1.7,brass,bronze,.8);
  }
}
export function warning(c,b,e,x){
  if(e.tele<=0)return;
  const t=clamp(1-e.tele/e.wind,0,1);
  const stain=b.fire?'#d45c3993':'#589e9aa1',near=e.y-e.h*.58;
  light(c,x+e.face*30,near,22+7*t,b.time*2,t>.75?cream:gold);
  if(['burrow','rush','ram','rush2','rushEcho'].includes(e.move)){
    const end=b.screen(chargeEnd(e)),notch=end-e.face*16;
    path(c,[[x,702],[notch,702],[notch,697],[end,705],[notch,711],[x,710]],stain,null);
  }else if(e.move==='fall'){
    for(const point of e.marks){
      const xx=b.screen(point);oval(c,xx,707,42,7,null,stain,3);
      line(c,xx,643,xx,687,'#f3c77a',2);glint(c,xx,689,5,cream);
    }
  }else if(e.move==='drum'||e.move==='doubleDrum'||e.move==='drumEcho'){
    for(let k=0;k<2;k++)oval(c,x,704,37+(t+k*.45)*52,6+(t+k*.45)*6,null,stain,3);
  }else{
    const y=709-(e.move==='ember'?156:44);
    for(let n=1;n<5;n++){
      glint(c,x+e.face*n*33,y,2+t*2,stain);
      if(e.boss&&e.form>=1)glint(c,x+e.face*n*29,567,1.8+t*1.4,stain);
    }
  }
}
export function projectile(c,b,p){
  const x=b.screen(p.x),d=Math.sign(p.vx)||1;
  if(p.type==='fall'){
    curve(c,[x-9,p.y-46],[x+13,p.y-31],[x-9,p.y-15],[x,p.y],red,7);glint(c,x,p.y,11,gold);
  }else if(p.type==='wave'){
    curve(c,[x-d*42,p.y+12],[x-d*14,p.y+13],[x-d*9,p.y-42],[x+d*5,p.y-17],jade,7);
    curve(c,[x-d*26,p.y+7],[x-d*6,p.y-4],[x-d*7,p.y-24],[x+d*4,p.y-17],cream,2.6);
  }else{
    curve(c,[x-d*38,p.y+7],[x-d*24,p.y-14],[x-d*10,p.y+4],[x,p.y],b.fire?red:jade,5);oval(c,x,p.y,8,6,cream);
  }
}
export function skillInk(c,b,palm){
  if(!b.spell)return;
  const p=b.spell;const t=p.age/p.span,d=p.dir;
  c.save();c.globalAlpha*=Math.min(1,4*(1-t));
  if(b.fire){
    for(let j=0;j<3;j++){
      let r=(67+j*79+t*166),xx=b.screen(p.x)+d*r;
      curve(c,[xx-d*70,p.y-51-j*9],[xx+d*23,p.y-82],[xx+d*88,p.y+j*8],[xx-d*26,p.y+79+j*9],j===1?cream:jade,3+j);
    }
  }else{
    for(let j=0;j<2;j++){
      const r=(45+71*j+t*146),x=b.screen(p.x)+d*(31+49*j);
      c.beginPath();c.ellipse(x,p.y,r,32+17*j,.24*d,t*8+j,t*8+4.9+j);
      c.strokeStyle=j?red:gold;c.lineWidth=j?9:3;c.stroke();
    }
    curve(c,[palm.x,palm.y],[palm.x-24*d,palm.y-31],[b.screen(p.x)-28*d,p.y+41],[b.screen(p.x),p.y],red,3);
  }c.restore();
}
