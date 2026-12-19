import {ZhengDuet} from './zheng-duet.js';
import {Stage} from './theatre-base.js';
import {clamp,oval,line,path,light} from './theatre-ink.js';
import {drawTask,drawDialogue} from './story-paint.js';
import {L,isEn} from './lang.js';
import {drawInstrument,drawMusicStand,drawMoon,drawSheet,drawChoice,drawLabel,drawResonance,drawTrialStrings,drawDuet} from './zheng-art.js';

// Original in D pentatonic, 4/4. Each pair is the beat within a bar and a scale degree.
// Degrees six to ten continue the same five playing strings in the upper register.
const measures = [
  [[0,1],[1.5,2],[2,3]], [[0,4],[1,3],[2,2]], [[0,1],[2,3],[3,4]], [[0,2]],
  [[0,3],[1,4],[2.5,5],[3,6]], [[0,5],[1.5,4],[2,3]], [[0,2],[1,3],[2,4],[3,2]], [[0,1]],
  [[0,4],[1,5],[2,6],[3,7]], [[0,8],[1.5,7],[2,6]], [[0,5],[.75,6],[1.5,7],[2.5,9]], [[0,8],[2,6]],
  [[0,7],[1,8],[2,9],[3,10]], [[0,9],[1.5,7],[2,6],[3,5]], [[0,4],[1,6],[2,5],[3,3]], [[0,2],[2,4]],
  [[0,1],[1.5,2],[2,3]], [[0,4],[1,3],[2,2]], [[0,1],[1,3],[2.5,4],[3,6]], [[0,5],[2,4]],
  [[0,3],[1,4],[2,5],[3,6]], [[0,5],[1,4],[2,3],[3,2]], [[0,4],[1.5,3],[2,2]], [[0,1]],
];
const tempo=84, beat=60/tempo, leadIn=beat*4;
const natural=[62,64,66,69,71], phrases=['初听','隔墙相和','月落归弦'];
const notes=measures.flatMap((bar,m)=>bar.map(([offset,degree])=>{
  const lane=(degree-1)%5;
  return {time:leadIn+(m*4+offset)*beat,lane,pitch:natural[lane]+12*Math.floor((degree-1)/5)};
}));
const duration=leadIn+measures.length*4*beat+1.22;
const practiceDuration=10;
const practiceNotes=[[4,0],[5.5,1],[6,2],[8,3],[9,2],[10,1],[12,3],[13,4]]
  .map(([at,lane])=>({time:at*beat,lane,pitch:natural[lane]}));
