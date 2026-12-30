// Sample each swing in model coordinates. This also works while scrubbing or skipping frames.
function bladeRibbon(T,actor,cam,canvas,overlay){
 const sea=!!actor.gun,ctx=overlay||document.createElement('canvas').getContext('2d')
 if(!overlay){
  ctx.canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none'
  canvas.after(ctx.canvas)
 }
 const cuts=sea?[[.32,.55],[.92,1.18]]:[[.67,1.055],[1.505,1.86],[2.64,2.96]]
 const bands=sea?[[0,-33],[-40,-227],[-128,-323]]:[[0,-155],[0,-635],[-49,-841]]
 const paths=cuts.map(([start,end])=>{
  const points=[]
  for(let i=0;i<=40;i++){
   actor.pose(start+(end-start)*i/40,'action')
   points.push(bands.map(([x,y])=>new T.Vector3(x,y,0).applyQuaternion(actor.blade.quaternion).add(actor.blade.position)))
  }
  return {start,end,points}
 })
 actor.pose(0,sea?'still':'action')
 return time=>{
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!overlay){
   if(ctx.canvas.width!==canvas.width||ctx.canvas.height!==canvas.height){ctx.canvas.width=canvas.width;ctx.canvas.height=canvas.height}
   ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);ctx.clearRect(0,0,w,h)
  }
  const span=sea?.105:.14
  const path=paths.find(p=>time>=p.start&&time<p.end+span)
  if(!path)return
  const {start,end,points}=path
  actor.root.updateWorldMatrix(true,false)
  function project(p){
   const v=p.clone().applyMatrix4(actor.root.matrixWorld).project(cam)
   return [(1+v.x)*w/2,(1-v.y)*h/2]
  }
  ctx.save();ctx.globalCompositeOperation='lighter'
  let prev
  const lo=Math.max(start,time-span),hi=Math.min(end,time)
  for(let i=0;i<=16;i++){
   const t=lo+(hi-lo)*i/16,k=(t-start)/(end-start)*40,j=Math.min(39,Math.floor(k))
   const row=points[j].map((p,n)=>project(p.clone().lerp(points[j+1][n],k-j)))
   if(prev){
    const strength=Math.max(0,1-(time-t)/span)
    for(let b=0;b<2;b++){
     ctx.globalAlpha=strength*(b?.47:.23)
     ctx.fillStyle=sea?'#50cfff':'#ff682a'
     ctx.beginPath();ctx.moveTo(...prev[b]);ctx.lineTo(...row[b]);ctx.lineTo(...row[b+1]);ctx.lineTo(...prev[b+1]);ctx.fill()
    }
    ctx.globalAlpha=strength;ctx.strokeStyle=sea?'#ceffff':'#fff0a2';ctx.lineWidth=2.8
    ctx.shadowColor=sea?'#34c9ff':'#ff5d19';ctx.shadowBlur=7
    ctx.beginPath();ctx.moveTo(...prev[2]);ctx.lineTo(...row[2]);ctx.stroke();ctx.shadowBlur=0
   }
   prev=row
  }
  ctx.restore()
 }
}
