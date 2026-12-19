import {Stage,floor,horizontal,vertical,actionKeys} from './theatre-base.js';
import {clamp,toward,pt,oval,line,curve,directions,light,glint,ink,cream,gold} from './theatre-ink.js';
import {isEn} from './lang.js';
import {wick, emberPot, wickRack, lampStandard, bridgePanel, bridgeBay, bridgePier, lantern, lamplight, blueLamp, landing, paddle, waterMarker, shoal} from './ferry-props.js';
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const coarsePointer=matchMedia('(pointer: coarse)');
const bridgeDeck=x=>708+91*((x-865)/610)**4;
function stageBridge(c,t){
  const deck=bridgeDeck, rib=x=>754+132*((x-865)/610)**2;
  const left=254,right=1475,span=(right-left)/14;
  const beam=(a,b,w,tone)=>{line(c,...a,...b,ink,w+2.7);line(c,...a,...b,tone,w);};
  const arch=(f,off,tone,w)=>{
    c.beginPath();for(let i=0;i<=50;i++){const x=left+(right-left)*i/50;if(i)c.lineTo(x,f(x)+off);else c.moveTo(x,f(x)+off);}
    c.lineWidth=w;c.strokeStyle=tone;c.stroke();
  };
  bridgePier(c,left,794,1);bridgePier(c,right,794,-1);
  arch(rib,1,ink,17);arch(rib,-1,'#885a40',11);arch(rib,-5,'#bc9364',2);
  for(let i=0;i<14;i++){const a=left+i*span,b=a+span;
    const mx=(a+b)/2;
    bridgeBay(c,a,deck(a)+10,Math.atan2(deck(b)-deck(a),span),
      Math.hypot(span,deck(b)-deck(a)),rib(mx)-deck(mx)-10);
    oval(c,a,rib(a)-3,2.7,2.7,gold,ink,1);
  }
  arch(rib,-1,'#b58956',1.4);
  arch(deck,9,ink,17);arch(deck,8,'#96684a',10);arch(deck,3,'#d3af7e',2.8);
  arch(deck,-29,'#795b46',4);arch(deck,-13,'#795b46',2.4);
  for(let i=0;i<=14;i++){const x=left+i*span,y=deck(x);
    beam([x,y-1],[x,y-39],3.3,'#9a7453');oval(c,x,y-40,3,3,gold);
    if(i<14){
      const mx=x+span/2, tilt=Math.atan2(deck(x+span)-y,span);
      bridgePanel(c,mx,deck(mx)-21,tilt,.72);
    }
  }
  for(const x of [left+105,right-105]){const y=rib(x);line(c,x,y,x,y+10,ink,1.6);lantern(c,x,y+24,.35,t);}
}
const childX=793;
const pierStops=[1435,1080,childX+76];
const channel=[
  {x:700,y:594},{x:1190,y:710},{x:1730,y:616},
  {x:2215,y:738},{x:2690,y:611},{x:3180,y:702}
];
const hooks=[{x:720,y:454},{x:1120,y:405},{x:1370,y:474}];
const reedBerth=pt(1570,713), lostLamp=pt(1785,783);
const fuelX=505;
const missMessages={
  far:['再靠近发光的位置','Move closer to the glowing spot.'],
  heat:['等火圈亮起，再点灯芯','Wait until the fire ring brightens.'],
  nextBeat:['这一拍已点过，等下一次火旺','One touch per beat. Wait for the next flare.'],
  hook:['把钩尖移到亮处，再收钩','Bring the hook tip into the light, then pull.'],
  raise:['灯环偏低，向上举一点','Lift the ring a little higher.'],
  lower:['灯环偏高，向下放一点','Lower the ring a little.'],
  gateUp:['船偏下，向上靠近两旗之间','Steer up toward the gap between the flags.'],
  gateDown:['船偏上，向下靠近两旗之间','Steer down toward the gap between the flags.']
};
const touchCues={
  takeWick:['点架取芯','Tap the rack'],
  lightWick:['长按火盆','Hold over fire'],
  shareLight:['点亮小灯','Tap the little lamp'],
  threadWater:['点旗穿行','Tap the flags'],
  reachReeds:['点芦苇靠岸','Tap the reeds'],
  hookLantern:['点蓝穗灯','Tap the blue tassel'],
  landLantern:['递灯给孩子','Tap the child'],
  takeLight:['接灯','Take a lamp'],
  liftToHook:['点钩挂灯','Tap the hook'],
  far:['点亮处','Tap the glow'],
  heat:['等火旺','Wait for fire'],
  nextBeat:['等下一拍','Next beat'],
  hook:['钩尖对光','Aim at the glow'],
  raise:['向上提','Lift higher'],
  lower:['向下放','Lower it'],
  gateUp:['向上划','Steer up'],
  gateDown:['向下划','Steer down'],
  release:['松手','Let go'],
  steady:['稳住','Hold steady'],
  align:['移向亮处','Drag to the glow']
};

// One glint in the painting replaces the separate direction arrows on phones.
function touchGlint(c,x,y,t){
  const pulse=reducedMotion.matches?0:Math.sin(t*3.2);
  const glow=c.createRadialGradient(x,y,1,x,y,35+pulse*4);
  glow.addColorStop(0,'#fff7b8ca');
  glow.addColorStop(.43,'#ffb9298f');
  glow.addColorStop(1,'#ffbb1800');
  c.fillStyle=glow;c.fillRect(x-40,y-40,80,80);
  glint(c,x,y,14+pulse*2,'#834116bb');
  glint(c,x,y,11+pulse*2,'#fffbd5');
}

