// Vertex-lit geometry shared by the WebGL and CPU renderers.
function nightGarden(T,scene,lava=false){
 const pi=Math.PI,TAU=pi*2,{sin,cos}=Math,V=(...v)=>new T.Vector3(...v)
 const world=new T.Group();scene.add(world)
 let seed=971,rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
 const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 function batch(){
  const xyz=[],rgb=[],idx=[]
  function point(x,y,z,c,f=1){
   xyz.push(x,y,z);rgb.push(((c>>16)/255)**2*f,((c>>8&255)/255)**2*f,((c&255)/255)**2*f)
   return xyz.length/3-1
  }
  function poly(pts,col,f=1){
   const start=xyz.length/3
   for(const p of pts)point(...p,col,f)
   for(let i=2;i<pts.length;i++)idx.push(start,start+i-1,start+i)
  }
  function tube(x,y,z,r,s,h,n,col,lean=0,noise=0){
   let start=xyz.length/3
   for(let i=0;i<n;i++){
    const a=TAU*i/n,k=1+noise*(rand()-.5),l=.63+.28*cos(a+.8)
    point(x+cos(a)*r*k,y+noise*r*rand()*.38,z+sin(a)*r*k,col,l*.62)
    point(x+cos(a)*s+lean,y+h,z+sin(a)*s,col,l*1.5)
    let j=start+i*2,q=start+((i+1)%n)*2;idx.push(j,q,j+1,j+1,q,q+1)
    if(i>1&&s>0)idx.push(start+1,j-1,j+1)
   }
  }
  function mesh(parent=world){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(idx);g.computeVertexNormals()
   const o=new T.Mesh(g,mat);parent.add(o);return o
  }
  return {point,poly,tube,mesh,idx}
 }
 const disk=batch(),polar=(r,a,y=0)=>[sin(a)*r,y,cos(a)*r]
 // Level circular clearing with mottled moonlight and a dark moss fringe.
 let prev=[]
 for(let j=0;j<=64;j++){
  let row=[],r=j*.25
  for(let i=0;i<112;i++){
   let [x,y,z]=polar(r,TAU*i/112)
   let glow=1.14+.14*sin(3*x+z)*cos(4*z)+.18*cos(1.3*z+x)+.17*rand()
   row.push(disk.point(x,r>14.5?-.05*rand():0,z,lava?(r<=14.25?0x54404b:0xff520b):r<=14.25?0x394b64:0x163e42,glow*(1-.5*(r/16)**3)))
   if(j){let k=(i+111)%112;if(i)disk.idx.push(prev[k],prev[i],row[k],row[k],row[i],prev[i])}
  }
  if(j)disk.idx.push(prev[111],prev[0],row[111],row[111],row[0],prev[0])
  prev=row
 }
 for(const r of [17,19,23,29,38]){
  const row=[]
  for(let i=0;i<112;i++)row.push(disk.point(...polar(r,TAU*i/112,-.06),lava?0xff7131:0x163e42,Math.max(.13,.5-(r-16)*.06)*(.85+.25*sin(i*41+r))))
  for(let i=0;i<112;i++){
   const k=(i+111)%112
   disk.idx.push(prev[k],prev[i],row[k],row[k],row[i],prev[i])
  }
  prev=row
 }
 for(let [r,w,col] of [[14.17,.055,0xa7c5bb],[13.98,.018,0x759594],[7.86,.018,0x759494],[7.96,.03,0x799797]]){
  for(let i=0;i<144;i++){
   const a=i*TAU/144,b=a+TAU/144
   disk.poly([polar(r,a,.007),polar(r+w,a,.007),polar(r+w,b,.007),polar(r,b,.007)],lava?0xffa449:col,.65+.3*rand())
  }
 }
 for(let i=0;i<64;i++){
  const a=i*TAU/64
  disk.poly([polar(13.85,a,.01),polar(14.09,a-.009,.01),polar(14.22,a,.01),polar(14.09,a+.009,.01)],0xffcc79)
 }
 for(let i=0;i<1050;i++){
  const [x,y,z]=polar(Math.sqrt(rand())*14.5,rand()*TAU,.012),w=.016+.05*rand()
  disk.poly([[x-w,y,z],[x,y,z+w*.57],[x+w,y,z-w],[x,y,z-w*.4]],i%7?0x233545:0xd7905f,.6+rand()*.46)
 }
 for(let i=0;i<100;i++)disk.poly([[0,-.18,0],polar(38,i*TAU/100,-.18),polar(38,(i+1)*TAU/100,-.18)],0x15273b)
 if(lava){
  for(let i=0;i<112;i++){
   let a=i*TAU/112,r=14.28
   const length=1+rand()*6
   for(let j=0;j<length;j++){
    const next=a+(rand()-.5)*.084,nr=r-rand()*.96
    disk.poly([polar(r,a,.012),polar(r,a+.004,.012),polar(nr,next+.002,.012),polar(nr,next,.012)],j<2?0xff8139:0xd3462a,.46+rand()*.68)
    r=nr;a=next
   }
  }
 }
 disk.mesh()
 const trees=[],lights=[]
 for(let i=0;i<64;i++){
  let a=i*TAU/64,block=batch(),radius=15.4+rand()*1.4
  if(lava){
   for(let j=0;j<6;j++){
    const [x,,z]=polar(17+rand()*3.7,a+.095*rand()),h=.65+rand()**2*7
    block.tube(x,-.24,z,1.15,.77,h,6,0x482738,.3,.25)
    block.tube(x,h-.36,z,.84,.76,.13,6,0xff6530,.02)
   }
   if(i%4===0){
    const [x,,z]=polar(15.6,a)
    block.tube(x,0,z,.76,.48,2.25,6,0x2b2136)
    block.tube(x,2.24,z,.5,.7,.22,6,0xbf6841)
    for(let j=0;j<8;j++)block.tube(x+.29*sin(j*4),2.41,z+.29*cos(j*4),.3,0,.34+rand()*.85,6,j%2?0xff5422:0xffc847,.17)
    lights.push([x,2.79,z])
   }
   trees.push({obj:block.mesh(),a})
   continue
  }
  const pine=(r,offset,h,col,wood,n)=>{
   const [x,,z]=polar(r,a+offset),w=h*(.021+rand()*.015),lean=(rand()-.5)*.8
   block.tube(x,-.16,z,w*1.6,w,.72,7,wood,0,.45)
   block.tube(x,.52,z,w,w*.35,h*.88,7,wood,lean)
   for(let k=0;k<n;k++){
    const t=k/n
    const y=h*(.34+.51*t),w=h*(.149-.096*t)
    block.tube(x+lean*(.2+.7*t),y,z,w,.012,h*(.34-.12*t),9,col,lean*.2,.83)
    if(n===5){
     for(let l=0;l<7;l++){
      let a=l*TAU/7+k*1.72,ex=sin(a),ez=cos(a),d=w*(1+rand()*.4)
      let top=[x+lean*t,y+.93*w,z],tip=[x+ex*d,y-rand()*.46*w,z+ez*d]
      for(let sign of [-1,1])block.poly([top,tip,[x+ex*.66*w+ez*sign*.4*w,y+.08*w,z+ez*.66*w-ex*sign*.4*w]],sign>0?0x225069:0x163855,.6+rand()*.55)
     }
    }
   }
  }
  pine(radius,0,6+rand()*4.8,0x184460,0x372f40,5)
  for(let j=0;j<2;j++)pine(18+rand()*5,(rand()-.5)*.16,7+rand()*9,0x24476a,0x23354c,4)
  for(let j=0;j<3;j++)pine(25+rand()*8,(rand()-.5)*.18,9+rand()*12,0x315578,0x233754,3)
  for(let j=0;j<5;j++){
   const [x,,z]=polar(14.8+rand()*1.6,a+.1*rand()),k=.19+rand()*.58
   block.tube(x,-.1,z,k,k*.57,k*(.65+rand()),6,j%2?0x324357:0x185056,.1,.4)
  }
  for(let j=0;j<28;j++){
   const [x,,z]=polar(14.26+rand()*1.08,a+.1*rand())
   block.poly([[x-.046,0,z],[x+.047,0,z],[x+(rand()-.5)*.44,.09+rand()*.43,z+.1]],j%4?0x387576:0x6ba29b,.35+rand()*.6)
  }
  if(i%5===0&&i<63){
   const [x,,z]=polar(14.72,a)
   block.tube(x,0,z,.28,.15,.25,8,0x596476)
   block.tube(x,.23,z,.135,.1,.58,8,0x586579)
   block.tube(x,.77,z,.28,.26,.105,8,0x8a7862)
   block.tube(x,.87,z,.193,.193,.38,8,0xffc467)
   for(let j=0;j<4;j++)block.tube(x+.19*sin(j*pi/2),.865,z+.19*cos(j*pi/2),.022,.023,.4,4,0x50382f)
   block.tube(x,1.24,z,.39,.08,.24,8,0x5a5b65)
   block.tube(x,1.48,z,.09,.01,.2,8,0xac8150)
   lights.push([x,1.04,z])
  }
  trees.push({obj:block.mesh(),a})
 }
 // Luminous night sky and distant mountain silhouettes surround the entire clearing.
 let dome=batch()
 if(lava)for(let j=0;j<89;j++){
  const [x,,z]=polar(26+rand()*7,j*TAU/89)
  const h=6+rand()*13
  dome.tube(x,-1,z,5+rand()*4,.48,h,7,j%3?0x5c2d42:0x7e3448,rand()*3,.38)
  dome.tube(x,h-1,z,.52,.26,.35,7,0xff8131)
 }
 for(let i=0;i<96;i++){
  const a=i*TAU/96,b=(i+1)*TAU/96
  let prev
  for(let [y,c] of lava?[[-6,0xff4313],[4,0xff9038],[11,0xd8473a],[20,0x692946],[34,0x220e35]]:[[-6,0x597d95],[2,0x5c88ac],[9,0x27416f],[19,0x101a40],[34,0x070f28]]){
   const j=dome.point(...polar(38,a,y),c);dome.point(...polar(38,b,y),c)
   if(prev!==undefined)dome.idx.push(prev,prev+1,j,j,j+1,prev+1)
   prev=j
  }
 }
 dome.mesh()
 const shadows=[]
 for(let r of [1,.84]){
  const b=batch()
  for(let i=0;i<36;i++)b.poly([[0,.019,0],polar(r,i*TAU/36,.019),polar(r,(i+1)*TAU/36,.019)],0x15202f)
  const o=b.mesh();o.scale.z=.64;shadows.push(o)
 }
 const glow=[]
 for(let i=0;i<84;i++)glow.push([rand()*TAU,4+rand()*12,rand()*2.25])
 function draw(x,z,e,theta,t){
  world.position.set(-x,0,-z)
  const sx=sin(theta),sz=cos(theta)
  for(let {obj,a} of trees){
   const near=(15*sin(a)-(x+e.x)/2)*sx+(15*cos(a)-(z+e.z)/2)*sz
   const margin=Math.abs((e.x-x)*sz-(e.z-z)*sx)*.5
   obj.visible=near<1.1||Math.abs((15*sin(a)-(x+e.x)/2)*sz-(15*cos(a)-(z+e.z)/2)*sx)>margin+3.2
  }
  shadows[1].scale.x=1-(e.fall?.fade||0);shadows[1].scale.z=.64*shadows[1].scale.x
  shadows[1].position.set(e.x,0,e.z)
  return shadows[0]
 }
 return {draw,lights,glow}
}
