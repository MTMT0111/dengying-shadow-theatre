import {clamp,toward,pt,oval,light,directions,cream} from './theatre-ink.js';
export const floor=710, minX=165, maxX=1980;
export const leftKeys=['ArrowLeft','KeyA'], rightKeys=['ArrowRight','KeyD'];
export const upKeys=['ArrowUp','KeyW'], downKeys=['ArrowDown','KeyS'];
export const actionKeys=['Space','KeyJ','Enter','NumpadEnter'];
export const horizontal=(k)=>Number(rightKeys.some(x=>k.has(x)))-Number(leftKeys.some(x=>k.has(x)));
export const vertical=(k)=>Number(downKeys.some(x=>k.has(x)))-Number(upKeys.some(x=>k.has(x)));
const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)');
export class Stage {
  constructor(key,api){
    this.id=key;this.api=api;this.act=0;this.step=0;this.phase='';this.time=0;this.age=0;this.done=false;
    this.playerX=365;this.slowCamera=0;this.face=1;this.walkSpeed=0;this.stride=0;this.lift=0;
    this.goal=null;this.drag=null;this.direct=new Set();this.last=new Set();this.word='';
    this.focus=pt(800,545);this.picked=-1;this.choice=0;this.progress=0;this.assisted=false;
    this.transition=null;this.flash=0;this.lock=0;
    this.actors=new Map();
  }
  start(){this.api.act?.(0);this.begin();}
  hint(text){if(text && this.word!==text){this.word=text;this.api.hint?.(text);}}
  sound(id){this.api.sfx?.(id);}
  phaseTo(step,name,msg){
    this.step=step;this.phase=name;this.age=0;this.progress=0;this.goal=null;this.drag=null;
    this.flash=.45;this.hint(msg);
  }
  actEnd(msg,seconds=1.45){
    if(this.transition||this.done)return;
    this.goal=null;this.drag=null;this.walkSpeed=0;this.transition={left:seconds,span:seconds};
    this.hint(msg);this.sound(this.act===2?'finish':'gong');
  }
  heading(target){if(Math.abs(target-this.playerX)>4)this.face=target>this.playerX?1:-1;}
  go(world){this.goal=clamp(world,minX,maxX);}
  screen(x){return x-this.slowCamera;}
  get radius(){return this.assisted?187:133;}
  walk(dt,held,speed=292){
    let d=horizontal(held);
    let pace=speed;
    if(d)this.goal=null;
    if(!d && this.goal!==null){
      const gap=this.goal-this.playerX;
      d=Math.sign(gap);
      // Brake to the chosen mark, including the last part of a short tap.
      pace=Math.min(speed,Math.sqrt(2*2210*Math.abs(gap)));
    }
    const before=this.walkSpeed;
    // A reversal plants the leading foot before pushing off in the new direction.
    const rate=d*before<0?4920:!d?2820:pace<Math.abs(before)?2210:2310;
    this.walkSpeed=toward(before,d*pace,rate*dt);
    if(d)this.face=d;
    const old=this.playerX;
    this.playerX=clamp(this.playerX+(before+this.walkSpeed)*dt*.5,minX,maxX);
    if(this.playerX===minX||this.playerX===maxX)this.walkSpeed=0;
    if(this.goal!==null && (this.goal-old)*(this.goal-this.playerX)<=0){
      this.playerX=this.goal;this.goal=null;this.walkSpeed=0;
    }
    this.stride+=Math.abs(this.playerX-old)*.027;
    this.slowCamera=toward(this.slowCamera,clamp(this.playerX-711,0,450),Math.max(430,Math.abs(this.walkSpeed)+66)*dt);
  }
  // A puppet turns edge-on around its support rod. Each actor has its own clock,
  // driven by scene time so pause, retries and a change of act cannot add motion.
  renderActor(c,who,x,y,h,pose){
    const hero=who==='hero', face=pose.facing??(hero?1:-1), v=pose.speed||0;
    const q=this.actors.get(who), dt=this.time-(q?.time??this.time);
    if(!q||dt<0||dt>.24||q.act!==this.act||reduced?.matches){
      this.actors.set(who,{time:this.time,act:this.act,turn:face,speed:v,lean:pose.lean||0});
      return this.api.puppet?.(c,this.id,who,x,y,h,pose);
    }
    q.time=this.time;
    // Keep scripted actions and gripped props locked to their scene-space pins.
    const pinned=hero?this.handPinned():this.handoff||this.mode==='dialogue'||this.id==='jiehuodu';
    q.turn=pinned?face:toward(q.turn,face,dt*15);
    q.speed=toward(q.speed,v,dt*2500);
    q.lean+=((pose.lean||0)-q.lean)*(pinned?1:1-Math.exp(-dt*26));
    const motion={...pose,speed:q.speed,lean:q.lean,lag:clamp((q.speed-v)/280,-1,1)};
    if(q.turn===face)return this.api.puppet?.(c,this.id,who,x,y,h,motion);
    const dir=q.turn<0?-1:1;
    const projected=Math.sin(Math.PI*.5*Math.abs(q.turn));
    const k=.33+.67*projected;
    motion.facing=dir;
    motion.mirror=dir!==(hero?1:-1);
    motion.lean*=projected;
    for(const pin of ['front','rear']){
      const p=pose[pin];
      if(p)motion[pin]=pt(x+(p.x-x)*dir*face*(.64+.36*projected),p.y-(1-projected)*h*.032);
    }
    c.save();
    try{
      c.translate(x,0);c.scale(k,1);c.translate(-x,0);
      const result=this.api.puppet?.(c,this.id,who,x,y,h,motion);
      if(result)for(const point of Object.values(result))if(point)point.x=x+(point.x-x)*k;
      return result;
    }finally{c.restore();}
  }
  handPinned(){
    switch(this.id){
      case 'nezha':case 'wukong':
        return this.attack||this.plunge||this.dashing||this.spell||this.lift||this.crouch;
      case 'jiehuodu':
        return this.rod||this.holding||this.act===1||this.step>0;
      case 'xixiang':
        return (this.phase!=='approach'&&this.phase!=='courtyard')||this.tuning&&this.trialCount;
      default:
        return this.phase==='offer'||this.phase==='farewell'||this.rod||this.rodWeight||this.handoff||this.quest?.give;
    }
  }
  player(c,options={}){
    const x=this.screen(this.playerX), y=floor-this.lift;
    const height=options.height||336, f=this.face;
    const stride=Math.sin(this.stride)*Math.min(1,Math.abs(this.walkSpeed)/220);
    const front=options.front||pt(x+f*(80+19*stride),y-height*.53+9*stride);
    const rear=options.rear||pt(x-f*(15+16*stride),y-height*.52-9*stride);
    const surface=(this.id==='jiehuodu'||this.id==='xixiang')?y:floor;
    oval(c,x,surface+2,Math.max(18,40-(surface-y)*.1),4,'#4f352020');
    const pose={facing:f,mirror:f<0,front,rear,lean:this.walkSpeed*.013,stride:this.stride,
      speed:this.walkSpeed,lift:this.lift,depth:0,time:this.time,...options};
    const result=this.renderActor(c,'hero',x,y,height,pose);
    return result?.front||front;
  }
  partner(c,world,options={}){
    const x=this.screen(world),face=options.facing??(world>this.playerX?-1:1);
    const y=options.y??floor, height=options.height||319;
    const front=options.front||pt(x+face*(75+4*Math.sin(this.time*1.6)),y-height*.54);
    const res=this.renderActor(c,'partner',x,y,height,{time:this.time,facing:face,
      mirror:face>0,front,rear:pt(x-face*15,y-height*.53),lean:1.6*Math.sin(this.time*1.1),
      ...options});
    return res?.front||front;
  }
  sprite(c,id,x,y,h,flip=false,tilt=0,alpha=1){return this.api.sprite?.(c,id,x,y,h,flip,tilt,alpha);}
  guide(c,target=this.focus){
    if(this.transition||this.done)return;
    const x=this.screen(target.x),y=target.y;
    if(x>90 && x<1510) light(c,x,y,27,this.time,cream);
    else directions(c,x<=90?125:1475,625,x<=90?-1:1,0,this.time);
  }
  assist(){
    this.assisted=true;this.api.hint?.(this.word);this.flash=1;
  }
  cancel(){this.goal=null;this.drag=null;this.direct.clear();this.last.clear();this.cancelAction?.();}
  key(code,down){
    if(!code)return;
    if(down){
      if(!this.direct.has(code) && !this.last.has(code) && !this.transition && !this.done)this.edge(code);
      this.direct.add(code);this.last.add(code);
    }else{
      this.direct.delete(code);this.last.delete(code);this.keyUp?.(code);
    }
  }
  update(dt,input){
    if(this.done || !Number.isFinite(dt)||dt<=0)return;
    const held=new Set([...(input||[]),...this.direct]);
    if(!this.transition)for(const code of held)if(!this.last.has(code))this.edge(code);
    for(const code of this.last)if(!held.has(code))this.keyUp?.(code);
    this.last=held;
    let left=Math.min(dt,.18);
    while(left>1e-7&&!this.done){
      const h=Math.min(left,1/72);left-=h;this.time+=h;this.age+=h;this.flash=Math.max(0,this.flash-h);this.lock=Math.max(0,this.lock-h);
      if(this.transition){
        this.transition.left-=h;
        if(this.transition.left<=0){
          this.transition=null;
          if(this.act===2){this.done=true;this.api.finish?.();}
          else{this.act++;this.api.act?.(this.act);this.begin();}
        }
      }else this.tick(h,held);
    }
  }
  press(x,y,button=0){
    if(!Number.isFinite(x)||!Number.isFinite(y)||this.transition||this.done)return;
    this.drag={x,y,fromX:x,fromY:y,world:x+this.slowCamera};
    this.down?.(x,y,button);
  }
  move(x,y){
    if(!this.drag || !Number.isFinite(x)||!Number.isFinite(y)||this.transition||this.done)return;
    const d=this.drag, dx=x-d.x,dy=y-d.y;d.x=x;d.y=y;this.moved?.(x,y,dx,dy);
  }
  release(x,y){
    if(!this.drag)return;
    const d=this.drag;
    this.move(x,y);this.drag=null;
    if(!this.transition&&!this.done)this.up?.(x,y,d);
  }
  draw(c){
    c.save();try{
      c.lineCap='round';c.lineJoin='round';
      this.api.background?.(c,this.id,this.act,this.sceneryPan??(this.slowCamera/450),this.time);
      this.paint(c);
    }finally{c.restore();}
  }
  getState(){
    return {key:this.id,act:this.act,step:this.step,phase:this.phase,done:this.done,
      playerX:this.playerX,camera:this.slowCamera,focusX:this.screen(this.focus.x),focusY:this.focus.y,
      choice:this.choice,picked:this.picked,round:this.round||0,progress:this.progress,marks:this.marks||0,
      transition:!!this.transition,assist:this.assisted,hint:this.word,...this.detail?.()};
  }
}
