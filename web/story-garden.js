import {clamp, pt, oval, line, curve, glint} from './theatre-ink.js';
import {isEn} from './lang.js';

// All positions are in stage coordinates. Each piece moves independently of the
// painted backplate and travels with the same camera as the actors.
const still=matchMedia('(prefers-reduced-motion: reduce)');
const sepia='#512619', gilt='#ffd788';
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const hints={
  liangzhu:['拖动引蝶','Drag to guide the butterflies'],
  baishe:['划水引鱼','Drag to stir the lake'],
  wind:['拂动秋叶','Swipe to stir the leaves'],
  hearth:['拂动灯火','Swipe to fan the flame']
};
const wing=new Path2D('M0 0 Q8 -27 39 -30 Q40 -18 34 -10 L40 -9 Q36 0 23 4 Q32 12 23 21 L18 19 L13 25 Q4 22 0 7Z M7 -5 Q13 -20 29 -22 Q16 -9 7 -5Z M9 1 Q17 -8 32 -8 Q24 0 9 1Z M6 7 Q14 6 18 15 Q9 14 6 7Z');
const leaf=new Path2D('M-18 0 Q-9 -15 3 -9 L2 -6 L10 -8 L8 -5 Q14 -5 21 0 Q11 8 7 6 L7 4 Q-1 14 -14 3Z M-12 0 Q-5 -3 15 0 Q-3 1 -12 0Z');
const fishBody=new Path2D('M-27 0 Q-4 -23 16 -13 Q29 -8 30 -1 C16 14 -3 10 -27 0Z M7 -11 Q22 -6 10 3 Q15 -5 7 -11Z M-11 -3 Q-6 -10 3 -10 Q-1 -4 -11 -3Z');
const fishTail=new Path2D('M0 0 Q-15 -14 -31 -12 Q-19 1 -11 1 Q-26 4 -24 15 Q-9 14 0 0 Z');
function piece(c,shape,dye){
  c.fillStyle=dye;c.fill(shape,'evenodd');
  c.strokeStyle=sepia;c.lineWidth=1.5;c.stroke(shape);
}
export function silkWings(c,x,y,k,turn,pink,flap){
  c.save();c.translate(x,y);c.rotate(turn);c.scale(k,k);
  for(const side of [-1,1]){
    c.save();c.scale(side*flap,1);
    piece(c,wing,pink?'#b73131':'#18665d');
    for(const [u,v,r] of [[33,-20,2.5],[28,-14,1.5],[26,-3,1.6],[21,10,2.5],[15,18,1.8]]){
      oval(c,u,v,r,r,gilt,sepia,.7);
    }
    curve(c,[1,-6],[6,-15],[11,-14],[10,-22],sepia,1.5);
    c.restore();
  }
  oval(c,0,2,2.8,13,sepia);line(c,0,-5,0,5,gilt,1.5);c.restore();
}
function carp(c,x,y,d,angle,t){
  c.save();c.translate(x,y);c.scale(d,1);c.rotate(angle);
  c.save();c.translate(-22,0);c.rotate(.39*Math.sin(t*16));piece(c,fishTail,'#c14726');c.restore();
  piece(c,fishBody,'#e1692f');
  curve(c,[-21,1],[-5,9],[15,11],[28,-1],gilt,2);
  oval(c,21,-5,3.3,3.3,gilt,sepia,1);oval(c,22,-5,1.8,1.8,sepia);
  c.restore();
}

