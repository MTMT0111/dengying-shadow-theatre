import {Stage} from './theatre-base.js';
import {clamp,oval,line,path,curve,glint,light} from './theatre-ink.js';
import {drawTask,drawDialogue} from './story-paint.js';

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
  play:{notes,duration,plan:leftHand},
  listen:{notes,duration,plan:leftHand.concat(notes.map(n=>({time:n.time,pitch:n.pitch,gain:.64,length:2.1})))},
  practice:{notes:practiceNotes,duration:practiceDuration,plan:leftHand.filter(n=>n.time+n.length<=practiceDuration)},
};
const silk=['#f4cc77','#8bd4b5','#e8a484','#a6c7ed','#ecadc4'];
const tonic=['宫','商','角','徵','羽'];
const board={x:246,y:712,w:1108,h:161}, laneLeft=320, laneWidth=192;
const hitXs=tonic.map((_,i)=>laneLeft+(i+.5)*laneWidth), row=i=>814+i*2.3;
const seatX=636,partnerX=1105,floorY=697;
const openings={x:658,y:553},meeting={x:partnerX-75,y:577};
const approachHint={x:openings.x-84,y:480,w:168,h:41};
const meetingHint={x:meeting.x-84,y:meeting.y+52,w:168,h:41};
const choices={ready:[{x:125,y:174,w:143,h:45},{x:280,y:174,w:143,h:45},{x:435,y:174,w:143,h:45}],
  result:[{x:125,y:214,w:143,h:45},{x:280,y:214,w:164,h:45}],stop:{x:1280,y:85,w:195,h:43}};
