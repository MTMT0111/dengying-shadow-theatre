import {Stage,floor,horizontal,upKeys,actionKeys,vertical} from './theatre-base.js';
import {clamp,pt,oval,line,curve,path,ring,stick,fan,light,glint,ink,cream,gold,jade,red} from './theatre-ink.js';

const species=[['sea-crab','sea-shrimp','sea-turtle'],['fire-moth','fire-fox','fire-bull']];
const patterns=[[[0,0],[1,0,1],[1,0,2]],[[0,1],[1,0,1],[0,1,2]]];
const gates=['前方潮眼开了。走到浪心，点亮水纹或按空格收圈。','前方火门松了。走到扇边，点芭蕉扇或按空格平火。'];
export class Battle extends Stage{
  begin(){
    this.fire=this.id==='wukong';const family=Number(this.fire);
    this.playerX=this.act?280:370;this.slowCamera=0;this.walkSpeed=0;this.face=1;this.lift=0;this.vy=0;
    this.attack=0;this.wait=0;this.flying=null;this.shots=[];this.stun=0;this.ward=.7;this.wounds=0;
    this.hits??=0;this.victories??=0;this.swing=0;this.combo=0;this.queue=null;this.open=false;this.spark=null;
    this.foes=patterns[family][this.act].map((kind,i)=>{
      const home=655+i*405+(kind===2?77:0);
      return {id:i,key:species[family][kind],kind,x:home,home,y:floor,h:153+(kind===1?42:kind===2?111:0),
        hp:kind===2?5:kind===1?3:2,face:-1,clock:i*.51,rest:1.1+i*.24,windup:0,rush:0,blink:0,fade:0,tag:-1};
    });
    this.phaseTo(0,'fight',this.fire?'点火怪挥棍，点地走位；点画面上方或按 ↑ 起跳。':'点水怪甩出乾坤圈，点地走位；点画面上方或按 ↑ 起跳。');
    this.refresh();
  }
  refresh(){
    const alive=this.foes.filter(e=>e.hp>0).sort((a,b)=>Math.abs(a.x-this.playerX)-Math.abs(b.x-this.playerX));
    this.focus=alive.length?pt(alive[0].x,alive[0].y-alive[0].h*.5):pt(1870,555);
    if(!alive.length&&!this.open){
      this.open=true;this.shots=[];this.phaseTo(1,'gate',gates[Number(this.fire)]);this.sound('light');
    }
  }
  jump(){if(!this.lift&&!this.stun){this.vy=this.fire?580:647;this.lift=.1;this.sound(this.fire?'wood':'water');}}
  edge(code){
    if(upKeys.includes(code))this.jump();
    if(actionKeys.includes(code)||code==='KeyJ')this.perform();
  }
  perform(){
    if(this.stun||this.wait||this.transition)return;
    if(this.open && Math.abs(this.playerX-1870)<150){
      this.actEnd(this.fire?'芭蕉翻过火门，山风重新从两峰间穿过。':'乾坤圈收回掌中，潮门让开了。');return;
    }
    if(this.flying)return;
    this.swing++;this.combo=1-this.combo;this.attack=this.fire?.46:.34;this.wait=this.fire?.52:.70;
    if(!this.fire){
      const h=this.hand();this.flying={x:h.x+this.slowCamera,y:h.y,fromX:h.x+this.slowCamera,fromY:h.y,d:this.face,t:0};
    }
    this.sound(this.fire?'wood':'light');
  }
  down(x,y,button){
    const world=x+this.slowCamera;
    if(button===2 || y<319){this.heading(world);this.jump();if(button!==2)this.go(world);return;}
    if(this.open&&Math.abs(world-1870)<170&&y<floor+36){
      this.queue='gate';this.go(1870);if(Math.abs(this.playerX-1870)<145){this.goal=null;this.queue=null;this.perform();}return;
    }
    const foe=this.foes.filter(e=>e.hp>0&&Math.abs(world-e.x)<Math.max(98,e.h*.37)&&y>e.y-e.h-55&&y<e.y+22)
      .sort((a,b)=>Math.abs(a.x-world)-Math.abs(b.x-world))[0];
    if(foe){this.queue=foe;this.driveQueue();return;}
    if(Math.abs(world-this.playerX)<85 && y<floor-25){this.perform();return;}
    this.queue=null;this.go(world);
  }
  moved(x,y,dx,dy){
    if(dy<-27 && this.drag.fromY-y>78&&!this.drag.jumped){this.drag.jumped=true;this.jump();}
    if(!this.queue && y>floor-55)this.go(x+this.slowCamera);
  }
  driveQueue(){
    if(!this.queue)return;
    if(this.queue==='gate'){
      if(Math.abs(this.playerX-1870)<125){this.goal=null;this.queue=null;this.perform();}return;
    }
    const e=this.queue;if(e.hp<=0){this.queue=null;this.goal=null;return;}
    const gap=e.x-this.playerX,d=gap<0?-1:1,range=this.fire?164:355;
    if(Math.abs(gap)<=range){
      this.goal=null;this.heading(e.x);
      if(!this.wait&&!this.stun&&!this.flying){this.perform();this.queue=null;}
    }else this.go(e.x-d*(range-33));
  }
  hand(){
    const t=this.attack>0?Math.sin(Math.PI*(1-this.attack/(this.fire?.46:.34))):0;
    const d=Math.min(1,Math.abs(this.walkSpeed)/235),h=this.crouch?264:335;
    return pt(this.screen(this.playerX)+this.face*(84+57*t+18*d),floor-this.lift-h*.51-11*t);
  }
  hurt(e){
    if(e.hp<=0||e.tag===this.swing)return;e.tag=this.swing;e.hp--;e.blink=.38;e.windup=e.rush=0;e.rest=.78;
    e.x=clamp(e.x+this.face*(e.kind===2?20:36),260,1820);this.spark={x:e.x,y:e.y-e.h*.53,t:.4};
    if(!e.hp){e.fade=.72;this.victories++;}this.sound(e.hp?'wood':'gong');
  }
  stagger(d){
    if(this.ward>0)return;
    this.hits++;this.wounds++;this.ward=1.22;this.stun=.22;
    this.playerX=clamp(this.playerX+61*d,165,1980);this.sound('wood');
    if(this.wounds>=3){this.wounds=0;this.ward=2;this.playerX=clamp(this.playerX+68*d,165,1980);this.sound('light');}
    this.hint(this.fire?'看火纹先亮，再起跳越过低焰；按 ↓ 可躲高火。':'蟹钳先亮再扑。起跳越过浪头，落地可再出圈。');
  }
  tick(dt,held){
    this.wait=Math.max(0,this.wait-dt);this.attack=Math.max(0,this.attack-dt);
    this.ward=Math.max(0,this.ward-dt);this.stun=Math.max(0,this.stun-dt);if(this.spark)this.spark.t-=dt;
    if(horizontal(held))this.queue=null;this.driveQueue();this.crouch=vertical(held)>0&&!this.lift;
    this.walk(dt,this.stun?new Set():held,(this.fire?313:335)*(this.crouch?.54:1));
    if(this.lift>0){this.lift+=this.vy*dt;this.vy-=1390*dt;if(this.lift<=0){this.lift=0;this.vy=0;}}
    for(const e of this.foes){
      e.clock+=dt;e.blink=Math.max(0,e.blink-dt);
      if(!e.hp){e.fade=Math.max(0,e.fade-dt);continue;}
      const airborne=this.fire&&!e.kind;
      e.y=floor-(airborne?64+28*Math.sin(2.1*e.clock):3*Math.abs(Math.sin(e.clock*3)));
      if(e.windup>0){
        e.windup-=dt;
        if(e.windup<=0){
          e.rush=e.kind===2?.65:.40;
          if(airborne||e.kind===2||(!this.fire&&e.kind===1)){
            this.shots.push({x:e.x+e.face*40,y:floor-(airborne?165:35),vx:e.face*(this.fire?318:277),life:3.1});
          }
          this.sound(this.fire?'wood':'water');
        }continue;
      }
      if(e.rush>0){
        e.x=clamp(e.x+e.face*(e.kind===2?432:airborne?174:331)*dt,205,1910);
        if(Math.abs(this.playerX-e.x)<(e.kind===2?76:51)&&this.lift<(airborne?160:72)&&!(airborne&&this.crouch))this.stagger(e.face);
        e.rush-=dt;if(e.rush<=0)e.rest=1.17;continue;
      }
      e.rest=Math.max(0,e.rest-dt);const gap=this.playerX-e.x;
      if(Math.abs(gap)<(airborne?456:370)){
        e.face=gap<0?-1:1;
        if(!e.rest && Math.abs(gap)<(airborne?356:e.kind===2?247:e.kind===1?201:151))e.windup=e.kind===2?.84:.65;
        else if(Math.abs(gap)>58&&!e.blink)e.x+=e.face*(this.fire?76:54)*dt;
      }else{
        const mark=e.home+64*Math.sin(e.clock*.59);e.face=mark<e.x?-1:1;e.x+=clamp(mark-e.x,-63*dt,63*dt);
      }
    }
    this.shots=this.shots.filter(b=>{
      b.life-=dt;b.x+=b.vx*dt;
      if(Math.abs(b.x-this.playerX)<37&&b.y>floor-this.lift-(this.crouch?105:258)&&b.y<floor-this.lift-9){this.stagger(Math.sign(b.vx));return false;}
      return b.life>0;
    });
    if(this.flying){
      const a=this.flying;a.t=Math.min(1,a.t+dt/.69);const arc=Math.sin(a.t*Math.PI),back=clamp((a.t-.48)/.52,0,1),hand=this.hand();
      a.x=a.fromX+a.d*372*arc+(hand.x+this.slowCamera-a.fromX)*back;a.y=a.fromY-34*arc+(hand.y-a.fromY)*back;
      for(const e of this.foes)if(Math.abs(e.x-a.x)<49+e.h*.16&&a.y>e.y-e.h-23&&a.y<e.y+17)this.hurt(e);
      if(a.t>=1)this.flying=null;
    }
    if(this.fire&&this.attack>.075&&this.attack<.385){
      for(const e of this.foes){const dist=(e.x-this.playerX)*this.face;
        if(dist>-22&&dist<235&&Math.abs((floor-this.lift-133)-(e.y-e.h*.5))<150)this.hurt(e);}
    }
    this.refresh();
  }
  detail(){return {foes:this.foes.map(e=>({key:e.key,screenX:this.screen(e.x),centerY:e.y-e.h*.52,hp:e.hp})),
    lift:this.lift,defeated:this.victories,hits:this.hits,open:this.open};}
  paint(c){
    const gate=this.screen(1870);
    if(gate<1660){
      for(let n=0;n<3;n++){
        const x=gate-44+n*43,amp=this.open?14:70+9*Math.sin(this.time*3+n);
        if(this.fire)path(c,[[x-14,floor],[x-14,floor-amp*.51],[x+8,floor-amp],[x+17,floor-14],[x+16,floor]],'#c75f39a8',gold,2);
        else curve(c,[x-14,floor],[x-43,floor-amp*.82],[x+25,floor-amp],[x+24,floor-amp*.51],jade,6);
      }
      if(this.open){this.partner(c,1915);if(this.fire)fan(c,gate,564,1,.80);else light(c,gate,555,33,this.time,cream);}
    }
    for(const e of this.foes){
      if(!e.hp&&!e.fade)continue;const opacity=e.hp?1:e.fade/.72;
      const x=this.screen(e.x)+(e.blink?Math.sin(e.blink*53)*5:0),y=e.y-(1-opacity)*34;
      if(x<-160||x>1790)continue;
      oval(c,x,floor+2,e.h*.22,4,'#47341b27');
      this.sprite(c,e.key,x,y,e.h,e.face>0,(e.windup?-e.face*.11:e.rush?e.face*.16:.033*Math.sin(e.clock*2.8)),opacity);
      if(e.windup)light(c,x+e.face*26,y-e.h*.62,18+Math.sin(e.clock*21)*5,this.time,gold);
      if(e.blink)glint(c,x+e.face*17,y-e.h*.52,9+e.blink*9,cream);
    }
    for(const b of this.shots){const x=this.screen(b.x),d=Math.sign(b.vx);
      curve(c,[x-d*39,b.y+8],[x-d*21,b.y-15],[x-d*10,b.y+6],[x,b.y],this.fire?red:jade,6);oval(c,x,b.y,7,6,cream);}
    const held=this.player(c,{front:this.hand(),height:this.crouch?266:335});
    if(this.fire){
      if(this.transition&&this.open)fan(c,held.x,held.y,this.face,1);
      else stick(c,held,this.face,this.attack?(this.combo?.83-1.65*(1-this.attack/.46):-.8+1.62*(1-this.attack/.46)):-.92);
    }else if(this.flying)ring(c,this.screen(this.flying.x),this.flying.y,this.time*2.5);
    else ring(c,held.x+this.face*21,held.y-8,this.time*.25);
    if(this.open)this.guide(c);
    if(this.spark?.t>0){const a=this.spark;for(let i=0;i<4;i++)glint(c,this.screen(a.x)+Math.cos(i*1.57)*37*(1-a.t),a.y+Math.sin(i*1.57)*27*(1-a.t),4,cream);}
    if(this.ward>.05&&this.hits>0)light(c,this.screen(this.playerX),floor-this.lift-144,40,this.time*3,cream);
  }
}
