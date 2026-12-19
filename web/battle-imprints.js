import {clamp,oval,line,curve,glint,cream,gold} from './theatre-ink.js';
import {floor} from './theatre-base.js';

const still=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)');
let shield,plume,flame;

function rim(c,path,fill,stroke,w){
  c.fillStyle=fill;c.fill(path,'evenodd');
  c.strokeStyle=stroke;c.lineWidth=w;c.stroke(path);
}

// Each footfall, cast or riposte stays where it struck the painted surface.
// The opening under a wave and the narrow vein in a flame are transparent.
export function drawRipples(c,b){
  if(still.matches)return;
  plume??=new Path2D('M0 0Q34 -2 51 -24C64 -44 91 -43 88 -20C80 -36 66 -27 73 -19Q59 -25 52 -9Q37 1 0 0Z M43 -10Q57 -28 65 -28Q54 -17 53 -14Z');
  flame??=new Path2D('M0 0Q38 -10 42 -29L44 -16Q65 -24 71 -52C84 -26 64 -4 43 -1Z M53 -9Q71 -18 70 -33Q66 -21 53 -9Z');
  for(const r of b.ripples){
    const u=clamp((b.time-r.at)/.78,0,1),k=r.size;
    const radius=(29+135*Math.sqrt(u))*k;
    c.save();c.translate(b.screen(r.x),floor+1);
    c.globalAlpha*=Math.min(1,k+.14)*(1-u*u);
    oval(c,0,2,radius,radius*.073,null,b.fire?'#dd6738':'#33766e',3.2);
    oval(c,0,1,radius*.95,radius*.065,null,b.fire?'#ffc16c':'#c3f2da',1.9);
    for(const side of [-1,1]){
      c.save();c.scale(side,1);c.translate(radius*.40,0);
      c.scale(k*(.7+.45*u),k*Math.max(.03,Math.sin(Math.PI*Math.sqrt(u))));
      rim(c,b.fire?flame:plume,b.fire?'#a03718be':'#368980c2',b.fire?'#fcb953':'#abe4ce',1.75);
      for(let j=0;j<4;j++){
        const x=18+j*19+u*22,y=-4-(j%2?58:38)*(1-u);
        if(b.fire)glint(c,x,y,2.9,cream);
        else oval(c,x,y,2.5,4.2,'#d9f9df','#499b81',1.1);
      }
      c.restore();
    }
    c.restore();
  }
}

export function guardMark(c,b){
  if(b.outcome!=='active'||b.transition)return;
  const cue=b.threat(),armed=!!b.parry;
  if(cue||armed){
    shield??=new Path2D('M0 -27Q11 -19 22 -19C22 5 17 18 0 26C-17 18 -22 5 -22 -19Q-11 -19 0 -27Z');
    c.save();c.translate(b.screen(b.playerX)+b.face*66,floor+33);
    const shine=armed?'#b9ffe7':'#ffe7ac';
    oval(c,0,0,34,34,'#292013cb','#85532a',2);
    rim(c,shield,armed?'#166f66':'#a13d21',shine,2.8);
    line(c,0,-12,0,11,shine,3.3);
    for(const side of [-1,1])line(c,0,12,side*10,1,shine,3.3);
    c.beginPath();c.arc(0,0,32,-Math.PI/2,-Math.PI/2+Math.PI*2*(armed?1:cue.eta/.46));
    c.strokeStyle=shine;c.lineWidth=3.5;c.stroke();c.restore();
  }
  const v=b.counterFlash,t=v?(b.time-v.at)/.53:1;
  if(!armed&&t>=1)return;
  const u=armed?0:t;
  c.save();c.translate(b.screen(armed?b.playerX:v.x),floor-99);c.scale(armed?b.face:v.side,1);
  c.globalAlpha*=1-u*u;
  const r=still.matches?57:53+100*(1-(1-u)**3);
  for(let j=0;j<3;j++){
    const x=r-j*11,h=94+u*24-j*12;
    curve(c,[x-34,-h],[x+44,-h*.62],[x+38,h*.57],[x-29,h],
      [cream,b.fire?'#eb834a':'#81dfcb',gold][j],j===1?8:2.6);
  }
  glint(c,r+22,0,9,cream);
  c.restore();
}