export class Ferry extends Stage {
  start(){
    const cp=this.api.resumeCheckpoint;
    this.act=cp?.edition==='lantern'&&[1,2].includes(cp.act)?cp.act:0;
    this.rescued=this.act===2;
    this.lights=this.act===2?clamp(Number(cp.lights)||0,0,6):0;
    this.api.act?.(this.act);this.begin();
  }
  // The lamp and the handkerchief share the same wind clock as the paddle.
  get wind(){return this.phase==='threadWater'?Math.sin(this.time*1.65+.2):0}
  get shelter(){return this.wind<-.36}
  get windHint(){
    if(this.phase!=='threadWater'||!this.checkpoint||this.flashAt>0||this.checkpoint>=channel.length)return '';
    if(this.shelter)return isEn()?'Headwind · rest the oar':'逆风，停桨护灯';
    if(this.wind>.38)return coarsePointer.matches?(isEn()?'Tailwind · tap a flag':'顺风，点旗借力'):(isEn()?'Tailwind · J to row':'顺风，J 借力');
    return '';
  }
  begin(){
    if(this.act)this.api.saveCheckpoint?.({version:1,edition:'lantern',act:this.act,key:this.id,lights:this.lights});
    this.rod=null;this.retract=null;this.sceneryPan=null;this.holding=false;this.reach=0;
    this.step=0;this.choice=0;this.slowCamera=0;this.walkSpeed=0;this.lift=0;this.face=1;
    this.touchTarget=null;this.touchAction=false;this.flashAt=0;this.roar=0;this.spark=0;this.charge=0;this.lastFlame=-1;
    if(this.act===0){
      this.rescued=false;this.playerX=971;this.setBeat(0,'takeWick');
    }else if(this.act===1){
      this.playerX=240;this.waterY=665;this.checkpoint=0;this.speed=0;this.paddle=0;this.stroke=0;this.rudder=0;this.splashes=[];
      this.tip=null;this.bumps=0;this.sheltered=0;this.caught=false;this.rush=0;this.flicker=0;
      this.setBeat(0,'threadWater');
    }else{
      this.playerX=647;this.lit=0;this.holding=false;this.reach=0;this.setBeat(0,'takeLight');
    }
  }
  setBeat(i,name){
    this.rod=null;this.flashAt=0;this.phaseTo(i,name,'');this.focus=this.target();this.touchTarget=null;this.touchAction=false;
  }
  target(){
    if(this.act===0)return pt(pierStops[this.step],this.step===0?586:this.step===1?606:566);
    if(this.act===1){
      if(this.phase==='reachReeds')return reedBerth;
      if(this.phase==='hookLantern')return lostLamp;
      if(this.phase==='landLantern')return pt(this.playerX+115,this.waterY-142);
      return channel[Math.min(this.checkpoint,channel.length-1)];
    }
    const hook=hooks[Math.min(this.lit,hooks.length-1)];
    return this.holding?pt(hook.x,hook.y):pt(fuelX,557);
  }
  action(){
    if(this.transition||this.done)return;
    if(this.act===1){
      if(this.tip){
        const to=this.target();
        if(Math.hypot(to.x-this.tip.x,to.y-this.tip.y)>(coarsePointer.matches?30:16)){this.miss('hook');return;}
        if(this.phase==='hookLantern'){
          this.sound('coin');this.setBeat(this.checkpoint,'landLantern');
        }else{
          this.rescued=true;this.tip=null;this.sound('light');this.setBeat(this.checkpoint,'threadWater');
        }
        return;
      }
      if(this.phase==='reachReeds'&&this.atReeds()){
        this.speed=this.paddle=0;this.face=1;this.tip=pt(this.playerX+43,this.waterY-118);
        this.sound('wood');this.setBeat(this.checkpoint,'hookLantern');return;
      }
      this.stroke=0;this.paddle=1;this.sound('water');
      if(this.wind>.38){
        this.rush=1.45;this.caught=true;this.sound('light');
      }else if(this.shelter){this.flicker=.84;this.rush=0;this.paddle=.35;}
      return;
    }
    const target=this.target();
    if(Math.abs(target.x-this.playerX)>98){this.miss('far');return;}
    this.face=target.x>=this.playerX?1:-1;
    const from={hand:this.grip(),at:this.time,face:this.face};
    if(this.act===0){
      if(this.step===0){this.retract=from;this.sound('wood');this.setBeat(1,'lightWick');}
      else if(this.step===1){
        const bellows=this.heat(),beat=this.flameBeat();
        if(bellows<.49||beat===this.lastFlame){this.miss(beat===this.lastFlame?'nextBeat':'heat');return;}
        this.flashAt=0;this.lastFlame=beat;
        this.charge++;this.spark=.6;this.sound('light');
        if(this.charge>=3){this.retract=from;this.setBeat(2,'shareLight');}
      }else{
        this.retract=from;this.rod=null;this.spark=1;this.sound('light');this.actEnd('',1.2);
      }
    }else if(!this.holding){
      this.holding=true;this.reach=0;this.setBeat(this.lit*2+1,'liftToHook');
      this.sound('light');
    }else{
      const dy=target.y-this.lampRing();
      if(Math.abs(dy)>20){this.miss(dy<0?'raise':'lower');return;}
      this.retract=from;this.rod=null;this.lit++;this.holding=false;this.sound('light');
      if(this.lit===hooks.length){this.focus=target;this.bowFrom=this.playerX;this.actEnd('',1.55);}
      else this.setBeat(this.lit*2,'takeLight');
    }
  }
  miss(reason){
    this.missReason=reason;this.flashAt=1.65;
  }
  get objective(){
    if(this.windHint)return this.windHint;
    // The longer, device-specific directions remain available when idle.
    if(coarsePointer.matches||isEn()||this.flashAt>0||this.age>7&&!this.rod)return this.task;
    if(this.rod&&this.contact())return this.phase==='lightWick'?'候火 '+this.charge+'/3':'松手';
    if(this.rod)return this.rod.key?'↑ ↓ 调腕':'对准亮处';
    switch(this.phase){
      case 'takeWick':return '拖腕取芯 · J';
      case 'lightWick':return '稳住灯芯 '+this.charge+'/3';
      case 'shareLight':return '递火点灯';
      case 'threadWater':return '穿旗 '+this.checkpoint+'/'+channel.length;
      case 'reachReeds':return '靠岸取钩';
      case 'hookLantern':return '钩蓝穗灯';
      case 'landLantern':return '收灯入舟';
      case 'takeLight':return '接灯 '+this.lit+'/3';
      case 'liftToHook':return '对钩挂灯 '+this.lit+'/3';
      default:return '';
    }
  }
  get touchCue(){
    const fire=this.phase==='lightWick';
    let cue=this.phase;
    if(this.flashAt>0)cue=this.missReason;
    else if(this.rod){
      const target=this.target();
      if(this.contact())cue=fire?'steady':'release';
      else if(this.rod.x!==target.x||this.rod.y!==target.y)cue='align';
    }
    const text=touchCues[cue]?.[isEn()?1:0]??'';
    if(this.flashAt>0)return text;
    if(fire)return text+' '+this.charge+'/3';
    if(this.phase==='threadWater')return text+' '+this.checkpoint+'/'+channel.length;
    if(this.act===2)return text+' '+this.lit+'/'+hooks.length;
    return text;
  }
  get task(){
    if(coarsePointer.matches)return this.touchCue;
    const en=isEn(),act='J',press='按 J';
    const target=this.target(), near=Math.abs(target.x-this.playerX)<=98;
    if(this.flashAt>0){
      const message=missMessages[this.missReason];
      if(message)return message[en?1:0];
    }
    if(this.rod){
      const release=this.rod.key?(en?'Release K':'松开 K'):(en?'Let go':'松手');
      if(this.rod.key&&!near)return en?'A / D to approach · ↑ ↓ to aim':'按 A / D 走近，↑ ↓ 调整手高';
      if(!near)return en?'Keep the hand over the glow as she walks.':'拖住手杆对准亮处，等她走近';
      if(this.phase==='lightWick'&&this.contact())return en?`Hold over the flame · ${this.charge}/3`:`稳住灯芯，候火三次 · ${this.charge}/3`;
      if(this.contact()){
        const verb={takeWick:'取芯',shareLight:'点灯',takeLight:'接灯',liftToHook:'挂灯'}[this.phase];
        return en?`${release} to finish.`:`${release}${verb}`;
      }
      return en?'Guide the hand into the light.':'把手移到亮圈里';
    }
    switch(this.phase){
      case 'takeWick':
        return en?'Drag her hand to the rack · or D then J':'拖她的手去取灯芯 · 或 D 走近按 J';
      case 'lightWick':
        if(!near)return en?'Drag the wick to the brazier and hold.':'把手里的灯芯拖到火盆上，稳住';
        return en?`Hold the wick over the fire or tap ${act} on a flare · ${this.charge}/3`:`稳住灯芯，或火旺时${press} · ${this.charge}/3`;
      case 'shareLight':
        return en?`Drag the flame to the child’s lamp · or ${act}`:`拖着火苗点亮孩子的灯 · 或靠近${press}`;
      case 'threadWater':
        return en?`Use arrow keys to sail between the flags · ${this.checkpoint}/${channel.length}`:`用方向键操舟，穿过两旗之间 · ${this.checkpoint}/${channel.length}`;
      case 'reachReeds':
        return en?`Moor by the reeds and take the hook · ${act}`:`在芦苇旁停船，拿起钩杆 · ${act}`;
      case 'hookLantern':
        return en?`Guide the hook to the blue lantern’s ring · ${act}`:`移动钩尖，钩住蓝穗灯的提环 · ${act}`;
      case 'landLantern':
        return en?`Bring the hooked lamp to the child · ${act}`:`把钩住的灯送回孩子手边 · ${act}`;
      case 'takeLight':
        return en?`Drag her hand to the lamp · or ${act} · ${this.lit}/3`:`拖手接灯 · 或靠近${press} · 已挂 ${this.lit}/3`;
      case 'liftToHook':
        if(!near)return en?`Drag the ring to the lit hook · ${this.lit}/3`:`拖灯环到亮钩，或提灯走近 · 已挂 ${this.lit}/3`;
        return en?`Raise or lower the ring to the hook · ↑ ↓ · ${act}`:`按 ↑ ↓ 对准桥钩，再${press}挂灯`;
      default:return '';
    }
  }
  heat(){return .5+.5*Math.sin(this.time*3.65);}
  lampRing(){return 555-(this.reach||0);}
  // The wrist, the held object and its hit test share a single stage-space pin.
  // The feet follow a long reach, while short strokes move just the elbow.
  grip(){
    const f=this.face, deck=this.act===2?bridgeDeck(this.playerX):floor;
    const gait=Math.min(1,Math.abs(this.walkSpeed)/210)*Math.sin(this.stride);
    const t=this.target(), dist=Math.abs(t.x-this.playerX);
    const carrying=this.act===2?this.holding:this.step>0;
    const rest=pt(this.playerX+f*(carrying?86:78+17*gait),deck-(carrying?202:182)+6*gait+3*Math.sin(this.time*2));
    const pin=this.rod;
    const align=!this.transition&&!pin&&dist<=98&&(t.x-this.playerX)*f>0;
    let x=pin?.x??(align?t.x:rest.x);
    let y=pin?.y??(align?t.y:rest.y);
    if(this.holding)y=this.lampRing();
    else if(this.phase==='lightWick'&&(pin||align)){x-=f*16;y-=23;}
    else if(this.phase==='shareLight'&&(pin||align)){x-=f*12;y+=18;}
    // Keep a bent elbow even at the short end of a stroke.
    const rise=clamp(y-deck+260,-98,155);
    const reach=Math.sqrt(Math.max(35**2,171**2-rise**2));
    const hand=pt(this.playerX+f*clamp(f*(x-this.playerX),32,reach),deck-260+rise);
    const from=this.retract;
    if(!pin&&from?.face===f&&!reducedMotion.matches){
      const duration=this.transition ? .46 : .27;
      const q=clamp((this.time-from.at)/duration,0,1);
      if(q<1){
        const u=q*q*(3-2*q);
        hand.x=from.hand.x+(hand.x-from.hand.x)*u;
        hand.y=from.hand.y+(hand.y-from.hand.y)*u-12*Math.sin(Math.PI*q);
      }
    }
    return hand;
  }
  canGrab(x,y){
    if(this.act===1||this.transition||this.done)return false;
    const p=this.grip(),rim=coarsePointer.matches?64:44;
    return Math.hypot(x-p.x,y-p.y)<rim||
      (Math.abs(x-this.playerX)<50&&Math.abs(y-p.y)<111)||
      (Math.abs(x-(p.x-15*this.face))<29&&y>p.y&&y<813);
  }
  hover(x,y){return this.canGrab(x,y);}
  contact(){
    if(!this.rod)return false;
    const t=this.target(),p=this.rod;
    return Math.abs(t.x-this.playerX)<=98&&Math.abs(p.x-t.x)<45&&
      Math.abs((this.holding?this.lampRing():p.y)-t.y)<(this.holding?21:39);
  }
  takeRod(x,y,key=false){
    this.retract=null;this.goal=null;this.touchTarget=null;this.touchAction=false;this.flashAt=0;
    this.rod={x,y,key,charge:this.charge};
    this.aimRod(x,y);
  }
  aimRod(x,y){
    const p=this.rod,t=this.target();
    const touch=coarsePointer.matches;
    const snap=!p.key&&Math.abs(x-t.x)<(touch?75:48)&&Math.abs(y-t.y)<(touch?75:42);
    p.x=snap?t.x:clamp(x,265,1505);
    p.y=snap?t.y:clamp(y,370,650);
    if(this.holding)this.reach=clamp(555-p.y,0,185);
    const diff=p.x-this.playerX;
    if(Math.abs(diff)>23)this.face=Math.sign(diff);
    if(!p.key){
      const stop=this.face*79;
      this.goal=Math.abs(diff)>83?p.x-stop:null;
      if(this.goal===null)this.walkSpeed=0;
    }
  }
  dropRod(){
    if(!this.rod)return;
    const ok=this.contact(),t=this.target();
    const thrown=!this.rod.key&&Math.abs(this.rod.x-t.x)<48&&Math.abs(this.rod.y-t.y)<42;
    const tapFire=coarsePointer.matches&&thrown&&this.phase==='lightWick';
    const charged=this.charge>this.rod.charge;
    this.rod=null;this.goal=null;this.walkSpeed=0;
    if(tapFire){
      // A tap catches one flare on arrival. A sustained hold catches each beat.
      if(!charged)this.walkToProp(t);
    }else if(ok){
      if(this.phase!=='lightWick'||this.flameBeat()!==this.lastFlame)this.action();
    }else if(thrown){
      this.walkToProp(t);
    }else if(this.holding&&Math.abs(this.playerX-t.x)<=98&&Math.abs(t.y-this.lampRing())>20){
      this.miss(t.y<this.lampRing()?'raise':'lower');
    }
  }
  walkToProp(t){
    this.touchAction=true;
    this.go(t.x-78*(t.x>=this.playerX?1:-1));
  }
  flameBeat(){return Math.floor((this.time*3.65+Math.PI/2)/(Math.PI*2));}
  edge(code){
    if(code==='KeyK'&&this.act!==1&&!this.rod){
      const hand=this.grip();this.takeRod(hand.x,hand.y,true);
    }else if(code==='KeyJ'&&coarsePointer.matches&&this.phase==='lightWick'&&!this.rod){
      const target=this.target();
      this.takeRod(target.x,target.y);
      this.rod.thumb=true;
    }else if(actionKeys.includes(code))this.action();
  }
  keyUp(code){
    if((code==='KeyK'&&this.rod?.key)||(code==='KeyJ'&&this.rod?.thumb))this.dropRod();
  }
  atReeds(){return Math.abs(this.playerX-reedBerth.x)<45&&Math.abs(this.waterY-reedBerth.y)<27;}
  waterPointer(world,y,press){
    const target=this.target(),touch=coarsePointer.matches;
    if(this.tip){
      const child=touch&&this.phase==='landLantern'&&Math.abs(world-this.playerX-187)<88&&Math.abs(y-this.waterY+122)<125;
      this.touchAction=child||Math.hypot(world-target.x,y-target.y)<(touch?100:65);
      this.touchTarget=this.touchAction?target:pt(world,y);
    }else if(this.phase==='reachReeds'&&this.hitsBank(world,y)){
      this.touchTarget=reedBerth;this.touchAction=true;
      if(press&&this.atReeds())this.action();
    }else{
      this.touchAction=false;this.touchTarget=this.waterTarget(world,y);
      if(press)this.action();
    }
  }
  hitsBank(world,y){
    if(Math.hypot(world-reedBerth.x,y-reedBerth.y)<110||Math.hypot(world-lostLamp.x,y-lostLamp.y)<71)return true;
    // The reeds sit behind the lamp and the landing glows below the waterline.
    return coarsePointer.matches&&world>reedBerth.x-95&&world<lostLamp.x+123&&Math.abs(y-lostLamp.y)<109;
  }
  waterTarget(world,y){
    const gate=channel[this.checkpoint];
    // Accept either flag and the space between them, including the raised pennant.
    if(coarsePointer.matches&&this.phase==='threadWater'&&Math.abs(world-gate.x)<98&&Math.abs(y-gate.y+18)<115)
      return {x:gate.x+42,y:gate.y,gate};
    // Steering to the pennants means sailing between them. Let the bow
    // continue beyond the touch dead zone even when recovering from a bump.
    const x=Math.abs(world-gate.x)<68?gate.x+42:world;
    return pt(x,clamp(y,570,755));
  }
  down(x,y){
    const world=x+this.slowCamera;
    if(this.act===1){this.waterPointer(world,y,true);return;}
    const target=this.target();
    const hit=Math.abs(world-target.x)<103&&Math.abs(y-target.y)<139;
    if(coarsePointer.matches&&hit&&this.phase==='lightWick'){
      this.takeRod(target.x,target.y);return;
    }
    if(this.canGrab(x,y)){
      this.takeRod(x,y);return;
    }
    if(hit&&Math.abs(this.playerX-target.x)<=98){
      if(this.holding){this.touchTarget=target;this.touchAction=true;}else this.action();
    }else if(hit)this.walkToProp(target);
    else {this.touchAction=false;this.touchTarget=null;this.go(world);}
  }
  moved(x,y,dx,dy){
    // release() repeats the final coordinates. Don't retarget as the camera pans.
    if(coarsePointer.matches){
      if(!dx&&!dy)return;
      if(!this.drag.moving&&Math.hypot(x-this.drag.fromX,y-this.drag.fromY)<12)return;
      this.drag.moving=true;
    }
    if(this.act===1){this.waterPointer(x+this.slowCamera,y,false);return;}
    if(this.rod&&!this.rod.key&&!this.rod.thumb){this.aimRod(x,y);return;}
    if(this.act===2&&this.holding&&Math.abs(dy)>1){this.touchTarget=null;this.reach=clamp(this.reach-dy,0,185);}
  }
  up(){if(this.rod&&!this.rod.key&&!this.rod.thumb)this.dropRod();}
  cancelAction(){this.rod=null;this.touchTarget=null;this.touchAction=false;}
  update(dt,held){
    super.update(dt,held);
    if(this.act===2&&this.lit===hooks.length){
      const fraction=this.done?1:clamp(1-this.transition.left/this.transition.span,0,1);
      const ease=fraction*fraction*(3-2*fraction);
      this.playerX=this.bowFrom+(hooks.at(-1).x-155-this.bowFrom)*ease;
      this.face=1;
    }
  }
  tick(dt,held){
    this.flashAt=Math.max(0,this.flashAt-dt);this.spark=Math.max(0,this.spark-dt);this.roar=Math.max(0,this.roar-dt);
    if(this.act===1){this.cross(dt,held);return;}
    if(horizontal(held)||vertical(held)){this.touchTarget=null;this.touchAction=false;}
    const pier=this.act===0;
    const left=pier?pierStops[2]+76:fuelX+74,right=pier?1490:1485;
    if(this.goal!==null)this.goal=clamp(this.goal,left,right);
    this.walk(dt,held,pier?227:246);
    this.slowCamera=0;
    if(this.playerX<left||this.playerX>right){
      this.playerX=clamp(this.playerX,left,right);this.walkSpeed=0;
    }
    // Only the distant painted layers drift. The stage and its hit zones
    // always share coordinates, including while the portrait frame is held.
    const view=clamp((this.playerX-(pier?971:647))/(right-left),0,1)*.45;
    this.sceneryPan=toward(this.sceneryPan??0,view,dt*.23);
    const target=this.target(),near=Math.abs(this.playerX-target.x)<=98;
    if(this.rod){
      if(this.rod.key){
        const y=this.rod.y+vertical(held)*160*dt;
        this.rod.x=this.playerX+this.face*80;this.rod.y=clamp(y,370,650);
        if(this.holding)this.reach=clamp(555-this.rod.y,0,185);
      }
      if(this.phase==='lightWick'&&this.contact()&&this.heat()>=.49&&this.flameBeat()!==this.lastFlame){
        this.walkSpeed=0;this.action();
      }
    }else{
      if(this.holding){
        if(this.touchAction&&near)this.touchTarget=target;
        const raise=this.touchTarget&&near?Math.sign(this.lampRing()-target.y):-vertical(held);
        this.reach=clamp(this.reach+raise*138*dt,0,185);
      }
      if(this.touchAction&&near&&(!this.holding||Math.abs(this.lampRing()-target.y)<8)){
        if(coarsePointer.matches&&this.phase==='lightWick'&&(this.heat()<.49||this.flameBeat()===this.lastFlame)){
          this.goal=null;this.walkSpeed=0;this.heading(target.x);return;
        }
        this.touchAction=false;this.touchTarget=null;this.goal=null;this.walkSpeed=0;this.action();
      }
    }
    this.focus=this.target();
  }
  cross(dt,held){
    if(this.tip){this.haul(dt,held);return;}
    const next=channel[this.checkpoint];
    let steer=horizontal(held),lift=vertical(held);
    if(steer||lift){this.touchTarget=null;this.touchAction=false;}
    if(this.touchTarget){
      const dx=this.touchTarget.x-this.playerX,dy=this.touchTarget.y-this.waterY;
      steer=Math.abs(dx)>12?Math.sign(dx):0;lift=Math.abs(dy)>6?Math.sign(dy):0;
    }
    this.paddle=Math.max(0,this.paddle-dt*.64);
    this.rush=Math.max(0,this.rush-dt);
    this.flicker=Math.max(0,this.flicker-dt);
    if(this.shelter&&this.paddle<.24&&!this.flicker)this.sheltered+=dt;
    if(this.sheltered>.7&&!this.caught){this.caught=true;this.sound('light');}
    this.stroke+=dt*(2.5+Math.abs(this.speed)*.017+this.paddle*3.1);
    this.rudder=toward(this.rudder,lift,dt*3.4);
    const sailing=coarsePointer.matches&&this.touchTarget?.gate;
    this.speed=toward(this.speed,steer*((sailing?138:93)+this.paddle*49+this.rush*42-this.flicker*41),dt*(sailing?235:175));
    this.waterY=clamp(this.waterY+(lift*108+9*Math.sin(this.playerX*.012+this.time*.9))*dt,562,762);
    let ahead=this.playerX+this.speed*dt;
    if(this.phase==='reachReeds'){
      ahead=Math.min(ahead,next.x-60);
      if(this.touchAction&&this.atReeds()){this.action();return;}
    }else if(ahead>=next.x&&this.playerX<=next.x){
      if(Math.abs(this.waterY-next.y)<=36){
        if(this.touchTarget?.gate===next)this.touchTarget=null;
        if(this.caught){this.lights++;this.sound('coin');}
        this.sheltered=0;this.caught=false;this.flashAt=0;this.checkpoint++;this.spark=.6;this.splashes.push({x:next.x,y:next.y,at:this.time});this.sound('water');
        if(this.checkpoint===3&&!this.rescued)this.setBeat(this.checkpoint,'reachReeds');
        if(this.checkpoint===channel.length){this.playerX=next.x;this.actEnd('',1.25);return;}
      }else{
        ahead=next.x-16;this.speed=-25;
        if(this.roar<=0){this.bumps++;this.miss(this.waterY>next.y?'gateUp':'gateDown');this.sound('wood');this.roar=.78;}
      }
    }
    this.playerX=clamp(ahead,150,channel.at(-1).x);
    this.slowCamera=clamp(this.playerX-590,0,channel.at(-1).x-1030);
    this.face=this.speed<-18?-1:1;this.focus=this.target();this.progress=this.checkpoint/channel.length;
  }
  haul(dt,held){
    let dx=horizontal(held),dy=vertical(held);
    if(dx||dy){this.touchTarget=null;this.touchAction=false;}
    const speed=coarsePointer.matches&&this.touchTarget?160:this.phase==='landLantern'?48:57;
    if(this.touchTarget){
      dx=clamp((this.touchTarget.x-this.tip.x)/(speed*dt),-1,1);
      dy=clamp((this.touchTarget.y-this.tip.y)/(speed*dt),-1,1);
    }
    const norm=Math.max(1,Math.hypot(dx,dy));
    this.tip.x=clamp(this.tip.x+dx*speed*dt/norm,this.playerX+12,this.playerX+276);
    this.tip.y=clamp(this.tip.y+dy*speed*dt/norm,this.waterY-158,this.waterY+122);
    const to=this.target();
    if(this.touchAction&&Math.hypot(to.x-this.tip.x,to.y-this.tip.y)<8)this.action();
  }
  reedBank(c,t){
    const x=this.screen(lostLamp.x),y=lostLamp.y;
    for(let i=0;i<6;i++){
      const stem=x+35+i*7,tip=stem+8+3*Math.sin(t*1.4+i*.4),top=y-24-(i%3)*8;
      curve(c,[stem,y+23],[stem-3,y+9],[tip+3,y-11],[tip,top],i%2?'#516c56':'#72916e',2.3);
      line(c,tip,top,tip+2,top-7,'#946746',4.5);
    }
    if(this.rescued||this.phase==='landLantern')return;
    const bob=2*Math.sin(t*2);
    oval(c,x+4,y+43,36,4,null,'#f9e4adbb',2.2);
    blueLamp(c,x,y+bob,t);
    if(this.phase==='reachReeds'){
      const bx=this.screen(reedBerth.x),by=reedBerth.y+86;
      for(let i=0;i<4;i++){
        const q=i/4;
        curve(c,[bx+q*172,by+5+q*12],[bx+q*172+6,by+9+q*12],[bx+q*172+12,by+9+q*12],[bx+q*172+18,by+4+q*12],'#fde4a9',2);
      }
      if(coarsePointer.matches){
        if(!this.touchAction)touchGlint(c,x+36,y-4,t);
      }else light(c,bx,by+4,this.atReeds()?17:27,t,cream);
    }
  }
  drawChannel(c){
    const t=this.time;
    for(let i=0;i<channel.length;i++){
      const g=channel[i],x=this.screen(g.x);if(x<-155||x>1690)continue;
      const active=i===this.checkpoint&&this.phase==='threadWater',passed=i<this.checkpoint;
      for(const dy of [-49,49])waterMarker(c,x,g.y+dy,active,t);
      if(active){
        for(let j=0;j<3;j++){const px=x-128+j*32+(t*20)%23;
          curve(c,[px,g.y+5],[px+7,g.y+2],[px+12,g.y+2],[px+19,g.y+5],'#f9df9e',2.7);}
        if(this.roar>0)directions(c,x-48,this.waterY,0,Math.sign(g.y-this.waterY),t);
        else if(coarsePointer.matches&&this.touchTarget?.gate!==g)touchGlint(c,x,g.y,t);
      }
      const side=i%2?1:-1,rockY=g.y+side*88;
      shoal(c,x,rockY,side);
      if(passed)glint(c,x,g.y,4,cream);
    }
    const x=this.screen(this.playerX),y=this.waterY+Math.sin(t*2.3)*2;
    const glide=Math.min(1,Math.abs(this.speed)/114);
    if(!reducedMotion.matches){
      c.save();
      for(let i=0;i<6;i++){
        const wake=(i+(this.stroke*.46)%1)/6, trail=x-(95+wake*222)*this.face;
        const height=y+83+wake*14-this.rudder*wake*8;
        c.globalAlpha=glide*(1-wake);
        curve(c,[trail-33,height],[trail-7,height+4],[trail+12,height+7],[trail+27,height-1],'#fff0b6',2);
      }
      for(const pass of this.splashes){
        const age=t-pass.at;
        if(age>1.1)continue;
        c.globalAlpha=1-age/1.1;
        oval(c,this.screen(pass.x),pass.y+84,19+age*65,3+age*8,null,cream,1.6);
      }
      c.restore();
    }
    this.sprite(c,'jiehuodu-boat',x+55,y+78,160);
    this.reedBank(c,t);
    const actorY=y+21;this.lift=floor-actorY;
    const signaling=this.phase==='reachReeds'||this.phase==='hookLantern';
    const childDir=signaling&&this.screen(lostLamp.x)>x+187?1:-1;
    const childHand=this.partner(c,this.playerX+187,{height:238,y:actorY,facing:childDir,lean:Math.sin(t*2)-this.rudder*2});
    const pull=(.42*glide+.62*this.paddle)*Math.sin(this.stroke);
    if(this.tip){
      const ex=this.screen(this.tip.x),ey=this.tip.y;
      const hand=pt(x+48+(ex-x)*.13,actorY-129+(ey-actorY)*.22),reach=pt(ex-hand.x,ey-hand.y);
      const scale=41/Math.max(70,Math.hypot(reach.x,reach.y));
      this.player(c,{height:305,front:hand,rear:pt(hand.x-reach.x*scale,hand.y-reach.y*scale),lean:3+reach.x*.018});
      line(c,hand.x-reach.x*scale*1.65,hand.y-reach.y*scale*1.65,ex-4,ey-8,ink,6);
      line(c,hand.x-reach.x*scale*1.65,hand.y-reach.y*scale*1.65,ex-4,ey-8,gold,2);
      curve(c,[ex-4,ey-8],[ex-2,ey+10],[ex+8,ey+6],[ex+6,ey-3],ink,3);
      if(this.phase==='landLantern')blueLamp(c,ex+3,ey+4,t);
      const dest=this.target(),tx=this.screen(dest.x),distance=Math.hypot(dest.x-this.tip.x,dest.y-this.tip.y);
      if(coarsePointer.matches&&!this.touchAction)touchGlint(c,tx,dest.y,t);
      else light(c,tx,dest.y,distance<16?11:21,t,cream);
      if(distance<16)glint(c,tx,dest.y,6+Math.sin(t*6)*1.6,cream);
    }else{
      const f=this.face,hand=pt(x+f*(88+pull*15),actorY-142+pull*14+this.rudder*7);
      const blade=pt(x+f*(168-pull*44+this.rudder*12),y+94+this.rudder*8+7*Math.cos(this.stroke)*glide);
      const onPole=q=>pt(hand.x+(blade.x-hand.x)*q,hand.y+(blade.y-hand.y)*q);
      const top=onPole(-.23);
      this.player(c,{height:305,front:hand,rear:onPole(-.18),lean:f*(3+pull*6)});
      paddle(c,top.x,top.y,blade.x,blade.y);
      if(!reducedMotion.matches){
        const phase=this.stroke/(Math.PI*2)%1;
        c.save();c.globalAlpha=(.35*glide+.63*this.paddle)*(1-phase);
        oval(c,blade.x-f*phase*26,blade.y-4,12+phase*39,3+phase*5,null,cream,2);c.restore();
      }
      if(this.rescued)blueLamp(c,childHand.x,childHand.y,t);
    }
    // A short post on the gunwale suspends the lamp from its actual ring.
    line(c,x-104,y+15,x-104,y-62,ink,5);
    line(c,x-110,y-60,x-73,y-60,ink,4);
    line(c,x-77,y-60,x-77,y-51,gold,2);
    const breeze=this.wind,tilt=reducedMotion.matches?0:-breeze*(this.flicker?.52:.26);
    c.save();c.translate(x-77,y-51);c.rotate(tilt);
    lantern(c,0,30,.75,t,false,!this.flicker||this.flicker<.32);
    if(this.caught)lamplight(c,0,30,t,.82);
    c.restore();
    if(!reducedMotion.matches&&Math.abs(breeze)>.27){
      for(let i=0;i<4;i++){
        const px=x-38+Math.sign(breeze)*((t*117+93*i)%325-162);
        const py=y-244+i*31+Math.sin(t*3+i)*9;
        curve(c,[px,py],[px+breeze*30,py-9],[px+breeze*44,py+9],[px+breeze*68,py-4],'#fff5caa8',2);
        glint(c,px+68*breeze,py-4,4,cream);
      }
    }
    for(let i=0;i<this.lights;i++)glint(c,x-131-i*23,y-15+8*Math.sin(t*1.5+i),6,gold);
  }
  paint(c){
    if(this.act===1){this.drawChannel(c);return;}
    const t=this.time,target=this.target(),near=Math.abs(this.playerX-target.x)<98;
    const hand=this.grip(), f=this.face;
    if(this.act===0){
      this.sprite(c,'jiehuodu-boat',535,755+Math.sin(t)*2,116);landing(c);
      wickRack(c,pierStops[0],702,t,this.step===0);
      emberPot(c,pierStops[1],700,t,this.heat());
      if(this.step===1){
        for(let i=0;i<3;i++){
          const x=pierStops[1]+(i-1)*14;
          oval(c,x,669,3.4,3.8,i<this.charge?'#ffe6a1':'#69432f','#d0a269',1);
        }
        oval(c,pierStops[1],644,34+this.heat()*9,5.5+this.heat()*1.7,null,this.heat()>.49?'#ffebb1':'#b88d5c',1.9);
        if(this.spark)glint(c,pierStops[1],597,9*this.spark,cream);
      }
      const palm=this.partner(c,childX,{height:250,facing:1,lean:Math.sin(t*1.85)*.8});
      lantern(c,palm.x,palm.y+31,.78,t,false,!!this.transition);
    }else{
      stageBridge(c,t);
      // The lights escorted across the river settle beneath the stone arch.
      for(let i=0;i<this.lights;i++){
        const x=830+(i%2?1:-1)*(86+Math.floor(i/2)*125),y=810+13*Math.sin(i*3+t*.7);
        const anchor=bridgeDeck(x)+55;
        line(c,x,anchor,x,y-20,ink,1.5);lantern(c,x,y,.48,t);lamplight(c,x,y,t,.31);
      }
      this.lift=710-bridgeDeck(this.playerX);
      const palm=this.partner(c,fuelX-75,{height:245,y:bridgeDeck(fuelX-75),facing:1,lean:.7*Math.sin(t*2)});
      if(!this.holding&&this.lit<hooks.length){
        if(this.rescued&&this.lit===0)blueLamp(c,palm.x,palm.y,t);
        else lantern(c,palm.x,palm.y+33,.83,t);
      }
      for(let i=0;i<hooks.length;i++){
        const h=hooks[i];
        lampStandard(c,h.x,h.y,bridgeDeck(h.x+30));
        if(i<this.lit){
          if(i===0&&this.rescued)blueLamp(c,h.x,h.y,t);else lantern(c,h.x,h.y+32,.82,t);
          lamplight(c,h.x,h.y+30,t,.80);
        }
      }
      if(this.holding){
        const hook=hooks[this.lit],x=hand.x;
        if(this.lit===0&&this.rescued)blueLamp(c,x,hand.y,t);else lantern(c,x,hand.y+32,.82,t);
        if(near&&Math.abs(hook.y-this.lampRing())>20)directions(c,x-33,this.lampRing(),0,Math.sign(hook.y-this.lampRing()),t);
      }
    }
    const span=Math.min(1,Math.abs(this.walkSpeed)/210),stride=span*Math.sin(this.stride);
    const bow=this.transition&&!reducedMotion.matches?Math.sin(Math.PI*this.transition.left/this.transition.span)*5:0;
    const lean=this.walkSpeed*.013+f*(bow+(this.rod?3.8:near?2.8:1.1));
    const rear=pt(this.playerX+f*(24-stride*16),floor-this.lift-144+6*stride);
    this.player(c,{height:356,front:hand,rear,lean,lightX:this.act===0?pierStops[1]:800,lightY:608});
    if(this.act===0&&this.step>0&&!this.transition){
      c.save();c.translate(hand.x,hand.y);c.scale(f,1);
      if(this.step===1&&(this.rod||near))c.rotate(2.16);
      wick(c,0,0,this.step===2,t);c.restore();
      if(this.step===2)lamplight(c,hand.x+8*f,hand.y-27,t,.58);
      else if(this.spark)lamplight(c,hand.x+f*15,hand.y+23,t,this.spark);
    }
    if(this.act===0&&this.transition){
      const fade=1-this.transition.left/this.transition.span;
      lamplight(c,target.x,target.y,t,1+.42*Math.sin(fade*Math.PI));
      if(!reducedMotion.matches){
        for(let i=0;i<7;i++){
          const age=fade-i*.06;
          if(age<=0||age>=.66)continue;
          glint(c,target.x+Math.sin(i*2.5)*age*84,target.y-17-age*(105+13*i),3.7*Math.sin(age*4.76),cream);
        }
      }
    }
    if(!coarsePointer.matches&&!this.transition&&!this.done&&(this.rod||(!near&&!span))){
      const hue=this.rod?cream:'#ffe5a9';
      light(c,hand.x,hand.y,this.rod?15:19,t,hue);
      if(this.rod&&this.contact())glint(c,target.x,target.y,9,cream);
    }
    if(!this.done&&!this.transition){
      if(coarsePointer.matches){
        if(!this.touchAction&&!this.contact())touchGlint(c,target.x,target.y,t);
        return;
      }
      light(c,target.x,target.y,22,t);
      if(near&&(!this.holding||Math.abs(this.lampRing()-target.y)<21))glint(c,target.x,target.y,4+Math.sin(t*5),cream);
      else if(!near)directions(c,this.playerX,672,Math.sign(target.x-this.playerX),0,t);
    }
  }
  detail(){
    const target=this.target();
    const actorY=this.act===1?this.waterY+21:this.act===2?bridgeDeck(this.playerX):floor;
    const cutscene=!!this.transition||this.done;
    return {lanterns:this.lights,wind:this.wind,caught:this.caught,task:cutscene?'':this.task,cameraFull:cutscene,touchControls:cutscene?undefined:'ferry',
      cameraActor:pt(this.screen(this.playerX),actorY-150),cameraFocus:pt(this.screen(target.x),target.y),
      cameraCompanion:this.act===0?pt(childX,actorY-120):this.act===1?pt(this.screen(this.playerX+187),actorY-119):null,
      hand:this.act===1?null:this.grip(),gripping:!!this.rod,aligned:this.contact(),
      charge:this.charge,heat:this.heat(),checkpoint:this.checkpoint||0,waterY:this.waterY,
      ring:this.lampRing(),lit:this.lit||0,holding:!!this.holding,tide:this.act===1?this.progress:0,
      hookTip:this.tip?pt(this.screen(this.tip.x),this.tip.y):null,rescued:!!this.rescued,bumps:this.bumps||0};
  }
}