export class StoryGarden {
  constructor(id,act,x){
    this.kind=id==='wjiapo'?(act===2?'hearth':'wind'):id;
    this.pair=[pt(x+50,311),pt(x+187,340)];
    this.traces=[];
    this.lastPulse=-10;
    this.used=false;
    this.aim=null;
    this.leap=null;
    this.releaseAt=-10;
  }
  get prompt(){return hints[this.kind][isEn()?1:0];}
  guide(x,y,t){
    this.used=true;
    const old=this.aim;
    this.aim=pt(x,clamp(y,117,735));
    const d=old&&x<old.x?-1:1;
    if(this.kind==='baishe'&&(!this.leap||t-this.leap.t>.94)){
      this.leap={x,d,t};
    }
    if(!old||gap(old,this.aim)>2)this.pulse(this.aim,t,d);
  }
  pulse(p,t,d){
    if(t-this.lastPulse<.075)return;
    this.lastPulse=t;
    const lake=this.kind==='baishe';
    if(lake&&this.traces.length&&Math.abs(this.traces.at(-1).x-p.x)<30)return;
    this.traces.push({x:p.x,y:p.y,d,t});
  }
  release(t){
    if(this.aim)this.releaseAt=t;
    this.aim=null;
  }
  tick(dt,t,hero,mate,rod){
    while(this.traces.length&&t-this.traces[0].t>1.52)this.traces.shift();
    if(this.kind!=='liangzhu'){
      if(!still.matches&&(rod||Math.abs(hero.speed)>45)){
        this.pulse(rod?hero.front:pt(hero.x,hero.y-12),t,-hero.facing);
      }
      return;
    }
    // Fingers lead; releasing lets both butterflies settle on the two hands.
    const resting=t-this.releaseAt<2.1;
    const perch=resting||!!rod;
    for(let i=0;i<2;i++){
      const p=this.pair[i],d=i?1:-1,actor=i?mate:hero;
      const q=this.aim??(perch?actor.front:pt(actor.x+actor.facing*115,actor.y-389));
      const breeze=still.matches||perch?0:1;
      const targetX=q.x+(this.aim?d*43:0)+breeze*Math.cos(t*1.53+i*2.2)*(this.aim?18:68);
      const targetY=q.y+(this.aim?-24:perch?-19:0)+breeze*Math.sin(t*2.4+i*1.7)*26;
      const ease=still.matches?1:1-Math.exp(-dt*(this.aim?10:perch?6:3.8));
      p.x+=(targetX-p.x)*ease;p.y+=(targetY-p.y)*ease;
    }
  }
  paint(c,t,camera,lane){
    const lake=this.kind==='baishe',flame=this.kind==='hearth';
    c.save();c.translate(-camera,0);
    if(!still.matches)for(const p of this.traces){
      const age=t-p.t,u=age/1.52;
      if(u>=1)continue;
      c.save();c.globalAlpha=.94*(1-u);
      if(lake){
        const y=lane-52+Math.sin(p.x*.03)*11;
        for(let i=0;i<2;i++)oval(c,p.x,y,16+age*41+i*14,3+age*7+i*3,null,i?'#fff1bc':'#4c776d',2);
      }else if(this.kind==='wind'){
        c.translate(p.x+p.d*age*92+28*Math.sin(age*4+p.t),p.y+age*(108*age-122));
        c.rotate(p.t+age*4);c.scale(.86,.78*Math.cos(age*5+p.t));
        piece(c,leaf,Math.sin(p.t*9)>0?'#b64526':'#d9892c');
        line(c,-25,0,-14,0,sepia,2);
      }else{
        const x=p.x+Math.sin(age*5+p.t*8)*17,y=p.y-age*(flame?98:36);
        glint(c,x,y,(flame?6:4)*(1-u),gilt);
      }
      c.restore();
    }
    if(lake&&this.leap){
      const {x,d,t:at}=this.leap,u=(t-at)/.92;
      if(u>=0&&u<1){
        const lift=4*u*(1-u),origin=lane-52;
        c.save();c.globalAlpha=clamp(lift*4,0,1);
        carp(c,still.matches?x:x+d*(u-.5)*152,origin-lift*(still.matches?8:96),
          d,still.matches?0:Math.atan2(4*(2*u-1)*96,152),still.matches?0:t);
        c.restore();
      }
    }
    if(this.aim){
      const {x,y}=this.aim;
      const radius=flame?119:44;
      const bloom=c.createRadialGradient(x,y,0,x,y,radius);
      bloom.addColorStop(0,flame?'#fff2abaf':'#ffda805e');bloom.addColorStop(1,'#ff981a00');
      c.fillStyle=bloom;c.fillRect(x-radius,y-radius,2*radius,2*radius);
      glint(c,x,y,7,'#fff3c0');
    }
    if(this.kind==='liangzhu'){
      this.pair.forEach(({x,y},i)=>{
        const phase=t*(this.aim?14:9)+2*i;
        const flap=still.matches?1:.42+.58*Math.abs(Math.cos(phase));
        silkWings(c,x,y,this.aim?.82:.65,i?.33:-.37,i,flap);
      });
    }
    c.restore();
  }
}
