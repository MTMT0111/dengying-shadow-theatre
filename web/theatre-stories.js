import {Stage,floor,horizontal,leftKeys,rightKeys,upKeys,downKeys,actionKeys} from './theatre-base.js';
import {clamp,toward,pt,path,oval,line,curve,book,willow,leaf,fan,umbrella,butterfly,light,glint,gold,ink,cream,jade,red} from './theatre-ink.js';

const sets={
  baishe:[
    ['堤上有人招手。走近白素贞，或点她的前袖。','在两件信物间择一招舟：左侧莲叶，右侧纸伞。','渡船已靠岸。陪她沿堤走到木桩，点桩登舟。','湖上两人搭了同一条船。',790,1215],
    ['暴雨打在船篷上。走到持桨人身边，点他借舟。','选一种渡水身段：左边压桨，右边迎风张帆。','带她渡到对岸，触碰系舟桩收桨。','渡口把他们送到了断桥。',1290,760],
    ['断桥雨来。走近白素贞，把她请到檐下。','择一身段开伞：左边高撑，右边侧倾。','沿桥走到柳梢下，点柳梢停步共伞。','一把油纸伞，遮住两个人的归路。',805,1190]
  ],
  liangzhu:[
    ['书院门前有人抱卷。走近同窗，点前袖相认。','择一件同窗信物：左边共读书卷，右边相系红绦。','带着信物走到案边，点书卷留约。','一卷同读，三载同窗。',775,1170],
    ['走近等在柳岸的人，点她的前袖启程相送。','桥头选一折送别：左边赠柳，右边托花。','同走一程，在桥头柳下停步，把选中的信物送出。','山路终有别，所赠仍在袖中。',1255,755],
    ['花径尽处，走近冢前的旧识，点她的前袖。','选择起翅身段：循左侧青蝶，或随右侧绯蝶。','双影并肩去花径深处，点花枝化蝶。','两幅人影退去，双蝶越过花枝。',815,1230]
  ]
};
function lotus(c,x,y,s=1){
  curve(c,[x,y],[x+7*s,y-18*s],[x-6*s,y-34*s],[x,y-56*s],jade,3);
  for(const d of [-1,0,1])path(c,[[x,y-44*s],[x+d*13*s-5*s,y-54*s],[x+d*14*s,y-(d?65:71)*s],[x+d*10*s+5*s,y-54*s]],'#c18e9c',red,1.8);
  leaf(c,x,y-14*s,.73*s,-1);
}
function ribbon(c,x,y,d=1,t=0){curve(c,[x,y],[x+d*12,y+31],[x+d*34,y-14],[x+d*53,y+12+5*Math.sin(t*3)],red,4);}
function moor(c,x,y){
  line(c,x,y-72,x,y,ink,12);line(c,x-6,y-60,x+6,y-62,gold,3);
  curve(c,[x-5,y-58],[x-28,y-39],[x-34,y-9],[x-49,y-2],gold,2);
}
function table(c,x,y){
  line(c,x-55,y-137,x+58,y-137,ink,11);line(c,x-40,y-133,x-46,y-2,ink,7);
  line(c,x+39,y-133,x+45,y-2,ink,7);line(c,x-54,y-140,x+55,y-140,gold,2);
}
function oar(c,x,y,d=1,t=0){
  const dx=d*(.25+.34*Math.sin(t*2.3));
  line(c,x-dx*51,y-51,x+dx*116,y+116,ink,5);line(c,x-dx*51-1,y-51,x+dx*116-1,y+116,gold,2);
  line(c,x+dx*87,y+87,x+dx*116,y+116,ink,9);
}
export class Story extends Stage{
  begin(){
    this.rain=this.id==='baishe';this.script=sets[this.id][this.act];this.playerX=this.act?322:360;this.slowCamera=0;this.walkSpeed=0;
    this.face=1;this.choice=0;this.routes??=[];this.queued=false;this.performing=0;this.mate=this.script[4];
    this.phaseTo(0,'meet',this.script[0]);this.mark();
  }
  mark(){
    const x=this.step===0?this.script[4]:this.step===1?this.script[5]:(this.choice?1430:1670);
    this.focus=pt(x,this.step===1?516:this.step===0?539:608);
  }
  edge(code){
    if(this.performing)return;
    if(this.step===1 && (upKeys.includes(code)||code==='Digit2')){this.choice=1;this.sound('light');}
    if(this.step===1 && (downKeys.includes(code)||code==='Digit1')){this.choice=0;this.sound('wood');}
    if(actionKeys.includes(code))this.actHere();
  }
  down(x,y,button){
    if(this.performing)return;const world=x+this.slowCamera;
    if(Math.abs(world-this.focus.x)<181 && y>300 && y<floor+16){
      if(this.step===1){this.choice=button===2||world>this.focus.x+10?1:0;}
      this.queued=true;this.go(this.focus.x);if(Math.abs(this.playerX-this.focus.x)<this.radius)this.actHere();
    }else{this.queued=false;this.go(world);}
  }
  moved(x,y){
    if(this.step===1&&this.queued&&this.drag&&Math.abs(x-this.drag.fromX)>33)this.choice=x>this.drag.fromX?1:0;
    else if(!this.queued && !this.performing && y>floor-60)this.go(x+this.slowCamera);
  }
  actHere(){
    if(this.performing||this.transition)return;
    if(Math.abs(this.playerX-this.focus.x)>this.radius){this.api.hint?.(this.script[this.step]);return;}
    this.queued=false;this.goal=null;this.walkSpeed=0;this.heading(this.mate);
    this.performing=this.step===2?1.5:1.14;this.span=this.performing;
    if(this.step===1)this.routes[this.act]=this.choice;
    this.sound(this.rain?(this.step===2?'water':'wood'):(this.step===1?'qin2':'light'));
  }
  tick(dt,held){
    if(this.performing){
      this.performing=Math.max(0,this.performing-dt);
      if(!this.performing){
        if(this.step===2){this.actEnd(this.script[3],this.act===2?2.05:1.35);return;}
        this.phaseTo(this.step+1,this.step===0?'choose':'escort',this.script[this.step+1]);this.mark();
      }
    }else{
      if(horizontal(held))this.queued=false;this.walk(dt,held,286);
      if(this.queued && Math.abs(this.playerX-this.focus.x)<this.radius-13)this.actHere();
    }
    const desired=this.step===2?clamp(this.playerX+this.face*(this.rain&&this.act===2?146:110),165,1930):
      this.step===0?this.script[4]:this.script[5]+122;
    this.mate=toward(this.mate,desired,299*dt);
  }
  choiceProp(c,x,y,i,s=1){
    if(this.rain){
      if(this.act===1){if(i)oarOrSail(c,x,y,s);else oar(c,x,y,1,0);}
      else if(i)umbrella(c,x,y+23,1,s*.57);else lotus(c,x,y+25,s*.84);
    }else if(this.act===0){if(i)ribbon(c,x-21,y,1,this.time);else book(c,x,y,s*.85);}
    else if(this.act===1){if(i)lotus(c,x,y+18,s*.76);else willow(c,x-12,y+18,1,s*.78);}
    else butterfly(c,x,y,s,i?red:jade,this.time+i);
  }
  place(c){
    const x=this.screen(this.focus.x),y=floor;
    if(this.rain){
      if(this.act===1){
        const at=this.step===2?this.screen(this.playerX+55):x;
        this.sprite(c,'jiehuodu-boat',at,y+40,155,false);
        if(this.step!==2)this.sprite(c,'npc-fisher',x+135,y,194,true);
        moor(c,x+113,y);
      }else if(this.step===2){moor(c,x,y);if(this.act===2)willow(c,x+32,y-40);}
      else if(this.act===0)lotus(c,x-98,y,1);else umbrella(c,x-97,y-110,1,.49);
    }else if(this.act===0){table(c,x,y);book(c,x,y-148,1.05);}
    else if(this.act===1){moor(c,x,y);willow(c,x+10,y-39);}
    else {lotus(c,x-13,y,1.22);lotus(c,x+26,y+1,.84);}
    if(this.step===1){
      this.choiceProp(c,x-77,515,0);this.choiceProp(c,x+77,515,1);
      light(c,x+(this.choice?77:-77),535,31,this.time,gold);
    }
  }
  paint(c){
    const turn=this.transition?1-this.transition.left/this.transition.span:this.done?1:0;
    const morph=!this.rain&&this.act===2?turn:0;
    const face=this.face, x=this.screen(this.playerX),sy=floor-181;
    const hand=pt(x+face*(this.performing?91+30*Math.sin(Math.PI*this.performing/this.span):77),
      this.rain&&this.act===2&&this.step===2?floor-231:sy-(this.performing?27:0));
    if(this.rain&&this.act===2){
      for(let i=0;i<45;i++){
        const rx=(this.time*55+i*137)%1630,ry=(this.time*296+i*149)%711;
        if(this.step===2&&ry>hand.y-125&&Math.abs(rx-(hand.x+26*face))<110)continue;
        line(c,rx,ry,rx-5,ry+16,'#467e793e',1.4);
      }
    }
    this.place(c);
    const mateScreen=this.screen(this.mate);
    if(morph<.97){
      const props=morph?{alpha:1-morph,height:321*(1-.5*morph)}:{};
      this.partner(c,this.mate,{...props,front:pt(mateScreen+(this.mate>this.playerX?-1:1)*(this.performing?97:74),floor-179),
        stride:this.stride+.75,speed:this.step===2?this.walkSpeed:0});
      this.player(c,{...props,front:hand});
    }
    if(this.step===2&&this.rain&&this.act===2)umbrella(c,hand.x,hand.y,face,this.choice?1.03:1.13);
    else if(this.step===2&&this.rain&&this.act===1){
      if(this.choice)oarOrSail(c,hand.x,hand.y,.8);else oar(c,hand.x,hand.y,face,this.time);
    }else if(!morph&&(this.step===2||this.performing&&this.step===1))this.choiceProp(c,hand.x,hand.y,this.choice,.78);
    if(this.act>0&&this.routes[0]&&!morph)ribbon(c,hand.x,hand.y,-face,this.time);
    if(morph>0){butterfly(c,x+95+80*morph,sy-31-93*morph,1.14,jade,this.time);butterfly(c,x+145+113*morph,sy-53-106*morph,1.08,red,this.time+.83);}
    if(!this.performing)this.guide(c);
  }
  detail(){return {choices:[...this.routes],performing:this.performing>0,mateX:this.screen(this.mate)};}
}
function oarOrSail(c,x,y,s){
  line(c,x,y+29*s,x,y-65*s,ink,4);path(c,[[x+2*s,y-62*s],[x+39*s,y+1*s],[x+2*s,y+9*s]],'#d4b37e',ink,2);
}
