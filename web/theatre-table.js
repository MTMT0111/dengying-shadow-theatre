import {Stage,floor,horizontal,vertical,actionKeys} from './theatre-base.js';
import {pt,clamp,toward,line,curve,oval,path,leaf,lantern,light,glint,directions,cream,ink,gold,jade,red} from './theatre-ink.js';

const mainKey=code=>actionKeys.includes(code)||code==='KeyJ';
const highKey=code=>code==='ArrowUp'||code==='KeyW'||code==='KeyK';
const lowKey=code=>code==='ArrowDown'||code==='KeyS';
const tones=['#ebc65f','#62b6a8','#dc887e','#b79bcb'];
const songs=[[0,2,1],[2,1,3,0],[1,3,0,2,1]];
const show=(c,x,y,r,t,color=gold)=>{light(c,x,y,r,t,color);glint(c,x,y,3,color);};

function paper(c,x,y,angle,scale=1){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);
  path(c,[[-24,-17],[22,-20],[26,15],[-17,20]],'#f2d991',ink,2);
  for(let j=0;j<3;j++){line(c,-14,-10+j*9,15,-12+j*9,'#a57045',1.3);oval(c,-7+j*6,-9+j*8,3,2,ink);}
  c.restore();
}
function kerchief(c,x,y,t){
  c.save();c.translate(x,y);c.rotate(Math.sin(t*3)*.12);
  path(c,[[-21,-10],[9,-19],[30,-3],[9,5],[-3,20],[-13,4]],'#b9554c',ink,2);
  curve(c,[-16,-8],[-5,-13],[8,-16],[17,-10],gold,2);
  for(let i=0;i<4;i++)line(c,-4+i*3,15-i*2,-6+i*3,23-i*2,gold,1.1);
  c.restore();
}
function grass(c,x,y,cut,breeze){
  for(let j=-2;j<=2;j++){
    const h=cut?7:24+7*(2-Math.abs(j)),tip=x+j*10+Math.sin(breeze+j)*3;
    curve(c,[x+j*4,y],[x+j*6,y-8],[tip,y-h+7],[tip,y-h],cut?'#8e854c':'#46664c',2.6);
    if(!cut){leaf(c,tip,y-h*.64,.43,j<0?-1:1,'#77914e');leaf(c,tip,y-h*.90,.31,j<0?1:-1,'#9aab63');}
  }
}
function basket(c,x,y,n){
  curve(c,[x-22,y],[x-20,y-35],[x+19,y-36],[x+23,y],ink,3);
  for(let i=0;i<n;i++)grass(c,x-9+i*7,y-2,false,i);
  path(c,[[x-28,y-3],[x+28,y-3],[x+20,y+20],[x-18,y+20]],'#a67b47',ink,2.5);
  for(let i=-14;i<=14;i+=7){line(c,x+i-5,y,x+i+4,y+17,'#deba76',1.2);line(c,x+i+6,y,x+i-2,y+17,'#deba76',1);}
}
function ingot(c,x,y){
  path(c,[[x-23,y-5],[x-13,y],[x-7,y-9],[x+8,y-9],[x+14,y],[x+23,y-5],[x+15,y+12],[x-15,y+12]],'#dcb04a',ink,2.4);
  line(c,x-12,y+6,x+13,y+6,'#ffe09a',2);
}
function halfSeal(c,x,y,angle,side,scale=1){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(scale*side,scale);
  c.beginPath();c.arc(0,0,22,-Math.PI/2,Math.PI/2);c.lineTo(0,11);c.lineTo(6,5);c.lineTo(-3,-3);c.lineTo(0,-9);c.closePath();
  c.fillStyle='#438e80';c.fill();c.strokeStyle=ink;c.lineWidth=2;c.stroke();
  curve(c,[3,-15],[19,-14],[20,9],[5,14],cream,1.7);glint(c,11,-4,3.3,gold);
  c.restore();
}
function windowLattice(c,x,base,open){
  const top=base-216,w=62;
  for(const side of [-1,1]){
    line(c,x+side*w,base-3,x+side*w,floor,ink,7);
    line(c,x+side*w-10,floor-1,x+side*w+10,floor-1,'#805538',4);
  }
  path(c,[[x-w,top],[x+w,top],[x+w,base],[x-w,base]],'#8b625348','#795c45',4);
  const leafWidth=(1-open)*48+9;
  for(const side of [-1,1]){
    c.save();c.translate(x+side*w,0);c.scale(-side,1);
    path(c,[[0,top+5],[leafWidth,top+16*open+5],[leafWidth,base-8],[0,base-3]],'#a27449','#5d4534',2.8);
    for(let j=1;j<4;j++)line(c,leafWidth*j/4,top+10,leafWidth*j/4,base-9,'#e3bd82',1.4);
    for(let j=1;j<6;j++){
      const y=top+j*30;
      line(c,1,y,leafWidth-1,y,'#d4a575',2);
      path(c,[[leafWidth*.5,y-12],[leafWidth*.84,y],[leafWidth*.5,y+12],[leafWidth*.16,y]],null,'#dfbb7b',1.5);
    }
    path(c,[[3,base-36],[leafWidth-3,base-35],[leafWidth-3,base-13],[3,base-12]],'#805741',gold,1);
    c.restore();
  }
  path(c,[[x-w-10,top-12],[x-w+4,top-7],[x+w-4,top-7],[x+w+10,top-12],[x+w+5,top+1],[x-w-5,top+1]],'#80563b',ink,2.5);
}
function caveGate(c,x,open){
  const top=floor-277,y=floor-84-113*open;
  line(c,x-84,top+14,x-84,floor,ink,10);line(c,x+86,top+14,x+86,floor,ink,10);
  path(c,[[x-100,top+14],[x-75,top],[x+73,top],[x+105,top+14]],'#775139',ink,3);
  const cloth='#9a5c47';
  path(c,[[x-78,top+16],[x+77,top+16],[x+75,top+29],[x+49,top+24],[x+24,top+30],
    [x,top+24],[x-27,top+30],[x-52,top+24],[x-77,top+29]],cloth,ink,1.7);
  for(const side of [-1,1]){
    line(c,x+side*82,top+38,x+side*82,floor-9,'#c19b64',2);
    path(c,[[x+side*85,top+24],[x+side*74,top+41],[x+side*76,top+73],[x+side*82,top+67]],cloth,ink,1.4);
  }
  for(const side of [-1,1]){
    const width=14+(1-open)*63;const edge=x+side*82;
    path(c,[[edge,top+18],[edge-side*width,top+20],[edge-side*width, floor-8],[edge,floor-3]],'#947051',ink,3);
    for(let i=1;i<=3;i++)line(c,edge-side*i*width/4,top+24,edge-side*i*width/4,floor-11,'#b9915c',1.5);
  }
  line(c,x-63,y,x+65,y-(open*42),'#6c4737',7);line(c,x-61,y-2,x+64,y-open*42-2,'#c39d65',2);
}

