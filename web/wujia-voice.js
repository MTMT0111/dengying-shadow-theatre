import {Stage, actionKeys, leftKeys, rightKeys, upKeys, downKeys} from './theatre-base.js';
import {pt, clamp, line, oval, path, curve, light, glint} from './theatre-ink.js';
import {sceneLight} from './story-light.js';
import {isEn} from './lang.js';

const portrait=matchMedia('(orientation: portrait) and (pointer: coarse)');
const touch=matchMedia('(pointer: coarse)');
const lang=(zh,en)=>isEn()?en:zh;
const mix=(a,b,u)=>a+(b-a)*u;
function ease(u){u=clamp(u,0,1);return u*u*(3-2*u);}
const lerp=(a,b,u)=>pt(mix(a.x,b.x,u),mix(a.y,b.y,u));
const signet='#992b1c', ink='#4c2113', gold='#ffe7a1';
const roles=['withdraw','listen','offer'];
const outcomes=[
  ['这一次，等我开门。','This time, wait for me to open the door.'],
  ['十八年了，坐下慢慢说。','Eighteen years. Sit and tell me.'],
  ['平贵，且看我这封家书。','Pinggui, read my letter once more.']
];

function caption(c,text,y,size,alpha=1,x=800,width=portrait.matches?630:1040,bright=false){
  if(!text || alpha<=0)return;
  c.save();c.globalAlpha*=clamp(alpha,0,1);
  const n=portrait.matches?size*.87:size;
  c.font=isEn()?n+'px Georgia,serif':n+'px "Theatre Kai",KaiTi,serif';
  c.textAlign='center';c.textBaseline='middle';
  c.lineJoin='round';c.shadowColor='#210e05';c.shadowBlur=7;
  c.lineWidth=4;c.strokeStyle='#321208ce';c.strokeText(text,x,y,width);
  c.fillStyle=bright?'#ffdb76':'#fff1cd';c.fillText(text,x,y,width);
  c.restore();
}
function mail(c,p,tilt,scale=1){
  c.save();c.translate(p.x,p.y);c.rotate(tilt);c.scale(scale,scale);
  c.shadowBlur=6;c.shadowColor='#47160388';
  const g=c.createLinearGradient(0,-25,0,28);
  g.addColorStop(0,'#ffeba8');g.addColorStop(.48,'#fff6c0');g.addColorStop(1,'#cb8a47');
  path(c,[[-41,-25],[41,-25],[41,25],[-41,25]],g,ink,3);c.shadowBlur=0;
  path(c,[[-40,24],[0,-5],[40,24]],null,'#b6773c',1.9,false);
  path(c,[[-40,-24],[40,-24],[0,6]],'#fff1c1','#965136',2);
  line(c,-40,3,40,3,'#ab2614',3);
  oval(c,0,3,11,11,signet,'#e8a846',1.7);
  c.translate(0,3);
  for(let j=0;j<5;j++){c.rotate(Math.PI*.4);oval(c,0,-4,1.8,3,gold);}
  c.restore();
}

