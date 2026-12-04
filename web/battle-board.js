import {clamp,line,oval,path,curve,light,glint,cream,gold,ink,jade,red} from './theatre-ink.js';
import {chargeEnd} from './battle-foes.js';

const bronze='#65442d', brass='#e0bf83', riverWax='#86c6ae', cinnabar='#df8263';
const combatInk={hurt:'#ffc0aa',guard:'#b3eed8','armour-break':'#ffdf98'};
const skillInkTone={charging:'#ecd6ac',cooldown:'#ead2bd',ready:'#b3eed8'};
function calligraphy(c,text,x,y,size,align='center',colour='#fff0c9'){
  c.save();c.font=size+'px "Theatre Kai", KaiTi, STKaiti, "Songti SC", serif';
  c.textAlign=align;c.textBaseline='middle';c.lineJoin='round';
  c.strokeStyle='#33271ddd';c.lineWidth=Math.max(2,size*.11);c.strokeText(text,x,y);
  c.fillStyle=colour;c.fillText(text,x,y);c.restore();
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
export function hud(c,b){
  let left=0,right=1600,bottom=900;
  if(typeof window!=='undefined'){
    const rect=c.canvas?.getBoundingClientRect?.();
    if(rect?.width>0&&rect.height>0){
      left=clamp(-rect.left*1600/rect.width,0,1600);
      right=clamp((window.innerWidth-rect.left)*1600/rect.width,left,1600);
      bottom=clamp((window.innerHeight-rect.top)*900/rect.height,0,900);
    }
  }
  const span=right-left,inset=Math.min(79,span*.075),y=bottom-65;
  const width=Math.min(188,span*.30);
  heroCord(c,b,left+inset,y,width);
  calligraphy(c,'气血　'+b.hp+' / '+b.maxHp,left+inset+15,y-21,19,'left');
  const canFight=b.outcome==='active'&&!b.open, center=(left+right)/2;
  if(canFight)calligraphy(c,'K '+b.skillLabel,left+inset+15,y+24,20,'left',skillInkTone[b.skillState]);
  if(canFight&&b.skillHint)calligraphy(c,b.skillHint,center,y+29,22);
  const notice=b.combatNotice;
  if(notice)calligraphy(c,notice.text,center,y-42,30,'center',combatInk[notice.kind]);
  const boss=b.boss;
  if(boss){
    bossCord(c,boss,right-inset-12,y,Math.min(215,span*.32));
    calligraphy(c,boss.name+'　'+boss.hp+' / '+boss.max,right-inset-10,y-21,19,'right');
    if(boss.guard){
      for(let j=0;j<3;j++){
        const x=right-inset-21-j*13;
        path(c,[[x-4,y+10],[x,y+7],[x+4,y+10],[x+3,y+15],[x,y+18],[x-3,y+15]],
          j<boss.guard?brass:'#57483a',bronze,1.25);
      }
    }
  }
  if(b.targetText)calligraphy(c,b.targetText,center,y-2,23);
}
export function verdict(c,b){
  const won=b.outcome==='victory',fade=won?1:clamp(b.age*2.1,0,1);
  c.save();c.globalAlpha*=fade;
  const wash=c.createRadialGradient(800,286,14,800,286,245);
  wash.addColorStop(0,won?'#46341caa':'#30271eaf');wash.addColorStop(1,'#30271e00');
  c.save();c.translate(800,286);c.scale(1,.51);c.translate(-800,-286);
  c.fillStyle=wash;c.fillRect(552,36,496,500);c.restore();
  for(const dir of [-1,1]){
    curve(c,[800+dir*75,267],[800+dir*110,260],[800+dir*125,274],[800+dir*150,264],brass,1.4);
    glint(c,800+dir*155,264,2.6,brass);
  }
  calligraphy(c,won?'得胜':'败阵',800,265,54);
  const sub=won?(b.fire?'芭蕉息火，山路重开':'金圈归掌，海潮已平'):'点击戏幕或按回车重试';
  if(won||b.age>=.65)calligraphy(c,sub,800,314,23);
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
