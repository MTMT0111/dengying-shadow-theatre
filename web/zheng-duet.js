import {isEn,L} from './lang.js';
import {englishCopy} from './english-copy.js';

// Each call quotes a little of 月过西厢. A held silence lets Yingying finish
// that phrase. Her next call begins by taking the previous ending back up.
const phrases=[[0,1,2],[3,2,4,0],[4,3,2,1,0]];
const tonic=['宫','商','角','徵','羽'];
const echoes=[
  ['那一声，你怎么知道我要弹的？','How did you know which note I would play?'],
  ['窗内一响，窗外便有回声。','Every note at the window found its echo outside.'],
  ['谱给你。明夜换你起头。','Keep the score. Tomorrow, you play first.']
];
const silence=[
  ['方才那一停，是在等我吗？','Was that pause for me?'],
  ['只怕弹得太满，听不见你。','If I filled every silence, I might never hear you.'],
  ['这页谱留一行。明夜，咱们再填。','Leave one line blank. We can fill it together tomorrow.']
];
for(const [zh,en] of [...echoes,...silence,['对弦','Duet']])englishCopy.set(zh,en);
const text=(zh,en)=>isEn()?en:zh;
export class ZhengDuet{
  constructor(pitches,beat){
    this.pitches=pitches;this.period=beat*.83;this.replies=[];
    this.round=0;this.phrase=phrases[0];this.listen(.14);
    this.glow=-1;this.callAt=-9;this.accent=2;this.lights=[-90,-90,-90,-90,-90];
  }
  get final(){return this.round===2;}
  get answering(){return this.step==='answer';}
  get last(){return this.answering&&this.index===this.phrase.length-1;}
  get line(){
    if(this.step==='call')return text('听窗内起句','Listen to Yingying');
    if(this.step==='leave')return text('她接了最后一音','She completes the phrase');
    if(this.step==='together')return text('两弦相和','In unison');
    if(this.last)return text('弹尾音，或留给她','Finish, or leave it to her');
    if(this.assist)return text('随亮弦接下去','Follow the glowing string');
    return text('照刚才的顺序回弹','Play the phrase back');
  }
  get action(){
    if(this.last)return text('留白','Leave a rest');
    if(this.answering)return text('再听','Hear again');
    return text('回到曲目','Back');
  }
  get repliesText(){
    const verse=this.replies.includes('leave')?silence:echoes;
    return verse.map(([line],i)=>({who:i===1?'张生':'崔莺莺',text:line}));
  }
  get assist(){
    return this.round===0||this.mistake||this.clock-this.changed>1.55;
  }
  get active(){
    if(this.answering)return this.assist||this.last?this.phrase[this.index]:-1;
    return this.clock-this.callAt<.42?this.glow:-1;
  }
  listen(at){
    this.step='call';this.index=0;this.clock=at;this.next=at+.38;
    this.changed=at;this.mistake=false;this.glow=-1;
  }
  sing(scene,lane){
    this.callAt=this.clock;this.glow=lane;
    scene.take?.strike(this.pitches[lane]+12,.48);
    this.accent=lane;this.lights[lane]=scene.time;
  }
  answer(scene,lane){
    if(!this.answering)return;
    scene.resonate(lane);scene.take?.strike(this.pitches[lane],.65);
    scene.pulses[lane]=this.clock;this.changed=this.clock;
    this.mistake=lane!==this.phrase[this.index];
    if(this.mistake)return;
    this.index++;
    if(this.index===this.phrase.length)this.close(scene,'together');
  }
  actionTaken(scene){
    if(this.last){this.close(scene,'leave');return;}
    if(this.answering){this.listen(this.clock);return;}
    scene.reset();
  }
  close(scene,choice){
    this.step=choice;this.replies.push(choice);
    this.changed=this.clock;this.next=this.clock+(choice==='leave'?.65:.095);
    this.answered=false;
    if(choice==='together')scene.flock=scene.time;
  }
  tick(scene,clock){
    this.clock=clock;
    if(this.step==='call'){
      if(clock<this.next)return;
      if(this.index===this.phrase.length){
        this.step='answer';this.index=0;this.changed=clock;return;
      }
      this.sing(scene,this.phrase[this.index++]);
      this.next=clock+this.period;
    }else if(!this.answering&&clock>=this.next){
      if(!this.answered){
        this.answered=true;this.sing(scene,this.phrase.at(-1));
        this.next=clock+1.4;
        if(this.step==='leave')scene.flock=scene.time;
      }else if(this.final){
        scene.visitWindow();
        scene.sweepLane=null;scene.words=this.repliesText;
      }else{
        const last=this.phrase.at(-1);
        this.round++;scene.act=this.round;scene.api.act?.(scene.act);
        const next=phrases[this.round];
        this.phrase=this.step==='leave'?(this.final?[last,3,2,1,0]:[last,3,4,0]):next;
        this.listen(clock);
      }
    }
  }
  panel(){
    return {kind:'rhythm',title:this.title,text:this.line,
      buttons:tonic.map((name,i)=>({id:'lane-'+(i+1),label:name,lane:i+1,active:this.active===i}))
        .concat({id:this.last?'leave-note':this.answering?'again':'back',label:this.action})};
  }
  get title(){return L('对弦')+'　'+(this.round+1)+' / 3';}
  detail(){
    return {round:this.round,stage:this.step,phrase:this.phrase.slice(),index:this.index,active:this.active,
      last:this.last,replies:this.replies.slice()};
  }
}
