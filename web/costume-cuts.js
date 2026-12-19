// Registration marks on the original costume plates. The radius is a
// fraction of height, so the cuts stay round on robes of different widths.
// One die per pair of roles. Each is pressed before joints are separated.
const registers={
  'wjiapo-core': [[.31,.838,.062,-23],[.745,.829,.046,25],[.585,.635,.038,14]],
  'wjiapo-partner-core': [[.406,.766,.047,-14],[.789,.778,.045,17],[.703,.35,.05,23]],
  'liangzhu-core': [[.433,.775,.078,-11],[.57,.587,.039,17]],
  'liangzhu-partner-core': [[.475,.858,.058,-9],[.725,.857,.057,9],[.764,.474,.049,16]],
  'xixiang-core': [[.27,.855,.057,-8],[.761,.842,.059,21],[.535,.691,.035,0]],
  'xixiang-partner': [[.245,.742,.059,4],[.578,.826,.067,23],[.44,.389,.037,-12]],
  'baishe-core': [[.219,.833,.061,6],[.69,.834,.065,-8],[.365,.45,.05,-22]],
  'baishe-partner-core': [[.414,.856,.074,-7],[.709,.894,.053,14],[.631,.538,.042,-27]],
  'nezha-core': [[.658,.456,.056,7],[.171,.598,.038,-18]],
  'nezha-partner-core': [[.507,.467,.045,1],[.693,.381,.056,28],[.731,.752,.07,11]],
  'wukong-core': [[.502,.408,.045,21],[.563,.551,.043,12]],
  'wukong-partner-core': [[.695,.766,.074,-19],[.421,.867,.053,12],[.804,.539,.045,22]]
};
const designs={
  // Mirrored halves leave a continuous spine, as in folded paper.
  liangzhu:'M4 -6Q23 -49 49 -35Q50 -9 6 3Q31 -13 37 -27Q22 -27 4 -6Z M9 9Q40 -5 34 14Q32 23 25 19Q20 46 6 23Q24 32 24 11Z M4 -16Q17 -45 29 -43Q10 -49 4 -16Z',
  wjiapo:'M4 37Q3 -14 33 -36Q19 -15 4 37Z M16 -9Q20 -38 3 -44Q-1 -28 16 -9Z M15 5Q20 -18 43 -19Q35 -2 15 5Z M9 22Q25 4 42 6Q30 21 9 22Z M7 35Q18 24 30 27Q24 37 7 35Z',
  baishe:'M2 -37C38 -41 47 -4 26 2C16 6 8 -6 17 -12Q18 -3 25 -7C34 -16 21 -31 2 -30Z M4 -21Q-6 13 26 10Q35 9 46 -4C39 29 4 21 4 -21Z M4 13Q19 36 39 23Q32 39 18 35Q6 31 4 13Z',
  nezha:'M5 25Q5 -8 30 -23Q34 6 5 25Z M19 23Q24 9 48 3Q45 25 19 23Z M3 31Q23 26 36 31Q19 42 3 31Z',
  wukong:'M7 32C44 4 4 0 29 -32C23 -6 57 9 7 32Z M27 32Q47 22 44 8Q57 29 27 32Z M8 -3Q21 -20 8 -34Q13 -23 8 -3Z'
};
function die(key){
  const path=new Path2D();
  if(key==='xixiang'){
    for(let i=0;i<8;i++){
      const petal=new Path2D('M0 -8Q-16 -34 0 -43Q16 -34 0 -8Z M12 -28Q11 -44 18 -45Q24 -38 12 -28Z');
      path.addPath(petal,new DOMMatrix().rotate(45*i));
    }
    path.moveTo(5,0);path.arc(0,0,5,0,Math.PI*2);
  }else{
    const half=new Path2D(designs[key]);
    path.addPath(half);path.addPath(half,new DOMMatrix().scale(-1,1));
    if(key==='nezha'||key==='wukong')path.addPath(new Path2D('M0 2Q-15 -19 0 -46Q15 -19 0 2Z'));
  }
  return path;
}
export function carveCostume(id,source){
  const marks=registers[id.replace('-stride-core','-core')];
  if(!marks)return source;
  const plate=document.createElement('canvas');
  const w=plate.width=source.width,h=plate.height=source.height;
  // This immutable, once-engraved plate can stay in system memory while
  // scrolling backgrounds and the animation buffers use GPU resources.
  const c=plate.getContext('2d',{willReadFrequently:true});
  if(!c)return source;
  function stamp(){
    c.clearRect(0,0,w,h);
    c.drawImage(source,0,0);
    const cut=die(id.split('-')[0]);
    for(const [u,v,r,angle] of marks){
      c.save();c.translate(w*u,h*v);c.rotate(angle*Math.PI/180);c.scale(h*r/59,h*r/59);
      c.globalCompositeOperation='source-atop';c.lineJoin='round';
      c.lineWidth=7;c.strokeStyle='rgba(61,21,6,.80)';c.stroke(cut);
      c.lineWidth=3.6;c.strokeStyle='#edbd66';c.stroke(cut);
      // Keep the grain and painted ground between openings. Narrow bridges
      // connect the petals, while the other side shows the moving scenery.
      c.globalCompositeOperation='destination-out';c.fillStyle='#000';c.fill(cut,'evenodd');
      c.restore();
    }
  }
  stamp();
  plate.addEventListener('contextrestored',stamp);
  return plate;
}
