// Die-cut registration marks for the shoes on each one-piece costume.
// Each row records the waist pin, seam at the left cuff, seam at the right
// cuff and lining colour. Coordinates are fractions of the source plate.
// Each shoe seam has its own extent. Long embroidered points between
// the shoes stay on the moving hem, even when the feet cross.
const costumes={
  'jiehuodu-core':         [[.58,.409],[.357,.224,.957,.500,.947],[.717,.632,.958,.928,.946],'#8c3019'],
  'liangzhu-core':        [[.51,.464],[.25,.031,.911,.416,.920],[.665,.489,.920,.895,.902],'#466761'],
  'liangzhu-partner-core':[[.55,.431],[.410,.298,.945,.458,.945],[.712,.617,.956,.772,.940],'#995238'],
  'wjiapo-core':          [[.493,.486],[.226,.083,.942,.454,.948],[.718,.597,.944,.991,.934],'#472f2f'],
  'wjiapo-partner-core':  [[.544,.466],[.392,.230,.853,.478,.851],[.761,.670,.854,.863,.843],'#281e1a'],
  'xixiang-core':         [[.516,.463],[.272,.156,.928,.507,.947],[.675,.592,.934,.925,.924],'#511821'],
  'xixiang-partner':      [[.504,.520],[.183,.042,.944,.271,.961],[.617,.491,.961,.710,.949],'#9d3021'],
  'baishe-core':          [[.508,.475],[.224,.073,.898,.443,.923],[.686,.540,.925,.952,.883],'#314343'],
  'baishe-partner-core':  [[.536,.432],null,null,'#457563']
};

const perforations=new WeakMap();
// Cut through the pale floral reserves on the red skirt and headdress.
// The face, collar and bare skin stay intact. Use the same die for shadows.
export function piercedPlate(id,source) {
  const child=id==='jiehuodu-child';
  if(!child&&id!=='jiehuodu-core')return source;
  if(perforations.has(source))return perforations.get(source);
  const w=source.width,h=source.height;
  const sheet=document.createElement('canvas');
  sheet.width=w;sheet.height=h;
  const g=sheet.getContext('2d',{willReadFrequently:true});
  g.drawImage(source,0,0);
  const pixels=g.getImageData(0,0,w,h),data=pixels.data;
  for(let y=0;y<h;y++){
    // The child's flowers already have a partial alpha mask. Open the
    // remaining ivory flecks only on the sleeves, tunic and trouser legs.
    if(child ? y<h*.31||y>h*.91||(y>h*.427&&y<h*.531)
             : (y>h*.109&&y<h*.242)||y>h*.946)continue;
    for(let i=(y*w+(child?Math.round(w*.25):0))*4,end=(y+1)*w*4;i<end;i+=4){
      if(!data[i+3])continue;
      const clear=child?Math.min(data[i]-185,data[i+1]-161,data[i+2]-102)
                       :Math.min(data[i]-215,data[i+1]-197,data[i+2]-199);
      if(clear>0)data[i+3]*=Math.max(0,1-clear/15);
    }
  }
  g.putImageData(pixels,0,0);
  perforations.set(source,sheet);
  return sheet;
}

const splitPlates=new WeakMap();
function parts(source,plan){
  if(splitPlates.has(source))return splitPlates.get(source);
  const [waist,first,second]=plan;
  const feet=[first,second].map(shoe=>{
    if(!shoe)return null;
    const [x,edgeA,left,edgeB,right]=shoe;
    const mask=new Path2D();
    mask.moveTo(edgeA,left);mask.lineTo(edgeB,right);
    mask.lineTo(edgeB,1);mask.lineTo(edgeA,1);mask.closePath();
    return {mask,x,y:(left+right)*.5};
  });
  const torso=new Path2D(),robe=new Path2D();
  torso.rect(0,0,1,waist[1]+.012);
  robe.rect(0,waist[1]-.007,1,1.007-waist[1]);
  for(const shoe of feet)if(shoe)robe.addPath(shoe.mask);
  const result={torso,robe,feet};
  splitPlates.set(source,result);
  return result;
}

