import {Stage,floor,horizontal,vertical,actionKeys} from './theatre-base.js';
import {clamp,toward,pt,path,oval,line,curve,lantern,directions,light,glint,ink,cream,gold,jade,red} from './theatre-ink.js';
const bridgeDeck=x=>708+91*((x-865)/610)**4;
function stageBridge(c,t){
  const deck=bridgeDeck, rib=x=>754+132*((x-865)/610)**2;
  const left=254,right=1475,span=(right-left)/14;
  const beam=(a,b,w,tone)=>{line(c,...a,...b,ink,w+2.7);line(c,...a,...b,tone,w);};
  const arch=(f,off,tone,w)=>{
    c.beginPath();for(let i=0;i<=50;i++){const x=left+(right-left)*i/50;if(i)c.lineTo(x,f(x)+off);else c.moveTo(x,f(x)+off);}
    c.lineWidth=w;c.strokeStyle=tone;c.stroke();
  };
  for(const x of [left,right])path(c,[[x-20,793],[x+25,802],[x+18,882],[x-29,892]],'#696055',ink,3);
  arch(rib,1,ink,17);arch(rib,-1,'#885a40',11);arch(rib,-5,'#bc9364',2);
  for(let i=0;i<14;i++){const a=left+i*span,b=a+span;
    beam([a,deck(a)+13],[b,rib(b)-5],4,'#8d654a');
    beam([a,rib(a)-4],[b,deck(b)+14],7,i%2?'#936047':'#ab7854');
    oval(c,a,rib(a)-3,3,3,gold,ink,1);
  }
  arch(deck,9,ink,17);arch(deck,8,'#96684a',10);arch(deck,3,'#d3af7e',2.8);
  arch(deck,-29,'#795b46',4);arch(deck,-13,'#795b46',2.4);
  for(let i=0;i<=14;i++){const x=left+i*span,y=deck(x);
    beam([x,y-1],[x,y-39],3.3,'#9a7453');oval(c,x,y-40,3,3,gold);
    if(i<14){const mx=x+span/2,my=deck(mx)-20;path(c,[[mx-8,my],[mx,my-9],[mx+8,my],[mx,my+8]],null,'#9e7957',1.6);}
  }
  for(const x of [left+105,right-105]){const y=rib(x);line(c,x,y,x,y+10,ink,1.6);lantern(c,x,y+24,.35,t);}
}
function landing(c){
  const top=707;
  for(const x of [791,979,1233,1478]){
    path(c,[[x-10,top],[x+11,top-4],[x+8,808],[x-10,819]],'#715442',ink,2);
    line(c,x-5,733,x-4,791,'#a58361',2);
  }
  path(c,[[761,top],[809,top-17],[1600,top-11],[1600,top+12],[771,top+14]],'#ac8862',ink,3);
  line(c,771,top+9,1600,top+8,'#6e503c',7);
  for(let x=776;x<1600;x+=80){line(c,x,top+2,x+29,top-12,'#70553d',2);oval(c,x+7,top+5,1.8,1.4,ink);}
  for(const x of [787,1250]){line(c,x,top+1,x,top-61,ink,12);line(c,x-5,top-49,x+6,top-49,gold,3);}
}


