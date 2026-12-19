import {clamp, pt, line, oval, curve, glint, light} from './theatre-ink.js';
import {isEn} from './lang.js';
import {englishCopy} from './english-copy.js';

const {sin,cos,PI}=Math,cream='#fff4cd',ink='#542f24';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const touch=matchMedia('(pointer: coarse)');
const lanes=[674,932,687,938];
const remembered={
  together:'那把伞，我只扶了一下，你就知道等我。',
  alone:'一路上伞都偏向我。瞧，你这边肩头湿了。'
};
englishCopy.set(remembered.together,'I touched the handle just once. You knew to wait for me.');
englishCopy.set(remembered.alone,'You kept the umbrella over me. Your shoulder is soaked.');

export function rainMemory(actions){
  if(actions.includes('共伞'))return remembered.together;
  if(actions.includes('独撑'))return remembered.alone;
  return null;
}

function glow(c,x,y,r,bright){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,bright);g.addColorStop(1,'#ffcb6100');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}

// Handle and canopy share one rotating coordinate system. The apparent top
// of the oil-paper ribs stays above both profile heads even at full tilt.
export function silkUmbrella(c,hand,center,span=1){
  c.save();c.translate(hand.x,hand.y);
  const tilt=clamp((center-hand.x)/340,-.38,.38);
  const shaft=201*span;
  c.translate(center-hand.x,-shaft);c.rotate(tilt);
  const dx=hand.x-center;
  const footX=dx*cos(tilt)+shaft*sin(tilt),footY=shaft*cos(tilt)-dx*sin(tilt);
  line(c,0,-26,footX,footY,ink,7);
  line(c,0,-26,footX,footY,'#d9a353',3);
  c.scale(span,span);
  const wash=c.createLinearGradient(0,-26,0,39);
  wash.addColorStop(0,'#ffe79a');wash.addColorStop(.55,'#f9bb68');wash.addColorStop(1,'#c75034');
  const edge=new Path2D('M-130 33 Q-105 4 0 -19 Q105 4 130 33 Q114 28 97 38 Q81 33 65 40 Q48 35 32 41 Q16 36 0 42 Q-16 36 -32 41 Q-48 35 -65 40 Q-81 33 -97 38 Q-114 28 -130 33Z');
  c.fillStyle=wash;c.fill(edge);c.strokeStyle=ink;c.lineWidth=3;c.stroke(edge);
  for(let j=-3;j<=3;j++)line(c,0,-18,j*32,41-j*j*.45,'#b65b33',1.2);
  for(let j=-3;j<=3;j++){
    const x=j*26,y=20+Math.abs(j)*1.2;
    c.save();c.translate(x,y);
    for(let k=0;k<5;k++){c.rotate(PI*.4);oval(c,0,-5,3.6,4.6,j%2?'#9e3626':'#fff3bf');}
    oval(c,0,0,2.3,2.3,j%2?cream:'#9e3626');c.restore();
  }
  oval(c,0,-23,5.5,6,'#9c3422',ink,2);
  curve(c,[-129,33],[-78,20],[76,20],[129,33],cream,1.6);
  c.restore();
}