// The score is tied to travelled distance. A planted foot subtracts the
// actor's displacement. The other swings through, toe up at the landing.
export function gait(id,pose,height) {
  const plan=costumes[id], speed=pose.speed||0;
  if(!plan||!speed||!Number.isFinite(pose.stride))return null;
  // Let shoes clear the hem gradually and land flat as speed falls to zero.
  const fraction=Math.min(1,Math.abs(speed)/200), span=.203*height;
  const amount=fraction*fraction*(3-2*fraction);
  const phase=(Math.abs(pose.stride)/(.027*2*span))%1;
  const cycle=phase*Math.PI*2;
  return {plan,phase,amount,span,direction:Math.sign(speed),
    bob:-height*.009*amount*Math.sin(cycle)**2,
    angle:.041*amount*Math.sin(cycle-.65)*Math.sign(speed)+.024*(pose.lag||0)};
}

function ankle(g,shoe,index,source,q,height,width,x,y,flip,shade) {
  const {phase,amount,span,direction,plan}=q;
  const t=((phase+(direction*flip===(index?1:-1)?0:.5))%1)*2;
  const u=Math.max(0,t-1);
  const swing=Math.sin(Math.PI*u);
  const ease=t<1 ? .5-t : -.5+6*u*u-4*u*u*u-u;
  const px=shoe?.x ?? (index ? .66 : .36), py=shoe?.y ?? .953;
  const base=x+px*width;
  const footX=base*(1-amount)+span*direction*ease*amount;
  const footY=y+py*height-height*.05*amount*swing*swing;
  const pivotX=(x+plan[0][0]*width)*.65+base*.35;
  const pivotY=y+height*.743;
  // Separate short gaiters behind the hem cover the ankle throughout its arc.
  const radius=height*.026;
  g.save();
  g.fillStyle=shade?'#291008':plan[3];
  g.beginPath();g.moveTo(pivotX-radius,pivotY);
  g.lineTo(pivotX+radius,pivotY);g.lineTo(footX+radius*.79,footY+radius*.75);
  g.lineTo(footX-radius*.79,footY+radius*.75);g.closePath();g.fill();
  g.translate(footX,footY);g.rotate(direction*amount*.24*Math.sin(2*Math.PI*u));
  if(shoe){
    g.scale(width,height);g.translate(-px,-py);
    g.clip(shoe.mask);g.drawImage(source,0,0,1,1);
  }else{
    // White Snake's gown falls below the shoes. Only a lifted hem reveals them.
    g.scale(height/320,height/320);
    g.beginPath();g.moveTo(-8,0);g.lineTo(-33,7);g.quadraticCurveTo(-40,13,-27,14);
    g.lineTo(7,14);g.lineTo(8,0);g.closePath();g.fill();
    g.lineWidth=1.2;g.strokeStyle=shade?'#291008':'#6e3d20';g.stroke();
  }
  g.restore();
}

export function walkPlate(g,source,step,foot,sole,scale,angle,flip,shade) {
  const q=parts(source,step.plan);
  const [w,h]=scale,x=-w*sole[0],y=-h*sole[1];
  g.save();g.translate(foot.x,foot.y);
  for(let i=0;i<2;i++)ankle(g,q.feet[i],i,source,step,h,w*flip,x*flip,y,flip,shade);
  g.translate(0,step.bob);g.rotate(angle);g.scale(flip,1);
  g.save();
  const [wx,wy]=step.plan[0],cx=x+wx*w,cy=y+wy*h;
  g.translate(cx,cy);g.rotate(step.angle*flip);g.translate(-cx,-cy);
  g.translate(x,y);g.scale(w,h);g.clip(q.robe,'evenodd');g.drawImage(source,0,0,1,1);
  g.restore();
  g.translate(x,y);g.scale(w,h);g.clip(q.torso);g.drawImage(source,0,0,1,1);
  g.restore();
}