const childX=825;
const pierStops=[1435,1080,childX];
const channel=[
  {x:700,y:594},{x:1190,y:710},{x:1730,y:616},
  {x:2215,y:738},{x:2690,y:611},{x:3180,y:702}
];
const hooks=[{x:720,y:454},{x:1120,y:405},{x:1370,y:474}];
const reedBerth=pt(1570,713), lostLamp=pt(1785,783);
const fuelX=505;
function wick(c,x,y,lit,t){
  curve(c,[x-8,y+9],[x-3,y-15],[x+4,y-9],[x+7,y-23],cream,4);
  if(lit){
    const n=3*Math.sin(t*8);
    path(c,[[x+5,y-19],[x-1,y-29],[x+8+n,y-47],[x+13,y-28],[x+10,y-20]],'#e78941','#a05c39',1.5);
    glint(c,x+7,y-28,4,cream);
  }
}
function emberPot(c,x,y,t){
  for(const d of [-1,1])line(c,x+d*18,y-15,x+d*24,y,ink,5);
  path(c,[[x-45,y-65],[x+45,y-65],[x+29,y-24],[x-28,y-24]],'#925940',ink,4);
  oval(c,x,y-65,46,9,'#634131',ink,4);
  for(let i=0;i<4;i++)wick(c,x-30+i*18,y-57,true,t+i);
}
function stake(c,x,y,on,t){
  line(c,x,y+21,x,y-43,ink,5);line(c,x-1,y+20,x-1,y-43,gold,1);
  path(c,[[x,y-42],[x+32,y-34],[x+20,y-24],[x,y-26]],on?'#b95d41':'#7b9c88',ink,1.8);
  oval(c,x,y+21,18,3,null,'#f8e3b9a1',2);
  if(on)glint(c,x+11,y-33,4+Math.sin(t*4),cream);
}
function silkTail(c,x,y,t){
  curve(c,[x,y],[x+6,y+16],[x+15,y+7],[x+19+Math.sin(t*2)*4,y+21],'#284b51',4);
  curve(c,[x+2,y],[x+12,y+11],[x+18,y+10],[x+24,y+15],'#70ac9f',2.5);
}
function blueLamp(c,x,ringY,t){
  const y=ringY+24;
  oval(c,x,y,20,18,'#f3b157',ink,2.5);
  for(const d of [-1,1]){
    curve(c,[x+d*10,y-15],[x+d*14,y-3],[x+d*13,y+9],[x+d*8,y+15],'#a35137',2.6);
  }
  path(c,[[x-13,y-18],[x+13,y-18],[x+10,y-13],[x-10,y-13]],'#426e69',ink,1.7);
  path(c,[[x-11,y+14],[x+11,y+14],[x+8,y+19],[x-8,y+19]],'#426e69',ink,1.7);
  oval(c,x,ringY,8,6,null,ink,3.6);oval(c,x,ringY,8,6,null,gold,1.5);
  glint(c,x,y,5,cream);silkTail(c,x+3,y+18,t);
}

