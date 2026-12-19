// Short playable beats between the two lines of fighters. All timing, including
// playing the drum and moving the mallet, comes from the stage's pausable clock.
import {actionKeys,leftKeys,rightKeys,horizontal,floor} from './theatre-base.js';
import {clamp,toward,pt,ring,cream,gold,light,glint,line,oval,curve,path} from './theatre-ink.js';
import {crest} from './battle-board.js';
import {isEn} from './lang.js';
import {englishFont} from './english.js';

const amber='#f6ce75',dark='#572819',green='#186656',warm='#b23720';
const say=(cn,en)=>isEn()?en:cn;
const small=()=>typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches;
const side=code=>leftKeys.includes(code)?-1:rightKeys.includes(code)?1:0;

export class Passage {
  constructor(b){
    this.b=b;this.fire=b.fire;this.act=b.act;
    this.kind=b.fire?['wind','fans','embers'][b.act]:'drum';
    this.count=0;this.lastMiss=-10;this.beat=-1;this.strike=null;
    this.start=.48;this.misses=0;
    this.wind=Math.random()<.5?-1:1;
    this.quarter=b.act===0?.57:.46;
    this.reduced=b.api.reducedMotion?.matches;
    b.stats.onBeat??=0;b.stats.borrowedWind??=0;b.stats.roadSaved??=0;
    b.seals=[0,1].map(i=>({id:'crest'+i,hp:1,high:false,visible:true}));
    this.layout();
  }
  get marker(){return this.fire?800+this.wind*308:785+this.count*277;}
  get hero(){return this.fire?800:522+Math.min(1,this.count)*277;}
  get elapsed(){return this.b.age-this.start;}
  get ease(){return this.b.assisted||this.elapsed>6||this.misses>=3;}
  get phase(){
    const span=this.fire?2.42:this.quarter*4;
    return Math.max(0,this.elapsed)%span/span;
  }
  get ready(){
    if(this.strike||this.elapsed<0)return false;
    if(this.ease)return true;
    if(!this.fire)return this.phase>=.5&&this.phase<.87;
    return this.kind!=='embers'||this.phase>=.32&&this.phase<.74;
  }
  get prompt(){
    const b=this.b;
    if(this.strike&&this.count===2){
      if(!this.fire)return say('水索断，双鲤归海','Two carp swim free');
      return [say('风起，山火退','The flames subside'),say('真扇生风','The true fan stirs'),say('回风开路','The road is clear')][b.act];
    }
    if(b.age-this.lastMiss<.85)return this.message;
    const touch=small();
    if(this.kind==='drum'){
      if(this.ease||this.ready)return this.count===0?
        (touch?say('点亮鼓 · 掷圈','Tap the lit drum'):say('J  掷圈','J   Throw')) :
        (touch?say('点亮鼓 · 回圈','Tap to recall'):say('J  回圈','J   Recall'));
      return touch?say('鼓响两声，锣响时点','Two beats, tap on gong'):say('两鼓一锣 · 锣响按 J','Two beats · J on gong');
    }
    if(this.kind==='wind')return touch?say('顺着绿叶划','Swipe with the leaves'):say('← →  顺风挥扇','← →  Follow the leaves');
    if(this.kind==='fans')return touch?say('点能吹动叶子的扇','Tap the fan that stirs leaves'):say('← →  辨真扇 · 看叶动','← →  Find the fan moving leaves');
    return touch?say('火入金圈，迎火划','Swipe at fire inside the ring'):say('火入金圈 · ← →  迎火扇','← →  Fan the fire inside the ring');
  }
  layout(){
    const b=this.b;
    b.seals.forEach((s,i)=>{
      s.x=b.slowCamera+(this.fire?this.marker:785+i*277);
      s.y=this.fire?451:365-i*78;
      s.visible=!!s.hp&&i===this.count;
    });
  }
  key(code){
    const dir=side(code);
    if(!this.fire&&actionKeys.includes(code))this.play(1);
    else if(this.fire&&(dir||actionKeys.includes(code)||code==='KeyK'))this.play(dir||this.b.face);
  }
  down(x,y){
    if(this.fire)return;
    if((!this.count&&x>936)||(this.count&&x<924&&y<555&&x>666)){
      this.miss(say('看金光','Follow the light'));return;
    }
    this.play(1);
  }
  move(x,y){
    const d=this.b.drag;
    if(!this.fire||!d||d.fanned)return;
    const gap=x-d.fromX;
    if(Math.abs(gap)>74&&Math.abs(gap)>Math.abs(y-d.fromY)){
      d.fanned=true;this.play(Math.sign(gap));
    }
  }
  up(x,d){
    if(this.fire&&!d.fanned&&Math.abs(x-800)>66)this.play(x<800?-1:1);
  }
  miss(message){
    const b=this.b;
    if(this.strike||this.elapsed<0||b.age-this.lastMiss<.36)return;
    this.lastMiss=b.age;this.message=message;this.misses++;
    b.sound('water');
  }
  play(dir){
    if(this.elapsed<0||this.strike)return;
    if(this.fire){
      this.b.face=dir;
      if(dir!==this.wind){
        this.miss([say('看叶尖的方向','Follow the leaves'),say('假扇无风','No breeze'),say('迎着火头','Face the fire')][this.act]);return;
      }
    }
    if(!this.ready){
      this.miss(this.fire?say('等火进圈','Wait for the fire'):say('等锣响','Wait for the gong'));return;
    }
    const b=this.b,s=b.seals[this.count];
    this.strike={at:b.age,x:b.screen(s.x),y:s.y,fireX:this.emberX};
    s.hp=0;s.visible=false;
    this.count++;this.lastMiss=-10;
    if(!this.fire){
      b.stats.rescues++;if(!this.ease)b.stats.onBeat++;
      if(this.count===2)b.stats.recalls++;
    }else if(this.kind==='embers')b.stats.roadSaved++;
    else b.stats.borrowedWind++;
    if(this.kind!=='embers')b.stats.seals++;
    b.energy=Math.min(100,b.energy+12);
    b.sound(this.fire?'water':'light');
    this.layout();
  }
  get emberX(){
    const d=this.ease?308:clamp(550-520*this.phase,72,550);
    return 800+this.wind*d;
  }
  tick(dt,held){
    const b=this.b;
    // The short crossing between marks has its own choreography.
    const x=b.screen(b.playerX),target=this.hero;
    const next=toward(x,target,Math.min(840,Math.max(100,Math.abs(x-target)*6))*dt);
    b.playerX=next+b.slowCamera;b.walkSpeed=(next-x)/dt;b.stride+=Math.abs(next-x)*.027;
    b.guardDepth=toward(b.guardDepth,0,dt*8);
    if(b.lift){b.lift+=b.vy*dt;b.vy-=1380*dt;if(b.lift<=0)b.vy=b.lift=0;}
    if(!this.fire)b.face=1;
    if(this.strike){
      const age=b.age-this.strike.at;
      if(age>.32&&!this.strike.hit){
        this.strike.hit=true;b.sound('coin');
      }
      if(age>.86){
        if(this.count===2){b.walkSpeed=0;b.drag=null;b.spawnNext();return;}
        this.strike=null;this.start=b.age+.16;this.beat=-1;this.misses=0;
        if(this.fire)this.wind=this.kind==='fans'?(Math.random()<.5?-1:1):-this.wind;
        this.layout();
      }
    }else if(this.elapsed>=0){
      if(!this.fire){
        const step=Math.floor(this.elapsed/this.quarter);
        if(this.beat!==step){
          this.beat=step;
          if(step%4<2)b.sound('wood');
          else if(step%4===2)b.sound('gong');
        }
      }else if(this.kind==='embers'){
        const step=Math.floor(this.elapsed/2.42);
        if(step!==this.beat){b.sound('wood');this.beat=step;}
      }
      // After two missed phrases let a held key land the next blow. No
      // passage resolves on its own if the player leaves the controls alone.
      if(this.ease&&this.ready){
        if(this.fire&&horizontal(held)===this.wind)this.play(this.wind);
        if(!this.fire&&actionKeys.some(k=>held.has(k)))this.play(1);
      }
    }
    b.focusAt();
    b.hint(this.prompt);
  }
  detail(){
    return {
      cameraActor:{x:800},cameraCompanion:{x:326},cameraFocus:{x:1274},
      transition:!!this.strike,
      passage:{kind:this.kind,dir:this.fire?this.wind:0,now:this.ready,step:this.count,beat:this.beat,
        missed:this.misses,assisted:this.ease,playing:!!this.strike,prompt:this.prompt}
    };
  }
  drawDrums(c,hand,age,t){
    const b=this.b,a=this.strike;
    for(let i=0;i<2;i++){
      if(i<this.count&&(!a||i!==this.count-1))continue;
      const current=i===this.count&&!a,hit=i===this.count-1&&a;
      const x=785+i*277,y=365-i*78;
      const u=hit?clamp((age-.28)/.54,0,1):0;
      c.save();
      c.globalAlpha=(current||hit?1:.68)*(1-u);
      // Gold and jade strands wind around the gilded fish. As the ring
      // meets the gong the cut ends separate, and the carp follows the spray.
      for(let d of [-1,1]){
        const dy=y+147;
        curve(c,[x+d*16,y],[x+d*(80+u*55),y+46],[x-d*55,dy-19],[x+d*(21+u*128),dy+52],dark,8);
        curve(c,[x+d*16,y],[x+d*(80+u*55),y+46],[x-d*55,dy-19],[x+d*(21+u*128),dy+52],amber,4);
      }
      const clock=(this.phase*4)%1;
      drum(c,x,y,current&&this.ready,current&&!this.reduced?clock:1);
      if(current){
        const lit=this.ready;
        const r=this.phase<.5?107-this.phase*65:75;
        oval(c,x,y,r,r,null,lit?cream:'#ffdd9999',lit?6:3);
        if(lit)for(let j=0;j<8;j++){
          const angle=Math.PI*j/4;
          glint(c,x+Math.cos(angle)*88,y+Math.sin(angle)*88,8,cream);
        }
      }
      const dx=u*u*279,dy=y+145+6*Math.sin(t*2+i)-Math.sin(u*3)*132;
      carp(c,x+dx,dy,t,u);
      if(u<.84){
        for(let k of [-1,1]){
          curve(c,[x+k*25,y+103],[x+k*25,y+117],[x-k*24,y+166],[x-k*(31+u*122),y+187],dark,9);
          curve(c,[x+k*25,y+103],[x+k*25,y+117],[x-k*24,y+166],[x-k*(31+u*122),y+187],'#69bcba',5);
        }
      }
      c.restore();
    }
    let p=hand;
    const home=pt(785,365);
    if(a){
      const start=this.count===1?hand:home,finish=this.count===1?a:hand;
      const u=clamp(age/.3,0,1),v=clamp((age-.30)/.41,0,1);
      p=age<.30?pt(start.x+(a.x-start.x)*u,start.y+(a.y-start.y)*u-90*Math.sin(Math.PI*u)):
          pt(a.x+(finish.x-a.x)*v,a.y+(finish.y-a.y)*v-53*Math.sin(Math.PI*v));
      if(a.hit)light(c,a.x,a.y,64+age*31,t,cream);
    }else if(this.count===1)p=home;
    if(this.count===1)curve(c,[hand.x,hand.y],[hand.x+90,hand.y+45],[p.x+75,p.y+30],[p.x,p.y],warm,6);
    c.save();c.translate(p.x,p.y);c.scale(1.4,1.4);ring(c,0,0,t*2);c.restore();
  }
  drawWind(c,hand,age,t){
    const a=this.strike,u=clamp(age/.68,0,1),d=this.wind,b=this.b;
    palm(c,hand.x,hand.y,b.face,.70,Math.sin(u*Math.PI)*1.18);
    if(this.kind==='embers'){
      const at=this.marker;
      const x=a?a.fireX+d*499*u*u:this.emberX;
      oval(c,at,451,113,113,null,dark,10);
      oval(c,at,451,113,113,null,this.ready?cream:amber,6);
      light(c,at,451,128,t,amber);
      c.save();c.translate(x,451);c.scale(2.34,2.34);c.rotate(d*(a?1:-1)*Math.PI/2);
      crest(c,0,0,{},t,true);c.restore();
      for(let i=1;i<=4;i++)glint(c,x+d*(a?-1:1)*(40+i*24),453+Math.sin(t*6+i)*21,14-i*2,cream);
    }else{
      for(let k of [-1,1]){
        const x=800+k*308;
        c.save();c.globalAlpha=a?(1-u*.9):1;
        if(this.kind==='fans'){
          const wave=k===d?Math.sin(t*4)*.16:0;
          palm(c,x-26*k,555,k,1.34,wave);
          if(d===k)leaves(c,x,452,k,t,130);
        }else{
          c.translate(x,501);c.scale(2.8,2.8);c.rotate(d*(.22+.08*Math.cos(t*3)));
          crest(c,0,0,{},t,true);
        }
        c.restore();
      }
      if(this.kind==='wind')leaves(c,800,299,d,t,640);
      if(this.ease&&!a)light(c,this.marker,450,113,t,cream);
    }
    if(a){
      c.save();c.globalAlpha=1-u;
      for(let i=0;i<3;i++){
        const x=800+d*(144+444*u+i*55);
        curve(c,[x-d*110,546],[x+d*20,493],[x+d*164,308],[x,401],i===1?'#75cfad':cream,9-i);
        glint(c,x-d*5,490-i*47,14,cream);
      }
      c.restore();
    }
  }
  paint(c){
    const b=this.b,a=this.strike,age=a?b.age-a.at:0,t=this.reduced?0:b.time;
    const f=a?Math.sin(Math.PI*Math.min(1,age/.6)):0;
    const arm=pt(b.screen(b.playerX)+b.face*(88+53*f),floor-b.lift-183-50*f);
    const hand=b.player(c,{front:arm,height:b.stanceHeight,lean:f*8*b.face});
    if(!this.fire)this.drawDrums(c,hand,age,t);
    else this.drawWind(c,hand,age,t);
    const touch=small(),size=touch?45:31,y=touch?129:812;
    c.save();c.textAlign='center';c.textBaseline='middle';
    c.font=size+'px '+(isEn()?englishFont:'"Theatre Kai", KaiTi, STKaiti, serif');
    const text=this.prompt,w=Math.min(818,c.measureText(text).width)+size*2.2;
    const g=c.createLinearGradient(800-w*.65,0,800+w*.65,0);
    g.addColorStop(0,'#130f0a00');g.addColorStop(.28,'#21160fe0');g.addColorStop(.72,'#21160fe0');g.addColorStop(1,'#130f0a00');
    oval(c,800,y,w*.65,size*.96,g);
    c.fillStyle=cream;c.fillText(text,800,y,818);
    for(let i=0;i<2;i++)oval(c,800+(i-.5)*36,y+size*1.18,8,8,i<this.count?amber:'#291f1bd1',cream,2);
    c.restore();
  }
}

