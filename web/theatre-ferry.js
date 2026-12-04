import {Stage,horizontal,vertical,actionKeys} from './theatre-base.js';
import {clamp,pt,path,oval,line,curve,lantern,coin,directions,light,ink,cream,gold,jade,red} from './theatre-ink.js';

// The direction of each rod is local to the performer. Previous boat strokes
// and the three notches already read survive reversing or releasing either rod.
const book=[
  [['turn',1,0,225,'向右拖一段，捻开渡娘重叠的腕影。键盘可按 →。'],['receive',0,-1,178,'童子提起了灯。向上拖或按 ↑，让渡娘的掌心托住灯耳。']],
  [['plant',0,1,219,'船篙竖起来了。向下压篙或按 ↓，把船推离渡口。'],['recover',0,-1,174,'船已走出半程。向上收篙或按 ↑，把篙尖提出水面。'],['second',0,1,224,'再向下撑稳一篙，把童子送到对岸。']],
  [['turnCoin',1,0,282,'童子递来系蓝线的铜钱。向右慢慢翻，沿口有三道锉痕。'],['liftLamp',0,-1,167,'桥头有只灯钩。向上托起灯环，让它和钩口一样高。'],['hang',1,0,171,'现在向右送腕，把灯环挂进虹桥的钩弯。']]
];
function stageBridge(c,t){
  const deck=x=>708+91*((x-865)/610)**4, rib=x=>754+132*((x-865)/610)**2;
  const left=254,right=1475,span=(right-left)/14;
  const beam=(a,b,w,tone)=>{line(c,...a,...b,ink,w+2.7);line(c,...a,...b,tone,w);};
  const arch=(f,off,tone,w)=>{
    c.beginPath();for(let i=0;i<=50;i++){const x=left+(right-left)*i/50;if(i)c.lineTo(x,f(x)+off);else c.moveTo(x,f(x)+off);}
    c.lineWidth=w;c.strokeStyle=tone;c.stroke();
  };
  for(const x of [left,right])path(c,[[x-20,793],[x+25,802],[x+18,882],[x-29,892]],'#696055',ink,3);
  arch(rib,1,ink,17);arch(rib,-1,'#885a40',11);arch(rib,-5,'#bc9364',2);
  for(let i=0;i<14;i++){const a=left+i*span,b=a+span;
    beam([a,deck(a)+13],[b,rib(b)-5],4,'#8d654a');
    beam([a,rib(a)-4],[b,deck(b)+14],7,i%2?'#936047':'#ab7854');
    oval(c,a,rib(a)-3,3,3,gold,ink,1);
  }
  arch(deck,9,ink,17);arch(deck,8,'#96684a',10);arch(deck,3,'#d3af7e',2.8);
  arch(deck,-29,'#795b46',4);arch(deck,-13,'#795b46',2.4);
  for(let i=0;i<=14;i++){const x=left+i*span,y=deck(x);
    beam([x,y-1],[x,y-39],3.3,'#9a7453');oval(c,x,y-40,3,3,gold);
    if(i<14){const mx=x+span/2,my=deck(mx)-20;path(c,[[mx-8,my],[mx,my-9],[mx+8,my],[mx,my+8]],null,'#9e7957',1.6);}
  }
  for(const x of [left+105,right-105]){const y=rib(x);line(c,x,y,x,y+10,ink,1.6);lantern(c,x,y+24,.35,t);}
}
function landing(c){
  const top=707;
  for(const x of [791,979,1233,1478]){
    path(c,[[x-10,top],[x+11,top-4],[x+8,808],[x-10,819]],'#715442',ink,2);
    line(c,x-5,733,x-4,791,'#a58361',2);
  }
  path(c,[[761,top],[809,top-17],[1600,top-11],[1600,top+12],[771,top+14]],'#ac8862',ink,3);
  line(c,771,top+9,1600,top+8,'#6e503c',7);
  for(let x=776;x<1600;x+=80){line(c,x,top+2,x+29,top-12,'#70553d',2);oval(c,x+7,top+5,1.8,1.4,ink);}
  for(const x of [787,1250]){line(c,x,top+1,x,top-61,ink,12);line(c,x-5,top-49,x+6,top-49,gold,3);}
}
export class Ferry extends Stage{
  begin(){
    this.playerX=this.act===2?770:547;this.slowCamera=0;this.face=1;this.tide=0;this.marks=this.act===2?0:(this.marks||0);
    this.markStep(0);
  }
  markStep(i){
    const [phase,dx,dy,distance,msg]=book[this.act][i];
    this.dx=dx;this.dy=dy;this.distance=distance;this.phaseTo(i,phase,msg);this.lock=.28;
    this.focus=this.pointerTip();
  }
  pointerTip(){
    if(this.act===0)return pt(this.playerX+101+(this.step?22:74*this.progress),this.step?566-91*this.progress:559);
    if(this.act===1)return pt(this.playerX+80,443+151*(this.step===1?1-this.progress:this.progress));
    if(!this.step)return pt(876,495);
    return pt(857+(this.step===2?this.progress*124:0),this.step===1?516-this.progress*127:389);
  }
  finishStroke(){
    if(this.lock||this.transition)return;
    const last=this.step===book[this.act].length-1;
    if(this.act===0)this.sound(this.step?'light':'wood');else if(this.act===1)this.sound('water');else this.sound(this.step?'light':'coin');
    if(last){
      this.progress=1;this.focus=this.pointerTip();
      this.actEnd(['渡娘接稳童子借来的灯，转身上船。','两篙到岸，铜钱上的蓝线露了出来。','虹桥的灯亮了。童子留下一枚带三道锉口的铜钱。'][this.act],this.act===2?2.2:1.48);
    }else this.markStep(this.step+1);
  }
  stroke(dx,dy){
    if(this.lock||this.transition)return;
    const signed=(dx*this.dx+dy*this.dy)/(this.distance*(this.assisted?.78:1));
    this.progress=clamp(this.progress+signed,0,1);
    if(this.phase==='turnCoin'){
      const count=[.25,.55,.86].filter(t=>this.progress>=t).length;
      while(this.marks<count){this.marks++;this.sound('coin');}
    }
    this.focus=this.pointerTip();if(this.progress>.997)this.finishStroke();
  }
  edge(code){if(actionKeys.includes(code)&&this.progress>(this.assisted?.67:.85))this.finishStroke();}
  moved(x,y,dx,dy){this.stroke(dx,dy);}
  up(){if(this.progress>.88)this.finishStroke();}
  tick(dt,held){
    this.stroke(horizontal(held)*148*dt,vertical(held)*148*dt);
    if(this.act===2&&this.step===2){this.playerX=770+82*this.progress;this.focus=this.pointerTip();}
    if(this.act===1){
      const earned=this.step===0?this.progress*.47:this.step===1?.47:.47+.53*this.progress;
      this.tide=Math.max(this.tide,earned);this.playerX=495+this.tide*303;
      this.focus=this.pointerTip();
    }
  }
  paint(c){
    const p=this.progress,t=this.time,here=this.playerX;
    if(this.act===2){
      stageBridge(c,t);
      line(c,1009,711,1009,335,ink,8);line(c,1009,339,971,365,ink,6);
      curve(c,[971,365],[962,368],[965,388],[978,386],ink,5);
    }
    const boatAt=this.act===1?here+59:375;
    if(!this.act){this.sprite(c,'jiehuodu-boat',boatAt,754+1.6*Math.sin(t),116);landing(c);}
    else if(this.act===1)this.sprite(c,'jiehuodu-boat',boatAt,773+2*Math.sin(t*1.4),177);
    const tip=this.pointerTip();let partnerHand;
    const child=this.act===2?1130:this.act===1?here+174:835;
    if(this.act===0){
      const offering=this.step?67:43;partnerHand=pt(child-offering,484);
    }else if(this.act===1)partnerHand=pt(child-48,553+7*Math.sin(t*2));else partnerHand=pt(child-79,503);
    this.partner(c,child,{height:258,front:partnerHand});
    let hand=this.player(c,{front:tip,height:335,lean:this.act===1?2.2+7*Math.sin(p*Math.PI):0,
      rear:pt(here+(this.act===0 && !this.step?66-45*p:14),531)});
    if(this.act===0){
      const share=this.step?p:0;
      const x=partnerHand.x+(hand.x-partnerHand.x)*share,y=partnerHand.y+(hand.y-partnerHand.y)*share;
      lantern(c,x,y+36,.87,t);
      if(!this.step){line(c,here+43,550,here-47,798,'#674e3380',2);light(c,tip.x,tip.y,28,t);}
    }else if(this.act===1){
      const q=this.step===1?1-p:p;
      const poleEnd=pt(hand.x+49-111*q,hand.y+193);
      line(c,hand.x-(poleEnd.x-hand.x)*.53,hand.y-102,poleEnd.x,poleEnd.y,ink,6);
      line(c,hand.x-(poleEnd.x-hand.x)*.53-1,hand.y-102,poleEnd.x-1,poleEnd.y,gold,2);
      lantern(c,boatAt-149,622,.75,t);for(let i=0;i<3;i++)oval(c,poleEnd.x,711+i*6,16+i*10,3+i*.6,null,'#e4d7a3ad',1.8);
    }else{
      if(!this.step){coin(c,hand.x+14,hand.y+16,1.15,p,this.marks);}
      else{
        const bright=this.phase==='hang'&&p>.82;
        lantern(c,hand.x,hand.y+35,.91,t);
        if(bright)light(c,hand.x,hand.y+36,43,t,cream);
        coin(c,partnerHand.x-3,partnerHand.y+21,.69,1,3);
      }
    }
    if(!this.transition&&!this.done){
      const x=tip.x+40,y=tip.y-47;
      directions(c,x,y,this.dx,this.dy,t);
      if(this.assisted||this.age>5)light(c,tip.x,tip.y,29,t);
    }
  }
  detail(){return {direction:[this.dx,this.dy],distance:this.distance,tide:this.tide};}
}