export class Ferry extends Stage {
  begin(){
    this.step=0;this.choice=0;this.slowCamera=0;this.walkSpeed=0;this.lift=0;this.face=1;
    this.touchTarget=null;this.touchAction=false;this.flashAt=0;this.roar=0;this.spark=0;this.charge=0;this.lastFlame=-1;
    if(this.act===0){
      this.rescued=false;this.playerX=971;this.setBeat(0,'takeWick');
    }else if(this.act===1){
      this.playerX=240;this.waterY=665;this.checkpoint=0;this.speed=0;this.paddle=0;this.splashes=[];
      this.tip=null;this.bumps=0;
      this.setBeat(0,'threadWater');
    }else{
      this.playerX=320;this.lit=0;this.holding=false;this.reach=0;this.setBeat(0,'takeLight');
    }
  }
  setBeat(i,name){
    this.phaseTo(i,name,'');this.focus=this.target();this.touchTarget=null;this.touchAction=false;
  }
  target(){
    if(this.act===0)return pt(pierStops[this.step],this.step===0?583:this.step===1?590:515);
    if(this.act===1){
      if(this.phase==='reachReeds')return reedBerth;
      if(this.phase==='hookLantern')return lostLamp;
      if(this.phase==='landLantern')return pt(this.playerX+97,this.waterY-98);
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
        if(Math.hypot(to.x-this.tip.x,to.y-this.tip.y)>16){this.flashAt=.55;return;}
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
      this.paddle=1;this.sound('water');return;
    }
    const target=this.target();
    if(Math.abs(target.x-this.playerX)>98){this.flashAt=.7;return;}
    this.face=target.x>=this.playerX?1:-1;
    if(this.act===0){
      if(this.step===0){this.sound('wood');this.setBeat(1,'lightWick');}
      else if(this.step===1){
        const bellows=this.heat(),beat=Math.floor((this.time*3.65+Math.PI/2)/(Math.PI*2));
        if(bellows<.49||beat===this.lastFlame){this.flashAt=.8;return;}
        this.lastFlame=beat;
        this.charge++;this.spark=.6;this.sound('light');
        if(this.charge>=3)this.setBeat(2,'shareLight');
      }else{
        this.spark=1;this.sound('light');this.actEnd('',1.2);
      }
    }else if(!this.holding){
      this.holding=true;this.reach=0;this.setBeat(this.lit*2+1,'liftToHook');
      this.sound('light');
    }else{
      const dy=target.y-this.lampRing();
      if(Math.abs(dy)>20){this.flashAt=.9;return;}
      this.lit++;this.holding=false;this.sound('light');
      if(this.lit===hooks.length){this.focus=target;this.bowFrom=this.playerX;this.actEnd('',1.55);}
      else this.setBeat(this.lit*2,'takeLight');
    }
  }
  heat(){return .5+.5*Math.sin(this.time*3.65);}
  lampRing(){return 555-this.reach;}
  edge(code){if(actionKeys.includes(code))this.action();}
  atReeds(){return Math.abs(this.playerX-reedBerth.x)<45&&Math.abs(this.waterY-reedBerth.y)<27;}
  waterPointer(world,y,press){
    const target=this.target();
    if(this.tip){
      this.touchAction=Math.hypot(world-target.x,y-target.y)<65;
      this.touchTarget=this.touchAction?target:pt(world,y);
    }else if(this.phase==='reachReeds'&&(Math.hypot(world-reedBerth.x,y-reedBerth.y)<110||Math.hypot(world-lostLamp.x,y-lostLamp.y)<71)){
      this.touchTarget=reedBerth;this.touchAction=true;
      if(press&&this.atReeds())this.action();
    }else{
      this.touchAction=false;this.touchTarget=this.waterTarget(world,y);
      if(press)this.action();
    }
  }
  waterTarget(world,y){
    const gate=channel[this.checkpoint];
    // Steering to the pennants means sailing between them. Let the bow
    // continue beyond the touch dead zone even when recovering from a bump.
    const x=Math.abs(world-gate.x)<68?gate.x+42:world;
    return pt(x,clamp(y,570,755));
  }
  down(x,y){
    const world=x+this.slowCamera;
    if(this.act===1){this.waterPointer(world,y,true);return;}
    const target=this.target();
    const hit=Math.abs(world-target.x)<113&&Math.abs(y-target.y)<161;
    if(hit&&Math.abs(this.playerX-target.x)<98){
      if(this.act===2&&this.holding){this.touchTarget=target;this.touchAction=true;}else this.action();
    }else{
      this.touchAction=hit;this.go(hit?target.x:world);
    }
  }
  moved(x,y,dx,dy){
    if(this.act===1){this.waterPointer(x+this.slowCamera,y,false);return;}
    if(this.act===2&&this.holding&&Math.abs(dy)>1){this.touchTarget=null;this.reach=clamp(this.reach-dy,0,185);}
  }
  cancelAction(){this.touchTarget=null;this.touchAction=false;}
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
    this.walk(dt,held,this.act===0?188:200);
    this.slowCamera=0;
    this.playerX=this.act===0?clamp(this.playerX,785,1490):clamp(this.playerX,295,1485);
    const target=this.target();
    if(this.holding&&this.act===2){
      let raise=-vertical(held);
      if(this.touchTarget&&Math.abs(this.playerX-target.x)<98)raise=Math.sign(this.lampRing()-target.y);
      this.reach=clamp(this.reach+raise*103*dt,0,185);
    }
    if(this.touchAction&&Math.abs(this.playerX-target.x)<8){
      if(this.holding&&this.act===2){
        this.touchTarget=target;
        if(Math.abs(this.lampRing()-target.y)<8){this.touchAction=false;this.action();}
      }else{this.touchAction=false;this.action();}
    }else if(this.touchTarget&&this.act===2&&this.holding&&Math.abs(this.playerX-target.x)<98&&Math.abs(this.lampRing()-target.y)<8){
      this.touchAction=false;this.touchTarget=null;this.action();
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
    this.speed=toward(this.speed,steer*(93+this.paddle*49),dt*175);
    this.waterY=clamp(this.waterY+(lift*108+9*Math.sin(this.playerX*.012+this.time*.9))*dt,562,762);
    let ahead=this.playerX+this.speed*dt;
    if(this.phase==='reachReeds'){
      ahead=Math.min(ahead,next.x-60);
      if(this.touchAction&&this.atReeds()){this.action();return;}
    }else if(ahead>=next.x&&this.playerX<=next.x){
      if(Math.abs(this.waterY-next.y)<=36){
        this.checkpoint++;this.spark=.6;this.splashes.push({x:next.x,y:next.y});this.sound('water');
        if(this.checkpoint===3&&!this.rescued)this.setBeat(this.checkpoint,'reachReeds');
        if(this.checkpoint===channel.length){this.playerX=next.x;this.actEnd('',1.25);return;}
      }else{
        ahead=next.x-16;this.speed=-25;
        if(this.roar<=0){this.bumps++;this.sound('wood');this.roar=.78;}
      }
    }
    this.playerX=clamp(ahead,150,channel.at(-1).x);
    this.slowCamera=clamp(this.playerX-590,0,channel.at(-1).x-1030);
    this.face=this.speed<-18?-1:1;this.focus=this.target();this.progress=this.checkpoint/channel.length;
  }
  haul(dt,held){
    let dx=horizontal(held),dy=vertical(held);
    if(dx||dy){this.touchTarget=null;this.touchAction=false;}
    const speed=this.phase==='landLantern'?48:57;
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
      light(c,bx,by+4,this.atReeds()?17:27,t,cream);
    }
  }
  drawChannel(c){
    const t=this.time;
    for(let i=0;i<channel.length;i++){
      const g=channel[i],x=this.screen(g.x);if(x<-155||x>1690)continue;
      const active=i===this.checkpoint&&this.phase==='threadWater',passed=i<this.checkpoint;
      for(const dy of [-49,49])stake(c,x,g.y+dy,active,t);
      if(active){
        for(let j=0;j<3;j++){const px=x-128+j*32+(t*20)%23;
          curve(c,[px,g.y+5],[px+7,g.y+2],[px+12,g.y+2],[px+19,g.y+5],'#f9df9e',2.7);}
        if(this.roar>0)directions(c,x-48,this.waterY,0,Math.sign(g.y-this.waterY),t);
      }
      const side=i%2?1:-1,rockY=g.y+side*88;
      path(c,[[x-76,rockY],[x-49,rockY-13],[x-18,rockY-26],[x+13,rockY-13],[x+40,rockY-5],[x+52,rockY+3]],'#6b7569',ink,2);
      curve(c,[x-92,rockY+4],[x-53,rockY+12],[x+47,rockY+10],[x+73,rockY+3],'#f7edd0a6',3);
      if(passed)glint(c,x,g.y,4,cream);
    }
    const x=this.screen(this.playerX),y=this.waterY+Math.sin(t*2.3)*2;
    for(let i=0;i<5;i++){
      const trail=x-90-i*38,spread=4+i*1.8;
      curve(c,[trail-32,y+36+spread],[trail-10,y+39+spread],[trail+17,y+41+spread],[trail+30,y+34+spread],'#e9ddba9c',2);
    }
    this.sprite(c,'jiehuodu-boat',x+55,y+78,160);
    this.reedBank(c,t);
    const actorY=y+21;this.lift=710-actorY;
    const signaling=this.phase==='reachReeds'||this.phase==='hookLantern';
    const childDir=signaling&&this.screen(lostLamp.x)>x+133?1:-1;
    const childHand=signaling?pt(x+133+childDir*66,actorY-82+4*Math.sin(t*2)):pt(x+96,actorY-126);
    this.partner(c,this.playerX+133,{height:238,y:actorY,front:childHand,facing:childDir});
    const pull=this.paddle*Math.sin(this.time*8);
    if(this.tip){
      const ex=this.screen(this.tip.x),ey=this.tip.y;
      const hand=pt(x+48+(ex-x)*.13,actorY-129+(ey-actorY)*.22),reach=pt(ex-hand.x,ey-hand.y);
      this.player(c,{height:290,front:hand,rear:pt(hand.x-reach.x*.23,hand.y-reach.y*.23),lean:3+reach.x*.018});
      line(c,hand.x-reach.x*.40,hand.y-reach.y*.40,ex-4,ey-8,ink,6);
      line(c,hand.x-reach.x*.40,hand.y-reach.y*.40,ex-4,ey-8,gold,2);
      curve(c,[ex-4,ey-8],[ex-2,ey+10],[ex+8,ey+6],[ex+6,ey-3],ink,3);
      if(this.phase==='landLantern')blueLamp(c,ex+3,ey+4,t);
      const dest=this.target(),tx=this.screen(dest.x),distance=Math.hypot(dest.x-this.tip.x,dest.y-this.tip.y);
      light(c,tx,dest.y,distance<16?11:21,t,cream);
      if(distance<16)glint(c,tx,dest.y,6+Math.sin(t*6)*1.6,cream);
    }else{
      const hand=pt(x+64+pull*32,actorY-149+pull*22);
      this.player(c,{height:290,front:hand,rear:pt(x+21,actorY-148),lean:3+pull*6});
      line(c,hand.x-54,hand.y-73,x+152-pull*34,y+48,ink,6);
      line(c,hand.x-54,hand.y-73,x+152-pull*34,y+48,gold,2);
      if(this.rescued)blueLamp(c,x+96,actorY-119,t);
    }
    lantern(c,x-77,y-34,.75,t);
  }
  paint(c){
    if(this.act===1){this.drawChannel(c);return;}
    const t=this.time,target=this.target(),near=Math.abs(this.playerX-target.x)<98;
    let hand=pt(this.playerX+this.face*57,546);
    if(this.act===0){
      this.sprite(c,'jiehuodu-boat',535,755+Math.sin(t)*2,116);landing(c);
      const x=pierStops[0];
      line(c,x-33,709,x-33,579,ink,5);line(c,x-49,579,x+13,579,ink,4);
      if(this.step===0)for(let i=0;i<4;i++)curve(c,[x-17+i*5,580],[x-10+i*5,643],[x+i*5,626],[x-3+i*5,581],cream,3);
      emberPot(c,pierStops[1],699,t);
      if(this.step===1){
        for(let i=0;i<3;i++)oval(c,pierStops[1]-18+i*18,605,5,5,i<this.charge?gold:'#5d4735',cream,1);
        oval(c,pierStops[1],640,24+this.heat()*18,9+this.heat()*5,null,this.heat()>.49?cream:'#9c704c',2);
        if(this.spark)glint(c,pierStops[1],597,9*this.spark,cream);
      }
      this.partner(c,childX,{height:250,front:pt(childX+38,535)});
      lantern(c,childX+38,573,.78,t);
      if(this.step>0)wick(c,hand.x,hand.y,this.step===2,t);
    }else{
      stageBridge(c,t);
      this.lift=710-bridgeDeck(this.playerX);
      this.partner(c,fuelX-54,{height:245,y:bridgeDeck(fuelX-54),front:pt(fuelX,548)});
      if(this.rescued&&this.lit===0&&!this.holding)blueLamp(c,fuelX,553,t);
      else lantern(c,fuelX,580,.83,t);
      for(let i=0;i<hooks.length;i++){
        const h=hooks[i];
        line(c,h.x+27,714,h.x+27,h.y-51,ink,6);line(c,h.x+25,h.y-50,h.x-5,h.y-27,ink,4);
        curve(c,[h.x-5,h.y-27],[h.x-12,h.y+3],[h.x+4,h.y+5],[h.x+5,h.y-2],ink,4);
        if(i<this.lit){
          if(i===0&&this.rescued)blueLamp(c,h.x,h.y,t);else lantern(c,h.x,h.y+27,.82,t);
          light(c,h.x,h.y+28,40,t,gold);
        }
      }
      if(this.holding){
        const hook=hooks[this.lit],x=near?hook.x:this.playerX+this.face*44;
        hand=pt(x,this.lampRing()+10);
        if(this.lit===0&&this.rescued)blueLamp(c,x,this.lampRing(),t);else lantern(c,x,this.lampRing()+27,.82,t);
        if(near&&Math.abs(hook.y-this.lampRing())>20)directions(c,x-33,this.lampRing(),0,Math.sign(hook.y-this.lampRing()),t);
      }
    }
    this.player(c,{height:316,front:hand});
    if(this.act===2&&this.lit===hooks.length){
      const last=hooks.at(-1);lantern(c,last.x,last.y+27,.82,t);light(c,last.x,last.y+28,40,t,gold);
    }
    if(!this.done&&!this.transition){
      light(c,target.x,target.y,22,t);
      if(near&&(!this.holding||Math.abs(this.lampRing()-target.y)<21))glint(c,target.x,target.y,4+Math.sin(t*5),cream);
      else if(!near)directions(c,this.playerX,672,Math.sign(target.x-this.playerX),0,t);
    }
  }
  detail(){
    const target=this.target();
    const actorY=this.act===1?this.waterY+21:this.act===2?bridgeDeck(this.playerX):floor;
    const cutscene=!!this.transition||this.done;
    return {cameraFull:cutscene,touchControls:cutscene?undefined:'ferry',
      cameraActor:pt(this.screen(this.playerX),actorY-150),cameraFocus:pt(this.screen(target.x),target.y),
      cameraCompanion:this.act===1?pt(this.screen(this.playerX+133),actorY-119):null,
      charge:this.charge,heat:this.heat(),checkpoint:this.checkpoint||0,waterY:this.waterY,
      ring:this.lampRing(),lit:this.lit||0,holding:!!this.holding,tide:this.act===1?this.progress:0,
      hookTip:this.tip?pt(this.screen(this.tip.x),this.tip.y):null,rescued:!!this.rescued,bumps:this.bumps||0};
  }
}
