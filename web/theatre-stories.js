import {Stage,actionKeys,horizontal,vertical} from './theatre-base.js';
import {pt,oval,glint,clamp,toward,book,cream} from './theatre-ink.js';
import {libretti,poems} from './story-libretto.js';
import {sheet,layoutSheet,prop,goldenVeil,monk,pairedWings} from './story-paint.js';

const floorLines={liangzhu:[710,716,696],wjiapo:[727,720,684],baishe:[729,701,730]};
const places={
  liangzhu:[[529,945],[378,783],[652,923]],
  wjiapo:[[530,1054],[437,922],[552,866]],
  baishe:[[435,865],[402,1040],[455,895]]
};
const smallSteps={book:'到书案前',willow:'并肩到柳下',basket:'提篮回窑',sleeve:'接过旧袖',hearth:'移到灶边',blossom:'把书放在花间',stela:'走到石灯旁',hand:'扶她过桥'};
const doors=[706,968,1222];
const read=(line,flags)=>typeof line==='function'?line(flags):line;
const gesture=['sleeve','identify','clear','home','after','sky','vow','hands','shield'];

export class Story extends Stage{
  begin(){
    this.flags??={};this.history??=[];this.poetry??=[];this.mistakes??=0;
    this.barrierMisses??=0;this.passed??=0;this.lookups??=0;
    const [hero,mate]=places[this.id][this.act];
    this.playerX=hero;this.mateX=mate;this.mateStride=0;this.mateSpeed=0;
    this.slowCamera=0;this.depth=0;this.face=1;this.stride=0;this.walkSpeed=0;this.goal=null;
    this.boxes=[];this.pendingWalk=false;this.beat=0;this.verseState='';this.wingTime=null;
    this.goto('start');
  }
  get scene(){return libretti[this.id][this.act];}
  get node(){return this.scene[this.nodeId];}
  get lane(){return floorLines[this.id][this.act];}
  get gateOpen(){return .5+.5*Math.cos(this.age*3.05-this.gate*.92);}
  goto(id){
    if(id==='@end'){this.actEnd('',this.id==='liangzhu'&&this.act===2?1.65:.85);return;}
    if(!this.scene[id])throw new Error('缺少戏节 '+id);
    this.nodeId=id;const n=this.node;
    this.phaseTo(this.beat++,id,'');this.choice=0;this.boxes=[];this.picked=-1;
    this.pendingWalk=false;this.lineOverride='';this.verseState='';this.walkSpeed=0;
    this.goal=null;this.stepToward=null;this.touchWalking=false;this.gate=0;this.gateWait=false;
    if(n.kind==='verse'){this.verseState='ask';this.lookups++;}
    if(n.effect==='butterflies'&&this.wingTime===null)this.wingTime=this.time;
    this.flashHand=.65;
    this.word=this.card().text;this.api.hint?.(this.word);
    this.focusTarget();
  }
  focusTarget(){
    const n=this.node;
    const tx=n.kind==='walk'?n.x:n.kind==='barrier'?doors[this.gate]:this.mateX;
    this.focus=pt(tx,this.lane-(n.kind==='barrier'?82:n.kind==='walk'?33:178));
  }
  card(){
    const n=this.node;
    if(n.kind==='verse'){
      const v=poems[n.index];
      if(this.verseState==='paired')return {who:'祝英台',source:v.source,quote:v.first+'，'+v.last+'。',text:v.reply,options:['听她说下去']};
      if(this.verseState==='retry')return {who:'祝英台',quote:v.first+'，……',text:v.hint,options:v.options};
      return {who:'祝英台',source:v.source,quote:v.first+'，……',text:'梁兄，你来接下句。',options:v.options};
    }
    if(n.kind==='walk')return {who:n.who,text:read(n.text,this.flags),options:[smallSteps[n.prop]]};
    if(n.kind==='barrier'){
      const sentence=this.lineOverride||(this.gate===0?n.text:this.gate===1?'一重已过。前面的钵影又落下来了。':'最后一道了。娘子，等我。');
      return {who:n.who,text:sentence,options:[this.gateWait?'等光收，再迈步':'趁钵光收起，迈步']};
    }
    return {who:n.who,text:read(n.text,this.flags),options:n.options.map(o=>o.label)};
  }
  choose(index){
    const n=this.node,choices=this.card().options;
    if(index<0||index>=choices.length||this.transition||this.done)return;
    this.choice=index;this.picked=index;this.flashHand=.75;
    if(n.kind==='walk'){this.walkTo(n.x);return;}
    if(n.kind==='barrier'){this.walkTo(doors[this.gate]);return;}
    if(n.kind==='verse'){
      const v=poems[n.index];
      if(this.verseState==='paired'){this.goto(n.to);return;}
      if(v.options[index]!==v.last){
        this.mistakes++;this.verseState='retry';this.sound('wood');this.lineChanged();
        return;
      }
      this.verseState='paired';this.poetry.push(n.index);this.sound('qin'+(n.index%4));
      this.history.push(['poem',v.first+'，'+v.last+'。']);this.choice=0;this.lineChanged();return;
    }
    const o=n.options[index];
    if(o.set)Object.assign(this.flags,o.set);
    this.history.push([this.nodeId,o.label]);this.sound('wood');
    this.goto(o.to);
  }
  lineChanged(){
    this.boxes=[];this.word=this.card().text;this.api.hint?.(this.word);
  }
  walkTo(x){
    this.pendingWalk=true;
    if(Math.abs(x-this.playerX)<66){this.arrive();return;}
    this.go(x-36);this.stepToward=x;
  }
  arrive(){
    const n=this.node;this.pendingWalk=false;this.goal=null;this.stepToward=null;
    if(n.kind==='walk'){this.flashHand=.85;this.sound(n.prop==='stela'?'light':'wood');this.goto(n.to);return;}
    if(n.kind!=='barrier')return;
    if(this.gateOpen<.46){
      this.lineOverride='金钵还亮着。等它的金线收短，再跨过去。';this.gateWait=true;this.barrierMisses++;
      this.sound('wood');this.lineChanged();return;
    }
    this.gate++;this.passed++;this.gateWait=false;this.lineOverride='';this.flashHand=.85;this.sound('water');
    this.playerX+=48;this.goal=null;
    if(this.gate===doors.length){this.goto(n.to);return;}
    this.lineChanged();this.focusTarget();
  }
  edge(code){
    const digit=/^(?:Digit|Numpad)([1-3])$/.exec(code);
    if(digit){this.choose(Number(digit[1])-1);return;}
    const free=this.node.kind==='walk'||this.node.kind==='barrier',length=this.card().options.length;
    if(!free&&length>1){
      const previous=['ArrowLeft','ArrowUp','KeyA','KeyW'].includes(code);
      const next=['ArrowRight','ArrowDown','KeyD','KeyS'].includes(code);
      if(previous||next){
        this.choice=(this.choice+(previous?-1:1)+length)%length;this.sound('qin0');return;
      }
    }
    if(actionKeys.includes(code))this.choose(this.choice);
  }
  down(x,y){
    if(!this.boxes.length&&this.paintContext)this.boxes=layoutSheet(this.paintContext,this.card()).buttons;
    const i=this.boxes.findIndex(b=>x>=b.x-2&&x<=b.x+b.w+2&&y>=b.y-5&&y<=b.y+b.h+5);
    if(i>=0){this.choose(i);return;}
    const n=this.node;
    if(n.kind!=='walk'&&n.kind!=='barrier')return;
    const wx=x+this.slowCamera,target=n.kind==='walk'?n.x:doors[this.gate];
    if(Math.abs(wx-target)<140&&y>this.lane-240&&y<this.lane+115){this.walkTo(target);return;}
    if(y>this.lane-155&&y<this.lane+130){
      this.pendingWalk=false;this.go(wx);this.depth=toward(this.depth,clamp(y-this.lane,-11,12),7);
    }
  }
  cancelAction(){this.pendingWalk=false;this.goal=null;}
  tick(dt,held){
    this.flashHand=Math.max(0,this.flashHand-dt);
    const n=this.node,free=n.kind==='walk'||n.kind==='barrier';
    if(free){
      if(horizontal(held)){this.pendingWalk=false;this.goal=null;}
      const old=this.playerX;
      this.walk(dt,held,n.kind==='barrier'?239:249);
      if(n.kind==='barrier'&&this.playerX>doors[this.gate]-14){this.playerX=doors[this.gate]-14;this.walkSpeed=(this.playerX-old)/dt;}
      this.depth=clamp(this.depth+vertical(held)*dt*62,-11,12);
      if(this.pendingWalk&&Math.abs((n.kind==='walk'?n.x:doors[this.gate])-this.playerX)<65){this.arrive();return;}
    }else{
      this.depth=toward(this.depth,0,35*dt);this.walkSpeed=0;
      this.slowCamera=toward(this.slowCamera,clamp(this.playerX-705,0,450),365*dt);
    }
    const prev=this.mateX;
    if(n.together) this.mateX=toward(this.mateX,this.playerX+121,245*dt);
    else if(n.kind==='barrier')this.mateX=toward(this.mateX,1440,130*dt);
    else if(['identify','home','clear','after','lend','goodbye','sky','hand','shield'].includes(this.nodeId)){
      this.mateX=toward(this.mateX,this.playerX+156,235*dt);
    }
    this.mateSpeed=(this.mateX-prev)/dt;this.mateStride+=Math.abs(this.mateX-prev)*.026;
    if(!free)this.face=this.mateX<this.playerX?-1:1;
    this.focusTarget();
  }
  drawActor(c,who,foot,y,h,reach=0,alpha=1){
    const player=who==='hero',x=this.screen(foot),f=player?this.face:(this.playerX<foot?-1:1);
    const speed=player?this.walkSpeed:this.mateSpeed,stride=player?this.stride:this.mateStride;
    const dip=this.node.effect==='bow'&&!player?Math.sin(Math.min(1,this.age/1.6)*Math.PI)*7:0;
    const pulse=Math.sin(this.time*1.6+(player ? .8 : 0))*2,step=Math.sin(stride)*Math.min(1,Math.abs(speed)/165);
    const lean=clamp((player?speed:0)*.007,-2.1,2.1)+dip;
    oval(c,x,y+1,30,3.5,'#41362b29');
    return this.api.puppet?.(c,this.id,who,x,y,h,{facing:f,front:pt(x+f*(70+reach+12*step),y-h*.51+pulse-15*reach/41+step*5),
      rear:pt(x-f*16,y-h*.5+dip),speed,stride,lean,alpha,time:this.time});
  }
  paint(c){
    this.paintContext=c;
    const n=this.node,story=this.id,feet=this.lane,depth=this.depth,player=this.playerX,other=this.mateX;
    const t=this.time;
    const ca=story==='baishe',together=n.effect==='hands'||n.effect==='home'||n.effect==='shield';
    let near=gesture.includes(this.nodeId)||together?29:0;
    if(this.flashHand>0)near+=Math.sin(this.flashHand/.85*Math.PI)*16;
    const handoff=n.kind==='walk'&&Math.abs(player-n.x)<150;
    const away=this.wingTime===null?0:clamp((t-this.wingTime)/1.55,0,1);
    if(ca){
      const pressure=n.kind==='barrier'||n.effect==='threat',monkX=this.act===0?1280:this.act===1?1510:435;
      const fade=this.nodeId==='after' ? .58 : 1;
      c.save();c.globalAlpha=fade;
      monk(c,this.screen(monkX),feet-16,this.act===1?293:272,t,pressure ? .88 : .28);
      c.restore();
    }
    if(n.kind==='walk'&&n.prop!=='hand'){
      const x=this.screen(n.x);
      prop(c,n.prop,x,feet+2,t);
      const h={book:90,willow:75,basket:36,sleeve:33,hearth:24,blossom:24,stela:81}[n.prop]||25;
      glint(c,x+6,feet-h-4,3.4+1.3*Math.sin(t*3),cream);
    }
    if(n.kind==='barrier'){
      for(let j=this.gate;j<doors.length;j++){
        const opening=j===this.gate?this.gateOpen:.11;
        goldenVeil(c,this.screen(doors[j]),feet-1,t,opening,j%2?1:-1);
      }
    }
    const heroH=ca?319:330,mateH=ca?330:319;
    const drawHero=()=>this.drawActor(c,'hero',player,feet+depth,heroH,near+(handoff?11:0),1-away);
    const drawMate=()=>this.drawActor(c,'partner',other,feet-3,mateH,near,1-away);
    const mat=depth>=-3?[drawMate,drawHero]:[drawHero,drawMate];
    if(away<1)for(const show of mat)show();
    if(away>0){
      c.save();c.globalAlpha=away;
      const et=t-this.wingTime;
      pairedWings(c,this.screen((player+other)/2)+65*Math.sin(et*.35),feet-144-109*away-28*Math.sin(et*.6),t,away);c.restore();
    }
    if(story==='liangzhu'&&(n.kind==='verse'||n.effect==='closebook')){
      const x=this.screen(other)+(other>player?-69:69);book(c,x,feet-158+Math.sin(t*1.6)*2,.62);
    }
    if(story==='wjiapo'&&['identify','own'].includes(this.nodeId))prop(c,'sleeve',this.screen(other)-64,feet-148,t);
    if(this.transition){this.boxes=[];return;}
    this.boxes=sheet(c,this.id,this.card(),this.choice);
  }
  detail(){
    const n=this.node,card=this.card();
    return {dialogue:{speaker:card.who,text:card.text,quote:card.quote||'',source:card.source||'',options:card.options,selected:this.choice},
      responseBoxes:this.boxes.map(b=>({x:b.x+b.w/2,y:b.y+b.h/2,w:b.w,h:b.h})),
      stageAction:n.kind||'dialogue',poemState:this.verseState,poems:[...this.poetry],retries:this.mistakes,
      branches:{...this.flags},choiceHistory:this.history.map(([a,b])=>[a,b]),gateIndex:this.gate,passable:n.kind==='barrier'&&this.gateOpen>=.46,
      barriersCrossed:this.passed,barrierRetries:this.barrierMisses,feetY:this.lane+this.depth,mateX:this.screen(this.mateX),
      onBoat:false,physicalTarget:n.kind==='walk'?n.x:n.kind==='barrier'?doors[this.gate]:null};
  }
}
