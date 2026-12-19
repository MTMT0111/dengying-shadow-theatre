// Landscape details share the stage clock and existing three-act palettes.
import {oval,curve,line} from './theatre-ink.js';

const {sin,cos,PI}=Math;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const phase=n=>n-Math.floor(n);
const bamboo=new Path2D('M0 0Q6 -6 22 0 Q11 6 0 0');
function haze(c,x,y,r,alpha,rgb='255,213,108'){
  const wash=c.createRadialGradient(x,y,0,x,y,r);
  wash.addColorStop(0,'rgba('+rgb+','+alpha+')');
  wash.addColorStop(1,'rgba('+rgb+',0)');
  c.fillStyle=wash;c.fillRect(x-r,y-r,r*2,r*2);
}
function academy(c,a,t,shift){
  if(a===0){
    for(const x of [224,1398])haze(c,x+shift,175,102,.24+.06*sin(3*t+x));
    for(let j=0;j<8;j++){
      const u=phase(j*.618+t*.075);
      c.save();
      c.translate(342+j*106+137*u+34*sin(t+j)+shift,266+u*312);
      c.rotate(.68+.49*sin(t*1.9+j));
      c.scale(.7,sin(u*16+j)*.9);
      c.globalAlpha=sin(u*PI)*.76;
      c.fillStyle=['#736b2e','#587154','#bb9136'][j%3];c.fill(bamboo);
      line(c,-3,0,16,0,'#fae19a',.86);c.restore();
    }
  }
  // Flecks of dust gather inside each shaft of sun.
  for(let j=0;j<46;j++){
    const u=phase(j*.179+t*(.09+.02*cos(j*3.6)));
    const x=(a===0?426:a===1?92:533)+(a===0?-1:1)*u*230+(j*71%250)+19*sin(t+j)+shift;
    const y=170+434*u;
    const k=sin(u*PI)*(.52+.47*cos(t*2+j));
    oval(c,x,y,1.3+k*1.5,1.3+k*1.5,'rgba(255,247,193,'+k*.85+')');
  }
}
function hills(c,a,t,shift,voice){
  if(a===2){
    haze(c,1256+shift,247,147,.21+.07*sin(t*6)+voice*.18);
    haze(c,1462+shift,584,106,.26+.08*cos(t*7));
    // Hearth and lamp light fall across the same earthen floor.
    c.save();c.translate(1340+shift,663);c.scale(1,.28);
    haze(c,0,0,250,.25+.05*sin(t*5)+voice*.2);c.restore();
  }else if(a===0){
    haze(c,1410+shift*.5,118,156,.13+.04*sin(t*.46),'255,243,196');
    for(let j=0;j<5;j++){
      const k=phase(t*.018+j*.151),x=1954*k-204+shift,y=314+112*sin(k*5+j);
      c.save();c.globalAlpha=.32*sin(k*PI);
      curve(c,[x-74,y+4],[x-35,y-23],[x+20,y+14],[x+49,y-6],'#ffe2b9',2);
      curve(c,[x-4,y],[x+46,y+8],[x+23,y+14],[x+96,y-2],'#ffdebd',1);
      c.restore();
    }
  }
  if(a!==2)for(let j=0;j<12;j++){
    const u=phase(j*.391+t*(.11+.022*sin(j)));
    const x=(j*491%1560)+138*u+sin(t+j)*36+shift;
    c.save();c.translate(x,48+683*u);c.rotate(j+t*1.56);
    c.scale(.65+sin(t+j)*.27,sin(t*2+j));c.globalAlpha=sin(PI*u);
    c.fillStyle=j%2?'#be5622':'#f3af4d';c.fill(bamboo);c.restore();
  }
}
function lake(c,a,t,shift){
  // Ink swallows bank low over the distant shore in the first act.
  if(!a)for(let j=0;j<3;j++){
    const u=phase(t*.063+.2),x=1890*u-88-j*61+shift*.45,y=297-74*sin(u*4.9)+j*8+18*sin(12*u+j);
    const height=sin(t*8.6-.8*j)*9;
    c.save();c.translate(x,y);c.scale(.87-j*.1,.87-j*.1);c.rotate(cos(t+j)*.17);
    c.fillStyle='#573729ce';c.beginPath();c.moveTo(-11,-1);
    c.quadraticCurveTo(-4,4,11,-2);c.quadraticCurveTo(5,-5,1,-1);
    c.quadraticCurveTo(-5,-6,-16,height-5);c.quadraticCurveTo(-7,height+2,-3,1);
    c.lineTo(-13,5);c.closePath();c.fill();
    curve(c,[1,0],[3,height],[4,height],[13,height-2],'#573729ce',2);c.restore();
  }
  if(a===1)haze(c,236+shift,371,124,.3+.08*sin(t*5));
  for(let j=0;j<40;j++){
    const u=phase(j*.73+t*(a===1?.86:.35)+j*j*.013);
    const x=65+(j*397%1450)+shift, y=476+(j*281%161);
    c.save();c.globalAlpha=sin(PI*u)*.56;
    const color=a===1?'#9ad5dc':a===2?'#c2ddd6':'#fff9c8';
    if(a===1)oval(c,x,y,3+u*20,1+u*4,null,color,1.4);
    else{
      const w=(5+12*sin(u*PI));
      curve(c,[x-w,y],[x-1,y+3*sin(t+j)],[x+6,y-2],[x+w,y],color,j%3===0?2.35:1.4);
    }
    c.restore();
  }
}
export function sceneLight(c,scene){
  if(reduced.matches)return;
  const {act,time}=scene;
  const shift=-(scene.sceneryPan??(scene.slowCamera/450))*38;
  c.save();c.lineCap='round';
  if(scene.id==='wjiapo')hills(c,act,time,shift,scene.api.music?.ariaLevel||0);
  if(scene.id==='liangzhu')academy(c,act,time,shift);
  if(scene.id==='baishe')lake(c,act,time,shift);
  c.restore();
}