const leftHand=[];
function back(at,pitch,gain,length){leftHand.push({time:at*beat,pitch,gain,length:length*beat});}
[[0,50],[1,57],[1.5,62],[2.5,64],[3.25,69]].forEach(([at,p],i)=>back(at,p,.34-.024*i,1.85));
const roots=[50,57,54,52,54,57,52,50,57,54,59,57,54,59,57,52,50,57,54,59,54,57,52,50];
measures.forEach((bar,m)=>{
  const start=4+m*4,root=roots[m],fifth=root===54?57:root+7, register=m>=8&&m<16;
  back(start,root,.39,2.8);
  if(m!==23)back(start+2,fifth,.24,1.65);
  if(register){back(start+.75,root+12,.13,1.3);back(start+3.25,fifth+12,.14,1.08);}
  else if(m%4===1||m%4===2)back(start+3.5,root+12,.13,.9);
  if(m===7||m===15)for(let i=0;i<4;i++)back(start+2.70+i*.16,natural[i],.13+i*.018,.85);
  if(m===23){back(start+.055,57,.28,2.95);back(start+.12,62,.23,3.4);}
});
const programs={
  duet:{notes:[],duration:0,plan:[]},
  play:{notes,duration,plan:leftHand},
  listen:{notes,duration,plan:leftHand.concat(notes.map(n=>({time:n.time,pitch:n.pitch,gain:.64,length:2.1})))},
  practice:{notes:practiceNotes,duration:practiceDuration,plan:leftHand.filter(n=>n.time+n.length<=practiceDuration)},
};
const tonic=['宫','商','角','徵','羽'];
const board={x:240,y:700,w:1120,h:180}, laneLeft=320, laneWidth=192;
const lanes=tonic.map((name,i)=>({x:laneLeft+(i+.5)*laneWidth,y:818,name}));
const seatX=636,partnerX=1105,floorY=697;
const openings={x:658,y:553},meeting={x:partnerX-75,y:577};
const compact=()=>typeof matchMedia==='function' && matchMedia('(max-width:900px),(max-height:505px)').matches;
function sheetLayout(small){
  const width=small?860:654, left=86, top=small?112:78, inset=small?45:34;
  const gap=small?20:14, available=width-2*inset;
  const buttons=(count,y)=>Array.from({length:count},(_,i)=>{
    const w=(available-gap*(count-1))/count;
    return {x:left+inset+i*(w+gap),y:top+y,w,h:small?104:59};
  });
  return {
    sheet:{x:left,y:top,w:width,h:small?288:220},
    ready:buttons(4,small?153:129),
    result:buttons(2,small?182:167),
    echo:small?{x:1207,y:739,w:277,h:102}:{x:1214,y:747,w:244,h:76},
    stop:small?{x:1225,y:151,w:285,h:104}:{x:1290,y:95,w:216,h:54},
    approachHint:small?{x:710,y:392,w:272,h:104}:{x:711,y:467,w:208,h:52},
    meetingHint:small?{x:770,y:412,w:261,h:104}:{x:812,y:457,w:185,h:52}
  };
}
const desktop=sheetLayout(false), landscape=sheetLayout(true);
const layout=()=>compact()?landscape:desktop;
const openingModes=['play','duet','listen','practice'];
const openingLabels=['开弦','对弦','听全曲','短练习'];
const words=[
  {who:'崔莺莺',text:'方才隔着花墙，最后那一声，怎么收得这样轻？'},
  {who:'张生',text:'怕惊动了听曲的人。姑娘若肯再听，这页谱便留给你。'},
  {who:'崔莺莺',text:'谱我收下了。明夜月上西墙，还在这里。'},
];
const timing=[{perfect:.095,good:.165,limit:.26},{perfect:.084,good:.15,limit:.23},{perfect:.075,good:.145,limit:.205}];
const sectionAt=time=>clamp(Math.floor((time-leadIn)/(32*beat)),0,2);
const difficultyAt=time=>time<leadIn+12*4*beat?0:time<leadIn+18*4*beat?1:2;
const horizonAt=time=>[2.8,2.4,2.05][difficultyAt(time)];
const touch=()=>matchMedia('(pointer: coarse)').matches;
const upright=()=>matchMedia('(pointer: coarse) and (orientation: portrait)').matches;
const rhythmInstructions=()=>isEn()?'Tap or sweep at the bridge.':'花落弦上，点或扫';
const trialLayout=()=>{
  const phone=upright();
  const w=phone?410:compact()?820:690;
  return {x:(phone?655:800)-w/2,y:phone?716:722,w,h:phone?91:compact()?107:92};
};
const trialLane=(x,rect)=>clamp(Math.floor((x-rect.x)*5/rect.w),0,4);
const duetBoard={x:275,y:710,w:898,h:163};
const laneAt=x=>clamp(Math.floor((x-laneLeft)/laneWidth),0,4);
const keyLane=new Map(['KeyA','KeyS','KeyD','KeyJ','KeyK'].map((key,i)=>[key,i]));
function rectHit(x,y,left,top,w,h){return x>=left&&x<=left+w&&y>=top&&y<=top+h;}
const inside=(x,y,r)=>rectHit(x,y,r.x,r.y,r.w,r.h);
function feedbackText(notice){
  if(!notice)return '';
  if(isEn() && notice.expectedLane!==undefined)return L('错弦，试试'+(notice.expectedLane+1)+'弦');
  return L(notice.label);
}
export class Chamber extends Stage{
  start(){
    this.reset();this.phase='approach';this.playerX=262;this.face=1;this.replyIndex=0;this.history=false;
    this.replyCount=0;this.replyShown=0;this.goal=null;
    const cp=this.api.resumeCheckpoint;
    if(cp?.edition==='courtyard'&&cp.act===2){
      this.playerX=seatX;this.at=duration;
      if(Array.isArray(cp.replies)&&cp.replies.length===3&&cp.replies.every(n=>n==='together'||n==='leave')){
        this.duet=new ZhengDuet(natural,beat);this.duet.round=2;
        this.duet.replies=cp.replies.slice();this.duet.step=cp.replies.at(-1);
        this.words=this.duet.repliesText;
      }
      this.visitWindow();
    }
  }
  visitWindow(){
    this.phase='courtyard';this.face=1;this.goal=null;this.act=2;this.passed=true;
    this.api.act?.(this.act);
    this.api.saveCheckpoint?.({key:this.id,edition:'courtyard',act:2,version:1,replies:this.duet?.replies});
  }
  reset(kind='play'){
    this.api.music?.stopZheng();this.playerX=seatX;this.lift=710-floorY;this.take=null;this.phase='ready';this.at=0;this.act=0;
    this.kind=kind;this.program=programs[kind];this.words=words;this.duet=null;
    this.goal=null;this.walkSpeed=0;this.face=1;this.slowCamera=0;
    this.menuChoice=0;this.hovered=null;this.api.act?.(0);
    this.cursor=0;this.scored=this.program.notes.map(()=>null);this.combo=0;this.best=0;
    this.perfect=0;this.good=0;this.close=0;this.missed=0;this.extra=0;this.flash=null;
    this.pulses=[-100,-100,-100,-100,-100];this.done=false;this.passed=false;
    this.cancelAction();this.finger??=2;this.fingerTarget=2;
    this.trialTake=null;this.trialCount=0;this.lights=[-100,-100,-100,-100,-100];
    this.flock=-100;
  }
  // Free plucks have their own sample handle, without a transport or score.
  // Starting any arrangement invalidates the pending preview and all its tails.
  get tuning(){return this.phase==='ready'||this.phase==='approach'&&this.near;}
  resonate(lane,lag=0){
    this.fingerTarget=lane;
    this.lights[lane]=this.time-lag;
    if(this.time-this.flock>3.5&&this.lights.every(t=>this.time-t<2.4))this.flock=this.time;
  }
  tryString(lane){
    if(!this.tuning||lane<0||lane>4)return;
    if(this.phase==='approach'){this.face=1;this.go(seatX);}
    this.resonate(lane);
    this.trialCount++;
    if(!this.api.music)return;
    const pending=this.trialTake??=this.api.music.startZheng([]);
    pending.then(take=>{
      if(this.trialTake===pending&&this.tuning)take?.strike(natural[lane],.55);
    }).catch(()=>{if(this.trialTake===pending)this.trialTake=null;});
  }
  get demo(){return this.kind==='listen';}
  get playing(){return this.phase==='play'||this.phase==='practice'||this.phase==='listen';}
  get striking(){return this.phase==='play'||this.phase==='practice';}
  get notice(){return this.flash&&this.at-this.flash.at<.83?this.flash:null;}
  async perform(kind='play'){
    if(this.phase==='loading')return;
    this.reset(kind);this.phase='loading';
    const serial=this.serial=(this.serial||0)+1;
    try{
      const take=await this.api.music.startZheng(this.program.plan);
      if(!take||serial!==this.serial)return;
      this.take=take;this.phase=kind;this.api.act?.(0);
      if(kind==='duet')this.duet=new ZhengDuet(natural,beat);
    }catch{
      if(serial===this.serial){
        this.menuChoice=openingModes.indexOf(kind);
        this.phase='audioError';
      }
    }
  }
  accuracy(){
    const played=this.perfect+this.good+this.close+this.missed+this.extra;
    return played?(this.perfect+.78*this.good+.45*this.close)/played:0;
  }
  judge(i,dt){
    const n=this.program.notes[i],a=Math.abs(dt),win=timing[difficultyAt(n.time)],grade=a<=win.perfect?'perfect':a<=win.good?'good':'close';
    this[grade]++;this.combo++;this.best=Math.max(this.best,this.combo);
    this.scored[i]=grade;this.flash={at:this.at,label:grade==='perfect'?'合弦':dt<0?'稍早':'稍迟',ms:Math.round(dt*1000),lane:n.lane};
  }
  expire(){
    const {notes}=this.program;
    while(this.cursor<notes.length){
      if(this.scored[this.cursor]){this.cursor++;continue;}
      const n=notes[this.cursor];
      if(this.at<=n.time+timing[difficultyAt(n.time)].limit)break;
      this.scored[this.cursor++]='miss';this.missed++;this.combo=0;
      this.flash={at:this.at,label:'漏弦',lane:n.lane};
    }
  }
  strike(lane){
    if(!this.striking||lane<0||lane>4)return;
    this.resonate(lane);
    const {notes}=this.program;
    this.at=this.take.position();this.expire();
    let candidate=-1,distance=Infinity;
    for(let i=this.cursor;i<notes.length&&notes[i].time<=this.at+timing[0].limit;i++){
      const delta=Math.abs(notes[i].time-this.at);
      if(!this.scored[i]&&notes[i].lane===lane&&delta<=timing[difficultyAt(notes[i].time)].limit&&delta<distance){candidate=i;distance=delta;}
    }
    const pitch=candidate<0?natural[lane]:notes[candidate].pitch;
    this.take.strike(pitch,candidate<0?.39:.68);this.pulses[lane]=this.at;
    if(candidate>=0){this.judge(candidate,this.at-notes[candidate].time);this.expire();}
    else{
      this.extra++;this.combo=0;
      this.flash=this.phase==='practice'?this.practiceFeedback(lane):{at:this.at,label:'空弦',lane};
    }
  }
  practiceFeedback(lane){
    const {notes}=this.program;
    const previous=this.scored[this.cursor-1]==='miss'?notes[this.cursor-1]:null;
    let target=notes[this.cursor];
    if(previous&&this.at-previous.time<=.55&&(!target||target.lane!==lane&&
      (previous.lane===lane||this.at-previous.time<target.time-this.at)))target=previous;
    if(!target)return {at:this.at,label:'空弦',lane};
    const dt=this.at-target.time;
    if(lane!==target.lane){
      if(Math.abs(dt)>.55)return {at:this.at,label:'空弦',lane};
      return {at:this.at,label:'错弦，试试'+tonic[target.lane]+'弦',lane,expectedLane:target.lane};
    }
    return {at:this.at,label:dt<0?'稍早':'稍迟',ms:Math.round(dt*1000),lane};
  }
  conclude(){
    this.sweepLane=null;
    if(this.phase==='listen'){this.reset();return;}
    this.expire();
    if(this.phase==='practice'){this.phase='practiceResult';this.menuChoice=0;return;}
    this.phase='result';this.passed=this.accuracy()>=.65;this.menuChoice=this.passed?1:0;
  }
  // The lantern marks Yingying's outstretched hand. Stop a little before
  // it on touch, so the closer portrait camera still shows both profiles.
  get standX(){return this.phase==='approach'?seatX:touch()?partnerX-210:meeting.x;}
  get near(){return Math.abs(this.playerX-this.standX)<90;}
  get objective(){return this.phase==='approach'||this.phase==='courtyard'?this.task:undefined;}
  get task(){
    if(touch()){
      if(this.tapPending||this.time<3)return '';
      if(this.phase==='courtyard')return this.near?'':isEn()?'Meet Yingying':'赴约';
      if(!this.near)return isEn()?'Tap the zheng':'点琴';
      return this.trialCount?'':isEn()?'Sweep':'滑弦';
    }
    if(this.phase==='courtyard')return this.near?'':isEn()?'Meet Yingying':'窗前赴约';
    if(!this.near)return isEn()?'Approach the zheng':'走近筝案';
    if(this.trialCount)return '';
    return isEn()?'1–5 · Sweep':'1–5 · 滑弦';
  }
  interact(){
    if(!this.near)return;
    this.tapPending=false;
    this.goal=null;this.walkSpeed=0;this.face=1;
    if(this.phase==='approach'){this.reset();return;}
    this.phase='reply';this.replyIndex=0;this.replyCount=1;this.replyShown=0;this.history=false;
  }
  turnPage(showFull=false){
    const size=Array.from(this.words[this.replyIndex].text).length;
    if(!showFull&&!isEn()&&this.replyShown<size){this.replyShown=size;return;}
    if(this.history){this.replyIndex=this.replyCount-1;this.replyShown=this.words[this.replyIndex].text.length;this.history=false;return;}
    if(this.replyIndex<this.words.length-1){this.replyIndex++;this.replyCount++;this.replyShown=0;return;}
    this.done=true;this.api.finish?.();
  }
  previousPage(){
    if(this.replyIndex>0){this.replyIndex--;this.replyShown=this.words[this.replyIndex].text.length;this.history=true;}
  }
  get opening(){return this.phase==='ready'||this.phase==='audioError';}
  confirm(){
    if(this.opening)void this.perform(openingModes[this.menuChoice]);
    else if(this.phase==='practiceResult'){
      if(this.menuChoice===0)void this.perform('practice');
      else this.reset();
    }
    else if(this.phase==='result'){
      if(this.passed&&this.menuChoice===1)this.visitWindow();
      else void this.perform();
    }
  }
  edge(code){
    if(this.done)return;
    this.cancelTap();
    const digit=/^(?:Digit|Numpad)([1-5])$/.exec(code);
    const confirm=['KeyJ','Space','Enter','NumpadEnter'].includes(code);
    if(this.phase==='approach'&&this.near&&digit){this.tryString(Number(digit[1])-1);return;}
    if(this.phase==='approach'||this.phase==='courtyard'){if(confirm)this.interact();return;}
    if(this.phase==='reply'){
      if(confirm||code==='ArrowRight')this.turnPage(this.api.isPortraitUI?.());
      if(code==='ArrowLeft'||code==='KeyA')this.previousPage();
      return;
    }
    if((this.opening||this.phase==='result'||this.phase==='practiceResult')&&['ArrowLeft','ArrowRight'].includes(code)){
      const last=this.opening?openingModes.length-1:(this.passed||this.phase==='practiceResult'?1:0);
      this.menuChoice=clamp(this.menuChoice+(code==='ArrowRight'?1:-1),0,last);
      return;
    }
    if(this.phase==='duet'){
      if(digit)this.duet.answer(this,Number(digit[1])-1);
      else if(keyLane.has(code))this.duet.answer(this,keyLane.get(code));
      else if(confirm&&this.duet.answering)this.duet.actionTaken(this);
      else if(code==='KeyL')this.reset();
      return;
    }
    if(this.striking){
      if(digit)this.strike(Number(digit[1])-1);else if(keyLane.has(code))this.strike(keyLane.get(code));
      else if(this.phase==='practice'&&confirm)this.reset();
    }else if(this.phase==='listen'){
      if(confirm)this.reset();
    }else if(code==='KeyK'){
      if(this.opening)void this.perform('listen');
      else if(this.phase==='result')void this.perform();
    }else if(confirm)this.confirm();
    else if(this.opening&&digit)void this.perform();
  }
  press(x,y){
    if(this.done)return;
    this.cancelTap();
    const choices=layout();
    if(this.tuning){
      const rail=trialLayout();
      if(inside(x,y,rail)){
        this.trialRail=rail;this.sweepLane=trialLane(x,rail);this.tryString(this.sweepLane);return;
      }
      if(this.phase==='ready'&&rectHit(x,y,604,515,335,92)){
        this.trialRail={x:604,y:515,w:335,h:92};
        this.sweepLane=trialLane(x,this.trialRail);this.tryString(this.sweepLane);return;
      }
    }
    if(this.phase==='approach'||this.phase==='courtyard'){
      const onProp=this.onProp(x,y);
      if(this.near&&(onProp||inside(x,y,this.nearHint)))this.interact();
      else if(onProp){
        this.tapPending=touch();
        this.go(this.standX);
      }else if(y>floorY-103)this.go(clamp(x,195,1392));
      return;
    }
    if(this.api.isPortraitUI?.())return;
    if(this.phase==='reply'){
      const control=this.replyLayout?.buttons?.find(r=>inside(x,y,r));
      if(control?.id==='previous')this.previousPage();
      else if((control&&control.id!=='leave')||(this.replyLayout?.bounds&&inside(x,y,this.replyLayout.bounds)))this.turnPage(touch());
    }else if(this.phase==='duet'){
      if(inside(x,y,choices.stop))this.reset();
      else if(this.duet.answering&&inside(x,y,choices.echo))this.duet.actionTaken(this);
      else if(inside(x,y,duetBoard)){
        this.sweepLane=trialLane(x,duetBoard);this.duet.answer(this,this.sweepLane);
      }
    }else if(this.striking){
      if(this.phase==='practice'&&inside(x,y,choices.stop)){this.reset();return;}
      if(inside(x,y,board)){
        this.sweepLane=laneAt(x);
        this.strike(this.sweepLane);
      }
    }else if(this.phase==='listen'){if(inside(x,y,choices.stop))this.reset();}
    else if(this.phase==='result'||this.phase==='practiceResult'){
      const i=choices.result.findIndex(r=>inside(x,y,r));
      if(i===0||i===1&&(this.passed||this.phase==='practiceResult')){this.menuChoice=i;this.confirm();}
    }else if(this.opening){
      const i=choices.ready.findIndex(r=>inside(x,y,r));
      if(i>=0)void this.perform(openingModes[i]);
    }
  }
  get nearHint(){
    if(upright()&&this.phase==='approach')return {x:684,y:421,w:169,h:81};
    return this.phase==='approach'?layout().approachHint:layout().meetingHint;
  }
  onProp(x,y){
    return this.phase==='approach'?rectHit(x,y,572,510,360,188):rectHit(x,y,partnerX-134,354,238,357);
  }
  hover(x,y){
    const choices=layout();
    this.hovered=null;
    if(this.opening)this.hovered=choices.ready.find(r=>inside(x,y,r));
    if(this.phase==='practiceResult'||this.phase==='result'){
      const limit=this.passed||this.phase==='practiceResult'?2:1;
      this.hovered=choices.result.slice(0,limit).find(r=>inside(x,y,r));
    }
    if(this.phase==='duet'){
      if(inside(x,y,choices.echo)&&this.duet.answering)this.hovered=choices.echo;
      if(inside(x,y,duetBoard))return true;
    }
    if(this.phase==='practice'||this.demo||this.phase==='duet'){
      if(inside(x,y,choices.stop))this.hovered=choices.stop;
    }
    if(this.striking&&inside(x,y,board))return true;
    if(this.tuning&&(inside(x,y,trialLayout())||rectHit(x,y,604,515,335,92)))return true;
    if(this.phase==='reply')return this.replyLayout?.bounds&&inside(x,y,this.replyLayout.bounds);
    if(this.phase==='approach'||this.phase==='courtyard')return this.onProp(x,y)||this.near&&inside(x,y,this.nearHint);
    return Boolean(this.hovered);
  }
  move(x,y){
    if(this.sweepLane===null)return;
    const trial=this.trialRail,playingDuet=this.phase==='duet',rail=playingDuet?duetBoard:board;
    if(trial?(!this.tuning||!inside(x,y,trial)):((!this.striking&&!playingDuet)||!inside(x,y,rail)))return;
    const narrow=trial||(playingDuet?duetBoard:null);
    const lane=narrow?trialLane(x,narrow):laneAt(x);
    const left=narrow?narrow.x:laneLeft, width=narrow?narrow.w/5:laneWidth;
    const direction=Math.sign(lane-this.sweepLane);
    // A coalesced touch event may cross several strings. Require a small
    // movement past each boundary so a resting finger can't retrigger it.
    while(this.sweepLane!==lane){
      const edge=left+(this.sweepLane+(direction>0?1:0))*width;
      if((x-edge)*direction<Math.min(8,width*.075))break;
      this.sweepLane+=direction;
      if(trial)this.tryString(this.sweepLane);
      else if(this.phase==='duet')this.duet.answer(this,this.sweepLane);
      else this.strike(this.sweepLane);
    }
  }
  release(x,y){this.move(x,y);this.sweepLane=this.trialRail=null;}
  cancelTap(){
    if(this.tapPending)this.goal=null;
    this.tapPending=false;
  }
  cancelAction(){this.sweepLane=this.trialRail=null;this.cancelTap();}
  update(dt,held){
    if(!Number.isFinite(dt)||dt<0||this.done)return;this.time+=dt;
    if(this.tuning)this.finger+=(this.fingerTarget-this.finger)*(1-Math.exp(-dt*38));
    if(this.phase==='approach'||this.phase==='courtyard'){
      this.walk(Math.min(dt,.1),held||this.direct,240);this.slowCamera=0;
      this.playerX=clamp(this.playerX,188,1400);
      if(this.playerX===188||this.playerX===1400){this.walkSpeed=0;this.goal=null;}
      if(this.tapPending&&this.goal===null&&this.near)this.interact();
      return;
    }
    if(this.phase==='reply'){
      const length=this.words[this.replyIndex].text.length;
      this.replyShown=isEn()||touch()?length:Math.min(length,this.replyShown+dt*16);
      return;
    }
    if(this.phase==='duet'){
      this.at=this.take.position();
      this.duet.tick(this,this.at);
      this.finger+=(this.fingerTarget-this.finger)*(1-Math.exp(-dt*38));
      return;
    }
    if(!this.playing)return;
    this.at=this.take.position();
    const section=sectionAt(this.at);
    if(section!==this.act){this.act=section;this.api.act?.(section);}
    if(this.phase==='listen'){
      const {notes}=this.program;
      while(this.cursor<notes.length&&notes[this.cursor].time<=this.at){
        const n=notes[this.cursor++];this.pulses[n.lane]=n.time;this.resonate(n.lane,this.at-n.time);
      }
      // Anticipate each scheduled note so the hand arrives on its attack.
      const next=notes[this.cursor];
      if(next&&next.time-this.at<.13)this.fingerTarget=next.lane;
    }else this.expire();
    this.finger+=(this.fingerTarget-this.finger)*(1-Math.exp(-dt*38));
    if(this.at>=this.program.duration)this.conclude();
  }
  *visibleNotes(horizon){
    const {notes}=this.program;
    for(let i=Math.max(0,this.cursor-1);i<notes.length;i++){
      const n=notes[i],delta=n.time-this.at;
      if(delta>horizon)break;
      if(delta>=-.23&&!this.scored[i]&&!(this.demo&&delta<0))yield {n,delta,i};
    }
  }
  board(c){
    const small=compact(), horizon=horizonAt(this.at);
    const {notes,duration}=this.program;
    const visible=Array.from(this.visibleNotes(horizon),({n,delta,i})=>({
      lane:n.lane, fraction:delta/horizon, first:i===this.cursor, high:n.pitch>=74
    }));
    const phrase=phrases[sectionAt(this.at)];
    const notice=this.notice;
    const ms=notice?.ms===undefined||small||this.phase!=='practice'?'':(' '+(notice.ms>=0?'+':'')+notice.ms+' ms');
    const accuracy=Math.round(this.accuracy()*100)+'%';
    drawMusicStand(c,board,lanes,{
      time:this.at, pulses:this.pulses, next:difficultyAt(this.at)===0?notes[this.cursor]?.lane:-1,
      notes:visible, progress:this.at/duration, small,
      title:this.phase==='practice'?L('十秒练习'):L(phrase),
      notice:this.demo?'':feedbackText(notice)+ms,
      missedLane:notice && notice.ms===undefined ? notice.lane : -1,
      score:this.demo?L('试听'):'× '+this.combo+'   '+accuracy,
      remaining:L(Math.max(0,Math.ceil(duration-this.at))+' 秒')
    });
  }
  scenery(c,playing){
    const after=['result','courtyard','reply'].includes(this.phase);
    const count=playing?this.act+1:after?3:0;
    const clock=this.time;
    if(this.act===0)drawMoon(c,playing ? .93 : .82);
    for(let i=0;i<count*4;i++){
      const px=291+((i*193+clock*(13+i%3*4))%1000),py=115+((i*73+clock*(12+i%4*3))%490);
      c.save();c.translate(px+Math.sin(clock*.7+i)*17,py);c.rotate(i+clock*.6);
      oval(c,0,0,4.7,2,i%2?'#e8a09bd6':'#f0c6a8bd');c.restore();
    }
    const elapsed=clock-Math.max(...this.lights),energy=Math.exp(-elapsed*4);
    drawResonance(c,this.act,clock,this.lights,this.flock);
    const magnet=this.duet?this.duet.replies.length/3:clamp(this.at/(this.program.duration||1),0,1);
    const echo=this.phase==='duet'?this.duet:null;
    const ladyX=after?partnerX:1230-(playing?(echo?48:125)*magnet:0);
    const ladyY=floorY-7,presenting=after&&this.passed;
    const hand={x:ladyX-57-(presenting?16:energy*8),y:ladyY-132-(presenting?15:Math.sin(clock*1.15)*4+energy*9)};
    // Yingying's upper register rings from the opposite end of the painting.
    // Her bridge lights, wrist, and finger all follow the same audible clock.
    const answerAge=echo?clock-Math.max(...echo.lights):100, answerEnergy=Math.exp(-5*answerAge);
    if(echo){
      hand.x=ladyX-47-echo.accent*11;
      hand.y=563+echo.accent*3-15*answerEnergy;
    }
    const pivot=this.partner(c,ladyX,{height:278,y:ladyY,facing:-1,front:hand,lean:presenting?-4:echo?-3*answerEnergy:energy*-3});
    if(presenting){
      c.save();c.translate(pivot.x,pivot.y);c.rotate(-.2+Math.sin(clock*2)*.06);
      path(c,[[-1,0],[25,4],[23,28],[7,25],[-5,13]],'#bb5b54','#6c3b39',1.4);
      line(c,5,8,17,19,'#f2ce9a',1.8);c.restore();
    }
    if(echo){
      c.save();c.translate(ladyX+7,690);c.scale(-.704,.91);c.translate(-610,-690);
      drawInstrument(c,clock,echo.lights);
      c.restore();
    }
    drawInstrument(c,clock,this.lights);
    if(playing||this.opening||(this.tuning&&this.trialCount)||['loading','result','practiceResult'].includes(this.phase)){
      const handX=681+this.finger*13;
      const pluck=energy*Math.sin(Math.min(Math.PI,elapsed*23));
      const lift=7*Math.sin(Math.min(Math.PI,Math.abs(this.finger-this.fingerTarget)));
      // The plucking hand lifts and returns; the other hand presses the string.
      this.player(c,{height:295,front:{x:clamp(handX+4*pluck,this.playerX+17,this.playerX+112),y:556+this.finger*3.4-13*pluck-lift},
        rear:{x:654+this.finger*3,y:563+3*energy},lean:1.1*(this.finger-2)-1.7*pluck,facing:1,mirror:false});
    }else this.player(c,{height:295});
  }
  paint(c){
    const playing=this.playing||this.phase==='duet', portraitUI=this.api.isPortraitUI?.();
    const choices=layout(), small=compact();
    const button=(rect,label,selected=false)=>drawChoice(c,rect,label,selected,this.hovered===rect);
    this.scenery(c,playing);
    if(this.done)return;
    if(this.phase==='duet'){
      if(!portraitUI){
        drawDuet(c,this.duet,duetBoard,this.time,this.lights,small);
        button(choices.stop,'回到曲目');
        if(this.duet.answering)button(choices.echo,(touch()?'':'↵  ')+this.duet.action,this.duet.last);
      }
      return;
    }
    if(playing){
      if(portraitUI&&!this.demo)return;
      if(portraitUI){
        c.save();c.translate(800,873);c.scale(1.25,1.38);c.translate(-800,-873);
        this.board(c);c.restore();
      }else{
        this.board(c);
        if(this.demo||this.phase==='practice')button(choices.stop,this.demo?'结束试听':'结束练习');
      }
      return;
    }
    if(this.phase==='approach'||this.phase==='courtyard'){
      const first=this.phase==='approach',prop=first?openings:meeting;
      if(!this.api.hasObjectiveHUD){
        c.save();
        if(small)c.translate(0,78);
        drawTask(c,'xixiang',this.task);
        c.restore();
      }
      if(this.near&&!this.tapPending){
        if(first)drawTrialStrings(c,trialLayout(),this.time,this.lights,!touch());
        const verb=isEn()?(first?'Play':'Ask Yingying'):(first?'抚筝':'问曲');
        button(this.nearHint,touch()?verb:'J · '+verb);
      }
      light(c,prop.x,prop.y,this.near?13:21,this.time,'#f5ce76');
      return;
    }
    if(portraitUI){this.replyLayout=null;return;}
    if(this.phase==='reply'){
      const card=this.words[this.replyIndex];
      this.replyLayout=drawDialogue(c,'xixiang',{...card,vertical:true},{
        shown:Math.floor(this.replyShown),previous:this.replyIndex>0,history:this.history,detachable:false,
        faces:[{x:this.playerX,y:floorY-248},{x:partnerX,y:floorY-239}],speakerX:card.who==='张生'?this.playerX:partnerX,
      });
      return;
    }
    const {x,y,w}=choices.sheet;
    const left=choices.ready[0].x;
    const width=w-2*(left-x), ink='#293f38';
    if(this.phase==='result'||this.phase==='practiceResult'){
      const practice=this.phase==='practiceResult';
      const title=practice?'练习结束':this.passed?'一曲相和':'曲终待合';
      drawSheet(c,choices.sheet,title,small,true);
      const accuracy=Math.round(this.accuracy()*100)+'%';
      const summary=L('准确率')+' '+accuracy+'    '+L('最长连奏')+' '+this.best;
      drawLabel(c,summary,left,y+(small?112:96),small?34:25,ink,'left',width);
      const tally=L('正拍')+' '+this.perfect+'    '+L('近拍')+' '+(this.good+this.close)+'    '+
        L('漏音')+' '+this.missed+'    '+L('空弦')+' '+this.extra;
      drawLabel(c,tally,left,y+(small?150:132),small?28:21,ink,'left',width);
      button(choices.result[0],practice?'再练一次':'重奏',this.menuChoice===0);
      if(this.passed||practice)button(choices.result[1],practice?'回到曲目':'起身赴约',this.menuChoice===1);
      else {
        const r=choices.result[1];
        drawLabel(c,L('达到 65% 即可赴约'),r.x+r.w/2,r.y+r.h/2,small?29:20,'#873d2f','center',r.w);
      }
      return;
    }
    if(this.phase==='ready')drawTrialStrings(c,trialLayout(),this.time,this.lights,false);
    drawSheet(c,choices.sheet,'月过西厢',small,false);
    const instructions=this.phase==='audioError'?'筝声未载入，请重试。':
      isEn()?'Play solo, or trade three phrases':'独奏一曲，或与莺莺对弦三句';
    drawLabel(c,L(instructions),left,y+(small?112:95),small?32:23,ink,'left',width);
    if(this.phase==='loading')drawLabel(c,L('调弦中…'),left,y+165,small?33:23,ink);
    else choices.ready.forEach((r,i)=>button(r,openingLabels[i],this.menuChoice===i));
  }
  mobilePanel(){
    if(this.done||this.phase==='approach'||this.phase==='courtyard')return null;
    if(this.phase==='reply'){
      const card=this.words[this.replyIndex];
      const buttons=[];
      if(this.replyIndex>0)buttons.push({id:'previous',label:'上句'});
      if(this.history)buttons.push({id:'resume',label:'回到当前'});
      else buttons.push({id:'next',label:this.replyIndex===this.words.length-1?'收下曲谱':'下一句'});
      return {kind:'dialogue',speaker:card.who,text:card.text,buttons};
    }
    if(this.phase==='duet')return this.duet.panel();
    if(this.playing){
      const practice=this.phase==='practice',horizon=horizonAt(this.at);
      const timeText='剩余 '+Math.max(0,Math.ceil(this.program.duration-this.at))+' 秒';
      if(this.demo)return {kind:'menu',title:'试听全曲',text:timeText,buttons:[{id:'stop',label:'结束试听'}]};
      const next=this.program.notes[this.cursor],notice=this.notice;
      const buttons=tonic.map((name,i)=>({id:'lane-'+(i+1),label:name,lane:i+1,
        active:difficultyAt(this.at)===0&&next?.lane===i}));
      if(practice)buttons.push({id:'stop',label:'结束练习'});
      const notes=Array.from(this.visibleNotes(horizon),({n,delta,i})=>({id:i,lane:n.lane+1,progress:clamp(1-delta/horizon,0,1)}));
      return {kind:'rhythm',title:practice?'十秒练习':'月过西厢',
        text:'合拍 '+Math.round(this.accuracy()*100)+'% · '+timeText,
        hint:feedbackText(notice),
        notes,buttons};
    }
    const {phase}=this;
    if(phase==='result'||phase==='practiceResult'){
      const practice=phase==='practiceResult';
      const buttons=[practice?{id:'practice',label:'再练一次'}:{id:'play',label:'重奏'}];
      if(practice)buttons.push({id:'back',label:'回到曲目'});
      else if(this.passed)buttons.push({id:'continue',label:'起身赴约'});
      return {kind:'menu',title:practice?'练习结束':this.passed?'一曲相和':'曲终待合',
        text:'准确率 '+Math.round(this.accuracy()*100)+'% · 最长连奏 '+this.best,
        hint:practice||this.passed?'':'达到 65% 即可赴约',buttons};
    }
    if(phase==='ready')return {kind:'rhythm',title:'月过西厢',
      text:isEn()?'Sweep to try the strings':'滑弦试音',
      buttons:tonic.map((name,i)=>({id:'lane-'+(i+1),label:name,lane:i+1,active:this.time-this.lights[i]<.35}))
        .concat(openingModes.map((id,i)=>({id,label:openingLabels[i]})))};
    return {kind:'menu',title:'月过西厢',
      text:phase==='audioError'?'筝声未载入，请重试。':phase==='loading'?'调弦中…':
        rhythmInstructions(),
      buttons:this.opening?openingModes.map((id,i)=>({id,label:openingLabels[i]})):[]};
  }
  mobileAction(id){
    if(this.done)return;
    if(this.phase==='ready'&&/^lane-[1-5]$/.test(id)){this.tryString(Number(id.slice(-1))-1);return;}
    if(this.opening&&openingModes.includes(id)){void this.perform(id);return;}
    if(this.phase==='reply'){
      if(id==='previous')this.previousPage();
      else if(id==='next'||id==='resume')this.turnPage(true);
    }else if(this.phase==='duet'){
      if(/^lane-[1-5]$/.test(id))this.duet.answer(this,Number(id.slice(-1))-1);
      else if(id==='back')this.reset();
      else if(this.duet.answering&&id===(this.duet.last?'leave-note':'again'))this.duet.actionTaken(this);
    }else if(this.playing){
      if(id==='stop'&&(this.demo||this.phase==='practice'))this.reset();
      else if(/^lane-[1-5]$/.test(id))this.strike(Number(id.slice(-1))-1);
    }else if(this.phase==='practiceResult'){
      if(id==='practice')void this.perform('practice');
      else if(id==='back')this.reset();
    }else if(this.phase==='result'){
      if(id==='play')void this.perform();
      else if(id==='continue'&&this.passed){this.menuChoice=1;this.confirm();}
    }
  }
  getState(){
    const {notes,duration}=this.program;
    const next=notes[this.cursor],target=this.phase==='approach'?openings:meeting;
    const walking=!this.done&&(this.phase==='approach'||this.phase==='courtyard');
    const closeView=touch()&&['duet','ready','loading'].includes(this.phase);
    return {key:this.id,phase:this.phase,act:this.act,done:this.done,step:this.cursor,playerX:this.playerX,camera:0,
      cameraFull:!walking&&!closeView&&!(touch()&&this.phase==='reply'),touchControls:walking?'story':undefined,
      task:walking?this.task:undefined,
      cameraActor:{x:this.playerX,y:floorY-148},cameraFocus:closeView?{x:1230,y:540}:{...target},
      duet:this.duet?.detail(),trialCount:this.trialCount,trialRail:this.tuning?trialLayout():null,swallows:this.time-this.flock<3.5,
      scoreTime:this.at,duration,audioClock:this.take?'AudioContext':null,total:notes.length,nextNote:next?{lane:next.lane,time:next.time}:null,
      lanes:this.phase==='duet'?tonic.map((_,i)=>({x:duetBoard.x+duetBoard.w*(i+.5)/5,y:duetBoard.y+duetBoard.h/2})):lanes.map(({x,y})=>({x,y})),
      board:{...(this.phase==='duet'?duetBoard:board)},boardVisible:this.playing||this.phase==='duet',
      buttons:layout(),nearTarget:this.near,nearHint:{...this.nearHint},focusX:target.x,focusY:target.y,
      replyIndex:this.replyIndex,replyShown:Math.floor(this.replyShown),replyLength:this.words[this.replyIndex]?.text.length||0,history:this.history,
      replyButtons:this.replyLayout?.buttons?.map(b=>({...b}))||[],difficulty:difficultyAt(this.at),window:timing[difficultyAt(this.at)].limit,
      perfect:this.perfect,good:this.good,near:this.close,misses:this.missed,extras:this.extra,combo:this.combo,maxCombo:this.best,
      accuracy:this.accuracy(),passed:['result','courtyard','reply'].includes(this.phase)&&this.passed,demo:this.demo,
      practice:this.kind==='practice',feedback:this.notice?.label||''};
  }
}