// Cut feather shapes hinge around the shoulder. The feet stay aligned to
// the letter pin even when the wing swings forward.
const plume=new Path2D('M-30 1 Q-62 -24 -58 -84 Q-39 -67 -36 -43 Q-38 -66 -36 -72 Q-24 -59 -21 -40 Q-20 -56 -17 -56 Q-5 -46 -5 -24 Q0 -38 3 -36 Q12 -9 2 4 Z');
const gooseBody=new Path2D('M-65 0 Q-53 -6 -41 -8 Q-5 -27 26 -6 Q48 1 61 -13 Q67 -21 76 -14 Q90 -3 73 0 Q64 2 56 7 Q36 17 19 11 Q-9 25 -39 11 L-70 15 Z');
function goose(c,p,t,scale){
  c.save();c.translate(p.x,p.y-56*scale);c.scale(scale,scale);
  const wing=(offset,fill)=>{
    c.save();c.translate(-6,-5);c.rotate(.37*Math.sin(t*4.1+offset)+offset);
    c.fillStyle=fill;c.strokeStyle='#f3c978';c.lineWidth=2;c.fill(plume);c.stroke(plume);
    for(let j=0;j<4;j++){
      curve(c,[-10-j*5,-7],[-20-j*7,-20],[-10-j*14,-43],[-4-j*14,-29-j*11],gold,1.6);
    }
    c.restore();
  };
  wing(.59,'#382a23');
  path(c,[[8,9],[-1,18],[-15,27]],null,'#d38339',3,false);
  c.fillStyle='#503127';c.strokeStyle='#ffde86';c.lineWidth=2.5;
  c.fill(gooseBody);c.stroke(gooseBody);
  wing(0,'#6f3924');
  curve(c,[-12,9],[28,14],[39,15],[64,-6],'#ffd78b',3);
  path(c,[[77,-11],[94,-4],[77,-3]],'#e39238','#522818',1.8);
  oval(c,70,-9,3,3,'#fff6c4');oval(c,71,-9,1.6,1.6,ink);
  c.restore();
}
function cue(c,a,b,k,t){
  c.save();c.strokeStyle='#ffe8a389';c.lineWidth=3;
  c.setLineDash([4,11]);c.beginPath();c.moveTo(a.x,a.y);
  const x=(a.x+b.x)/2,y=(a.y+b.y)/2-28;
  c.quadraticCurveTo(x,y,b.x,b.y);c.stroke();
  const f=1-k;
  const p=pt(a.x*f*f+2*x*k*f+b.x*k*k,a.y*f*f+2*y*k*f+b.y*k*k);
  glint(c,p.x,p.y,11,'#fff7bc');c.restore();
  light(c,b.x,b.y,45,t,'#fff1a0');
}

