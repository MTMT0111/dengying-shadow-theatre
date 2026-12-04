import {Stage} from './theatre-base.js';
import {clamp,oval,line,path,curve,glint} from './theatre-ink.js';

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
const silk=['#f4cc77','#8bd4b5','#e8a484','#a6c7ed','#ecadc4'];
const tonic=['宫','商','角','徵','羽'];
const hitXs=[495,477,459,441,423], row=i=>548+i*54;
const perfect=.075, good=.145, limit=.205;
const parchment='#f2dfb4', dark='#38271f', burgundy='#833b33';
const keyLane=new Map(['KeyA','KeyS','KeyD','KeyJ','KeyK'].map((key,i)=>[key,i]));
function text(c,value,x,y,size,color=parchment,align='left'){
  c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';
  c.font=size+"px 'Theatre Kai',KaiTi,STKaiti,serif";c.fillText(value,x,y);
}
function button(c,x,y,w,caption,accent){
  c.fillStyle=accent?burgundy:'#65513d';c.fillRect(x,y,w,51);
  c.strokeStyle=accent?'#d9b066':'#968366';c.lineWidth=1.5;c.strokeRect(x+3,y+3,w-6,45);
  text(c,caption,x+w/2,y+25,25,'#fff2cc','center');
}
function rectHit(x,y,left,top,w,h){return x>=left&&x<=left+w&&y>=top&&y<=top+h;}
function paper(c,x,y,w,h){
  c.save();c.shadowColor='#1c110f77';c.shadowBlur=15;c.shadowOffsetY=5;
  const grad=c.createLinearGradient(x,y,x+w,y+h);grad.addColorStop(0,'#f2e7c7');grad.addColorStop(.58,'#edddb5');grad.addColorStop(1,'#dac295');
  c.fillStyle=grad;c.fillRect(x,y,w,h);c.restore();
  c.strokeStyle='#8e7850';c.lineWidth=1.8;c.strokeRect(x+5,y+5,w-10,h-10);
}
function courtyardZheng(c,t){
  for(const x of [582,821]){
    line(c,x,455,x-12,536,'#412c24',8);line(c,x+13,458,x+25,527,'#63422e',5);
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
  start(){this.api.act?.(0);this.reset();}
  reset(){
    this.api.music?.stopZheng();this.playerX=585;this.lift=68;this.take=null;this.phase='ready';this.at=0;this.time=0;this.act=0;
    this.menuChoice=0;this.api.act?.(0);
    this.cursor=0;this.scored=notes.map(()=>null);this.combo=0;this.best=0;
    this.perfect=0;this.good=0;this.close=0;this.missed=0;this.extra=0;this.flash=null;
    this.pulses=[-100,-100,-100,-100,-100];this.demo=false;this.done=false;
  }
  async perform(demo=false){
    if(this.phase==='loading')return;
    this.reset();this.demo=demo;this.phase='loading';
    const serial=this.serial=(this.serial||0)+1;
    const plan=demo?leftHand.concat(notes.map(n=>({time:n.time,pitch:n.pitch,gain:.64,length:2.1}))):leftHand;
    try{
      const take=await this.api.music.startZheng(plan);
      if(!take||serial!==this.serial)return;
      this.take=take;this.phase=demo?'listen':'play';this.api.act?.(0);
    }catch{
      if(serial===this.serial)this.phase='audioError';
    }
  }
  accuracy(){
    const played=this.perfect+this.good+this.close+this.missed+this.extra;
    return played?(this.perfect+.78*this.good+.45*this.close)/played:0;
  }
  judge(i,dt){
    const n=notes[i],a=Math.abs(dt),grade=a<=perfect?'perfect':a<=good?'good':'close';
    this[grade]++;this.combo++;this.best=Math.max(this.best,this.combo);
    this.scored[i]=grade;this.flash={at:this.at,label:grade==='perfect'?'合弦':dt<0?'稍早':'稍迟',ms:Math.round(dt*1000),lane:n.lane};
  }
  expire(){
    while(this.cursor<notes.length){
      if(this.scored[this.cursor]){this.cursor++;continue;}
      const n=notes[this.cursor];
      if(this.at<=n.time+limit)break;
      this.scored[this.cursor++]='miss';this.missed++;this.combo=0;
      this.flash={at:this.at,label:'漏弦',lane:n.lane};
    }
  }
  strike(lane){
    if(this.phase!=='play'||lane<0||lane>4)return;
    this.at=this.take.position();this.expire();
    let candidate=-1,distance=Infinity;
    for(let i=this.cursor;i<notes.length&&notes[i].time<=this.at+limit;i++){
      const delta=Math.abs(notes[i].time-this.at);
      if(!this.scored[i]&&notes[i].lane===lane&&delta<distance){candidate=i;distance=delta;}
    }
    const pitch=candidate<0?natural[lane]:notes[candidate].pitch;
    this.take.strike(pitch,candidate<0?.39:.68);this.pulses[lane]=this.at;
    if(candidate>=0){this.judge(candidate,this.at-notes[candidate].time);this.expire();}
    else{this.extra++;this.combo=0;this.flash={at:this.at,label:'空弦',lane};}
  }
  conclude(){
    if(this.phase==='listen'){this.reset();return;}
    this.expire();this.phase='result';this.passed=this.accuracy()>=.65;this.menuChoice=this.passed?1:0;
  }
  confirm(){
    if(this.phase==='ready'||this.phase==='audioError')void this.perform();
    else if(this.phase==='result'){
      if(this.passed){this.done=true;this.api.finish?.();}
      else void this.perform();
    }
  }
  edge(code){
    if(this.done)return;
    const digit=/^(?:Digit|Numpad)([1-5])$/.exec(code);
    if((this.phase==='ready'||this.phase==='result')&&['ArrowLeft','ArrowRight'].includes(code)){
      if(this.phase==='ready'||this.passed)this.menuChoice=code==='ArrowRight'?1:0;
      return;
    }
    if(this.phase==='play'){
      if(digit)this.strike(Number(digit[1])-1);else if(keyLane.has(code))this.strike(keyLane.get(code));
    }else if(this.phase==='listen'){
      if(code==='Enter'||code==='Space'||code==='KeyJ')this.reset();
    }else if(code==='KeyK'){
      if(this.phase==='ready')void this.perform(true);
      else if(this.phase==='result')void this.perform();
    }else if(['KeyJ','Space','Enter','NumpadEnter'].includes(code)){
      if(this.phase==='ready'&&this.menuChoice===1)void this.perform(true);
      else if(this.phase==='result'&&this.menuChoice===0)void this.perform();
      else this.confirm();
    }else if(this.phase==='ready'&&digit)void this.perform();
  }
  press(x,y){
    if(this.done)return;
    if(this.phase==='play'){
      const lane=Math.round((y-row(0))/54);
      if(lane>=0&&lane<5&&x>126&&x<1483)this.strike(lane);
    }else if(this.phase==='listen'){if(rectHit(x,y,1170,86,252,43))this.reset();}
    else if(this.phase==='result'){
      if(rectHit(x,y,572,543,209,51))void this.perform();
      else if(this.passed&&rectHit(x,y,820,543,209,51))this.confirm();
    }else if(this.phase==='ready'||this.phase==='audioError'){
      if(rectHit(x,y,344,351,178,51))void this.perform(true);
      else if(rectHit(x,y,144,351,178,51))void this.perform();
    }
  }
  move(){} release(){}
  update(dt){
    if(!Number.isFinite(dt)||dt<0||this.done)return;this.time+=dt;
    if(this.phase!=='play'&&this.phase!=='listen')return;
    this.at=this.take.position();
    const section=Math.min(2,Math.max(0,Math.floor((this.at-leadIn)/(32*beat))));
    if(section!==this.act){this.act=section;this.api.act?.(section);}
    if(this.phase==='listen'){
      while(this.cursor<notes.length&&notes[this.cursor].time<=this.at){
        const n=notes[this.cursor++];this.pulses[n.lane]=n.time;
      }
    }else this.expire();
    if(this.at>=duration)this.conclude();
  }
  board(c){
    const grad=c.createLinearGradient(0,482,0,840);grad.addColorStop(0,'#603b31');grad.addColorStop(.32,'#49322b');grad.addColorStop(.78,'#362822');grad.addColorStop(1,'#563627');
    const body=[[56,517],[112,481],[1426,481],[1527,508],[1551,790],[1474,831],[109,836],[48,805]];
    path(c,body,grad,'#34241c',8);
    path(c,[[73,519],[124,496],[1419,496],[1509,518],[1528,779],[1467,810],[115,817],[66,796]],null,'#bb945e',2);
    for(let i=0;i<25;i++){
      const y=516+i*11.7,d=Math.sin(i*2.49)*5;
      curve(c,[111,y],[407,y+d],[768,y-5-d],[1435,y-2],i%3?'#d3a0760c':'#2419102b',1.2);
    }
    for(const side of [-1,1]){
      c.save();c.translate(side===1?1497:86,656);c.scale(side,1);
      curve(c,[0,-104],[-19,-68],[14,-48],[-3,0],'#ad8453',1.7);
      curve(c,[-3,0],[-21,42],[13,75],[-4,106],'#ad8453',1.7);
      for(const y of [-72,-36,4,43,76]){
        path(c,[[-3,y],[-15,y-12],[-11,y+2],[-3,y+5]],'#b28b584f','#a67b4c',1);
      }
      c.restore();
    }
    for(let j=0;j<5;j++){
      const y=row(j),struck=this.at-this.pulses[j],strength=struck<.65?Math.exp(-struck*7)*7:0;
      const hx=hitXs[j],shade=silk[j];
      for(const gap of (j===0?[-20,-15,-8,9]:[-15,-8,9])){
        line(c,219,y+gap,1461,y+gap-1,'#bca77c48',1);
        const bx=hx-25+gap*.25;
        path(c,[[bx-6,y+gap+1],[bx,y+gap-6],[bx+9,y+gap+1]],'#936b46',null);
        oval(c,1469,y+gap,2.3,1.6,'#a58458');
      }
      path(c,[[hx-16,y+7],[hx-3,y-14],[hx+3,y-14],[hx+16,y+7]],'#bb8955','#291f1b',1.8);
      curve(c,[219,y],[hx-90,y+strength],[hx+2,y-strength],[1470,y],shade,2.1);
      oval(c,215,y,3,3,'#bd975e');oval(c,1479,y,4,4,'#bd975e');
      text(c,tonic[j],135,y,25,shade);text(c,String(j+1),177,y,19,'#dbcaaa');
      oval(c,hx,y,12+strength*.7,12+strength*.7,null,shade,strength?3.6:1.8);
      if(strength>1)glint(c,hx,y,4+strength,shade);
    }
    // Short beat lines travel with the notes and end at the appropriate bridge for each string.
    if(this.phase==='play'||this.phase==='listen'){
      const pxPerSec=235,currentBeat=Math.floor((this.at-leadIn)/beat);
      for(let b=Math.max(-4,currentBeat);b<currentBeat+8;b++){
        const remain=leadIn+b*beat-this.at;if(remain<0)continue;
        for(let j=0;j<5;j++){
          const x=hitXs[j]+remain*pxPerSec;if(x<202||x>1455)continue;
          line(c,x,row(j)-5,x,row(j)+5,b%4===0?'#e4c99788':'#eddfbc3e',1.5);
        }
      }
      for(let i=Math.max(0,this.cursor-2);i<notes.length;i++){
        const n=notes[i],delta=n.time-this.at;
        if(delta>4.42)break;
        if(delta<-.21||this.scored[i]||this.phase==='listen'&&delta<0)continue;
        const x=hitXs[n.lane]+delta*pxPerSec,y=row(n.lane);if(x>1452)continue;
        const r=i===this.cursor?13.5:11,shade=silk[n.lane];
        line(c,x+5,y,x+31,y,shade,2);
        path(c,[[x-r,y],[x,y-r*.85],[x+r,y],[x,y+r*.85]],shade,'#352b22',2);
        if(n.pitch>=74)oval(c,x,y,2.7,2.7,'#473b31');
      }
    }
  }
  paint(c){
    const playing=this.phase==='play'||this.phase==='listen';
    const last=this.flash,stroke=Math.exp(-Math.max(0,this.at-Math.max(...this.pulses))*8);
    this.partner(c,1150,{height:285,y:625,facing:-1,front:{x:1090,y:458}});
    courtyardZheng(c,stroke);
    this.player(c,{height:316,front:{x:643+stroke*8,y:449-stroke*9},rear:{x:598,y:443},facing:1});
    this.board(c);
    if(playing){
      paper(c,91,76,303,76);text(c,'月过西厢',113,106,32,dark);text(c,phrases[this.act],115,134,18,burgundy);
      if(this.demo){paper(c,1170,86,252,43);text(c,'试听中 · 停止',1296,108,22,dark,'center');}
      else{
        paper(c,1122,75,381,72);
        text(c,'连奏 '+this.combo,1142,103,25,dark);text(c,'合拍 '+Math.round(this.accuracy()*100)+'%',1294,103,25,dark);
        text(c,Math.max(0,Math.ceil(duration-this.at))+' 秒',1469,130,17,burgundy,'right');
      }
      if(last&&this.at-last.at<.65&&!this.demo){
        const delta=last.ms===undefined?'':('  '+(last.ms>0?'+':'')+last.ms+' ms');
        const x=hitXs[last.lane]-29,y=row(last.lane)-23;
        c.save();c.globalAlpha=Math.min(1,(.65-this.at+last.at)*5);
        c.fillStyle='#2d211cd9';c.fillRect(x-145,y-13,139,26);text(c,last.label+delta,x-12,y,17,silk[last.lane],'right');c.restore();
      }
      const w=1332;line(c,133,857,133+w,857,'#51372b',5);line(c,133,857,133+w*clamp(this.at/duration,0,1),857,'#e1b765',3);
    }else if(this.phase==='result'){
      c.fillStyle='#25191370';c.fillRect(0,0,1600,900);paper(c,448,211,704,414);
      text(c,this.passed?'一曲相和':'曲终待合',800,282,49,burgundy,'center');
      text(c,'月过西厢',800,345,31,dark,'center');
      text(c,'准确率 '+Math.round(this.accuracy()*100)+'%      最长连奏 '+this.best,800,405,31,dark,'center');
      text(c,'正拍 '+this.perfect+'    近拍 '+(this.good+this.close)+'    漏音 '+this.missed+'    空弦 '+this.extra,800,465,22,dark,'center');
      text(c,this.passed?'一曲已成，可收折或重奏。':'准确率达 65% 可收折。',800,507,21,burgundy,'center');
      button(c,572,543,209,'重奏',this.menuChoice===0);if(this.passed)button(c,820,543,209,'收折',this.menuChoice===1);
    }else{
      paper(c,93,101,499,329);
      text(c,'月过西厢',141,171,53,burgundy);
      text(c,'原创古筝曲  ·  D 调  ·  三段',145,225,23,dark);
      text(c,this.phase==='audioError'?'未能载入筝声，请再试一次。':'音符抵达雁柱的圆心时拨弦。',145,278,25,dark);
      text(c,'按数字 1–5，或点击五行琴弦。',145,316,22,dark);
      if(this.phase==='loading')text(c,'调弦中…',146,377,24,dark);
      else{button(c,144,351,178,'开弦',this.menuChoice===0);button(c,344,351,178,'听全曲',this.menuChoice===1);}
    }
  }
  getState(){
    const next=notes[this.cursor];
    return {key:this.id,phase:this.phase,act:this.act,done:this.done,step:this.cursor,playerX:this.playerX,camera:0,
      scoreTime:this.at,duration,audioClock:this.take?'AudioContext':null,total:notes.length,nextNote:next?{lane:next.lane,time:next.time}:null,
      lanes:hitXs.map((x,j)=>({x,y:row(j)})),perfect:this.perfect,good:this.good,near:this.close,misses:this.missed,
      extras:this.extra,combo:this.combo,maxCombo:this.best,accuracy:this.accuracy(),passed:this.phase==='result'&&this.passed,demo:this.demo};
  }
}
