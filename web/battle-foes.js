import {floor} from './theatre-base.js';
import {clamp,toward} from './theatre-ink.js';

const armies=[
  [['sea-crab','潮钳',24,163],['sea-shrimp','虾将',30,198],['sea-turtle','鼓甲',37,220]],
  [['fire-moth','火翅',22,177],['fire-fox','赤狐',31,194],['fire-bull','云牛',39,229]]
];
const charts=[
  [[[0,0],[1,0,1]],[[1,0,1],[2,1,0]],[[0,1,1],[2]]],
  [[[0,1],[1,0,1]],[[1,0,0],[1,2,0]],[[0,1,0],[2]]]
];
export function makeWave(b,wave){
  const family=Number(b.fire),types=charts[family][b.act][wave];
  return types.map((kind,i)=>{
    const boss=b.act===2&&wave===1;
    const [key,common,hp,height]=armies[family][kind];
    // Reinforcements approach from both ends; a circle or fan cannot erase the whole line at once.
    const home=boss?1485:wave===0?681+i*303:[1440,813,1750][i];
    const max=boss?(b.fire?112:108):hp+(b.act>0?2:0);
    return {id:`${b.act}-${wave}-${i}`,key,name:boss?(b.fire?'赤焰牛王':'震海鼓龟'):common,
      kind,boss,max,hp:max,lag:max,form:0,face:-1,x:home,y:floor,home,h:boss?315:height,
      clock:i*.57,rest:1.1+i*.22,tele:0,wind:0,run:0,reel:0,blink:0,
      cycle:0,armour:kind===2?2:0,guard:0,move:'',marks:[],tags:new Set(),echo:0};
  });
}
const bossMoves=[
  [['drum','brine'],['doubleDrum','rush','brine'],['doubleDrum','rush2','doubleDrum','brine']],
  [['ram','cinder'],['ram','fall','cinder'],['rush2','fall','ram','fall']]
];
function nextMove(b,e){
  if(e.boss){
    const dance=bossMoves[Number(b.fire)][e.form];
    return dance[e.cycle++%dance.length];
  }
  if(b.fire)return e.kind===0?'ember':e.kind===1?(++e.cycle%3?'burrow':'cinder'):'ram';
  return e.kind===0?'rush':e.kind===1?'brine':'drum';
}
function wind(e,move){
  return ({rush:.78,burrow:.82,ram:1.12,rush2:.98,drum:.95,doubleDrum:1.07,brine:.78,
    cinder:.83,ember:.72,fall:1.2}[move])*(e.boss?1.08:1);
}
function emit(b,x,y,vx,vy,type,power){
  b.shots.push({x,y,vx,vy,type,power,life:type==='fall'?2.7:3.8,owner:b.swing,reflected:false});
}
function drum(b,e,speed){
  for(const d of [-1,1])emit(b,e.x+d*37,floor-30,d*speed,0,'wave',e.boss?10:8);
}
function chargeDuration(move){return move==='rush2'?.65:move==='ram'?.57:.44;}
function chargeSpeed(e){return e.boss?384:e.kind===2?339:289;}
function chargeRadius(e){return e.boss?65:49;}
export function chargeEnd(e){
  const stop=clamp(e.x+e.face*chargeDuration(e.move)*chargeSpeed(e),178,1920);
  return stop+e.face*chargeRadius(e);
}
function launch(b,e){
  const move=e.move,power=e.boss?10:7;
  if(['rush','burrow','ram','rush2','rushEcho'].includes(move)){
    e.run=chargeDuration(move);
    if(move==='rush2')e.echo=e.run+.38;
  }else{
    if(move==='drum'||move==='doubleDrum'||move==='drumEcho'){
      drum(b,e,e.form>0?284:260);
      if(move==='doubleDrum')e.echo=.45;
    }else if(move==='fall'){
      for(const mark of e.marks)emit(b,mark,327,0,278,'fall',power+1);
    }else{
      const high=move==='ember';emit(b,e.x+e.face*41,floor-(high?161:45),e.face*(high?309:264),0,high?'ember':b.fire?'cinder':'brine',power);
      if(e.boss&&e.form>=1)emit(b,e.x+e.face*48,floor-143,e.face*247,0,'ember',power-3);
    }
    e.rest=e.boss?(e.form===2?1.18:1.43):1.2;
    e.reel=e.boss?.52:.27;
  }
  b.sound(b.fire?'wood':e.kind===2&&move.toLowerCase().includes('drum')?'gong':'water');
}
export function tickFoes(b,dt){
  for(const e of b.foes){
    if(b.outcome!=='active')return;
    e.clock+=dt;e.blink=Math.max(0,e.blink-dt);e.lag=toward(e.lag,e.hp,dt*28);
    if(!e.hp)continue;
    const high=b.fire&&e.kind===0;
    e.y=floor-(high?62+25*Math.sin(e.clock*2.12):3*Math.abs(Math.sin(e.clock*3)));
    if(e.echo>0){
      e.echo-=dt;
      if(e.echo<=0&&!e.run){
        e.move=e.move==='doubleDrum'?'drumEcho':'rushEcho';
        e.face=b.playerX<e.x?-1:1;e.wind=e.tele=.76;
      }
    }
    if(e.tele>0){
      // Keep the two preparation strokes and the launch on the same clock
      // as the player's drum exercise. A silent game still shows the ripples.
      const beating=!b.fire&&e.kind===2&&e.move.toLowerCase().includes('drum');
      if(beating&&(e.tele===e.wind||(e.tele>e.wind*.5&&e.tele-dt<=e.wind*.5)))b.sound('wood');
      e.tele-=dt;
      if(e.tele<=0){e.tele=0;launch(b,e);}
      continue;
    }
    if(e.run>0){
      e.x=clamp(e.x+e.face*chargeSpeed(e)*Math.min(dt,e.run),178,1920);
      if(Math.abs(b.playerX-e.x)<chargeRadius(e)&&b.lift<(e.boss?84:67))
        b.hitPlayer(e.face,e.boss?12:8);
      e.run=Math.max(0,e.run-dt);
      if(!e.run){e.rest=e.boss?1.62:1.3;e.reel=.55;}
      continue;
    }
    e.rest=Math.max(0,e.rest-dt);e.reel=Math.max(0,e.reel-dt);
    const gap=b.playerX-e.x,d=Math.abs(gap);
    if(d<(e.boss?630:high?481:420)){
      e.face=gap<0?-1:1;
      const range=e.boss?448:high?346:e.kind===1?254:e.kind===2?262:146;
      if(d<range && !e.rest && !e.reel && e.echo<=0){
        e.move=nextMove(b,e);e.wind=e.tele=wind(e,e.move);
        if(e.move==='fall')e.marks=[clamp(b.playerX,190,1940),clamp(b.playerX+(b.walkSpeed<0?-126:126),190,1940)];
      }else if(d>(high?112:82)&&!e.reel){
        const speed=e.boss?(b.fire?52:32):high?73:e.kind===2?49:82;
        e.x+=e.face*speed*dt;
      }
    }else{
      const mark=e.home+Math.sin(e.clock*.59)*(e.boss?27:63);
      if(Math.abs(mark-e.x)>4)e.face=mark<e.x?-1:1;
      e.x=toward(e.x,mark,69*dt);
    }
  }
  b.shots=b.shots.filter(p=>{
    if(b.outcome!=='active')return false;
    if(p.life<=0)return false;
    p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;
    if(p.type==='fall'&&p.y>=floor-7){
      b.sparkAt(p.x,floor-14,'#da7947',.42);
      if(Math.abs(p.x-b.playerX)<39&&b.lift<55)b.hitPlayer(b.playerX<p.x?-1:1,p.power);
      return false;
    }
    if(p.reflected){
      const e=b.foes.find(f=>f.hp&&Math.abs(f.x-p.x)<48&&p.y>=f.y-f.h-12&&p.y<=f.y+8);
      if(e){b.damage(e,12,'wind-'+p.owner,'skill');return false;}
    }else if(Math.abs(b.playerX-p.x)<34 && p.y>floor-b.lift-(b.crouch?104:256)&&p.y<floor-b.lift-6){
      b.hitPlayer(Math.sign(p.vx)||1,p.power);return false;
    }
    return p.life>0&&p.x>34&&p.x<2150;
  });
}
