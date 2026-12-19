import {Stage,floor,horizontal,upKeys,downKeys,actionKeys,vertical} from './theatre-base.js';
import {clamp,toward,pt,oval,curve,path,ring,stick,fan,light,glint,directions as arrow,cream,gold,jade,red} from './theatre-ink.js';
import {chargeEnd,makeWave,tickFoes} from './battle-foes.js';
import {hud,crest,foeHealth,warning,projectile,skillInk,drawDeparture,verdict,techniqueInk} from './battle-board.js';
import {guardMark,drawRipples} from './battle-imprints.js';
import {L,isEn} from './lang.js';
import {Passage} from './battle-passage.js';

const gateX=1850;
const rushes=new Set(['rush','rush2','rushEcho','burrow','ram']);
const guardSpan=.46;
const castDelay=.58;
const reducedMotion=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)');
const coarse=typeof matchMedia==='function'&&matchMedia('(pointer: coarse)');
const edgeY=355;
// Size the hit area in logical stage units, keeping a finger-sized minimum even
// when the portrait camera pulls back to fit two widely separated opponents.
function touchRadius(){
  return coarse?.matches?clamp(24*Math.max(1600/innerWidth,900/innerHeight),70,119):0;
}
function ease(x){
  const u=clamp(x,0,1);return u*u*(3-2*u);
}
const directions=[
  ['J 飞圈，K 绫卷，L 闪身。方向键行走，向上跳；也可直接点水怪。','虾将先亮枪，再送出低浪。离地越浪，回圈仍能擦中身后敌影。','鼓龟三更换鼓。看地面水纹跃过鼓潮，混天绫能震开龟甲。'],
  ['J 连棍，K 芭蕉风，L 闪身。方向键行走，向上跳；也可直接点火怪。','飞蛾吐高焰，赤狐贴地扑。可压低身子，或迎着火头扇回去。','赤焰牛王有三套身法。看角前亮线让冲路，见脚下火圈就换位。']
];
export class Battle extends Stage{
  start(){
    const cp=this.api.resumeCheckpoint;
    if(cp?.edition==='passage'&&[1,2].includes(cp.act)){
      this.act=cp.act;this.hp=clamp(Number(cp.hp)||65,1,100);this.energy=clamp(Number(cp.energy)||0,0,100);
      this.carriedStats=cp.stats;
    }
    this.api.act?.(this.act);this.begin();
  }
  begin(){
    if(this.act&&!this.carriedStats)this.api.saveCheckpoint?.({
      key:this.id,version:1,edition:'passage',act:this.act,hp:this.hp,energy:this.energy,stats:this.stats
    });
    this.fire=this.id==='wukong';this.playerX=this.act?278:347;this.slowCamera=0;this.walkSpeed=this.lift=this.vy=0;
    this.face=1;this.wave=0;this.foes=makeWave(this,0);this.shots=[];this.seals=[];this.particles=[];
    this.plunge=this.flying=this.spell=this.queue=null;this.open=false;this.wait=this.attack=this.stun=this.dashing=0;
    this.outcome='active';this.restarting=false;this.impact=0;this.impactDir=0;this.departures=[];
    this.dodgeCD=this.skillCD=0;this.ward=.85;this.crouch=false;this.guardDepth=0;this.landed=-1;this.combo=0;this.chain=0;
    this.skillHintUntil=0;this.lastImpact=null;
    this.swing??=0;this.maxHp=100;this.hp=this.act?Math.min(this.maxHp,this.hp+35):this.maxHp;this.hpLag=this.hp;
    this.energy=this.act?Math.min(100,this.energy+18):52;this.cost=this.fire?37:34;
    this.stats??={defeated:0,hits:0,power:0,dodges:0,clean:0,blocks:0,parries:0,rescues:0,reflections:0,seals:0,shells:0,attacks:0,breaksByHits:0,breaksByCrests:0,bossForms:[],recalls:0,plunges:0,recallHits:0,plungeHits:0,onBeat:0,borrowedWind:0,roadSaved:0};
    if(this.carriedStats){
      for(const k of Object.keys(this.stats)){
        const saved=this.carriedStats[k];
        if(k==='bossForms'?Array.isArray(saved):Number.isFinite(saved))this.stats[k]=saved;
      }
      this.carriedStats=null;
    }
    this.flourishUntil=0;this.passage=null;
    this.parry=null;this.guardRest=0;this.counterFlash=null;
    this.ripples=[];this.stepMark=this.playerX;this.wasAirborne=false;
    this.lastWalk=0;this.heldTarget=null;this.sweepDir=1;
    this.phaseTo(0,'fight',directions[Number(this.fire)][this.act]);this.focusAt();
  }
  alive(){return this.foes.filter(e=>e.hp>0);}
  subjects(){
    if(this.phase==='counter')return this.seals.filter(s=>s.hp).slice(0,1);
    return this.phase==='crests'?this.seals.filter(s=>s.hp):this.alive();
  }
  focusAt(){
    const nearest=this.subjects().sort((a,b)=>Math.abs(this.playerX-a.x)-Math.abs(this.playerX-b.x))[0];
    this.focus=nearest?pt(nearest.x,nearest.h?nearest.y-nearest.h*.53:nearest.y):pt(gateX,546);
  }
  startCrests(){
    this.shots=[];this.queue=this.heldTarget=this.parry=this.spell=this.flying=this.plunge=null;
    this.wait=this.dashing=this.attack=this.impact=0;
    this.crouch=this.basicActive=false;this.lastImpact=null;
    this.phaseTo(1,'crests');this.passage=new Passage(this);
    this.hint(this.passage.prompt);this.focusAt();
  }
  spawnNext(){
    this.seals=[];this.passage=null;
    this.wave=1;this.shots=[];this.queue=null;this.heldTarget=null;this.foes=makeWave(this,1);
    const boss=this.foes.find(e=>e.boss);
    if(boss){
      this.stats.bossForms.push(1);this.energy=Math.min(100,this.energy+20);
      this.hp=Math.min(this.maxHp,this.hp+15);this.hpLag=Math.max(this.hpLag,this.hp);
      this.sparkAt(this.playerX,floor-115,jade,.72);
    }
    this.phaseTo(2,'fight',boss?directions[Number(this.fire)][2]:this.fire?'第二阵已到。看地上火线起跳，芭蕉风可将飞焰推回敌阵。':'水纹分开，第二阵从右岸过来。绕出前钳，再将飞圈掷回潮心。');
    this.sound('gong');this.focusAt();
  }
  bossCounter(e){
    this.queue=this.heldTarget=null;this.shots=[];this.spell=null;
    e.guard=3;
    // A real pair of scenery targets, in order. The boss keeps performing the new pattern.
    // The first lies on the quieter side of the stage, drawing the next crossing through the fight.
    const farLeft=this.playerX>1050;
    const side=farLeft?[785,1440]:[1510,815];
    this.seals=side.map((x,i)=>({id:'counter'+e.form+'-'+i,x,y:floor-(i===e.form%2?282:135),
      hp:1,high:i===e.form%2,visible:true,clock:i*1.67}));
    const msg=this.fire?e.form===1?'牛王引来两处地火。循亮起次序扑灭火芯，再趁收招近身。':'牛王踏出连焰。先破远处风眼，再回身挑开另一处。':
      e.form===1?'双潮鼓合。先循岸边金眼解第一道，再折返破里眼。':'鼓甲再合。空中的眼要跳起套，另一道随后显形。';
    this.phaseTo(2,'counter',msg);this.sparkAt(e.x,e.y-e.h*.62,gold,.63);this.focusAt();
  }
  counterBroken(byHits=false){
    this.stats[byHits?'breaksByHits':'breaksByCrests']++;
    this.seals=[];const e=this.boss;if(e){e.guard=e.armour=0;e.run=e.tele=e.echo=0;e.reel=1.95;e.rest=2.05;}
    const opening=byHits?'连击破护，趁敌收势追击。':this.fire?'风眼已灭，牛王失势。贴身接棍或借扇追击。':'双眼相合，鼓龟露出背鼓。此时飞圈和混天绫打得最重。';
    this.showImpact('armour-break','破防 · 趁势追击',1.5);
    this.phaseTo(2,'fight',opening);this.focusAt();
  }
  openGate(){
    this.open=true;this.shots=[];this.queue=null;this.heldTarget=null;this.goal=null;
    this.phaseTo(3,'gate',this.fire?'火道已清。走近右边的芭蕉扇，点扇或按 J 收阵。':'浪门已开。走近右边的金色潮眼，点潮眼或按 J 收圈。');
    this.sound('light');this.focusAt();
  }
  get boss(){return this.foes.find(e=>e.boss&&e.hp);}
  get skillState(){
    if(this.skillCD>0)return 'cooldown';
    return this.energy<this.cost?'charging':'ready';
  }
  get skillLabel(){
    const skill=this.fire?'芭蕉风':'混天绫';
    if(this.skillState==='cooldown')return skill+' · 冷却 '+Math.ceil(this.skillCD)+' 秒';
    if(this.skillState==='charging')return skill+' · 蓄势 '+Math.floor(this.energy)+'/'+this.cost;
    return skill+' · 已就绪';
  }
  get skillHint(){return this.time<this.skillHintUntil?(isEn()?'Hit or block to charge':'攻防蓄势'):'';}
  get skillBadge(){
    if(this.skillState==='ready')return isEn()?'Ready':'可用';
    if(this.skillState==='cooldown')return Math.ceil(this.skillCD)+(isEn()?'s':' 秒');
    return Math.floor(this.energy)+'/'+this.cost;
  }
  techniqueHint(touch=false){
    if(this.outcome!=='active'||this.open||this.transition)return '';
    const en=isEn();
    if(this.time<this.flourishUntil)return this.fire?(en?'Slam':'劈棍'):(en?'Recall':'回圈');
    if(this.phase!=='fight'||this.boss||this.act!==0||this.age>12)return '';
    if(this.fire){
      if(this.stats.plunges)return '';
      return en?'↑ ↓   Slam':'↑ ↓  劈棍';
    }
    if(this.stats.recalls)return '';
    if(touch)return en?'Act ×2   Recall':'演 ×2  回圈';
    return en?'J ×2   Recall':'J ×2  回圈';
  }
  cue(touch=false){
    if(this.outcome!=='active'||this.transition)return '';
    if(this.passage)return this.passage.prompt;
    const en=isEn();
    if(this.parry)return en?'Guard':'格挡';
    if(this.threat())return touch?(en?'↓  or tap shield':'↓ 或点盾'):(en?'↓  Parry':'↓  反击');
    const n=this.combatNotice;
    if(n){
      if(n.kind==='hurt')return en?'Hit  −'+n.loss:'受击  −'+n.loss;
      if(n.kind==='guard')return n.loss?(en?'Block  −'+n.loss:'格挡  −'+n.loss):(en?'Riposte':'反击');
      return en?'Armour broken':'破甲';
    }
    if(this.open||this.phase!=='fight')return L(this.targetText);
    if(this.skillHint)return this.skillHint;
    if(this.age<3&&this.act===0&&!this.stats.attacks&&!this.flourishUntil){
      if(touch)return en?'Tap foe · Hold to cast':'点敌 · 长按出招';
      return en?'J  Strike     ↑  Jump     ↓  Block':'J  攻　↑  跃　↓  守';
    }
    return this.techniqueHint(touch);
  }
  get combatNotice(){return this.lastImpact?.until>this.time?this.lastImpact:null;}
  get targetText(){
    if(this.outcome!=='active')return '';
    if(this.passage)return this.passage.prompt;
    if(this.open){
      if(Math.abs(this.playerX-gateX)<153)return this.fire?'点扇或按 J 收阵':'点圈或按 J 收阵';
      return this.fire?'到右侧收芭蕉扇　→':'到右侧收乾坤圈　→';
    }
    if(this.phase==='counter'){
      const seal=this.seals.find(s=>s.hp);
      if(!seal)return '';
      const aim=(seal.high?'跃起':'近身')+(this.fire?'破火印':'套潮眼');
      return aim+'，或连击破护';
    }
    if(this.boss)return this.fire?'降伏赤焰牛王':'降伏震海鼓龟';
    if(this.act===0&&!this.stats.defeated&&this.age<6)return this.fire?'击退山妖　点敌交手，长按出招':'击退海妖　点敌交手，长按出招';
    return (this.fire?'击退山妖':'击退海妖')+'　'+(this.foes.length-this.alive().length)+'/'+this.foes.length;
  }
  retry(){
    if(this.age<.65||this.restarting)return;
    this.restarting=true;
    if(this.api.restart){this.api.restart();return;}
    this.cancel();this.act=0;this.time=this.stride=this.swing=0;this.stats=null;this.start();
  }
  cancelAction(){this.parry=null;this.queue=null;this.heldTarget=null;this.lastWalk=0;}
  edge(code){
    if(this.passage){this.passage.key(code);return;}
    if(this.outcome==='defeat'){if(actionKeys.includes(code))this.retry();return;}
    if(upKeys.includes(code))this.jump();
    else if(downKeys.includes(code)){
      if(this.lift)this.dive();else this.armGuard();
    }
    else if(code==='KeyK')this.skill();
    else if(code==='KeyL')this.dodge();
    // Only a fresh press can steer a throw. Holding J keeps the original cadence.
    else if(actionKeys.includes(code)&&!this.recall())this.perform();
  }
  jump(){
    if(this.lift||this.stun||this.plunge)return;
    this.parry=null;this.vy=this.fire?584:654;this.lift=.1;this.sound('wood');
  }
  dodge(){
    if(this.dodgeCD||this.transition)return;
    this.plunge=this.parry=null;
    this.queue=null;this.goal=null;this.stun=0;this.dashing=.30;this.dashDir=this.lastWalk||this.face;
    this.dodgeCD=this.fire?1.34:1.17;this.ward=Math.max(this.ward,.39);
    if(!this.lift)this.ripple(this.playerX,.6);
    this.stats.dodges++;this.dodgeReward=false;this.sound('water');
  }
  skill(){
    if(this.transition||this.open||this.outcome!=='active'||this.skillState==='cooldown')return;
    if(this.skillState==='charging'){this.skillHintUntil=this.time+2.4;return;}
    this.skillHintUntil=0;this.plunge=null;
    this.energy-=this.cost;this.skillCD=this.fire?4.5:4.1;this.stats.power++;this.swing++;
    this.spell={x:this.playerX+(this.fire?88:114)*this.face,y:floor-this.lift-139,dir:this.face,
      age:0,span:this.fire?.67:1.05,pulses:0,seq:this.swing};
    this.attack=this.attackDuration=this.fire?.47:.36;this.basicActive=false;this.wait=Math.max(this.wait,.44);this.ward=Math.max(this.ward,.16);
    this.ripple(this.spell.x,1.25);
    this.sound(this.fire?'water':'light');
  }
  perform(){
    if(this.stun||this.wait||this.transition)return;
    if(this.open&&Math.abs(this.playerX-gateX)<153){
      if(this.act===2)this.outcome='victory';
      this.actEnd(this.fire?'火口熄灭，芭蕉扇合在掌中。':'乾坤圈归掌，水道让开。',1.55);return;
    }
    if(!this.fire&&this.flying)return;
    this.swing++;this.stats.attacks++;this.combo=this.chain>0?(this.combo+1)%3:0;this.chain=1.27;
    this.attack=this.attackDuration=this.fire?.41:.38;this.basicActive=true;this.wait=this.fire?(this.combo===2?.60:.47):.77;this.sweepDir=this.face;
    if(!this.fire){
      const hand=this.hand();
      this.flying={x:hand.x+this.slowCamera,y:hand.y,ox:hand.x+this.slowCamera,oy:hand.y,dir:this.face,t:0,seq:this.swing};
    }
    this.sound(this.fire?'wood':'light');
  }
  recall(){
    const r=this.flying;
    if(!r||r.t>=.56||r.turn||this.stun||this.open||this.transition)return false;
    // A quick double tap is buffered until the ring clears the first line.
    r.turn=true;
    this.stats.recalls++;this.flourishUntil=this.time+.92;
    return true;
  }
  recallAt(age,hand){
    // Jumping or reversing direction moves the endpoint of the same low arc.
    const a=this.flying.recall,t=clamp(age/.30,0,1),back=t*t*(3-2*t);
    return pt(a.x+(hand.x+this.slowCamera-a.x)*back,a.y+(hand.y-a.y)*back+140*Math.sin(t*Math.PI));
  }
  dive(){
    if(!this.fire||!this.lift||this.open||this.dashing||this.stun||this.spell||this.plunge||this.transition)return false;
    this.plunge={dir:this.face,x:this.playerX,height:this.lift,age:0,seq:++this.swing};
    this.stats.plunges++;this.stats.attacks++;
    this.queue=this.heldTarget=this.goal=null;
    this.attack=this.vy=this.walkSpeed=0;this.basicActive=false;
    this.wait=Math.max(this.wait,.64);this.flourishUntil=this.time+.95;
    return true;
  }
  tickDive(dt){
    const p=this.plunge;
    p.age+=dt;
    if(p.age>=.52){this.plunge=null;return;}
    if(p.impact)return;
    // Raise the rod, then accelerate the puppet towards the staff tip.
    const t=Math.min(1,p.age/.31);
    this.face=p.dir;
    this.playerX=clamp(p.x+83*t*p.dir,165,1980);
    this.slowCamera=toward(this.slowCamera,clamp(this.playerX-711,0,450),585*dt);
    this.lift=p.height*(1-t*t)+Math.sin(Math.PI*t)*28;
    if(t<1)return;
    this.lift=0;
    p.impact=this.playerX+p.dir*136;
    this.ripple(p.impact,1.55);this.sound('wood');this.sparkAt(p.impact,floor-8,gold,.36);
    for(const e of this.foes){
      if(!e.hp||Math.abs(e.x-p.impact)>161||e.y<floor-108)continue;
      this.damage(e,11,'d'+p.seq,'heavy');this.stats.plungeHits++;
    }
    for(const s of this.seals)if(Math.abs(s.x-p.impact)<155)this.hitCrest(s,'heavy',floor-118,75);
  }
  down(x,y,button){
    if(this.passage){this.passage.down(x,y);return;}
    if(this.outcome==='defeat'){if(!button)this.retry();return;}
    const world=x+this.slowCamera;
    if(button===2){this.heading(world);this.dodge();return;}
    const radius=touchRadius();
    if(this.drag){this.drag.started=this.time;this.drag.radius=radius;}
    if(this.plunge)return;
    // The tappable offstage arrow sits above the thumb controls.
    const focusX=this.screen(this.focus.x);
    if(radius&&(focusX<90||focusX>1510)&&Math.abs(y-edgeY)<radius&&
      Math.abs(x-(focusX<90?125:1475))<radius+36){
      if(this.open)this.queue={gate:true,x:gateX};
      else this.queue=this.subjects().find(e=>e.x===this.focus.x);
      if(this.queue){this.driveQueue();return;}
    }
    // The cue is pinned just below the stance, outside the enemy hit boxes.
    if(Math.hypot(world-this.playerX-this.face*66,y-floor-33)<(radius||48)&&this.armGuard()){
      if(this.drag)this.drag.guarding=true;
      return;
    }
    if(this.flying&&Math.hypot(world-this.flying.x,y-this.flying.y)<(radius||62)&&this.recall())return;
    if(this.open&&Math.abs(world-gateX)<158&&y>367&&y<floor+43){
      this.queue={gate:true,x:gateX};this.driveQueue();return;
    }
    const targets=this.phase==='counter'?[...this.subjects(),this.boss]:this.subjects();
    // Pick by distance in both axes on touch; a high seal may overlap the boss.
    const distance=e=>radius?Math.hypot(e.x-world,e.y-(e.h||0)*.5-y):Math.abs(e.x-world);
    const hit=targets.filter(e=>{
      if(!e)return false;
      const dx=Math.abs(world-e.x),dy=y-e.y;
      if(!e.h)return dx<Math.max(67,radius)&&dy>-Math.max(61,radius)&&dy<Math.max(60,radius);
      return dx<Math.max(64,e.h*.41,radius)&&dy>-e.h-Math.max(33,.5*radius)&&dy<Math.max(24,.4*radius);
    }).sort((a,b)=>distance(a)-distance(b))[0];
    if(hit){this.queue=hit;this.heldTarget=hit;this.driveQueue();return;}
    this.queue=null;this.heldTarget=null;
    if(this.fire&&this.lift&&y>=floor-26){this.heading(world);if(this.dive())return;}
    if(!this.fire&&!this.flying&&!this.open){
      const h=this.hand();
      if(Math.hypot(x-h.x-this.face*19,y-h.y+6)<43){this.perform();return;}
    }
    if(y<353){this.heading(world);this.jump();this.go(world);return;}
    if(Math.abs(world-this.playerX)<73&&y<floor-22){if(!this.recall())this.perform();return;}
    this.go(world);
  }
  moved(x,y,dx,dy){
    if(this.passage){this.passage.move(x,y);return;}
    if(this.outcome==='defeat'||this.plunge||this.drag.guarding)return;
    const sideways=x-this.drag.fromX,slop=this.drag.radius||0;
    if(!this.open&&!this.drag.slipped&&Math.abs(sideways)>Math.max(94,slop*1.24)&&Math.abs(sideways)>Math.abs(y-this.drag.fromY)*1.7){
      this.face=Math.sign(sideways);this.lastWalk=this.face;this.queue=this.heldTarget=null;this.drag.slipped=true;this.dodge();return;
    }
    if(this.drag.slipped)return;
    if(y-this.drag.fromY>Math.max(82,slop)){
      if(this.fire&&this.lift&&this.dive())return;
      if(!this.lift&&this.armGuard()){this.drag.guarding=true;return;}
    }
    // Measure the gesture, not the distance of one pointermove. Fast screens
    // deliver more samples for the same swipe and each can be a few pixels.
    const up=this.drag.fromY-y;
    if(up>Math.max(78,slop)&&up>Math.abs(sideways)*.82&&!this.drag.jumped){
      this.drag.jumped=true;this.jump();
    }
    if(!this.queue&&!this.heldTarget&&y>floor-42)this.go(x+this.slowCamera);
  }
  up(x,y,d){this.heldTarget=null;this.passage?.up(x,d);}
  get castProgress(){
    const d=this.drag;
    if(!d||d.slipped||d.jumped||d.cast||!this.heldTarget?.hp)return 0;
    if(Math.hypot(d.x-d.fromX,d.y-d.fromY)>=(d.radius*.64||21))return 0;
    return Math.min(1,(this.time-d.started)/castDelay);
  }
  driveQueue(){
    const e=this.queue||this.heldTarget;if(!e)return;
    if(e.gate){
      if(Math.abs(this.playerX-gateX)>128)this.go(gateX);
      else if(!this.wait&&!this.stun){this.goal=null;this.queue=null;this.perform();}
      return;
    }
    if(!e.hp){this.queue=null;this.heldTarget=null;this.goal=null;return;}
    const dx=e.x-this.playerX,dir=dx<0?-1:1,range=this.fire?151:306;
    if(Math.abs(dx)>range){this.go(e.x-dir*(range-23));return;}
    this.goal=null;this.heading(e.x);
    if(e.high&&!this.lift&&!this.wait){this.jump();return;}
    if(e.high&&this.lift<62)return;
    if(!this.wait&&!this.stun&&(this.fire||!this.flying)){
      this.perform();this.queue=null;
    }
  }
  get stanceHeight(){
    const settle=clamp((this.time-this.landed)/.195,0,1);
    return 334-67*ease(this.guardDepth)-(reducedMotion?.matches||this.lift?0:15*Math.sin(settle*Math.PI)*(1-settle));
  }
  staffAngle(){
    const resting=-.92;
    if(!this.attack||!this.basicActive)return resting;
    const u=1-this.attack/this.attackDuration;
    // Lift, sweep through contact, then fold back to the resting angle.
    const rise=this.combo%2;
    const start=rise?.83:-1.14,finish=rise?-1.26:.78;
    return resting+(start-resting)*ease(u/.17)+(finish-start)*ease((u-.17)/.48)
      +(resting-finish)*ease((u-.65)/.35);
  }
  hand(){
    if(this.plunge){
      const p=this.plunge,press=clamp((p.age-.12)/.19,0,1)*clamp((.52-p.age)/.21,0,1);
      return pt(this.screen(this.playerX)+p.dir*(58+37*press),floor-this.lift-211+66*press);
    }
    const phase=this.attack>0?Math.min(1,1-this.attack/this.attackDuration):0;
    const ext=this.attack?Math.sin(Math.max(0,phase)*Math.PI):0;
    const walk=Math.min(1,Math.abs(this.walkSpeed)/250),height=this.stanceHeight;
    return pt(this.screen(this.playerX)+this.face*(84+51*ext+18*walk),floor-this.lift-height*.52-14*ext);
  }
  sparkAt(x,y,tone,life=.31){this.particles.push({x,y,tone,t:life,life});}
  showImpact(kind,text,duration=1.15){
    this.lastImpact={kind,text,until:this.time+duration};this.sound(kind);
  }
  damage(e,amount,tag,type){
    if(!e.hp||e.tags.has(tag))return;e.tags.add(tag);
    let actual=amount,broken=false;
    if(e.boss&&e.guard){
      // The seals expose a long opening. Every real weapon contact can also chip the guard and HP.
      actual=Math.max(1,Math.round(amount*.30));
      e.guard=Math.max(0,e.guard-(type==='skill'||type==='heavy'?2:1));
      this.sparkAt(e.x,e.y-e.h*.53,gold,.36);
      if(!e.guard||actual>=e.hp){this.counterBroken(true);broken=true;}
    }else if(e.armour){
      const breaks=type==='skill'?e.armour:type==='heavy'?2:1;
      e.armour=Math.max(0,e.armour-breaks);actual=Math.max(2,Math.round(actual*(e.armour?.38:.77)));
      if(!e.armour){
        this.stats.shells++;e.reel=.60;broken=true;
        this.showImpact('armour-break','破甲 · 趁势追击',1.4);
      }
    }else if(e.reel>0&&e.boss)actual=Math.round(actual*1.22);
    e.hp=Math.max(0,e.hp-actual);e.blink=.32;
    if(type!=='skill')this.energy=Math.min(100,this.energy+(type==='heavy'?8:5));
    this.sparkAt(e.x,e.y-e.h*.51,type==='skill'?jade:cream);
    if(!e.boss){
      const shove=e.kind===2?5:type==='skill'?30:10;
      e.x=clamp(e.x+this.face*shove,210,1855);
      if(type==='skill'&&e.wind&&e.tele/e.wind>.33){e.tele=e.run=0;e.rest=.80;e.reel=.4;}
    }else if(e.hp>0){
      const next=e.hp<=e.max/3?2:e.hp<=e.max*2/3?1:0;
      if(next>e.form){
        e.form=next;e.armour=this.fire?1:2;e.tele=e.run=e.echo=0;e.rest=.30;e.reel=.30;
        this.stats.bossForms.push(next+1);this.energy=Math.min(100,this.energy+8);
        this.sparkAt(e.x,e.y-e.h*.64,gold,.67);this.sound('gong');this.bossCounter(e);
      }
    }
    if(!e.hp){
      e.tele=e.run=e.echo=0;this.stats.defeated++;this.energy=Math.min(100,this.energy+6);
      this.departures.push({key:e.key,x:e.x,y:e.y,h:e.h,face:e.face,dir:Math.sign(e.x-this.playerX)||this.face,
        life:e.boss?1.12:.74,started:this.time,boss:e.boss});this.sound(e.boss?'gong':'light');
    }
    else if(!broken)this.sound(type==='skill'?'light':'wood');
  }
  hitCrest(s,type,y,tolerance){
    if(!s.hp||Math.abs(y-s.y)>tolerance||(!s.visible&&type!=='skill'))return;
    if(this.phase==='counter'&&s!==this.seals.find(next=>next.hp))return;
    s.hp=0;this.stats.seals++;this.energy=Math.min(100,this.energy+12);this.sparkAt(s.x,s.y,gold,.62);this.sound('coin');
  }
  ripple(x,size){this.ripples.push({at:this.time,x,size});}
  // Estimate the time until a frontal hit from the current position.
  // Ground slams must still be escaped, and a held guard is still an ordinary block.
  threat(){
    if(this.parry||this.time<this.guardRest||this.outcome!=='active'||this.transition||
      this.ward||this.dashing||this.stun||this.lift||this.open||this.plunge)return null;
    const side=this.face;
    let best=null;
    const record=(eta,source,shot)=>{
      if(eta>guardSpan||best&&best.eta<=eta)return;
      best={source,shot,eta:Math.max(0,eta),side};
    };
    for(const e of this.foes){
      if(!e.hp||!rushes.has(e.move)||!(e.run||e.tele)||e.face!==-side)continue;
      const gap=(e.x-this.playerX)*side,radius=e.boss?65:49;
      const speed=e.boss?384:e.kind===2?339:289;
      if(gap<0||e.run&&gap>e.run*speed+radius||e.tele&&(chargeEnd(e)-this.playerX)*side>0)continue;
      record(e.tele+Math.max(0,gap-radius)/speed,e,false);
    }
    for(const p of this.shots){
      if(p.reflected||p.life<=0||p.vx*side>=0||p.y>floor-6||p.y<floor-256)continue;
      const distance=(p.x-this.playerX)*side;
      if(distance>=0)record((distance-34)/Math.abs(p.vx),p,true);
    }
    return best;
  }
  armGuard(){
    const next=this.threat();
    if(!next)return false;
    this.parry={...next,until:this.time+guardSpan+.045};
    this.guardRest=this.time+.66;
    this.queue=this.heldTarget=this.goal=null;
    return true;
  }
  updateGuard(){
    const a=this.parry;
    if(!a)return;
    const e=a.source,d=a.side;
    if(this.time>a.until||this.stun||this.face!==d||this.lift||
       (a.shot?e.reflected||e.life<=0||!this.shots.includes(e):!e.hp||!this.foes.includes(e))){
      this.parry=null;return;
    }
    const gap=(e.x-this.playerX)*d;
    if(a.shot?gap>50:!e.run||gap>(e.boss?76:60))return;
    this.parry=null;
    this.ward=.70;this.stats.blocks++;this.stats.parries++;
    this.counterFlash={at:this.time,side:d,x:this.playerX};
    this.ripple(this.playerX+d*57,1.25);
    this.sparkAt(this.playerX+d*55,a.shot?e.y:floor-105,gold,.40);
    this.showImpact('guard','反击',.84);
    if(a.shot){
      e.reflected=true;e.owner=++this.swing;e.vx=-e.vx*1.3;
      this.stats.reflections++;this.energy=Math.min(100,this.energy+10);
    }else{
      e.run=e.echo=0;e.reel=.55;e.rest=1.15;
      e.x=clamp(e.x+d*35,195,1870);
      this.damage(e,8,'counter-'+(++this.swing),'heavy');
    }
  }
  hitPlayer(dir,amount){
    if(this.outcome!=='active'||this.transition)return;
    if(this.ward>0){
      if(this.dashing>0&&!this.dodgeReward){
        this.dodgeReward=true;this.stats.clean++;this.energy=Math.min(100,this.energy+15);
        this.sparkAt(this.playerX,floor-this.lift-85,cream);this.sound('coin');
      }return;
    }
    const brace=this.crouch&&this.face===-dir;
    this.plunge=null;
    const loss=brace?Math.max(2,Math.round(amount*.32)):amount;
    const lost=Math.min(this.hp,loss);
    this.hp=Math.max(0,this.hp-loss);this.stats.hits++;this.ward=brace?.78:1.32;this.stun=brace?.05:.23;
    this.impact=brace?.23:.46;this.impactDir=dir;
    if(brace){this.stats.blocks++;this.energy=Math.min(100,this.energy+6);}
    this.playerX=clamp(this.playerX+dir*(brace?13:42),165,1980);
    this.sparkAt(this.playerX,floor-this.lift-100,brace?jade:red,.46);
    this.showImpact(brace?'guard':'hurt',(brace?'迎击格挡':'受到攻击')+' · 气血 −'+lost);
    this.lastImpact.loss=lost;
    if(!this.hp){
      this.outcome='defeat';this.queue=this.heldTarget=this.flying=this.spell=null;
      this.walkSpeed=this.vy=this.attack=this.dashing=0;this.shots=[];this.ward=0;
      this.phaseTo(this.step,'defeat','败阵。点击戏幕或按回车再演此折。');this.sound('gong');
    }
  }
  tickAttack(dt){
    if(this.flying){
      const r=this.flying,h=this.hand();
      const prevX=r.x;
      if(r.turn&&!r.recall&&r.t>=.24){
        r.recall={x:r.x,y:r.y,age:0};
        this.ripple(r.x,.94);this.sound('light');
      }
      if(r.recall){
        r.recall.age+=dt;
        const point=this.recallAt(r.recall.age,h);
        r.x=point.x;r.y=point.y;
        if(r.recall.age>=.30)r.t=1;
      }else{
        r.t=Math.min(1,r.t+dt/.78);
        const span=Math.sin(Math.PI*r.t),back=clamp((r.t-.49)/.51,0,1);
        r.x=r.ox+r.dir*379*span+(h.x+this.slowCamera-r.ox)*back;r.y=r.oy-35*span+(h.y-r.oy)*back;
      }
      const returning=r.recall||r.t>=.56,tag='r'+r.seq+(returning?'b':'a');
      // The opening arm sweep reaches contacts between the shoulder and the thrown ring.
      const start=r.t<.14?r.ox-r.dir*86:r.recall?prevX:r.x,lo=Math.min(start,r.x),hi=Math.max(start,r.x);
      for(const e of this.foes){
        const reach=39+e.h*.17;
        if(e.x>lo-reach&&e.x<hi+reach&&r.y>e.y-e.h-18&&r.y<e.y+12){
          if(r.recall&&e.hp&&!e.tags.has(tag))this.stats.recallHits++;
          this.damage(e,r.recall?6:returning?3:6,tag,r.recall?'heavy':'basic');
        }
      }
      if(r.recall)for(const shot of this.shots){
        if(shot.life>0&&Math.hypot(r.x-shot.x,r.y-shot.y)<51){
          shot.life=0;this.sparkAt(shot.x,shot.y,jade,.29);
        }
      }
      for(const s of this.seals)if(s.x>lo-55&&s.x<hi+55)this.hitCrest(s,'basic',r.y,70);
      if(r.t>=1)this.flying=null;
    }
    if(this.fire&&this.basicActive&&this.attack>.07&&this.attack<.34){
      const heavy=this.combo===2,y=floor-this.lift-(this.crouch?107:151);
      for(const e of this.foes){
        const gap=(e.x-this.playerX)*this.sweepDir;
        if(gap>-24&&gap<(heavy?253:215)&&Math.abs(y-(e.y-e.h*.51))<132)
          this.damage(e,heavy?10:6,'j'+this.swing,heavy?'heavy':'basic');
      }
      for(const s of this.seals){
        const gap=(s.x-this.playerX)*this.sweepDir;
        if(gap>-15&&gap<221)this.hitCrest(s,heavy?'heavy':'basic',y,77);
      }
    }
    const p=this.spell;if(!p)return;
    p.age+=dt;const phase=p.age/p.span;
    if(!p.pulses||(!this.fire&&p.pulses===1&&phase>.57)){
      p.pulses++;const reach=this.fire?440:289;
      for(const e of this.foes){
        const gap=(e.x-p.x)*p.dir;
        if(gap>(this.fire?-110:-250)&&gap<reach)
          this.damage(e,this.fire?17:p.pulses===1?11:7,'k'+p.seq+'-'+p.pulses,'skill');
      }
      for(const s of this.seals)if(Math.abs(s.x-p.x)<reach)this.hitCrest(s,'skill',s.y,8);
    }
    for(const shot of this.shots){
      if(shot.reflected||Math.abs(shot.x-p.x)>(this.fire?396:247))continue;
      if(this.fire&&shot.type!=='fall'){shot.reflected=true;shot.owner=p.seq;shot.vx=p.dir*(Math.abs(shot.vx)+125);this.stats.reflections++;}
      else {shot.life=0;this.sparkAt(shot.x,shot.y,jade,.26);}
    }
    if(phase>=1)this.spell=null;
  }
  tick(dt,held){
    this.hpLag=toward(this.hpLag,this.hp,dt*32);this.particles=this.particles.filter(q=>(q.t-=dt)>0);
    this.departures=this.departures.filter(e=>this.time-e.started<e.life);
    this.impact=Math.max(0,this.impact-dt);
    if(this.outcome==='defeat'){this.lift=Math.max(0,this.lift-370*dt);return;}
    this.skillCD=Math.max(0,this.skillCD-dt);this.dodgeCD=Math.max(0,this.dodgeCD-dt);
    this.wait=Math.max(0,this.wait-dt);this.attack=Math.max(0,this.attack-dt);this.chain=Math.max(0,this.chain-dt);
    this.ward=Math.max(0,this.ward-dt);this.stun=Math.max(0,this.stun-dt);this.energy=Math.min(100,this.energy+dt*1.2);
    if(this.passage){this.passage.tick(dt,held);return;}
    const x=horizontal(held);this.lastWalk=x;
    if(this.castProgress===1&&Math.abs(this.heldTarget.x-this.playerX)<(this.fire?270:350)){
      if(this.drag.radius)this.heading(this.heldTarget.x);
      this.drag.cast=true;this.skill();
    }
    if(x){this.queue=null;this.heldTarget=null;}
    this.driveQueue();this.crouch=(!!this.parry||vertical(held)>0)&&!this.lift&&!this.dashing&&!this.plunge;
    // The block is effective immediately. The jointed pose follows it.
    this.guardDepth=toward(this.guardDepth,this.crouch?1:0,dt*(this.crouch?11:8));
    if(this.plunge)this.tickDive(dt);
    else if(this.dashing){
      this.playerX=clamp(this.playerX+this.dashDir*533*dt,165,1980);
      this.walkSpeed=this.dashDir*336;this.stride+=dt*12;this.dashing=Math.max(0,this.dashing-dt);
      this.slowCamera=toward(this.slowCamera,clamp(this.playerX-711,0,450),585*dt);
    }else this.walk(dt,this.stun?new Set():held,(this.fire?315:339)*(this.crouch?.45:1));
    if(this.lift&&!this.plunge){this.lift+=this.vy*dt;this.vy-=1380*dt;if(this.lift<=0)this.vy=this.lift=0;}
    if((held.has('KeyJ')||held.has('Space'))&&!this.open)this.perform();
    this.updateGuard();
    tickFoes(this,dt);
    if(!this.lift){
      if(this.wasAirborne)this.landed=this.time;
      if(this.wasAirborne||Math.abs(this.stepMark-this.playerX)>66){
        if(!this.plunge)this.ripple(this.playerX,this.wasAirborne?.80:this.dashing?.60:.32);
        this.stepMark=this.playerX;
      }
    }
    this.wasAirborne=!!this.lift;
    this.ripples=this.ripples.filter(r=>this.time-r.at<.78);
    if(this.outcome==='defeat'){this.shots=[];return;}
    for(const s of this.seals){s.clock+=dt;s.visible=this.phase==='counter'||this.act===0||Math.sin(s.clock*2.3)>-.46;}
    this.tickAttack(dt);
    if(this.phase==='fight'&&!this.alive().length){
      if(!this.wave){if(this.act===2&&!this.fire)this.spawnNext();else this.startCrests();}
      else this.openGate();
    }else if(this.phase==='counter'&&!this.seals.some(s=>s.hp))this.counterBroken();
    this.focusAt();
  }
  detail(){
    const notice=this.combatNotice;
    const boss=this.boss,alert=this.threat();
    const summary=L('气血 '+this.hp+'/'+this.maxHp)+(this.open?'':'　'+(isEn()?'Skill ':'招 · ')+this.skillBadge);
    const opponent=boss?L(boss.name)+' '+boss.hp+'/'+boss.max:'';
    const prompt=this.cue(true);
    const mobileBattleStatus=[summary,[opponent,prompt].filter(Boolean).join('　')].filter(Boolean).join('\n');
    return {cameraFull:!this.passage,touchControls:!this.passage&&!this.transition&&!this.done&&this.outcome==='active'?'battle':undefined,
      ...(this.passage?.detail()??{}),
      guardCue:alert?{x:this.screen(this.playerX)+this.face*66,y:floor+33,eta:alert.eta}:null,parrying:!!this.parry,
      foes:this.foes.map(e=>({id:e.id,key:e.key,name:e.name,screenX:this.screen(e.x),
      centerY:e.y-e.h*.5,hp:e.hp,maxHp:e.max,armour:e.armour,boss:e.boss,form:e.form+1,
      guard:e.guard,tell:e.tele>0?e.move:null,windup:e.tele>0?1-e.tele/e.wind:0,charging:e.run>0})),crests:this.seals.map(s=>({id:s.id,x:this.screen(s.x),y:s.y,high:s.high,alive:!!s.hp,open:s.visible})),
      hp:this.hp,maxHp:this.maxHp,energy:this.energy,skillCost:this.cost,skillCooldown:this.skillCD,dodgeCooldown:this.dodgeCD,
      skillState:this.skillState,skillHint:this.skillHint,combatNotice:notice?.text??'',mobileBattleStatus,
      lift:this.lift,stanceHeight:this.stanceHeight,facing:this.face,defeated:this.stats.defeated,hits:this.stats.hits,open:this.open,wave:this.wave,
      ring:this.flying?{x:this.screen(this.flying.x),y:this.flying.y,recalled:!!this.flying.recall}:null,
      plunging:!!this.plunge,
      bossPhase:this.boss?this.boss.form+1:0,outcome:this.outcome,retryReady:this.outcome==='defeat'&&this.age>=.65,
      targetText:this.targetText,invulnerable:this.ward>0,departing:this.departures.length,
      combat:{...this.stats,bossForms:[...this.stats.bossForms]}};
  }
  paint(c){
    if(this.passage){this.passage.paint(c);return;}
    drawRipples(c,this);
    const gate=this.screen(gateX);
    if(gate<1650){
      for(let i=0;i<3;i++){
        const xx=gate-47+i*45,amp=this.open?15:72+9*Math.sin(this.time*3+i);
        if(this.fire)path(c,[[xx-15,floor],[xx-13,floor-amp*.47],[xx+8,floor-amp],[xx+17,floor-14],[xx+13,floor]],'#c75f3998',gold,2);
        else curve(c,[xx-15,floor],[xx-43,floor-amp*.81],[xx+27,floor-amp],[xx+24,floor-amp*.5],jade,6);
      }
      if(this.open){this.partner(c,1915);if(this.fire)fan(c,gate,552,1,.83);else{ring(c,gate,546,this.time*.28);light(c,gate,546,35,this.time,cream);}}
    }
    if(this.phase==='counter'){
      for(const s of this.seals)if(s.hp){
        c.save();if(!s.visible||s!==this.seals.find(next=>next.hp))c.globalAlpha=.32;
        crest(c,this.screen(s.x),s.y,s,this.time,this.fire);c.restore();
      }
    }
    for(const e of this.departures)drawDeparture(c,this,e);
    for(const e of this.foes){
      if(!e.hp)continue;
      const x=this.screen(e.x)+(e.blink?Math.sin(e.blink*49)*4:0),y=e.y;
      if(x<-170||x>1790)continue;
      oval(c,x,floor+2,e.h*.23,4,'#47341b28');
      this.sprite(c,e.key,x,y,e.h,e.face>0,e.tele?-e.face*.1:e.run?e.face*.14:.024*Math.sin(e.clock*2.6));
      if(this.outcome==='active'){foeHealth(c,x,y-e.h-5,e,Math.abs(e.x-this.playerX)<430);warning(c,this,e,x);}
    }
    for(const p of this.shots)projectile(c,this,p);
    if(this.dashing)for(let j=1;j<=3;j++)curve(c,[this.screen(this.playerX)-this.dashDir*23,floor-this.lift-70-j*19],
      [this.screen(this.playerX)-this.dashDir*48,floor-this.lift-73-j*19],[this.screen(this.playerX)-this.dashDir*83,floor-this.lift-60-j*19],
      [this.screen(this.playerX)-this.dashDir*(82+j*12),floor-this.lift-59-j*19],j===1?cream:gold,2);
    const fallen=this.outcome==='defeat'?Math.min(1,this.age*2.2):0;
    const lean=fallen?-17*this.face*fallen:this.plunge?this.face*14*Math.sin(this.plunge.age*5.9-.68):
      this.dashing?12*this.dashDir:this.walkSpeed*.013+this.impactDir*this.impact*25;
    const hand=this.player(c,{front:this.hand(),height:this.stanceHeight-fallen*53,
      alpha:fallen?1-fallen*.29:this.ward>.1&&this.stats.hits&&Math.sin(this.time*18)<0?.66:1,lean});
    if(this.fire){
      if(this.spell||this.open&&this.transition)fan(c,hand.x,hand.y,this.face,.90);
      else if(this.plunge)techniqueInk(c,this,hand);
      else stick(c,hand,this.face,this.staffAngle());
    }else if(this.flying){
      if(this.flying.recall)techniqueInk(c,this,hand);
      ring(c,this.screen(this.flying.x),this.flying.y,this.time*2.3);
    }
    else ring(c,hand.x+this.face*19,hand.y-6,this.time*.24);
    skillInk(c,this,hand);
    const focusX=this.screen(this.focus.x);
    if(focusX<90||focusX>1510){
      if(coarse?.matches&&this.outcome==='active'&&!this.transition){
        const side=focusX<90?-1:1;
        c.save();c.translate(800+side*675,edgeY);c.scale(1.7,1.7);
        oval(c,side*14,0,33,26,'#23160c8c');
        arrow(c,-side*8,0,side,0,this.time);
        c.restore();
      }else if(this.open||this.phase==='counter')this.guide(c);
    }
    for(const q of this.particles){const t=1-q.t/q.life;for(let i=0;i<4;i++)glint(c,this.screen(q.x)+Math.cos(i*Math.PI/2)*36*t,q.y+Math.sin(i*Math.PI/2)*28*t,2+4*(1-t),q.tone);}
    if(this.ward>.04&&this.stats.hits&&Math.sin(this.time*20)>-.35)light(c,this.screen(this.playerX),floor-this.lift-135,43,this.time*3,cream);
    if(this.done)return;
    guardMark(c,this);
    hud(c,this);
    if(this.outcome!=='active')verdict(c,this);
  }
}