// Both plays keep the stage coordinates, free walking and physical pointer capture used by the host.
class Field extends Stage{
  resetAt(x){
    this.playerX=x;this.face=1;this.walkSpeed=0;this.goal=null;this.depth=0;this.depthGoal=0;
    this.slowCamera=clamp(x-710,0,450);this.queued=false;this.touchHeld=false;
    this.handTime=0;this.reject=0;this.gesture=null;this.lastGoal=null;
  }
  setTask(n,phase,x,y){
    this.phaseTo(n,phase,'');this.focus=pt(x,y);this.queued=false;
    this.touchHeld=false;this.lastGoal=null;this.lock=.12;
  }
  inReach(radius=123){return Math.abs(this.playerX-this.focus.x)<radius+(this.assisted?40:0);}
  reach(x,y){return Math.abs(x-this.screen(this.focus.x))<(this.assisted?145:105)&&Math.abs(y-this.focus.y)<115;}
  order(x,y){
    if(this.reach(x,y)){this.queued=true;this.go(this.focus.x);if(this.inReach()&&!this.lock)this.action();return;}
    this.queued=false;this.go(x+this.slowCamera);
    if(y>610)this.depthGoal=clamp(y-floor,-34,25);
  }
  down(x,y){this.touchHeld=true;this.order(x,y);}
  up(){this.touchHeld=false;}
  cancelAction(){this.queued=false;this.touchHeld=false;this.gesture=null;}
  edge(code){if(mainKey(code)&&!this.lock&&this.inReach())this.action();}
  tickBase(dt,held,speed=235){
    this.handTime=Math.max(0,this.handTime-dt);this.reject=Math.max(0,this.reject-dt);
    if(horizontal(held))this.queued=false;
    if(this.queued)this.go(this.focus.x);
    this.walk(dt,held,speed);
    const axial=vertical(held);
    if(axial)this.depthGoal=clamp(this.depthGoal+axial*dt*81,-34,25);
    this.depth=toward(this.depth,this.depthGoal,135*dt);
    if(this.queued&&this.inReach()&&!this.lock){
      this.queued=false;this.goal=null;this.action();
    }
  }
  hero(c,pose={}){
    c.save();c.translate(0,this.depth);const h=this.player(c,pose);c.restore();
    return pt(h.x,h.y+this.depth);
  }
  mark(c){
    if(this.done||this.transition)return;
    this.guide(c);
    if(this.reject>0)light(c,this.screen(this.focus.x),this.focus.y,38,this.time,red);
  }
  bad(){this.reject=.42;this.sound('wood');}
}