// A deliberate return to the grip after the second flash invites the other
// hand. Keeping the canopy to the side is an equally valid solo crossing.
export class BridgeRain {
  constructor(){
    this.joined=false;this.grip=0;this.offer=0;this.closeness=0;this.advance=0;
  }
  target(game){return pt(lanes[game.count],163+game.travel*171);}
  steer(game,x){
    if(game.count===2&&!this.joined&&Math.abs(x-800)<63)game.aimX=800;
    else game.aimX=clamp(x,647,953);
  }
  tick(game,dt){
    const offered=game.count===2&&!this.joined;
    if(offered){
      this.offer+=dt;
      // Touching the centre or pressing J holds the umbrella upright.
      this.grip=game.aimX===800&&Math.abs(game.x-800)<32?this.grip+dt:0;
      if(this.grip>.24){
        this.joined=true;game.sound('qin2');game.travel=Math.min(.32,game.travel);
      }
    }
    const b=this.target(game);
    this.closeness+=((this.joined?1:0)-this.closeness)*(1-Math.exp(-dt*6));
    this.advance+=(game.count-this.advance)*(1-Math.exp(-dt*4));
    const partner=this.joined&&game.count===2;
    game.x+=((partner?b.x:game.aimX)-game.x)*(1-Math.exp(-dt*(partner?6:11)));
    game.travel+=dt/(offered?2.2:game.count===0?1.52:1.18);
    if(b.y>=327&&b.y<385&&Math.abs(b.x-game.x)<90){
      game.score();
      if(game.count===game.total){game.exit=1.55;game.aimX=800;}
    }else if(b.y>466){game.travel=0;game.misses++;game.sound('water');}
  }
  paint(c,t,scene,game,label){
    const b=game.target;
    const finish=game.exit===null?0:clamp(1-game.exit/1.55,0,1);
    const p=game.x+(800-game.x)*Math.min(1,finish*2.5);
    const hand=pt(800+(p-800)*.11,531);
    const sharing=this.closeness,offer=game.count===2&&!this.joined;
    const wind=b?Math.sign(800-b.x):0;
    if(!reduced.matches)for(let j=0;j<116;j++){
      const y=(j*83+583*t)%750;
      const x=(j*157+wind*.21*y)%1600;
      if(y>310&&y<700&&Math.abs(x-p)<116)continue;
      line(c,x,y,x+wind*4,y+19,'#f4f6ff88',1.45);
    }
    if(finish)glow(c,800,471,520,'rgba(255,213,105,'+finish*.45+')');
    for(const j of [-1,1]){
      const x=800+j*(115-24*sharing-9*Math.min(1,this.advance));
      const offered=offer?Math.min(1,this.offer*3):0;
      const reach=j===1?1:sharing+(1-sharing)*(.34+.44*offered);
      const tip=pt(x+(hand.x-x)*reach,hand.y+7*j+74*(1-reach));
      oval(c,x,702,42,5,'#21131266');
      scene.renderActor(c,j===1?'hero':'partner',x,701,282,{time:scene.time,facing:-j,
        front:tip,lean:(p-800)*.022-j*(2+reach*2),stride:this.advance*3.2,
        speed:Math.min(190,Math.abs(game.count-this.advance)*270)});
    }
    silkUmbrella(c,hand,p,1+sharing*.11);
    if(b){
      const x=b.x,y=b.y;
      line(c,x-wind*35,165,x,342,'#ffe3988c',2.6);
      const bx=x+(y-342)*wind*.20;
      glow(c,bx,y,95,'#ffe267f7');
      for(let j=-1;j<=1;j++)line(c,bx+j*8-wind*9,y-41,bx,y+5,j?'#ffbe3c':'#fffad8',j?5:8);
      glint(c,bx,y,18,cream);
    }
    const age=game.time-game.hitAt;
    if(game.hit&&age<.65&&!reduced.matches){
      for(let i=-8;i<=8;i++){
        const x=game.hit.x+14*i*age*1.8;
        const y=game.hit.y-(55+22*cos(i*1.47))*sin(PI*age/.65)+age*age*145;
        c.save();c.globalAlpha=1-age/.65;oval(c,x,y,2.6,3.2,'#fff6d7');c.restore();
      }
    }
    if(offer){
      glow(c,800,529,73,'#ffce58e3');light(c,800,529,32,t,cream);
      if(!touch.matches)label(c,'J',800,529);
      label(c,isEn()?(touch.matches?'Tap the grip to share':'J · Share the umbrella'):(touch.matches?'点伞柄，共撑':'J · 递伞共撑'),800,116);
    }else if(this.joined&&game.count===2){
      label(c,isEn()?'She shields you':'这一阵，我来挡。',800,116);
    }else if(game.count===0||game.misses||game.count===3){
      label(c,isEn()?'←  Shield the light  →':'←  移伞挡光  →',800,116);
    }else if(finish>.13){
      label(c,this.joined?(isEn()?'One umbrella for two':'一伞两人'):(isEn()?'I kept you dry':'雨都落在我这边。'),800,116);
    }
  }
}