const openingModes=['play','listen','practice'];
const openingLabels=['开弦','听全曲','短练习'];
const words=[
  {who:'崔莺莺',text:'方才隔着花墙，最后那一声，怎么收得这样轻？'},
  {who:'张生',text:'怕惊动了听曲的人。姑娘若肯再听，这页谱便留给你。'},
  {who:'崔莺莺',text:'谱我收下了。明夜月上西墙，还在这里。'},
];
const timing=[{perfect:.095,good:.165,limit:.26},{perfect:.084,good:.15,limit:.23},{perfect:.075,good:.145,limit:.205}];
const sectionAt=time=>clamp(Math.floor((time-leadIn)/(32*beat)),0,2);
const difficultyAt=time=>time<leadIn+12*4*beat?0:time<leadIn+18*4*beat?1:2;
const horizonAt=time=>[2.8,2.4,2.05][difficultyAt(time)];
const rhythmInstructions='音符抵达雁柱时，按 1–5 或点弦。';
const parchment='#f2dfb4', dark='#38271f', burgundy='#833b33';
const keyLane=new Map(['KeyA','KeyS','KeyD','KeyJ','KeyK'].map((key,i)=>[key,i]));
function text(c,value,x,y,size,color=parchment,align='left'){
  c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';
  c.font=size+"px 'Theatre Kai',KaiTi,STKaiti,serif";c.fillText(value,x,y);
}
function button(c,b,caption,accent){
  c.fillStyle=accent?burgundy:'#65513d';c.fillRect(b.x,b.y,b.w,b.h);
  c.strokeStyle=accent?'#d9b066':'#968366';c.lineWidth=1.5;c.strokeRect(b.x+3,b.y+3,b.w-6,b.h-6);
  text(c,caption,b.x+b.w/2,b.y+b.h/2,24,'#fff2cc','center');
}
function rectHit(x,y,left,top,w,h){return x>=left&&x<=left+w&&y>=top&&y<=top+h;}
const inside=(x,y,r)=>rectHit(x,y,r.x,r.y,r.w,r.h);
function paper(c,x,y,w,h){
  c.save();c.shadowColor='#1c110f77';c.shadowBlur=15;c.shadowOffsetY=5;
  const grad=c.createLinearGradient(x,y,x+w,y+h);grad.addColorStop(0,'#f2e7c7');grad.addColorStop(.58,'#edddb5');grad.addColorStop(1,'#dac295');
  c.fillStyle=grad;c.fillRect(x,y,w,h);c.restore();
  c.strokeStyle='#8e7850';c.lineWidth=1.8;c.strokeRect(x+5,y+5,w-10,h-10);
}
function courtyardZheng(c,t){
  for(const x of [582,821]){
    line(c,x,455,x-12,574,'#412c24',8);line(c,x+13,458,x+25,568,'#63422e',5);
  }
  path(c,[[550,449],[589,430],[843,430],[886,439],[876,454],[838,461],[566,463]],'#9b6540','#473025',2.4);
  path(c,[[552,448],[582,437],[845,434],[878,439],[842,450],[566,455]],'#c28f5a','#695036',1.3);
  for(let i=0;i<9;i++){
    const x=636+5*i,y=437+i*1.75;
    path(c,[[x-3,y+1],[x,y-4],[x+3,y+1]],'#674532',null);
    line(c,573,y+1.5,856,y-3.1,'#e9cea0',.8);
  }
  if(t>0)glint(c,641,441,5*t,'#fff1b3');
}
export class Chamber extends Stage{
  start(){
    this.reset();this.phase='approach';this.playerX=262;this.face=1;this.replyIndex=0;this.history=false;
    this.replyCount=0;this.replyShown=0;this.goal=null;
  }
  reset(kind='play'){
    this.api.music?.stopZheng();this.playerX=seatX;this.lift=710-floorY;this.take=null;this.phase='ready';this.at=0;this.act=0;
    this.kind=kind;this.program=programs[kind];
    this.goal=null;this.walkSpeed=0;this.face=1;this.slowCamera=0;
    this.menuChoice=0;this.api.act?.(0);
    this.cursor=0;this.scored=this.program.notes.map(()=>null);this.combo=0;this.best=0;
    this.perfect=0;this.good=0;this.close=0;this.missed=0;this.extra=0;this.flash=null;
    this.pulses=[-100,-100,-100,-100,-100];this.done=false;this.passed=false;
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
      const label=Math.abs(dt)<=.55?'错弦，试试'+tonic[target.lane]+'弦':'空弦';
      return {at:this.at,label,lane};
    }
    return {at:this.at,label:dt<0?'稍早':'稍迟',ms:Math.round(dt*1000),lane};
  }
  conclude(){
    if(this.phase==='listen'){this.reset();return;}
    this.expire();
    if(this.phase==='practice'){this.phase='practiceResult';this.menuChoice=0;return;}
    this.phase='result';this.passed=this.accuracy()>=.65;this.menuChoice=this.passed?1:0;
  }
  get near(){return Math.abs(this.playerX-(this.phase==='approach'?seatX:meeting.x))<90;}
  get task(){return this.phase==='approach'?'走到花墙前的筝案':'到窗前听莺莺回话';}
  interact(){
    if(!this.near)return;
    this.goal=null;this.walkSpeed=0;this.face=1;
    if(this.phase==='approach'){this.reset();return;}
    this.phase='reply';this.replyIndex=0;this.replyCount=1;this.replyShown=0;this.history=false;
  }
  turnPage(showFull=false){
    const size=Array.from(words[this.replyIndex].text).length;
    if(!showFull&&this.replyShown<size){this.replyShown=size;return;}
    if(this.history){this.replyIndex=this.replyCount-1;this.replyShown=words[this.replyIndex].text.length;this.history=false;return;}
    if(this.replyIndex<words.length-1){this.replyIndex++;this.replyCount++;this.replyShown=0;return;}
    this.done=true;this.api.finish?.();
  }
  previousPage(){
    if(this.replyIndex>0){this.replyIndex--;this.replyShown=words[this.replyIndex].text.length;this.history=true;}
  }
  get opening(){return this.phase==='ready'||this.phase==='audioError';}
  confirm(){
    if(this.opening)void this.perform(openingModes[this.menuChoice]);
    else if(this.phase==='practiceResult'){
      if(this.menuChoice===0)void this.perform('practice');
      else this.reset();
    }
    else if(this.phase==='result'){
      if(this.passed&&this.menuChoice===1){this.phase='courtyard';this.face=1;this.goal=null;}
      else void this.perform();
    }
  }
  edge(code){
    if(this.done)return;
    const digit=/^(?:Digit|Numpad)([1-5])$/.exec(code);
    const confirm=['KeyJ','Space','Enter','NumpadEnter'].includes(code);
    if(this.phase==='approach'||this.phase==='courtyard'){if(confirm)this.interact();return;}
    if(this.phase==='reply'){
      if(confirm||code==='ArrowRight')this.turnPage(this.api.isPortraitUI?.());
      if(code==='ArrowLeft'||code==='KeyA')this.previousPage();
      return;
    }
    if((this.opening||this.phase==='result'||this.phase==='practiceResult')&&['ArrowLeft','ArrowRight'].includes(code)){
      const last=this.opening?2:(this.passed||this.phase==='practiceResult'?1:0);
      this.menuChoice=clamp(this.menuChoice+(code==='ArrowRight'?1:-1),0,last);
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
    if(this.phase==='approach'||this.phase==='courtyard'){
      const approach=this.phase==='approach',dest=approach?openings:meeting;
      const onProp=approach?rectHit(x,y,572,510,360,188):rectHit(x,y,partnerX-134,354,238,357);
      if(this.near&&(onProp||inside(x,y,approach?approachHint:meetingHint)))this.interact();
      else if(onProp||y>floorY-103)this.go(onProp?(approach?seatX:dest.x):clamp(x,195,1392));
      return;
    }
    if(this.api.isPortraitUI?.())return;
    if(this.phase==='reply'){
      const control=this.replyLayout?.buttons?.find(r=>inside(x,y,r));
      if(control?.id==='previous')this.previousPage();
      else if((control&&control.id!=='leave')||(this.replyLayout?.bounds&&inside(x,y,this.replyLayout.bounds)))this.turnPage();
    }else if(this.striking){
      if(this.phase==='practice'&&inside(x,y,choices.stop)){this.reset();return;}
      if(inside(x,y,board))this.strike(clamp(Math.floor((x-laneLeft)/laneWidth),0,4));
    }else if(this.phase==='listen'){if(inside(x,y,choices.stop))this.reset();}
    else if(this.phase==='result'||this.phase==='practiceResult'){
      const i=choices.result.findIndex(r=>inside(x,y,r));
      if(i===0||i===1&&(this.passed||this.phase==='practiceResult')){this.menuChoice=i;this.confirm();}
    }else if(this.opening){
      const i=choices.ready.findIndex(r=>inside(x,y,r));
      if(i>=0)void this.perform(openingModes[i]);
    }
  }
  move(){} release(){}
  update(dt,held){
    if(!Number.isFinite(dt)||dt<0||this.done)return;this.time+=dt;
    if(this.phase==='approach'||this.phase==='courtyard'){
      this.walk(Math.min(dt,.1),held||this.direct,240);this.slowCamera=0;
      this.playerX=clamp(this.playerX,188,1400);return;
    }
    if(this.phase==='reply'){
      this.replyShown=Math.min(words[this.replyIndex].text.length,this.replyShown+dt*16);
      return;
    }
    if(!this.playing)return;
    this.at=this.take.position();
    const section=sectionAt(this.at);
    if(section!==this.act){this.act=section;this.api.act?.(section);}
    if(this.phase==='listen'){
      const {notes}=this.program;
      while(this.cursor<notes.length&&notes[this.cursor].time<=this.at){
        const n=notes[this.cursor++];this.pulses[n.lane]=n.time;
      }
    }else this.expire();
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
    const {x,y,w,h}=board;
    const {notes,duration}=this.program;
    const bed=c.createLinearGradient(0,y,0,y+h);
    bed.addColorStop(0,'#6d4232');bed.addColorStop(.22,'#4b342c');bed.addColorStop(.74,'#382c26');bed.addColorStop(1,'#6e4634');
    c.save();c.shadowColor='#26192080';c.shadowBlur=9;c.shadowOffsetY=3;
    path(c,[[x,y+26],[x+45,y+3],[x+w-80,y],[x+w-9,y+14],[x+w,y+h-22],[x+w-36,y+h],[x+28,y+h],[x,y+h-15]],bed,'#382921',3);
    c.restore();
    path(c,[[x+9,y+29],[x+48,y+10],[x+w-84,y+7],[x+w-18,y+20],[x+w-9,y+h-27],
      [x+w-40,y+h-8],[x+32,y+h-8],[x+9,y+h-19]],null,'#b89561',1.5);
    for(let j=0;j<21;j++){
      const sy=y+48+j*3.75;
      line(c,x+33,sy,x+w-39,sy+4,j%4===0?'#d7b78662':'#c5aa7939',j%4===0?1.4:.8);
    }
    const stage=sectionAt(this.at),level=difficultyAt(this.at),horizon=horizonAt(this.at);
    const top=y+37;
    for(let lane=0;lane<5;lane++){
      const hx=hitXs[lane],ry=row(lane),shade=silk[lane];
      const age=this.at-this.pulses[lane],wave=age>=0&&age<.65?Math.exp(-7*age):0;
      if(lane>0)line(c,hx-laneWidth/2,top+2,hx-laneWidth/2,y+h-20,'#d6bc863e',1);
      line(c,hx,top+6,hx,ry-11,'#e3cea039',1.3);
      path(c,[[hx-17,ry+7],[hx-4,ry-10],[hx+4,ry-10],[hx+17,ry+7]],'#b9996b','#33251c',1.7);
      oval(c,hx,ry,11+wave*6,9+wave*5,null,shade,2+wave*1.8);
      if(wave>.06){
        curve(c,[hx-72,ry],[hx-41,ry+wave*7],[hx-12,ry-wave*5],[hx,ry],shade,1.6);
        glint(c,hx,ry,5+wave*3,shade);
      }
      text(c,(lane+1)+' '+tonic[lane],hx,y+h-22,20,shade,'center');
      if(level===0&&notes[this.cursor]?.lane===lane){
        line(c,hx-24,ry+16,hx+24,ry+16,shade,2);
      }
    }
    for(const {n,delta,i} of this.visibleNotes(horizon)){
      const hx=hitXs[n.lane],ry=row(n.lane),sy=ry-(ry-top-4)*delta/horizon;
      const r=i===this.cursor?9.5:7.4;
      line(c,hx,sy-13,hx,sy-4,silk[n.lane],2);
      path(c,[[hx-r,sy],[hx,sy-r*.86],[hx+r,sy],[hx,sy+r*.86]],silk[n.lane],'#34281e',1.6);
      if(n.pitch>=74)oval(c,hx,sy,2,2,'#3d3026');
    }
    text(c,this.phase==='practice'?'十秒练习':'月过西厢 · '+phrases[stage],x+54,y+24,19,parchment);
    const notice=this.notice;
    if(notice&&!this.demo){
      const ms=notice.ms===undefined?'':(' '+(notice.ms>=0?'+':'')+notice.ms+' ms');
      text(c,notice.label+ms,x+w*.455,y+23,19,silk[notice.lane],'center');
    }
    text(c,this.demo?'试听':('连奏 '+this.combo+'   合拍 '+Math.round(this.accuracy()*100)+'%'),x+w-141,y+24,19,parchment,'right');
    text(c,Math.max(0,Math.ceil(duration-this.at))+' 秒',x+w-49,y+23,18,'#e5c594','right');
    line(c,x+59,y+h-6,x+w-52,y+h-6,'#735838',2);
    line(c,x+59,y+h-6,x+59+(w-111)*clamp(this.at/duration,0,1),y+h-6,'#d9ae65',2);
  }
  scenery(c,playing){
    const after=['result','courtyard','reply'].includes(this.phase);
    const count=playing?this.act+1:after?3:0;
    const clock=this.time;
    for(let i=0;i<count*4;i++){
      const px=291+((i*193+clock*(13+i%3*4))%1000),py=115+((i*73+clock*(12+i%4*3))%490);
      c.save();c.translate(px+Math.sin(clock*.7+i)*17,py);c.rotate(i+clock*.6);
      oval(c,0,0,4.7,2,i%2?'#e8a09bd6':'#f0c6a8bd');c.restore();
    }
    const wave=Math.max(...this.pulses),energy=playing?Math.exp(-Math.max(0,this.at-wave)*4):0;
    const magnet=clamp(this.at/this.program.duration,0,1);
    const ladyX=after?partnerX:1230-(playing?125*magnet:0);
    const ladyY=floorY-7,presenting=after&&this.passed;
    const hand={x:ladyX-57-(presenting?16:energy*8),y:ladyY-132-(presenting?15:Math.sin(clock*1.15)*4+energy*9)};
    const pivot=this.partner(c,ladyX,{height:278,y:ladyY,facing:-1,front:hand,lean:presenting?-4:energy*-3});
    if(presenting){
      c.save();c.translate(pivot.x,pivot.y);c.rotate(-.2+Math.sin(clock*2)*.06);
      path(c,[[-1,0],[25,4],[23,28],[7,25],[-5,13]],'#bb5b54','#6c3b39',1.4);
      line(c,5,8,17,19,'#f2ce9a',1.8);c.restore();
    }
    if(count){
      const lx=1308,ly=422,rad=30+10*count+16*energy;
      const lamp=c.createRadialGradient(lx,ly,1,lx,ly,rad);
      lamp.addColorStop(0,'#ffdf9a8a');lamp.addColorStop(.43,'#f6b76a38');lamp.addColorStop(1,'#e59b4800');
      c.fillStyle=lamp;c.fillRect(lx-rad,ly-rad,rad*2,rad*2);
      line(c,lx,ly-51,lx,ly-15,'#775438',1.5);
      oval(c,lx,ly,12.5,16,'#e9b26f','#885433',1.8);line(c,lx-8,ly-14,lx+8,ly-14,'#795335',2.8);
      line(c,lx-7,ly+14,lx+7,ly+14,'#795335',2.5);line(c,lx,ly+15,lx+Math.sin(clock)*2,ly+23,'#ac5944',1.8);
    }
    c.save();c.translate(52,123);courtyardZheng(c,energy);c.restore();
    if(playing||this.opening||['loading','result','practiceResult'].includes(this.phase)){
      this.player(c,{height:295,front:{x:694+energy*8,y:568-energy*11},rear:{x:660,y:566},facing:1});
    }else this.player(c,{height:295});
  }
  paint(c){
    const playing=this.playing, portraitUI=this.api.isPortraitUI?.();
    this.scenery(c,playing);
    if(playing){
      if(portraitUI&&!this.demo)return;
      if(portraitUI){
        c.save();c.translate(800,873);c.scale(1.25,1.38);c.translate(-800,-873);
        this.board(c);c.restore();
      }else{
        this.board(c);
        if(this.demo||this.phase==='practice')button(c,choices.stop,this.demo?'结束试听':'结束练习',false);
      }
      return;
    }
    if(this.phase==='approach'||this.phase==='courtyard'){
      const first=this.phase==='approach',prop=first?openings:meeting;
      drawTask(c,'xixiang',this.task);
      if(this.near){
        const {x,y,w,h}=first?approachHint:meetingHint;
        paper(c,x,y,w,h);text(c,first?'点击抚筝 · J':'点击问曲 · J',x+w/2,y+h/2,22,burgundy,'center');
      }
      light(c,prop.x,prop.y,this.near?13:21,this.time,'#f5ce76');
      return;
    }
    if(portraitUI){this.replyLayout=null;return;}
    if(this.phase==='reply'){
      const card=words[this.replyIndex];
      this.replyLayout=drawDialogue(c,'xixiang',{...card,vertical:true},{
        shown:Math.floor(this.replyShown),previous:this.replyIndex>0,history:this.history,detachable:false,
        faces:[{x:this.playerX,y:floorY-248},{x:partnerX,y:floorY-239}],speakerX:card.who==='张生'?this.playerX:partnerX,
      });
      return;
    }
    if(this.phase==='result'||this.phase==='practiceResult'){
      const practice=this.phase==='practiceResult';
      paper(c,96,63,519,211);
      text(c,practice?'练习结束':this.passed?'一曲相和':'曲终待合',124,97,31,burgundy);
      text(c,'准确率 '+Math.round(this.accuracy()*100)+'%    最长连奏 '+this.best,125,138,25,dark);
      text(c,'正拍 '+this.perfect+'    近拍 '+(this.good+this.close)+'    漏音 '+this.missed+'    空弦 '+this.extra,126,174,21,dark);
      if(!this.passed&&!practice)text(c,'达到 65% 即可赴约',331,237,21,burgundy);
      button(c,choices.result[0],practice?'再练一次':'重奏',this.menuChoice===0);
      if(this.passed||practice)button(c,choices.result[1],practice?'回到曲目':'起身赴约',this.menuChoice===1);
      return;
    }
    paper(c,96,61,523,175);text(c,'月过西厢',124,98,35,burgundy);
    text(c,this.phase==='audioError'?'筝声未载入，请重试。':rhythmInstructions,126,144,24,dark);
    if(this.phase==='loading')text(c,'调弦中…',127,195,23,dark);
    else choices.ready.forEach((r,i)=>button(c,r,openingLabels[i],this.menuChoice===i));
  }
  mobilePanel(){
    if(this.done||this.phase==='approach'||this.phase==='courtyard')return null;
    if(this.phase==='reply'){
      const card=words[this.replyIndex];
      const buttons=[];
      if(this.replyIndex>0)buttons.push({id:'previous',label:'上句'});
      if(this.history)buttons.push({id:'resume',label:'回到当前'});
      else buttons.push({id:'next',label:this.replyIndex===words.length-1?'收下曲谱':'下一句'});
      return {kind:'dialogue',speaker:card.who,text:card.text,buttons};
    }
    if(this.playing){
      const practice=this.phase==='practice',horizon=horizonAt(this.at);
      const timeText='剩余 '+Math.max(0,Math.ceil(this.program.duration-this.at))+' 秒';
      if(this.demo)return {kind:'menu',title:'试听全曲',text:timeText,buttons:[{id:'stop',label:'结束试听'}]};
      const next=this.program.notes[this.cursor],notice=this.notice;
      const buttons=tonic.map((name,i)=>({id:'lane-'+(i+1),label:(i+1)+' '+name,lane:i+1,
        active:difficultyAt(this.at)===0&&next?.lane===i}));
      if(practice)buttons.push({id:'stop',label:'结束练习'});
      const notes=Array.from(this.visibleNotes(horizon),({n,delta,i})=>({id:i,lane:n.lane+1,progress:clamp(1-delta/horizon,0,1)}));
      return {kind:'rhythm',title:practice?'十秒练习':'月过西厢',
        text:'合拍 '+Math.round(this.accuracy()*100)+'% · '+timeText,hint:notice?.label||'音符抵达雁柱时点弦。',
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
    return {kind:'menu',title:'月过西厢',
      text:phase==='audioError'?'筝声未载入，请重试。':phase==='loading'?'调弦中…':'音符抵达雁柱时点弦，可先练习十秒。',
      buttons:this.opening?openingModes.map((id,i)=>({id,label:openingLabels[i]})):[]};
  }
  mobileAction(id){
    if(this.done)return;
    if(this.opening&&openingModes.includes(id)){void this.perform(id);return;}
    if(this.phase==='reply'){
      if(id==='previous')this.previousPage();
      else if(id==='next'||id==='resume')this.turnPage(true);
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
    return {key:this.id,phase:this.phase,act:this.act,done:this.done,step:this.cursor,playerX:this.playerX,camera:0,
      cameraFull:!walking,touchControls:walking?'story':undefined,
      task:walking?this.task:undefined,
      cameraActor:{x:this.playerX,y:floorY-148},cameraFocus:{...target},
      scoreTime:this.at,duration,audioClock:this.take?'AudioContext':null,total:notes.length,nextNote:next?{lane:next.lane,time:next.time}:null,
      lanes:hitXs.map((x,j)=>({x,y:row(j)})),board:{...board},boardVisible:this.playing,
      buttons:choices,nearTarget:this.near,nearHint:this.phase==='approach'?{...approachHint}:{...meetingHint},focusX:target.x,focusY:target.y,
      replyIndex:this.replyIndex,replyShown:Math.floor(this.replyShown),replyLength:words[this.replyIndex]?.text.length||0,history:this.history,
      replyButtons:this.replyLayout?.buttons?.map(b=>({...b}))||[],difficulty:difficultyAt(this.at),window:timing[difficultyAt(this.at)].limit,
      perfect:this.perfect,good:this.good,near:this.close,misses:this.missed,extras:this.extra,combo:this.combo,maxCombo:this.best,
      accuracy:this.accuracy(),passed:['result','courtyard','reply'].includes(this.phase)&&this.passed,demo:this.demo,
      practice:this.kind==='practice',feedback:this.notice?.label||''};
  }
}