class Qin extends Field {
  begin(){
    this.resetAt([335,1780,330][this.act]);
    this.pages??=0;this.shutters??=0;this.answers??=0;this.wrong??=0;this.received??=false;
    this.pageCount=0;this.openCount=0;this.openAmounts=[0,0,0];this.songIndex=0;this.selected=0;
    this.pulse=0;this.afterNote=0;this.lastTone=-1;this.carry=false;this.pulseClock=0;this.lastBeat=-1;
    this.qinX=[505,1590,670][this.act];this.windowX=[1430,895,1620][this.act];
    this.mate=this.windowX+130;this.mateX=this.mate;
    if(this.act===0)this.findPage();
    else if(this.act===1)this.nextShutter();
    else this.setTask(0,'redSilk',this.windowX,510);
  }
  flyingPage(i){
    const x=[740,1260,1795][i],t=this.time*1.7+i*2.1;
    return pt(x+Math.sin(t)*50,545+Math.sin(t*1.5)*32);
  }
  findPage(){
    const p=this.flyingPage(this.pageCount);this.setTask(this.pageCount,'gather',p.x,p.y);
  }
  shutterWorld(i){return [1430,895,410][i];}
  nextShutter(){
    this.setTask(this.openCount,'lattice',this.shutterWorld(this.openCount),530);
  }
  goQin(step){this.setTask(step,'goQin',this.qinX,573);}
  strings(){return [-161,-54,54,161].map(dx=>this.qinX+dx);}
  updateNote(){this.focus=pt(this.strings()[songs[this.act][this.songIndex]],540);}
  startPhrase(){
    this.setTask(this.step+1,'phrase',this.qinX,540);
    this.songIndex=0;this.selected=0;this.pulseClock=0;this.lastBeat=-1;this.updateNote();this.face=1;
  }
  pulseNumber(){return this.pulseClock/([1.32,1.06,.92][this.act]);}
  beat(){return this.pulseNumber()%1;}
  strike(i){
    if(this.phase!=='phrase'||this.transition||i<0||i>3||this.lock||this.afterNote>0)return;
    this.selected=i;
    const stringX=this.strings()[i],gap=stringX-this.playerX;
    if(Math.abs(gap)>128){this.go(stringX-Math.sign(gap)*78);return;}
    this.goal=null;this.heading(stringX);this.lastTone=i;this.handTime=.35;this.pulse=1;this.sound('qin'+i);
    const expected=songs[this.act][this.songIndex];
    const beatNumber=Math.floor(this.pulseNumber());
    const timed=Math.abs(this.beat()-.56)<(this.assisted?.49:.32);
    if(beatNumber===this.lastBeat){this.afterNote=.10;return;}
    if(i!==expected||!timed){this.wrong++;this.reject=.35;this.afterNote=.16;return;}
    this.lastBeat=beatNumber;
    this.answers++;this.songIndex++;this.afterNote=.24;
    if(this.songIndex<songs[this.act].length){this.updateNote();return;}
    if(this.act<2){this.actEnd('');return;}
    this.setTask(this.step+1,'meet',this.windowX,498);
  }
  action(){
    this.queued=false;this.goal=null;if(this.lock)return;
    if(this.phase==='gather'){
      this.handTime=.48;this.pageCount++;this.pages++;this.sound('light');
      if(this.pageCount===3)this.goQin(3);else this.findPage();
    }else if(this.phase==='lattice'){
      // Each push moves a physical leaf of the window. Holding or dragging moves it continuously.
      this.pushWindow(.18);
    }else if(this.phase==='redSilk'){
      this.carry=true;this.handTime=.46;this.sound('light');this.goQin(1);
    }else if(this.phase==='goQin')this.startPhrase();
    else if(this.phase==='phrase')this.strike(this.selected);
    else if(this.phase==='meet'){
      this.received=true;this.sound('light');this.actEnd('',1.55);
    }
  }
  pushWindow(n){
    if(this.phase!=='lattice'||!this.inReach()||this.lock)return;
    this.progress=clamp(this.progress+n,0,1);this.openAmounts[this.openCount]=this.progress;this.handTime=.23;
    if(this.progress<1)return;
    this.shutters++;this.openCount++;this.sound('qin'+(this.openCount-1));this.pulse=1;
    if(this.openCount<3)this.nextShutter();else this.goQin(3);
  }
  edge(code){
    if(this.phase==='phrase'){
      const digit=/^(?:Digit|Numpad)([1-4])$/.exec(code);
      if(digit)this.strike(Number(digit[1])-1);
      else if(highKey(code))this.selected=(this.selected+1)%4;
      else if(lowKey(code))this.selected=(this.selected+3)%4;
      else if(mainKey(code))this.strike(this.selected);return;
    }
    super.edge(code);
  }
  down(x,y){
    if(this.phase==='phrase'&&y>445&&y<646){
      const options=this.strings().map(v=>this.screen(v));
      let i=options.findIndex(v=>Math.abs(x-v)<51);
      if(i>=0){
        this.queued=false;this.heldString=i;this.selected=i;return;
      }
    }
    this.heldString=-1;super.down(x,y);
  }
  moved(x,y,dx,dy){if(this.phase==='lattice'&&this.touchHeld)this.pushWindow((Math.abs(dx)+Math.abs(dy)*.45)/155);}
  up(x,y){
    if(this.phase==='phrase'&&this.heldString>=0&&Math.abs(x-this.screen(this.strings()[this.heldString]))<75)this.strike(this.heldString);
    this.heldString=-1;super.up();
  }
  cancelAction(){super.cancelAction();this.heldString=-1;}
  tick(dt,held){
    this.pulse=Math.max(0,this.pulse-dt*1.55);this.afterNote=Math.max(0,this.afterNote-dt);this.pulseClock+=dt;
    if(this.phase==='gather')this.focus=this.flyingPage(this.pageCount);
    this.tickBase(dt,held);
    if(this.phase==='lattice'&&this.inReach()&&(this.touchHeld||[...held].some(mainKey)))this.pushWindow(dt*.72);
    const target=this.phase==='meet'?this.windowX+22:this.windowX+130-this.openCount*32;
    this.mate=toward(this.mate,target,110*dt);
  }
  paintQin(c){
    const x=this.screen(this.qinX), top=542;
    line(c,x-175,top+33,x-184,floor,ink,9);line(c,x+174,top+33,x+180,floor,ink,9);
    path(c,[[x-233,top+2],[x-209,top-10],[x-120,top-12],[x+206,top-10],[x+231,top+2],[x+216,top+36],[x-216,top+36]],'#81513b',ink,3);
    for(let i=0;i<7;i++){
      const y=top+i*4.2,amp=this.pulse*(Math.sin(this.pulse*27))*((this.lastTone+1)%7===i?8:0);
      curve(c,[x-216,y],[x-69,y+amp],[x+95,y+amp],[x+214,y-1],cream,1.15);
    }
    this.strings().forEach((world,i)=>{
      const u=this.screen(world);
      glint(c,u,top+30,4.5,tones[i]);
      if(this.phase==='phrase'){
        oval(c,u,top-3,12,5,tones[i],ink,1.5);
        if(i===this.selected)curve(c,[u-11,top+44],[u-3,top+50],[u+3,top+50],[u+11,top+44],gold,2);
      }
    });
    if(this.phase==='phrase'&&!this.transition){
      const i=songs[this.act][this.songIndex],u=this.screen(this.strings()[i]),beat=this.beat();
      const size=11+Math.abs(beat-.56)*60;
      show(c,u,top-4,size,this.time,Math.abs(beat-.56)<.32?cream:tones[i]);
      songs[this.act].forEach((n,j)=>oval(c,x-43+j*20,top-38,j===this.songIndex?5:3.5,3.5,j<this.songIndex?gold:tones[n],ink,1));
    }
  }
  paint(c){
    const mate=this.screen(this.mate),hero=this.screen(this.playerX);
    const windowOpen=this.act===0?.20:this.act===1?this.openAmounts[1]:(this.phase==='meet'||this.done||this.transition)?1:.47;
    windowLattice(c,this.screen(this.windowX),673,windowOpen);
    if(this.act===1)for(let i=0;i<3;i++){if(i===1)continue;windowLattice(c,this.screen(this.shutterWorld(i)),673,this.openAmounts[i]);}
    this.partner(c,this.mate,{front:pt(mate-56,493),height:302});
    if(this.act===2&&!this.carry&&!this.received)kerchief(c,mate-60,482,this.time);
    if(this.act===0)for(let i=this.pageCount;i<3;i++){const p=this.flyingPage(i);paper(c,this.screen(p.x),p.y,Math.sin(this.time*2+i)*.27,.8);}
    this.paintQin(c);
    const note=this.phase==='phrase'?this.screen(this.strings()[this.selected]):this.screen(this.focus.x);
    const near=Math.abs(note-hero)<200;
    const arm=this.phase==='phrase'||this.handTime>0||this.phase==='lattice'&&this.inReach();
    const front=this.received?pt(hero+clamp(mate-56-hero,-120,120),491):arm&&near?pt(hero+clamp(note-hero,-128,128),this.phase==='lattice'?519:534):undefined;
    const hand=this.hero(c,{front:front||pt(hero+this.face*(72+6*Math.sin(this.stride)),541),height:329});
    if(this.carry||this.received)kerchief(c,hand.x+4,hand.y+6,this.time);
    else if(this.act===0&&this.pageCount>0&&this.phase!=='phrase')paper(c,hand.x+4,hand.y+1,-.22,.58);
    if(this.pulse>0&&this.lastTone>=0){const x=this.screen(this.qinX);curve(c,[x+145,511],[x+228,438],[mate-96,425],[mate-45,461],tones[this.lastTone],1+this.pulse*2);}
    if(this.phase!=='phrase')this.mark(c);
  }
  detail(){return {index:this.songIndex,expected:songs[this.act][this.songIndex]??-1,
    options:this.strings().map(v=>this.screen(v)),beat:this.beat(),pages:this.pages,opened:this.shutters,answered:this.answers,
    errors:this.wrong,hanky:this.received,gesture:this.phase==='lattice'?'push':null};}
}

