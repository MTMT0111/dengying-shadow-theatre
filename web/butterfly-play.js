import {Stage,actionKeys,horizontal,vertical} from './theatre-base.js';
import {pt,clamp,toward,oval,light,line,glint} from './theatre-ink.js';
import {butterfly,locateCut,paperChip} from './butterfly-paper.js';
import {isEn} from './lang.js';

const lang=(zh,en)=>isEn()?en:zh;
const portrait=matchMedia('(orientation: portrait) and (pointer: coarse)');
const coarse=matchMedia('(pointer: coarse)');
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const mix=(a,b,k)=>a+(b-a)*k;
const lerp=(a,b,k)=>pt(mix(a.x,b.x,k),mix(a.y,b.y,k));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const hand=pt(857,474),pins=[pt(709,542),pt(805,322),pt(998,576)];
const tagPoint=i=>pt(pins[i].x+(i===0?-17:i===2?18:0),pins[i].y+(i===1?-62:79));
const poses=[['夹进书页','In his book'],['映在双手','In the light'],['藏回袖中','In her sleeve']];
const lines=[
  [['梁兄，书里还藏着一句。','One more line, between the pages.'],['好，回去我再读。','I’ll read it back home.']],
  [['你看，影子也成双。','Even our shadows make a pair.'],['是啊，真像一双蝴蝶。','Yes, two butterflies!']],
  [['梁兄……','Shanbo…'],['山长水远，珍重。','A long road ahead. Take care.']]
];
function label(c,txt,x,y,size=33,max=900,ink='#fff1c8'){
  c.save();c.textBaseline='middle';c.textAlign='center';
  c.font=size+'px "Theatre Kai", KaiTi, serif';c.fillStyle=ink;
  c.shadowColor='#201207';c.shadowBlur=6;c.shadowOffsetY=2;c.fillText(txt,x,y,max);c.restore();
}
function book(c,x,y,angle){
  c.save();c.translate(x,y);c.rotate(angle);
  c.fillStyle='#795432';c.fillRect(-58,-6,116,18);
  c.fillStyle='#ffe6ac';c.fillRect(-56,-6,112,13);
  for(let i=0;i<2;i++){
    c.scale(-1,1);c.beginPath();c.moveTo(0,3);c.quadraticCurveTo(18,-5,61,-3);
    c.lineTo(55,-39);c.quadraticCurveTo(24,-44,0,-35);c.closePath();
    c.fill();c.strokeStyle='#8c613d';c.lineWidth=2;c.stroke();
    for(let j=0;j<6;j++)line(c,9+7*j,-30,10+7*j,-10+j%3*4,'#9b7048',1.8);
  }
  c.restore();
}
export class ButterflyPlay extends Stage {
  start(){
    const cp=this.api.resumeCheckpoint;
    this.mask=73;this.route=0;this.history=[];this.fold=0;this.folded=false;
    this.reduced=!!this.api.reducedMotion?.matches;
    if(cp?.edition==='paper'&&[1,2].includes(cp.act)){
      this.act=cp.act;this.mask=Number(cp.mask)&127;
      this.route=[0,1,2].includes(cp.route)?cp.route:0;
    }
    this.api.act?.(this.act);this.begin();
  }
  begin(){
    this.playerX=610;this.focus=pt(800,450);this.folded=false;
    this.phaseTo(0,['cut','offer','seek'][this.act],'');this.choice=0;this.cursor=false;
    if(this.act>0)this.api.saveCheckpoint?.({version:1,edition:'paper',act:this.act,key:this.id,mask:this.mask,route:this.route});
    if(this.act===1)this.resetOffer();
    if(this.act===2){
      this.upper=Math.random()<.5;this.me=pt(608,475);this.aim={...this.me};
      this.home=pt(982,this.upper?270:581);this.gold={...this.home};
      this.other=pt(982,851-this.home.y);this.near=0;this.scare=0;this.wrong=0;
      this.shy=true;this.touched=false;this.pace=0;
    }
  }
  resetOffer(){
    this.phaseTo(0,'offer','');this.paper={...hand};this.goalPaper={...hand};
    this.offerFrom=null;this.pick=-1;this.choice=0;this.cursor=false;
  }
  get scale(){return portrait.matches?1.09:1.32}
  get width(){return portrait.matches?680:1020}
  get origin(){return 800-129*this.scale*this.fold}
  get controls(){
    if(this.phase==='cut')return [
      [578,this.folded?lang('展开','Unfold'):lang('对折','Fold'),178],
      [783,lang('撤销','Undo'),165],
      [1010,lang('送别','Farewell'),218]
    ];
    if(this.phase==='remember')return [[655,lang('再递一次','Reprise'),226],[944,lang('化蝶','Take flight'),221]];
    return [];
  }
  hitButton(x,y){return this.controls.findIndex(([cx,,w])=>Math.abs(y-810)<49&&Math.abs(x-cx)<w*.5+5)}
  cut(i){
    if(i<0)return;
    this.history.push(i);this.mask^=1<<i;this.choice=i;this.sound('wood');
    this.snip=this.mask&(1<<i)?{at:this.time,x:this.origin,id:i,scale:this.scale,folded:this.folded}:null;
    this.flash=.65;
  }
  command(i){
    if(this.phase==='cut'){
      if(i===0){this.folded=!this.folded;this.sound('wood')}
      if(i===1&&this.history.length){this.mask^=1<<this.history.pop();this.snip=null;this.sound('wood')}
      if(i===2){this.folded=false;this.fold=0;this.actEnd('',.86)}
    }else if(this.phase==='remember'){
      if(i===0)this.resetOffer();
      if(i===1)this.actEnd('',.95);
    }
  }
  choose(i){
    this.route=i;this.offerFrom={...this.paper};this.phaseTo(1,'farewell','');
    this.sound('light');
  }
  edge(k){
    const d=['KeyA','ArrowLeft','KeyW','ArrowUp'].includes(k)?-1:['KeyD','ArrowRight','KeyS','ArrowDown'].includes(k)?1:0;
    if(this.phase==='cut'){
      if(d){this.cursor=true;this.choice=(this.choice+d+7)%7}
      if(k==='KeyJ')this.cut(this.choice);
      if(k==='KeyL')this.command(0);
      if(k==='KeyK')this.command(1);
      if(['Space','Enter','NumpadEnter'].includes(k))this.command(2);
    }else if(this.phase==='offer'){
      if(d){this.cursor=true;this.choice=(this.choice+d+3)%3;this.goalPaper=pins[this.choice]}
      if(actionKeys.includes(k))this.choose(this.choice);
    }else if(this.phase==='remember'){
      if(k==='KeyK'||d<0)this.command(0);
      else if(actionKeys.includes(k)||d>0)this.command(1);
    }
  }
  down(x,y){
    const button=this.hitButton(x,y);
    if(button>=0){this.drag=null;this.command(button);return}
    if(this.phase==='cut'){
      this.cursor=false;this.cut(locateCut((x-this.origin)/this.scale,(y-390)/this.scale,this.fold));
    }else if(this.phase==='offer'){
      this.cursor=false;this.moved(x,y);
    }else if(this.phase==='seek')this.aimAt(x,y);
  }
  aimAt(x,y){this.aim=pt(clamp(x,539,1061),clamp(y,170,687));this.touched=true}
  moved(x,y){
    if(this.phase==='offer'){
      this.goalPaper=pt(clamp(x,680,1015),clamp(y,303,590));
      this.pick=pins.findIndex((p,i)=>
        dist(pt(x,y),p)<87||Math.abs(x-tagPoint(i).x)<85&&Math.abs(y-tagPoint(i).y)<46);
    }else if(this.phase==='seek')this.aimAt(x,y);
  }
  up(x,y){
    if(this.phase!=='offer')return;
    if(this.pick!==-1)this.choose(this.pick);
    else this.goalPaper={...hand};
  }
  cancelAction(){if(this.phase==='offer'){this.goalPaper={...hand};this.pick=-1}}
  tick(dt,keys){
    if(this.phase==='cut'){
      this.fold=toward(this.fold,+this.folded,this.reduced?1:dt*2.6);return;
    }
    if(this.phase==='offer'){
      this.paper=lerp(this.paper,this.goalPaper,1-Math.exp(-dt*20));return;
    }
    if(this.phase==='farewell'){
      if(this.age>4.9)this.phaseTo(2,'remember','');return;
    }
    if(this.phase==='seek'){
      const dx=horizontal(keys),dy=vertical(keys);
      if(dx||dy)this.aimAt(this.aim.x+dx*dt*345,this.aim.y+dy*dt*345);
      this.pace=dist(this.me,this.aim)*8;this.me=lerp(this.me,this.aim,1-Math.exp(-dt*8));
      const r=dist(this.me,this.gold);
      if(this.touched&&r<157&&this.pace>495&&this.shy){
        this.shy=false;this.scare=1.22;this.sound('water');
      }
      if(dist(this.me,this.other)<111&&this.wrong<=0){
        this.wrong=1.65;this.sound('wood');
      }
      this.wrong=Math.max(0,this.wrong-dt);this.scare=Math.max(0,this.scare-dt);
      const t=this.reduced?0:this.time;
      this.other=lerp(this.other,pt(this.wrong>.75?758:980+21*Math.sin(t),851-this.home.y+19*Math.cos(t*1.5)),1-Math.exp(-dt*4));
      this.gold=lerp(this.gold,pt(this.scare>.4?720:this.home.x+24*Math.sin(t),this.home.y+24*Math.cos(t*1.4)),1-Math.exp(-dt*4));
      this.near=this.touched&&r<181&&this.pace<180&&!this.scare?this.near+dt:0;
      if(this.near>.63){
        this.phaseTo(1,'together','');this.from={...this.me};this.goldFrom={...this.gold};this.sound('light');
      }
    }else if(this.phase==='together'&&this.age>3.75)this.actEnd('',.75);
  }
  detail(){
    return {edition:'paper',mask:this.mask,folded:this.folded,route:this.route,
      mateX:990,cameraActor:pt(592,520),cameraCompanion:pt(1008,525),cameraFocus:pt(800,390),
      pins,red:this.me,gold:this.gold,decoy:this.other,joined:this.phase==='together'};
  }
  paint(c){
    const t=this.reduced?0:this.time;
    if(this.act===0)this.paintPaper(c,t);
    if(this.act===1)this.paintFarewell(c,t);
    if(this.act===2)this.paintFlight(c,t);
    const buttons=this.controls;
    const wash=c.createLinearGradient(0,buttons.length?597:662,0,900);
    wash.addColorStop(0,'#161a2000');wash.addColorStop(.54,'#17151497');wash.addColorStop(1,'#0e100bd1');
    c.fillStyle=wash;c.fillRect(0,590,1600,310);
    if(!this.transition&&!this.done){
      label(c,this.caption(),800,buttons.length?699:798,portrait.matches?36:coarse.matches?37:31,this.width);
      buttons.forEach(([x,title,w],i)=>{
        c.save();c.beginPath();c.roundRect(x-w/2,770,w,80,42);
        c.fillStyle=i===buttons.length-1?'#a3331ff2':'#20291fc7';
        if(i===1&&this.phase==='cut'&&!this.history.length)c.globalAlpha=.52;
        c.fill();c.strokeStyle='#ffdf99c7';c.lineWidth=2;c.stroke();
        label(c,title,x,811,34,w-25);c.restore();
      });
    }
    if(this.transition&&!this.done&&this.act<2){
      c.fillStyle='rgba(255,232,182,'+(1-this.transition.left/this.transition.span)*.66+')';c.fillRect(0,0,1600,900);
    }
  }
  caption(){
    if(this.phase==='cut'){
      if(this.flash>0&&this.snip)return lang('一剪，两处透光','One cut, two openings');
      if(!coarse.matches)return lang('点剪虚线　·　方向键选纹，J 剪，回车送别','Tap a shape or use arrows · J cut · Enter continue');
      return this.folded?lang('剪一处，再展开','Make a cut, then unfold'):lang('点剪虚线，看看另一边','Tap a pattern and watch the other wing');
    }
    if(this.phase==='offer')return coarse.matches?lang('拖动红蝶，替英台送别','Drag her butterfly to say goodbye'):lang('拖蝶送别　·　左右选择，回车落手','Drag the butterfly · ← → choose · Enter');
    if(this.phase==='farewell')return lang(...lines[this.route][this.age>2.3?1:0]);
    if(this.phase==='remember')return lang('他看见了蝶，没读懂她的心。','He saw the wings. He missed her meaning.');
    if(this.phase==='together')return lang('这一回，认得你了。','This time, I know you.');
    if(this.scare)return lang('慢一点，等它回头','Slow down. Let it turn.');
    if(this.wrong)return lang('再看看，哪里透着光？','Look again. Which cuts let the light through?');
    return lang('寻到同纹的金蝶，停一停','Find the matching wings. Hold still.');
  }
  paintPaper(c,t){
    const g=c.createRadialGradient(800,380,15,800,380,580);
    g.addColorStop(0,'#fff4ced9');g.addColorStop(.64,'#ffebbf94');g.addColorStop(1,'#f6d08d00');
    c.fillStyle=g;c.fillRect(100,0,1400,900);
    c.save();c.shadowColor='#39140865';c.shadowBlur=14;c.shadowOffsetY=9;
    butterfly(c,this.origin,390,this.scale,this.mask,{edit:true,fold:this.fold,selected:this.cursor?this.choice:-1});c.restore();
    if(this.snip&&!this.reduced){
      const {at,x,id,scale,folded}=this.snip,u=(this.time-at)/.86;
      if(u<1)paperChip(c,id,x,390,scale,folded,u);
    }
    if(this.fold>.94){
      c.save();c.setLineDash([8,7]);line(c,this.origin,164,this.origin,621,'#7039199c',2);c.restore();
    }
  }
  paintFarewell(c,t){
    const offer=this.phase==='offer',r=this.route;
    const elapsed=offer?0:this.phase==='remember'?5.6:this.age;
    const reach=ease(elapsed/.65),take=ease((elapsed-1.5)/.82),leave=ease((elapsed-3.15)/1.55);
    const bow=Math.sin(Math.PI*ease((elapsed-2)/1.18));
    const herX=970+leave*54,hisX=616-leave*73;
    const stageY=717;
    let pin=offer?this.paper:lerp(this.offerFrom,pins[r],reach);
    const lifting=offer?clamp((440-pin.y)/118,0,1):r===1?reach:0;
    // Give the book or borrow the light with the right wrist. Keep the grips within arm length.
    const hisHand=pt(hisX+96+lifting*46,535-lifting*138+5*Math.sin(t*2)+9*bow);
    const herHand=pt(herX+clamp(pin.x-970,-151,19),clamp(pin.y+14,383,571));
    if(!offer){
      if(r===0)pin=lerp(pin,pt(hisHand.x,hisHand.y-16),take);
      if(r===1)pin=lerp(pin,pt(hisHand.x+25,hisHand.y-30),take);
      if(r===2)pin=lerp(pin,pt(herX+7,553),take);
      if(r!==2)Object.assign(herHand,lerp(herHand,pt(herX-71,533),ease((elapsed-2.5)/1.13)));
    }
    const beam=c.createRadialGradient(pin.x,pin.y,0,pin.x,pin.y,136+lifting*90);
    beam.addColorStop(0,'#fff9c3e8');beam.addColorStop(1,'#ffe69b00');
    c.fillStyle=beam;c.fillRect(pin.x-240,pin.y-240,480,480);
    if(lifting>.03){
      c.save();c.globalAlpha=.33*lifting;butterfly(c,800,215,.48,this.mask);c.restore();
    }
    oval(c,hisX,719,72,7,'#47301762');oval(c,herX,719,68,7,'#47301762');
    const pace=leave>0&&leave<1?117:0;
    const hero=this.renderActor(c,'hero',hisX,stageY,426,{
      facing:1,front:hisHand,lean:1.7+7*bow-lifting*3,reach:.7,speed:-pace,stride:-leave*5,time:t
    });
    const partner=this.renderActor(c,'partner',herX,stageY,405,{
      facing:-1,front:herHand,lean:-2+lifting*1.6+3*leave,speed:pace,stride:leave*5,time:t
    });
    const hp=hero?.front||hisHand,wp=partner?.front||herHand;
    if(lifting<.92){
      c.save();c.globalAlpha=1-lifting;
      book(c,hp.x,hp.y,-.16+bow*.22);c.restore();
    }
    const wingScale=(offer?.225:.225-take*(r===2?.15:.08));
    if(offer||reach<1) {
      line(c,wp.x,wp.y,pin.x,pin.y,'#862e1c',2.6);
      glint(c,wp.x,wp.y,5);
    }
    if(offer){
      pins.forEach((p,i)=>{
        const selected=this.pick===i||this.cursor&&i===this.choice;
        const k=t*2+i;
        c.save();c.globalAlpha=selected?1:.83;
        light(c,p.x,p.y,selected?48:34,k,'#79341e');light(c,p.x,p.y,selected?44:30,k,'#fff3ba');
        const {x:tx,y:ty}=tagPoint(i);
        c.fillStyle=selected?'#9e2a16ed':'#382314c7';c.beginPath();c.roundRect(tx-82,ty-25,164,50,25);c.fill();
        label(c,lang(...poses[i]),tx,ty,29,146);c.restore();
      });
    }
    c.save();c.shadowBlur=8;c.shadowColor='#63311083';
    butterfly(c,pin.x,pin.y,wingScale,this.mask,{tilt:.15*Math.sin(t*1.4),beat:.89+.11*Math.cos(t*4)});c.restore();
    if(!offer&&take>0&&r===2){
      c.save();c.globalAlpha=take;glint(c,wp.x,wp.y,11);c.restore();
    }
  }
  paintFlight(c,t){
    const paired=this.phase==='together',k=paired?ease(this.age/2.1):0;
    // Carry the mark from the chosen hand, sleeve or book into the moonlit scene.
    const launch=[pt(639,515),pt(692,381),pt(1031,552)][this.route];
    const a=paired?lerp(this.from,pt(702+Math.cos(t*1.3)*35,387+Math.sin(t*2)*29),k):lerp(launch,this.me,ease(this.age/.82));
    const b=paired?lerp(this.goldFrom,pt(886+Math.cos(t*1.3)*35,339+Math.sin(t*2)*29),k):this.gold;
    c.save();c.shadowColor='#36170699';c.shadowBlur=11;c.shadowOffsetY=5;
    const flap=this.reduced?1:.85+.15*Math.sin(t*6.5);
    if(k<1){
      c.save();c.globalAlpha=1-k;
      butterfly(c,this.other.x+240*k,this.other.y-150*k,.32,this.mask^127,{gold:true,beat:.8+.2*Math.cos(t*5.3),tilt:.17*Math.cos(t*1.7)});
      c.restore();
    }
    butterfly(c,b.x,b.y,.32,this.mask,{gold:true,beat:paired?flap:.85+.15*Math.cos(t*6.4),tilt:.2*Math.sin(t*2)});
    butterfly(c,a.x,a.y,.32,this.mask,{beat:flap,tilt:-.13*Math.cos(t*2)});c.restore();
    if(paired)for(let i=0;i<17;i++){
      const x=(i*73)%350+620,y=620-(i*59+t*43)%415;
      glint(c,x,y,2+Math.sin(t*2+i)*1.5);
    }
  }
}