// Two red silk plates for the ferry heroine. A curved mouth and the cut petals
// are part of the silhouette, so the light and the shadow agree at the wrist.
let sleeveCuts;
function sleevePattern(lower){
  const shape=new Path2D(lower
    ? 'M-9 1 Q-9 -13 4 -14 C32 -16 74 -9 92 -17 Q98 -18 99 -10 C94 11 101 31 97 47 Q94 58 83 56 C29 52 -4 22 -9 1Z'
    : 'M-12 0 C-11 -20 14 -20 31 -16 Q63 -12 99 -13 Q115 -8 109 8 C100 20 56 18 31 17 Q-8 20 -12 0Z');
  const borders=new Path2D(lower
    ? 'M-5 1 Q-6 -10 4 -11 C32 -13 74 -6 92 -14 Q97 -15 96 -10 C91 11 98 31 94 46 Q91 55 82 53 C28 49 -2 19 -5 1Z M84 -11 C79 12 90 38 83 53 M80 -10 C75 13 86 37 79 53'
    : 'M-8 0 C-7 -17 14 -17 31 -13 Q63 -9 99 -10 Q112 -6 106 7 C97 17 56 15 31 14 Q-6 17 -8 0Z');
  const holes=new Path2D(shape);
  const petal=new Path2D('M0 2Q-4 6 0 10Q4 6 0 2Z');
  for(const [x,y,r] of lower?[[23,6,.83],[59,22,1.37],[70,41,.54]]:[[18,0,1.06],[50,1,.89],[77,2,.68]]){
    for(let a=0;a<360;a+=45)holes.addPath(petal,new DOMMatrix().translate(x,y).rotate(a).scale(r));
  }
  holes.addPath(new Path2D(lower
    ? 'M11 0Q19 -10 35 -5Q25 -5 11 0 M34 5Q53 9 70 -2Q62 11 34 5 M26 18Q50 13 43 30Q40 20 26 18 M43 33Q59 32 64 44Q57 38 43 33 M71 10 Q77 29 75 34 Q68 29 71 10'
    : 'M29 -9 Q46 -8 38 8 Q38 0 29 -9 M42 9Q31 9 30 1Q34 4 42 9 M62 -6Q75 0 62 10Q66 2 62 -6'));
  const folds=new Path2D(lower
    ? 'M3 11Q13 2 33 -2Q59 -4 72 -6 M12 17C36 9 40 18 49 31Q53 38 69 37 M28 26Q22 22 15 22 M46 36Q30 33 24 26'
    : 'M25 -11Q45 -13 43 -4 M43 -4Q40 10 30 10 M56 11Q70 14 71 6 M86 10Q80 2 86 -7');
  if(lower)for(let y=-3;y<46;y+=8)folds.addPath(new Path2D('M89 '+y+'l3 3-3 3-3 -3Z'));
  return {shape,borders,holes,folds};
}

export function sleeve(g,from,to,height,flip,lower,shadow,drift=0){
  sleeveCuts??=[sleevePattern(false),sleevePattern(true)];
  const {shape,borders,holes,folds}=sleeveCuts[+lower];
  const dx=to.x-from.x,dy=to.y-from.y,d=Math.max(.01,Math.hypot(dx,dy));
  // The upper cap rotates with the shoulder. Gravity tips the broad,
  // hanging edge of the cuff down even when the wrist turns upward.
  const k=height/350*(lower ? .70 : .81),gravity=lower ? .39 : 0;
  g.save();g.transform(dx/100,dy/100,k*(-dy/d*flip*(1-gravity)+(lower?drift:0)),k*(dx/d*flip*(1-gravity)+gravity),from.x,from.y);
  g.lineJoin='round';g.lineCap='round';
  g.fillStyle=shadow?'#291008':'#a4140a';g.fill(holes,'evenodd');
  g.strokeStyle=shadow?'#291008':'#501509';g.lineWidth=2;g.stroke(shape);
  if(!shadow){
    g.lineWidth=1.8;g.strokeStyle='#d99232';g.stroke(borders);
    g.lineWidth=1.22;g.strokeStyle='#efb244';g.stroke(folds);
    g.lineWidth=.48;g.strokeStyle='#ffce79';g.stroke(holes);
  }
  g.restore();
}