function drum(c,x,y,lit,clock){
  c.save();c.translate(x,y);
  const disk=c.createRadialGradient(-18,-19,5,0,0,61);
  disk.addColorStop(0,lit?cream:amber);disk.addColorStop(.7,lit?amber:'#c07531');disk.addColorStop(1,'#a44225');
  oval(c,0,0,63,63,warm,dark,6);
  oval(c,0,0,51,51,disk,cream,2.6);oval(c,0,0,40,40,null,dark,3);
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;oval(c,57*Math.cos(a),57*Math.sin(a),2.6,2.6,cream);
  }
  oval(c,0,0,20,20,lit?cream:warm,dark,3);glint(c,0,0,12,lit?warm:amber);
  const r=19+Math.sin(Math.PI*clock)*44;
  line(c,-68,-84,-r*.44,-r,dark,11);line(c,-68,-84,-r*.44,-r,amber,6);
  oval(c,-r*.44,-r,12,12,warm,cream,3);
  c.restore();
}
function carp(c,x,y,t,u){
  c.save();c.translate(x,y);c.rotate(.07*Math.sin(t*2)-.58*Math.sin(u*Math.PI));
  const tail=11*Math.cos(t*5);
  path(c,[[-45,0],[-102,-45+tail],[-89,tail],[-101,42+tail]],warm,dark,4);
  for(let k=-2;k<=2;k++)line(c,-48,0,-88,k*15+tail,amber,2.4);
  path(c,[[-33,-21],[-26,-53],[28,-34],[7,-14]],warm,dark,4);
  const coat=c.createLinearGradient(0,-39,0,35);
  coat.addColorStop(0,'#b62f1b');coat.addColorStop(.65,'#e26826');coat.addColorStop(1,'#ffdf8e');
  oval(c,5,0,69,38,coat,dark,5);oval(c,5,0,65,34,null,amber,2);
  for(let x=-38;x<28;x+=17)for(let k=-1;k<=1;k++){
    const yy=15*k,xx=x+(k?6:0);
    curve(c,[xx,yy-8],[xx-15,yy-8],[xx-15,yy+8],[xx,yy+8],cream,2.4);
  }
  curve(c,[37,-30],[20,-20],[21,24],[40,28],amber,4);
  oval(c,49,-8,9,9,cream,dark,2);oval(c,53,-8,4,5,dark);
  curve(c,[72,5],[96,1],[93,25],[102,15],warm,3);
  c.restore();
}
function leaves(c,x,y,d,t,span){
  c.save();c.translate(x,y);c.scale(d,1);
  for(let i=0;i<5;i++){
    const f=(t*.61+i*.2)%1;
    const xx=span*(f-(span<200?-.34:.5)),yy=34*Math.sin(i*27+t*3);
    c.save();c.translate(xx,yy);c.rotate(.18*Math.sin(t*4+i));
    curve(c,[-15,0],[-36,4],[-58,11],[-70,10],cream,3);
    path(c,[[-17,0],[1,-13],[34,-8],[12,7],[-7,8]],green,amber,2);
    line(c,-17,0,24,-6,cream,2);
    c.restore();
  }
  c.restore();
}
function palm(c,x,y,d,s,angle){
  c.save();c.translate(x,y);c.scale(s*d,s);c.rotate(angle-.24);
  line(c,-11,23,14,-61,dark,13);line(c,-11,23,14,-61,amber,7);
  c.beginPath();c.moveTo(11,-39);
  c.bezierCurveTo(-49,-88,-32,-147,22,-172);c.quadraticCurveTo(57,-184,85,-190);
  c.bezierCurveTo(104,-117,124,-62,11,-39);
  const veins=c.createLinearGradient(-18,-119,104,-89);
  veins.addColorStop(0,'#1e554c');veins.addColorStop(.43,'#478368');veins.addColorStop(.50,'#286449');
  veins.addColorStop(.78,'#245549');veins.addColorStop(1,'#14423b');
  c.fillStyle=veins;c.fill();c.strokeStyle=dark;c.lineWidth=7;c.stroke();
  c.strokeStyle=amber;c.lineWidth=3;c.stroke();c.save();c.clip();
  for(let i=0;i<8;i++){
    const y=-47-i*17,x=10+i*9;
    for(const d of [-1,1]){
      curve(c,[x,y],[x+d*20,y-21],[x+d*41,y-14],[x+d*62,y-41],i%2?amber:'#76bc92',2.1);
      for(let j=0;j<4;j++)oval(c,x+d*(11+j*8),y-18-2.7*j,1.4,1.4,amber);
    }
  }
  c.restore();
  curve(c,[11,-37],[23,-80],[53,-131],[83,-183],cream,4);
  oval(c,-11,23,8,8,warm,amber,2);
  curve(c,[-11,31],[-11,48],[-31,43],[-16,75],warm,6);
  c.restore();
}
