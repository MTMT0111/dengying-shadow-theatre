import {Stage,floor,horizontal,vertical,leftKeys,rightKeys,actionKeys} from './theatre-base.js';
import {pt,clamp,toward,line,curve,oval,path,token,book,light,glint,directions,cream,ink,gold,jade,red} from './theatre-ink.js';
const tones=['#e9b657','#6db6a2','#cc7b6c','#ddd0a3'];
const phrases=[[0,2,1],[2,1,3],[1,3,0,2]];
const marks=[0,2,1];
const stations=[540,711,884,1053],stands=[633,821,1009];
const qinCues=['隔墙琴声响起。走到书案前，点琴听第一个短句。','再往月门里走一程，点琴听第二句。','来到最后一架琴前，点琴听完整回应。'];
const wujiaCues=['窑前相逢。走近王宝钏的案头，点她出示的信物。','再访寒窑。这次藏在袖里的，是另一件旧物。','听完最后一问，走到案前看清证物的轮廓。'];
const giveMotions=[[1,0],[0,-1],[-1,0]];
export class Chamber extends Stage{
  begin(){
    this.qin=this.id==='xixiang';this.playerX=330;this.slowCamera=0;this.walkSpeed=0;this.face=1;
    this.index=0;this.picked=-1;this.selected=0;this.queued=false;this.heldNote=-1;this.ringAt=-1;this.ringLeft=0;
    this.demoIndex=-1;this.mistake=0;this.answers??=0;this.earned??=0;
    this.phaseTo(0,'approach',(this.qin?qinCues:wujiaCues)[this.act]);this.focus=pt(785+this.act*49,554);
  }
  startDesk(){
    this.queued=false;this.goal=null;this.walkSpeed=0;this.playerX=508;this.tableX=508;this.slowCamera=0;this.face=1;
    if(this.qin)this.listen();
    else{
      this.phaseTo(1,'clue','看看对方手里的旧物。接下来从案上三件里取出相同的一件。');
      this.focus=pt(1077,474);this.sound('coin');
    }
  }
  listen(){
    this.demoIndex=-1;this.heldNote=-1;this.phaseTo(1,'listen',
      this.index?'琴句再响一次，已答对的音仍然保留。':'先听，也看弦上依次亮起的位置；等渡过最后一音再回答。');
    this.focus=pt(800,520);
  }
  chooseToken(i){
    if(i<0||i>=3)return;
    if(i!==marks[this.act]){this.mistake=.75;this.selected=i;this.sound('wood');this.api.hint?.('对方轻轻摇头。再看袖边旧物的颜色和外轮廓。');return;}
    this.sound('coin');this.picked=i;const text=['将旧物向右递给对方。','抬腕向上，举到灯下辨花纹。','向左回腕，让对方看清旧物背面。'][this.act];
    this.phaseTo(3,'offer',text+' 拖动，或按对应方向键。');this.focus=pt(828,506);
  }
  pluck(i){
    if(this.phase!=='reply'||i<0||i>3)return;
    this.ringAt=i;this.ringLeft=.62;this.sound('qin'+i);this.heldNote=-1;this.selected=i;
    if(i===phrases[this.act][this.index]){
      this.index++;this.answers++;this.flash=.55;
      if(this.index===phrases[this.act].length){
        this.actEnd(['墙那边，以同样的三声回了话。','隔着月门，两个人已能接住对方的停顿。','一曲收住，回音落在月墙两边。'][this.act],1.70);return;
      }
      this.focus=pt(stations[phrases[this.act][this.index]],515);
    }else{this.mistake=.7;this.listen();}
  }
  edge(code){
    if(this.phase==='approach'){
      if(actionKeys.includes(code)&&Math.abs(this.playerX-this.focus.x)<this.radius)this.startDesk();
      return;
    }
    if(this.phase==='reply'||this.phase==='choose'){
      const count=this.qin?4:3;const digit=/^(?:Digit|Numpad)([1-4])$/.exec(code);
      if(leftKeys.includes(code))this.selected=(this.selected+count-1)%count;
      if(rightKeys.includes(code))this.selected=(this.selected+1)%count;
      const choice=digit?Number(digit[1])-1:actionKeys.includes(code)?this.selected:-1;
      if(choice>=0&&choice<count){if(this.qin)this.pluck(choice);else this.chooseToken(choice);}
    }
    if(this.phase==='offer'&&actionKeys.includes(code)&&this.progress>.83)this.offered();
  }
  hit(x,a){let j=0;for(let i=1;i<a.length;i++)if(Math.abs(a[i]-x)<Math.abs(a[j]-x))j=i;
    return Math.abs(a[j]-x)<(this.assisted?101:85)?j:-1;}
  down(x,y){
    if(this.phase==='approach'){
      const world=x+this.slowCamera;
      if(Math.abs(world-this.focus.x)<178&&y>320&&y<floor+23){this.queued=true;this.go(this.focus.x);if(Math.abs(this.focus.x-this.playerX)<this.radius)this.startDesk();}
      else{this.queued=false;this.go(world);}return;
    }
    if(this.phase==='reply'&&y>387&&y<650){
      this.heldNote=this.hit(x,stations);if(this.heldNote>=0)this.selected=this.heldNote;
    }else if(this.phase==='choose'&&y>370&&y<647){this.selectDown=this.hit(x,stands);if(this.selectDown>=0)this.selected=this.selectDown;}
  }
  moved(x,y,dx,dy){
    if(this.phase==='offer')this.stroke(dx,dy);
    else if(this.phase==='approach'&&!this.queued&&y>645)this.go(x+this.slowCamera);
  }
  up(x,y){
    if(this.phase==='reply'&&this.heldNote>=0){const n=this.heldNote;this.heldNote=-1;if(y>370&&y<663)this.pluck(n);}
    else if(this.phase==='choose'&&this.selectDown>=0){const n=this.selectDown;this.selectDown=-1;if(y>330&&y<695)this.chooseToken(n);}
    else if(this.phase==='offer'&&this.progress>.85)this.offered();
  }
  cancelAction(){this.heldNote=-1;this.selectDown=-1;this.queued=false;}
  stroke(dx,dy){
    const d=giveMotions[this.act];
    this.progress=clamp(this.progress+(dx*d[0]+dy*d[1])/(this.assisted?128:181),0,1);
    this.focus=pt(812+d[0]*125*this.progress,509+d[1]*92*this.progress);
    if(this.progress>=.997)this.offered();
  }
  offered(){if(this.transition)return;this.earned++;this.sound('coin');this.actEnd(['她收回旧物，又问起别后之事。','纹样在光下相合，她才略微抬眼。','两人认清旧物，窑门前的问答终于落定。'][this.act],1.6);}
  tick(dt,held){
    this.ringLeft=Math.max(0,this.ringLeft-dt);this.mistake=Math.max(0,this.mistake-dt);
    if(this.phase!=='approach'){
      const posing=['reply','choose','offer'].includes(this.phase);
      const mark=this.phase==='offer'?this.focus.x:(this.qin?stations:stands)[this.selected];
      this.tableX=toward(this.tableX,posing?clamp(mark-101,438,955):508,480*dt);
    }
    if(this.phase==='approach'){
      if(horizontal(held))this.queued=false;this.walk(dt,held);
      if(this.queued&&Math.abs(this.playerX-this.focus.x)<this.radius-12)this.startDesk();
    }else if(this.phase==='listen'){
      const beat=Math.floor((this.age-.46)/.91),phrase=phrases[this.act];
      if(beat>=0&&beat<phrase.length&&beat!==this.demoIndex){
        this.demoIndex=beat;this.ringAt=phrase[beat];this.ringLeft=.75;this.focus=pt(stations[this.ringAt],515);this.sound('qin'+this.ringAt);
      }
      if(this.age>.7+phrase.length*.91){
        this.phaseTo(2,'reply','轮到你。按刚才的次序点弦、松手；键盘用 1 至 4，或左右选位后按空格。');
        this.focus=pt(stations[phrase[this.index]],515);
      }
    }else if(this.phase==='clue'&&this.age>1.92){
      this.selectDown=-1;this.phaseTo(2,'choose','从案上三件中挑出相同的旧物。可点选，也可用 1 至 3 或左右与空格。');
      this.focus=pt(stands[marks[this.act]],526);
    }else if(this.phase==='offer')this.stroke(horizontal(held)*158*dt,vertical(held)*158*dt);
  }
  qinTable(c){
    line(c,514,553,506,699,ink,11);line(c,1086,553,1098,699,ink,11);
    line(c,486,550,1113,550,ink,14);line(c,488,546,1113,546,gold,3);
    path(c,[[465,510],[506,487],[566,483],[837,480],[1080,485],[1127,496],[1142,522],
      [1110,543],[1031,550],[533,553],[475,543]],'#95643e',ink,3);
    for(let i=0;i<7;i++){
      const y=497+i*6,station=[1,2,4,5].indexOf(i);
      const amp=station<0?0:this.heldNote===station?8:this.ringAt===station&&this.ringLeft>0?8*this.ringLeft*Math.sin(this.ringLeft*40):0;
      if(Math.abs(amp)<.4)curve(c,[488,y],[677,y-2],[981,y-4],[1115,y-3],cream,1.3);
      else{const x=stations[station];curve(c,[487,y],[x-43,y],[x-4,y+amp],[x,y+amp],cream,2);curve(c,[x,y+amp],[x+7,y+amp],[x+55,y-3],[1115,y-3],cream,2);}
    }
    for(let j=0;j<13;j++)oval(c,510+j*48,545,2.4,2,cream);
    for(let i=0;i<4;i++){
      glint(c,stations[i],541,6,tones[i]);
      if(this.ringAt===i&&this.ringLeft>0){
        light(c,stations[i],515,22+(1-this.ringLeft)*14,this.time,tones[i]);
        curve(c,[1120,408],[1039,366],[stations[i]+56,405],[stations[i],487],tones[i]+'aa',2);
      }
    }
  }
  paint(c){
    if(this.phase==='approach'){
      const mark=this.screen(this.focus.x);
      if(this.qin)book(c,mark,floor-144,1.1);else token(c,mark,floor-135,marks[this.act],.88);
      line(c,mark-62,floor-125,mark+62,floor-125,ink,7);line(c,mark-42,floor-123,mark-43,floor-3,ink,5);line(c,mark+43,floor-123,mark+44,floor-3,ink,5);
      this.partner(c,this.focus.x+125);this.player(c);this.guide(c);return;
    }
    if(this.qin)this.qinTable(c);
    else{
      line(c,554,553,1092,553,ink,12);line(c,589,555,584,699,ink,8);line(c,1058,555,1065,699,ink,8);
      for(let i=0;i<3;i++)if(this.picked!==i)token(c,stands[i],514,i,.95);
    }
    const selectedX=this.qin?stations[this.selected]:stands[this.selected];
    const manualX=this.phase==='offer'?this.focus.x:selectedX;
    const desired=this.tableX||508;
    c.save();c.translate(desired-this.playerX,0);
    const h=this.player(c,{front:pt(this.playerX+clamp(manualX-desired,49,145),this.phase==='offer'?this.focus.y:513),height:328});c.restore();
    const worldHand=pt(h.x+desired-this.playerX,h.y);
    const mate=this.partner(c,1154,{front:pt(1050,477+6*Math.sin(this.time*1.7))});
    if(!this.qin){
      token(c,mate.x-16,mate.y+8,marks[this.act],.77);
      if(this.phase==='offer'){token(c,worldHand.x,worldHand.y,this.picked,.89);directions(c,worldHand.x+22,worldHand.y-35,...giveMotions[this.act],this.time);}
      else if(this.phase==='choose')light(c,selectedX,518,36,this.time,this.mistake?red:gold);
    }else if(this.phase==='reply'){
      light(c,selectedX,518,23,this.time,cream);
      if(this.assisted||this.age>5.2)directions(c,this.focus.x+11,477,0,1,this.time);
    }
  }
  detail(){return {index:this.index,expected:this.qin?phrases[this.act][this.index]:marks[this.act],
    options:this.qin?stations.slice():stands.slice(),direction:this.phase==='offer'?[...giveMotions[this.act]]:null,
    answered:this.answers,delivered:this.earned};}
}