// A single control passes from lifting the note, through receiving it,
// to choosing how Wang Baochuan holds herself in the final phrase.
export class WujiaVoice extends Stage {
  start(){
    const saved=this.api.resumeCheckpoint;
    if(saved?.key===this.id && [1,2].includes(saved.act))this.act=saved.act;
    this.sceneryPan=.5;
    this.api.act?.(this.act);this.begin();
  }
  begin(){
    this.phaseTo(0,['send-letter','take-letter','voice'][this.act],'');
    this.pull=this.aim=0;this.choice=1;this.picked=-1;
    this.rest=0;this.voiceAt=0;this.heard=false;this.atBreath=null;
    this.level=0;this.approach=0;this.inFlight=false;
    this.playerX=this.baseX;
    if(this.act)this.api.saveCheckpoint?.({version:1,key:this.id,edition:'voice',act:this.act});
  }
  get small(){return portrait.matches;}
  get baseX(){return 800-(this.small?174:this.act===0?155:214);}
  get feet(){return [705,706,659][this.act];}
  get height(){return this.small?352:400;}
  get timeArt(){return this.api.reducedMotion?.matches?0:this.time;}
  get bird(){
    const u=this.phase==='flying'?ease((this.age-.26)/2.55):0;
    const x=this.baseX+this.height*.45+u*(this.small?460:950);
    const y=this.feet-this.height*.84+11*Math.sin(this.timeArt*2.2)-u*257;
    return pt(x,y);
  }
  get slot(){return this.small?173:206;}
  get stance(){return this.picked<0?null:roles[this.choice];}
  get playing(){return ['send-letter','take-letter','voice','reply'].includes(this.phase);}
  select(index){
    this.picked=this.choice=index;this.aim=index-1;
    if(this.phase==='reply')this.resolve();
  }
  edge(code){
    if(!this.playing)return;
    const up=upKeys.includes(code),left=leftKeys.includes(code);
    const right=rightKeys.includes(code),hit=actionKeys.includes(code)||code==='KeyK';
    if(this.act===2){
      if(left||right||hit||up||downKeys.includes(code))this.select(left?0:right?2:1);
    }else if(up||right||hit)this.extend();
    else if(left||downKeys.includes(code))this.aim=0;
  }
  extend(){this.aim=1;}
  target(x,y){
    const {p,a}=this.blocking();
    if(Math.hypot(p.x-x,p.y-y)<110 || Math.hypot(a.x-x,a.y-y)<96)return true;
    return this.act===0&&Math.hypot(this.bird.x-x,this.bird.y-60-y)<139;
  }
  hover(x,y){return this.playing&&(this.act===2||this.target(x,y));}
  down(x,y){
    if(!this.playing)return;
    this.drag.start=this.aim;
    this.drag.phase=this.phase;
  }
  moved(x,y){
    const d=this.drag;
    if(!this.playing||!d?.phase)return;
    const dx=x-d.fromX,dy=y-d.fromY;
    if(Math.hypot(dx,dy)>12)d.moving=true;
    if(!d.moving)return;
    if(this.act===0)this.aim=clamp(d.start+(.45*dx-.92*dy)/136,0,1);
    if(this.act===1)this.aim=clamp(d.start+dx/128,0,1);
    if(this.act===2){
      this.aim=clamp(d.start+dx/(this.small?112:148),-1,1);
      this.choice=Math.round(this.aim)+1;
    }
  }
  up(x,y,d){
    if(!this.playing||!d.phase)return;
    if(this.act!==2){
      if(!d.moving&&!this.target(x,y))return;
      if(!d.moving||this.aim>.44)this.extend();
      else this.aim=0;
    }else this.select(d.moving?this.choice:clamp(1+Math.round((x-800)/this.slot),0,2));
  }
  cancelAction(){
    if(this.act===2){
      this.choice=this.picked<0?1:this.picked;this.aim=this.choice-1;
    }else this.aim=this.aim>.44?1:0;
  }
  resolve(){
    this.phaseTo(2,'answer','');this.sound(this.choice===2?'light':'wood');
  }
  tick(dt){
    this.pull+=(this.aim-this.pull)*(1-Math.exp(-dt*9));
    if(this.act===0){
      if(this.phase==='send-letter'){
        this.progress=this.pull;
        if(this.pull>.92){
          this.aim=1;this.sound('light');this.phaseTo(1,'flying','');
        }
      }else if(this.age>2.85)this.actEnd('',.64);
    }else if(this.act===1){
      if(this.phase==='take-letter'){
        if(this.pull>.73 && !this.inFlight){this.inFlight=true;this.sound('wood');}
        // Pulling back opens a gap. To receive the letter, leave the
        // outstretched hand in place until he crosses that gap himself.
        this.rest=this.pull>.86?this.rest+dt:0;
        this.progress=clamp(this.rest/1.64,0,1);
        this.approach+=(ease((this.rest-.24)/1.14)-this.approach)*(1-Math.exp(-dt*11));
        if(this.rest>1.64){
          this.aim=this.pull=1;this.approach=1;
          this.sound('light');this.phaseTo(1,'received','');
        }
      }else if(this.age>3.3)this.actEnd('',.65);
    }else if(this.phase==='voice'){
      this.sing(dt);
      if(this.voiceAt>=13.5){
        if(this.picked>=0&&!this.drag)this.resolve();
        else {this.phase='reply';this.step=1;this.age=0;}
      }
    }else if(this.phase==='answer'&&this.age>4.48)this.actEnd('',1.08);
  }
  sing(dt){
    const m=this.api.music;
    // Follow the decoded recording when available. An offline failure or
    // disabled sound must never trap the player waiting for a sound event.
    if(m?.voice&&m.canPlay?.()!==false){
      this.heard=true;this.voiceAt=m.ariaTime;
      this.level=m.ariaLevel||0;
    }else if(this.heard&&!m?.voice){
      this.voiceAt=13.5;this.level=0;
    }else if(!m?.voiceRequest||this.age>1.4){
      this.voiceAt+=dt;this.level=0;
    }
    // Two phrases are separated by a full breath at 4.8–5.9 seconds.
    const at=this.voiceAt;
    // She can change her mind. His first answer honours the pose the player
    // chose in the breath, even if a different decision closes the scene.
    if(at>=4.8&&at<5.91&&(this.picked>=0||this.drag?.moving))this.atBreath=this.choice;
    if(!this.level)this.level=.36*(ease((at-.7)/.42)*(1-ease((at-4.5)/.32))+
      ease((at-5.85)/.86)*(1-ease((at-11.45)/.93)));
    this.progress=clamp(at/13.5,0,1);
  }
  blocking(){
    const h=this.height,y=this.feet,u=this.pull,t=this.timeArt;
    let x=this.baseX,mx=1600-x,face=1,lean=0,bow=0,step=0,farStep=0;
    let a,b,p,tilt=-.10;
    if(this.act===0){
      const sent=this.phase==='flying',f=sent?ease((this.age-.27)/.95):0;
      lean=5*u*(1-f);p=lerp(pt(x+h*.33,y-h*.49),this.bird,sent?1:u);
      a=lerp(pt(p.x-35,p.y+11),pt(x+h*.18,y-h*.52),f);
      if(sent){
        // The fingers open and travel no farther than the release pin.
        a.x=mix(x+h*.45-35,x+h*.18,f);
        a.y=mix(y-h*.84+11+11*Math.sin(t*2.2),y-h*.52,f);
      }
      tilt=-.17+.24*u+.13*Math.sin(t*3);
    }else if(this.act===1){
      const received=this.phase==='received',q=received?ease((this.age-.15)/1.18):0;
      const meet=this.approach;
      const offset=(mx-x-h*.74)/2;
      const advance=(offset*.62*u+offset*.38*meet)*(1-q*.57);
      x+=advance;mx-=offset*meet*(1-q*.35);
      step=advance;farStep=offset*meet*(1-q*.35);
      lean=mix(0,6,u)-q*10;bow=-4*meet+q*4;
      a=pt(x+h*mix(.2,.29,u)-q*h*.12,y-h*(.49+.11*u+.04*q));
      b=pt(mx-h*(.27+.02*meet-.14*q),y-h*(.60-.13*q));
      p=received?pt(a.x+h*.08,a.y-10):pt(b.x-h*.08,b.y-10);
      tilt=.06-.31*q;
    }else{
      const singing=this.phase==='voice',end=this.phase==='answer';
      const held=this.choice===1,given=this.choice===2;
      const q=end?ease((this.age-.22)/1.46):0;
      const turn=end&&!held&&!given&&this.age>1.15;
      face=turn?-1:1;
      const away=Math.max(0,-u),out=Math.max(0,u);
      const phrase=singing&&!this.api.reducedMotion?.matches?this.level:0;
      const beat=singing&&!this.api.reducedMotion?.matches?Math.sin(this.voiceAt*.86)*phrase:0;
      const space=mx-x-h*.74;
      const close=out*(.64+q*.36);
      const leanBack=away*(.68+.32*q);
      step=space*.5*close-leanBack*32;
      farStep=space*.5*close-leanBack*20;
      x+=step;mx-=farStep;
      lean=4*out-4*away-3.5*phrase+1.6*beat;
      bow=-2.8*close-1.8*leanBack-(held?q*10:0);
      const reply=this.atBreath===null?0:ease((this.voiceAt-4.86)/1.18)*(1-ease((this.voiceAt-7.7)/1.9));
      bow-=reply*[1,8,4][this.atBreath??1];
      const dx=mix(.22,.29,out)-away*.102;
      a=pt(x+face*h*dx,y-h*(.57+.026*out+.102*away+.082*phrase+.035*beat));
      b=pt(mx-h*(.18+.11*close-.05*leanBack),y-h*(.49+.106*close-.032*leanBack));
      b.x+=reply*[22,-18,-41][this.atBreath??1];b.y-=reply*[0,38,21][this.atBreath??1];
      p=pt(a.x+face*h*.08,a.y-10);
      tilt=face*(-.09-.56*away+.16*out+.08*beat);
      if(given&&end){
        const transfer=ease((this.age-1.63)/.91);
        a.x-=h*.08*transfer;a.y+=h*.09*transfer;
        b.x+=h*.13*transfer;b.y-=h*.071*transfer;
        p=lerp(p,pt(b.x-h*.08,b.y-10),transfer);
        tilt-=transfer*.24;
      }
    }
    return {x,mx,y,h,a,b,p,face,lean,bow,step,farStep,tilt};
  }
  detail(){
    const pose=this.blocking();
    return {
      cameraFull:false,cameraActor:pt(615,465),cameraFocus:pt(985,465),
      cameraCompanion:pt(800,450),stageAction:this.phase,
      playerX:pose.x,mateX:pose.mx,focusX:pose.p.x,focusY:pose.p.y,
      performance:{hand:pose.a,letter:pose.p,goose:this.act===0?this.bird:null,
        stance:this.stance,voiceAt:this.voiceAt,heard:this.heard,reach:this.pull,
        breath:roles[this.atBreath]??null}
    };
  }
  paint(c){
    sceneLight(c,this);
    const {x,mx,y,h,a,b,p,face,lean,bow,step,farStep,tilt}=this.blocking();
    const t=this.timeArt;
    // Walk-cycle phase is distance based, so the feet also recede with a drag.
    const actor=(side,spot,hand,move,angle,height,dir)=>{
      oval(c,spot,y+1,55,6,'#36150946');
      this.renderActor(c,side,spot,y,height,{time:t,facing:dir,mirror:dir!==(side==='hero'?1:-1),
        front:hand,rear:pt(spot-dir*12,y-height*.5),
        lean:angle,stride:move*.034,walk:this.api.reducedMotion?.matches?0:Math.abs(Math.sin(move*.032))*.48});
    };
    actor('hero',x,a,step,lean,h,face);
    if(this.act)actor('partner',mx,b,farStep,bow,h*1.035,-1);
    else goose(c,this.bird,t,this.small ? .88:1);
    mail(c,p,tilt,this.small ? .90:1);
    if(this.done||this.transition)return;
    if(this.phase==='send-letter'){
      const goal=this.bird;
      if(this.pull<.68)cue(c,p,goal,t%1,t);
      caption(c,lang('平贵从军，一别十八年。','Eighteen years since Pinggui left for war.'),148,48,1-ease((this.age-3)/1.25));
      caption(c,lang('抬腕，托雁捎书','Lift the letter to the goose'),811,46);
      if(this.age>6)caption(c,touch.matches?lang('轻点雁影','Tap the goose'):lang('拖动家书  ·  ↑','Drag the letter  ·  ↑'),863,34,.95);
    }else if(this.phase==='flying'){
      caption(c,lang('只盼你平安。','May you come home safe.'),810,46,ease(this.age/.46));
    }else if(this.phase==='take-letter'){
      if(this.pull<.74)cue(c,a,p,t%1,t);
      caption(c,lang('这封信，可是你写的？','Did you write this letter?'),154,46,1-ease((this.age-3)/1.38));
      caption(c,this.pull>.6?lang('稳住，等他递来','Stay still. Let him reach you.'):lang('伸手接信','Reach for the letter'),812,46);
      if(this.pull<.6&&this.age>5)caption(c,touch.matches?lang('轻点家书','Tap the letter'):lang('向右拖腕  ·  →','Drag right  ·  →'),863,34);
    }else if(this.phase==='received'){
      caption(c,lang('平贵，是你？','Pinggui, is it you?'),810,46,ease(this.age/.4));
    }else if(this.phase==='answer'){
      const changed=this.atBreath===0&&this.choice===2?lang('那就，再信你一回。','Then I will trust you once more.'):
        this.atBreath===2&&this.choice===0?lang('慢着。你还欠我一句话。','Wait. You still owe me an answer.'):null;
      caption(c,changed||lang(...outcomes[this.choice]),800,47,ease(this.age/.6)*(1-ease((this.age-3.86)/.62)));
    }else this.perform(c);
  }
  perform(c){
    const at=this.voiceAt,t=this.timeArt;
    const line1=at<4.82?lang('王宝钏  ·  西皮','Wang Baochuan  ·  Xipi'):
      at<6?lang('歇气  ·  停腕','A breath  ·  Hold still'):
        this.phase==='reply'?lang('这封信，你怎么递？','What will you do with the letter?'):
        lang('唱罢，手势定心意','Your final gesture is your answer');
    caption(c,line1,138,43,.94);
    const gesture=this.drag?.moving||this.picked>=0;
    const r=this.slot, y=804, mov=this.pull;
    const labels=[lang('收','Keep'),lang('停','Wait'),lang('递','Give')];
    c.save();c.shadowColor='#301206';c.shadowBlur=7;
    line(c,800-r,y-45,800+r,y-45,'#532308ac',6);
    line(c,800-r,y-45,800+r,y-45,'#ffe19b',2.4);
    for(let i=0;i<3;i++){
      const x=800+(i-1)*r;
      oval(c,x,y-45,6,6,'#f7cc73',ink,2);
      caption(c,labels[i],y+6,46,1,x,r-22,gesture&&this.choice===i);
      if(!touch.matches)caption(c,['←',lang('空格','Space'),'→'][i],y+54,30,.85,x,r-25);
    }
    if(gesture){
      const x=800+r*mov;
      oval(c,x,y-45,14,14,signet,gold,2.6);glint(c,x,y-45,7,gold);
    }else{
      glint(c,800+r*.95*Math.sin(t*1.9),y-45,10,gold);
      if(touch.matches)caption(c,lang('横拖手腕，或轻点','Drag her wrist or tap'),865,32,.94);
    }
    c.restore();
  }
}