class Slope extends Field{
  begin(){
    this.resetAt([365,495,450][this.act]);
    this.cut??=0;this.refusals??=0;this.verified??=0;this.matched??=false;this.accompanied??=false;this.tokens??=0;
    this.bunch=0;this.goldFall=-1;this.goldFrom=1270;this.bar=this.act===2?0:1;
    this.angle=3;this.angleShown=3;this.hasHalf=false;this.rattle=0;this.stitch=0;this.entered=false;
    this.traced??=0;this.clasped??=false;this.dropped=false;this.cutTime=0;this.cutAt=0;
    this.mate=[1730,1310,1485][this.act];this.mateStride=0;this.mateSpeed=0;this.mateFace=-1;
    this.gateX=[485,545,490][this.act];this.lampX=655;
    if(this.act===0)this.herb();
    else if(this.act===1)this.setTask(0,'parley',this.mate-65,519);
    else this.setTask(0,'pledge',this.mate-68,501);
  }
  herb(){
    const plants=[715,1245,1800];
    this.setTask(this.bunch,'harvest',plants[this.bunch],655);
  }
  edge(code){
    if(this.phase==='fit'&&this.inReach()&&!this.lock){
      if(highKey(code)){this.rotate(1);return;}
      if(lowKey(code)){this.rotate(-1);return;}
    }
    super.edge(code);
  }
  rotate(sign){
    this.angle+=sign;this.sound('coin');this.handTime=.30;
  }
  down(x,y){
    if(this.phase==='fit'&&this.inReach()&&!this.lock){
      const dx=x-this.screen(this.focus.x);
      if(Math.abs(dx)<131&&Math.abs(y-this.focus.y)<102){
        this.gesture={dx,slid:false};return;
      }
    }
    super.down(x,y);
  }
  moved(x,y,dx,dy){
    if(this.gesture&&this.phase==='fit'){
      if(!this.gesture.slid&&Math.abs(x-this.drag.fromX)>34){
        this.rotate(x>this.drag.fromX?1:-1);this.gesture.slid=true;
      }return;
    }
    if(this.touchHeld&&this.inReach()&&this.pullDir()){
      const [u,v]=this.pullDir();this.pull(Math.max(0,dx*u+dy*v)/160);
    }
  }
  up(){
    if(this.gesture&&this.phase==='fit'){
      const {dx,slid}=this.gesture;this.gesture=null;
      if(!slid){
        if(dx< -33)this.rotate(-1);else if(dx>33)this.rotate(1);else this.action();
      }
    }
    super.up();
  }
  pullDir(){
    if(this.phase==='harvest')return [this.bunch===1?-1:1,0];
    if(this.phase==='refuse')return [1,0];
    if(this.phase==='clasp')return [-1,0];
    if(this.phase==='shut')return [0,1];
    if(this.phase==='open')return [0,-1];
    return null;
  }
  pull(n){
    if(this.lock||this.transition||!this.inReach())return;
    this.progress=clamp(this.progress+n,0,1);this.handTime=.18;
    if(this.phase==='shut')this.bar=1-this.progress;
    if(this.phase==='open')this.bar=this.progress;
    if(this.progress<1)return;
    if(this.phase==='harvest'){
      this.cutAt=this.focus.x;this.cutTime=.59;this.handTime=.49;this.bunch++;this.cut++;this.sound('wood');
      if(this.bunch===3)this.setTask(3,'basketHome',this.gateX,634);
      else this.herb();
    }else if(this.phase==='refuse'){
      this.refusals++;this.goldFrom=this.mate-65;this.goldFall=0;this.sound('wood');
      this.setTask(2,'shut',this.gateX,546);
    }else if(this.phase==='clasp'){
      this.clasped=true;this.sound('light');
      this.setTask(4,'open',this.gateX,548);
    }else if(this.phase==='shut'){
      this.sound('wood');this.setTask(3,'challenge',this.gateX+38,521);
    }else if(this.phase==='open'){
      this.sound('wood');this.setTask(5,'threshold',this.gateX-140,592);
    }
  }
  action(){
    this.queued=false;this.goal=null;if(this.lock)return;
    if(this.phase==='harvest'){
      this.pull(.14);
    }else if(this.phase==='basketHome'){
      this.dropped=true;this.handTime=.45;this.sound('light');this.trail();
    }else if(this.phase==='trail'){
      this.traced++;this.handTime=.3;this.sound('wood');
      if(this.traced===3)this.actEnd('',1.15);else this.trail();
    }else if(this.phase==='parley'){
      this.handTime=.42;this.sound('coin');this.setTask(1,'refuse',this.mate-69,515);
    }else if(this.pullDir())this.pull(.17);
    else if(this.phase==='challenge'){
      this.tokens++;this.handTime=.4;this.sound('coin');this.actEnd('',1.3);
    }else if(this.phase==='pledge'){
      this.hasHalf=true;this.tokens++;this.handTime=.42;this.sound('coin');
      this.setTask(1,'lamp',this.lampX,497);
    }else if(this.phase==='lamp'){
      this.setTask(2,'fit',this.lampX+33,309);
      this.angle=3;this.angleShown=3;this.sound('light');
    }else if(this.phase==='fit'){
      if((this.angle%4+4)%4!==1){this.rattle=.47;this.bad();return;}
      this.verified++;this.matched=true;this.sound('coin');
      this.setTask(3,'clasp',this.mate-69,518);
    }else if(this.phase==='threshold'){
      // Both actors cross the threshold; arriving alone cannot close the play.
      if(Math.abs(this.mate-this.playerX)>171){this.queued=true;return;}
      this.accompanied=true;this.entered=true;this.sound('light');this.actEnd('',1.6);
    }
  }
  trail(){this.setTask(4+this.traced,'trail', [860,1265,1650][this.traced],670);}
  tick(dt,held){
    this.tickBase(dt,held,215);
    this.cutTime=Math.max(0,this.cutTime-dt);
    this.rattle=Math.max(0,this.rattle-dt);
    this.angleShown=toward(this.angleShown,this.angle,5*dt);
    this.stitch=toward(this.stitch,this.matched?1:0,2*dt);
    if(this.goldFall>=0)this.goldFall=Math.min(1,this.goldFall+1.45*dt);
    if(this.pullDir()&&this.inReach()&&(this.touchHeld||[...held].some(mainKey)))this.pull(dt*.66);
    let next=this.mate;
    if(this.act===0&&this.bunch===3)next=this.dropped?1720:1120;
    if(this.act===1&&this.refusals)next=this.gateX+235;
    if(this.act===2&&this.clasped)next=clamp(this.playerX+(this.playerX<this.mate?103:-103),255,1900);
    const prev=this.mate;this.mate=toward(this.mate,next,225*dt);
    this.mateSpeed=(this.mate-prev)/dt;this.mateStride+=Math.abs(this.mate-prev)*.028;
    this.mateFace=Math.abs(this.mateSpeed)>5?Math.sign(this.mateSpeed):(this.playerX>this.mate?1:-1);
  }
  paintSealPuzzle(c){
    const x=this.screen(this.focus.x),y=this.focus.y,shake=this.rattle?Math.sin(this.rattle*38)*3:0;
    const lamp=this.screen(this.lampX);
    line(c,lamp-6,432,x-48,y+57,'#c296578a',1.4);line(c,lamp+5,432,x+48,y+57,'#c296578a',1.4);
    c.save();c.translate(x,y);c.scale(1.46,1.46);
    oval(c,0,0,56,54,'#422f29ca','#c49f63',2.3);
    for(let i=0;i<4;i++){const a=i*Math.PI/2;glint(c,Math.cos(a)*50,Math.sin(a)*48,3,gold);}
    // The upright half on the left exposes the jagged break and both engraved lines.
    halfSeal(c,-3,0,0,-1,1.5);halfSeal(c,7+shake,0,(this.angleShown-1)*Math.PI/2,1,1.5);
    for(const side of [-1,1]){const a=side*65;oval(c,a,0,12,12,'#b18b54',ink,1.8);
      path(c,[[a+side*5,0],[a-side*3,-5],[a-side*3,5]],cream,null);}
    c.restore();
  }
  paint(c){
    const hx=this.screen(this.playerX),mx=this.screen(this.mate),gate=this.screen(this.gateX);
    if(this.act===2){
      line(c,this.screen(this.lampX)-30,425,this.screen(this.lampX)-30,floor,ink,5);
      line(c,this.screen(this.lampX)-34,426,this.screen(this.lampX)+5,426,ink,5);
      lantern(c,this.screen(this.lampX),462,.78,this.time);
    }
    caveGate(c,gate,this.bar);
    if(this.act===0){
      [715,1245,1800].forEach((x,i)=>{for(const d of [-25,0,24])grass(c,this.screen(x)+d,681+(d===0?0:8),i<this.bunch,this.time*2+d);});
      if(this.bunch===3)basket(c,gate+18,floor-22,this.dropped?3:0);
      if(this.dropped)for(let i=0;i<3;i++){
        const x=this.screen([860,1265,1650][i]),color=i<this.traced?'#a87b4a':'#4e3a308f';
        for(let j=0;j<4;j++){
          c.save();c.translate(x-27+j*17,665+j%2*11);c.rotate(-1.12);
          oval(c,0,-3,4.7,10,color);oval(c,0,9,3.9,3,color);c.restore();
        }
      }
    }
    if(this.goldFall>=0){
      const f=this.goldFall,x=this.screen(this.goldFrom)+37+f*110;
      ingot(c,x,479+f*206-Math.sin(f*Math.PI)*62);
    }
    const near=this.inReach(),p=this.phase;
    const reach=this.act===1&&(p==='parley'||p==='refuse')||this.act===2&&(p==='pledge'||p==='clasp');
    const mateHand=pt(mx+this.mateFace*(reach?76:57),reach?501:537);
    this.partner(c,this.mate,{front:mateHand,height:320,facing:this.mateFace,mirror:this.mateFace>0,
      stride:this.mateStride,speed:this.mateSpeed,lean:this.mateSpeed*.009});
    if(p==='refuse')ingot(c,mateHand.x,mateHand.y);
    if(p==='pledge')halfSeal(c,mateHand.x-2,mateHand.y,0,-1,.9);
    const signing=this.handTime>0||near&&this.pullDir();
    const y=p==='harvest'&&signing?619:signing?520-35*(this.progress||0):540;
    const side=(p==='refuse'||p==='shut')&&near?1:this.face;
    const reachLen=p==='refuse'&&near?66+66*this.progress:signing?103:66;
    const hand=this.hero(c,{front:pt(hx+side*reachLen,y),height:326,lean:p==='harvest'&&signing?9:this.walkSpeed*.008});
    if(this.act===0){if(!this.dropped)basket(c,hx-side*34,floor-115+this.depth,this.bunch);
      if(this.cutTime>0){
        const v=1-this.cutTime/.59,x=this.screen(this.cutAt)*(1-v)+(hx-side*34)*v;
        const y=655*(1-v)+(floor-122+this.depth)*v-68*Math.sin(Math.PI*v);
        leaf(c,x,y,.66,side,'#7f974b');leaf(c,x+7,y-5,.57,-side,'#9caa5b');
      }
      if(p==='harvest'&&signing){curve(c,[hand.x,hand.y],[hand.x+15,hand.y+33],[hand.x+53,hand.y+42],[hand.x+65,hand.y+21],ink,6);
        curve(c,[hand.x+14,hand.y+23],[hand.x+26,hand.y+42],[hand.x+53,hand.y+40],[hand.x+65,hand.y+21],cream,3);}
    }
    if(!this.clasped&&!(p==='clasp'&&near)&&(p==='challenge'||this.hasHalf||this.matched)){
      halfSeal(c,hand.x,hand.y,0,1,.86);if(this.hasHalf)halfSeal(c,hand.x-(1-this.stitch)*17-2,hand.y,0,-1,.86);
    }
    if(this.clasped){halfSeal(c,mateHand.x-1,mateHand.y,0,-1,.88);halfSeal(c,mateHand.x+1,mateHand.y,0,1,.88);}
    if(p==='clasp'&&near){
      const mix=this.progress;
      const x=hand.x+(mateHand.x-hand.x)*mix,y=hand.y+(mateHand.y-hand.y)*mix;
      halfSeal(c,x-1,y,0,-1,1);halfSeal(c,x+1,y,0,1,1);
    }
    if(p==='fit'&&!this.transition)this.paintSealPuzzle(c);
    else{
      this.mark(c);const axis=this.pullDir();
      if(axis&&!this.transition){const x=this.screen(this.focus.x);directions(c,x+36,this.focus.y-35,...axis,this.time);}
    }
  }
  detail(){return {cut:this.cut,refused:this.refusals,halves:this.tokens,matched:this.matched,verified:this.verified,
    accompanied:this.accompanied,traced:this.traced,clasped:this.clasped,angle:(this.angle%4+4)%4,targetAngle:1,gate:this.bar,
    mateX:this.screen(this.mate),direction:this.pullDir(),carrying:this.hasHalf};}
}

// createTheatre constructs one episode through this entry point.
export function Chamber(key,api){return key==='xixiang'?new Qin(key,api):new Slope(key,api);}
