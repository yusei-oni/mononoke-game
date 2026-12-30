function buildKagerou(T,stage,rig,face,eyes,lite=false){
 const {sin,cos,PI}=Math,tau=2*PI,V=T.Vector3
 const black=0x24212c,ink=0x16131e,white=0xf4eade,gold=0xd6a350,red=0x801933,grey=0x9894a3,skin=0xffe3d9
 const silver=[0xb9c6df,0x858da7,0xe5e7f5,0x5d6277],mats=new Map()
 function put(p,o,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
 function group(p,name,...xyz){const o=put(p,new T.Group(),...xyz);o.name=name;return o}
 const root=group(stage.scene,'Kagerou'),head=group(root,'Head',0,1490,0)
 function mesh(p,c,g,...xyz){
  const metal=c===gold||silver.includes(c)
  if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,side:T.DoubleSide,roughness:metal?.28:.84,metalness:metal?.46:0}))
  return put(p,new T.Mesh(g,mats.get(c)),...xyz)
 }
 function grid(p,c,n,m,fn){
  const a=[],ix=[],g=new T.BufferGeometry()
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   a.push(...fn(i/n,j/m,i,j))
   let k=j*(n+1)+i
   if(i<n&&j<m)ix.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setIndex(ix);g.computeVertexNormals()
  return mesh(p,c,g)
 }
 function line(p,c,a,r=3){
  for(let i=1;i<a.length;i++){
   const v=new V(...a[i-1]),d=new V(...a[i]).sub(v)
   const o=mesh(p,c,new T.CylinderGeometry(r,r,d.length()+r,lite?3:4,1,true),...v.addScaledVector(d,.5).toArray())
   o.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize())
  }
 }
 function loft(p,c,rows,n=12,start=0,end=tau){
  if(lite)n=Math.max(5,Math.round(n*.68))
  return grid(p,c,n,rows.length-1,(u,v,i,j)=>{
   const [y,w,d,x=0,z=0]=rows[j],a=start+(end-start)*u
   return [x+w*sin(a),y,z+d*cos(a)]
  })
 }
 function gem(p,c,x,y,z,w,h,d,a=0){
  const o=mesh(p,c,new T.OctahedronGeometry(),x,y,z);o.scale.set(w,h,d);o.rotation.z=a;return o
 }
 // Use the already baked anime-body meshes. Collapse nearby vertices; omit concealed faces.
 function part(p,key,c,map,step){
  // Only the shared double rig clusters the tiny hand and facial details.
  if(lite)step=key==='face'?4.25:key==='eyes'?3:6
  const d=rig[key],g=new T.BufferGeometry(),bins=new Map(),pos=[],uv=[],ix=[],remap=[]
  for(let i=0;i<d.p.length/3;i++){
   const xyz=d.p.slice(i*3,i*3+3).map(v=>v/100),[x,y,z]=xyz
   const cell=xyz.map(v=>Math.round(v/step)).join(',')+(map?','+d.uv.slice(i*2,i*2+2).map(v=>v>>12).join(','):'')
   if(!bins.has(cell)){
    bins.set(cell,pos.length/3);pos.push(...xyz)
    if(map)uv.push(d.uv[i*2]/65535,d.uv[i*2+1]/65535)
   }
   remap.push(bins.get(cell))
  }
  for(let i=0;i<d.ix.length;i+=3){
   const tri=d.ix.slice(i,i+3).map(k=>remap[k])
   if(new Set(tri).size<3||key==='eyes'&&pos[tri[0]*3]>0)continue
   ix.push(...tri)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals()
  const o=mesh(p,c,g);o.name=key
  if(map){g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));o.material=o.material.clone();o.material.map=map
   if(!stage.renderer.isWebGLRenderer){
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
    canvas.width=map.image.width;canvas.height=map.image.height
    ctx.translate(0,canvas.height);ctx.scale(1,-1);ctx.drawImage(map.image,0,0)
    o.material.userData.img=ctx.getImageData(0,0,canvas.width,canvas.height)
   }
  }
  return o
 }
 const faceMesh=part(head,'face',skin,face,3)
 part(head,'eyes',0xffe2a2,eyes,1.8)
 const iris=mesh(head,0x55211d,new T.SphereGeometry(1,12,7),-38,94,94)
 iris.scale.set(10,12,4);iris.rotation.y=-.22
 gem(head,0xffae31,-38,94,98,7,10,2)
 gem(head,ink,-38,95,100,3,8,1)
 gem(head,0xffffff,-41,99,101,2,2,1)
 const surface=(x,y,pad=2)=>{
  const hit=new T.Raycaster(new V(x,y,160),new V(0,0,-1)).intersectObject(faceMesh,false)[0]
  return [x,y,(hit?.point.z??74)+pad]
 }
 line(head,0x883d49,[-13,-6,0,6,13].map(x=>surface(x,32+x*x*.014,1)),1)
 // Fitted half mask with a recessed dark eye and gilt fractures.
 const mask=(u,v)=>surface((3+71*u)*(.42+.58*Math.min(1,v*3)),24+149*v+u*17,11)
 for(let j=0;j<7;j++)for(let i=0;i<5;i++)
  grid(head,silver[(i*7+j*3+(i*j)%3)%4],1,1,(u,v)=>mask((i+u)/5,(j+v)/7))
 for(const path of [[[0,0],[0,.3],[0,.64],[0,1]],[[0,.28],[.46,.36],[.68,.68],[1,.77]],[[.68,.68],[.38,.83],[.45,1]],[[.46,.36],[1,.24]]])
  line(head,gold,path.map(([u,v])=>{const q=mask(u,v);q[2]+=3;return q}),1.6)
 grid(head,ink,9,1,(u,v)=>surface(11+54*u,88+18*u+sin(PI*u)*(v-.5)*19,21))
 gem(head,gold,37,96,120,3,7,3)
 // Hair needs its own materials so inversion never recolours the mask or clothing.
 function hair(c){
  const key='hair:'+c
  if(!mats.has(key)){
   const m=new T.MeshStandardMaterial({color:c,side:T.DoubleSide,roughness:.84,metalness:.46})
   m.name='Kagerou hair';mats.set(key,m)
  }
  return key
 }
 grid(head,hair(ink),lite?20:28,lite?8:10,(u,v)=>{
  const a=tau*u,b=v*(2.82-1.8*Math.max(0,cos(a))**2)
  return [106*sin(a)*sin(b),111+122*cos(b),-7+119*cos(a)*sin(b)]
 })
 for(const s of [-1,1]){
  loft(head,hair(black),[[224,11,12,s*13,29],[192,26,19,s*32,72],[150,21,14,s*62,82],[99,15,15,s*79,72],[-84,16,14,s*107,106],[-259,3,5,s*125,162]],8)
  loft(head,hair(ink),[[192,12,12,s*70,13],[101,21,27,s*90,18],[-120,17,16,s*99,40],[-225,1,2,s*116,80]],8)
  line(head,gold,[[s*94,74,47],[s*99,1,52]],2)
  gem(head,gold,s*99,4,52,5,20,5)
 }
 const tail=group(head,'Ponytail',0,214,-64)
 for(let i=-3;i<=3;i++){
  const x=i*22,z=-145+9*Math.abs(i),end=-880+28*Math.abs(i)+20*sin(i*5)
  const rows=[[0,10,12,x*.26,0],[50,20,27,x*.75,-43],[6,23,31,x,-100],[-365,24,38,x*1.17,z],[-570,24,31,x*1.34,z-36],[-690,21,24,x*1.5,z-57],[end,1,1,x*1.6+22,z-38]]
  loft(tail,hair(i%2?black:ink),rows.slice(0,4),7)
  for(let j=3;j<6;j++){
   const mid=rows[j].map((x,k)=>(x+rows[j+1][k])/2)
   loft(tail,hair([0x332f40,0x625c72,0xa09bb5][j-3]),[rows[j],mid],7)
   loft(tail,hair([0x484357,0x827b95,0xc8c4df][j-3]),[mid,rows[j+1]],7)
  }
 }
 for(let i=-3;i<=3;i++)gem(head,gold,100*sin(i*.48),190+90*cos(i*.48),0,12,56,12,-i*.48)
 for(const [x,y,z] of [[-29,-442,-97],[14,-505,-95],[0,-534,-91]])gem(tail,silver[2],x,y,z,6,17,4)
 const halo=group(root,'MirrorHalo',0,1600,-345)
 const ring=Array.from({length:9},(_,i)=>[194*cos(i*PI/4),194*sin(i*PI/4),0])
 line(halo,gold,ring,5)
 for(let i=0;i<8;i++){
  const a=i*PI/4
  gem(halo,silver[0],262*sin(a),262*cos(a),0,23,64,18,-a)
  gem(halo,gold,194*sin(a),194*cos(a),0,8,13,8,-a)
 }
 const waist=group(root,'Waist',0,1200,0),torso=group(waist,'Torso',0,-1200,0)
 torso.add(head,halo)
 loft(torso,ink,[[1530,47,48],[1440,54,59],[1390,152,84],[1180,119,96]])
 const arms=[]
 for(const s of [-1,1]){
  const c=s>0?white:black
  loft(torso,c,[[1454,54,62],[1408,152,84],[1320,149,125],[1160,125,100]],10,s<0?-PI:0,s<0?0:PI)
  const collar=(u,v)=>[s*(53-151*v+53*u),1450-274*v,81+72*sin(PI*v*.84)+s*7]
  grid(torso,c,2,8,collar)
  line(torso,gold,Array.from({length:9},(_,i)=>collar(0,i/8)),3)
  const arm=group(torso,'Sleeve',135*s,1370,0)
  arms.push([s,arm])
  const hand=part(arm,s>0?'left':'right',skin,null,3)
  hand.position.x=s*493
  // Each cuff and its folded lining use a common perimeter in both poses.
  const cloth=group(arm,'Tamoto')
  function sew(angle){
   cloth.traverse(o=>o.geometry?.dispose())
   cloth.clear()
   const edge=(u,v,side)=>{
    const fold=sin(PI*v*3),l=65+429*u
    const drop=v*(160+(675-180*angle)*u)
    return [s*(l+drop*sin(angle)*.86-65*v*(1-u)-46*fold*u),65-95*v-drop*cos(angle)-13*u,
     side*((1-v)*68+sin(PI*v)*(80+39*sin(u*PI*5+v*4))+v*5)]
   }
   const seam=(u,v,side)=>{
    const p=edge(u,v,side)
    p[0]-=s*66*sin(PI*v)**2
    p[2]*=1-v*.34
    return p
   }
   const cols=lite?7:10,rows=lite?9:12
   for(const side of [-1,1]){
    const panel=(u,v)=>{
     const a=edge(u,v,side),b=seam(u,v,side)
     return a.map((x,i)=>x+(b[i]-x)*u)
    }
    grid(cloth,c,cols,rows,panel)
    line(cloth,gold,Array.from({length:rows+1},(_,i)=>panel(1,i/rows)),4)
    grid(cloth,s<0?red:grey,2,rows,(u,v)=>{
     const a=panel(1,v),b=edge(1,v,0)
     if(v<.12)b[0]-=s*48
     return a.map((x,i)=>x+(b[i]-x)*u)
    })
   }
   for(const v of [0,1])grid(cloth,c,cols,1,(u,t)=>edge(u,v,2*t-1))
   grid(cloth,c,1,rows,(u,v)=>edge(0,v,2*u-1))
   batch(cloth)
  }
  arm.userData.sew=sew
  const upper=loft(arm,c,[[-25,73,71],[65,86,78],[170,78,75],[250,57,62]],10)
  upper.rotation.z=-s*PI/2
  // Folded rear obi.
  for(const rows of [[[0,0],[176,79],[144,-70],[10,-32]],[[20,-27],[138,-63],[225,-240],[92,-179]],[[12,-42],[88,-88],[119,-585],[42,-515]]]){
   const a=rows.map(([x,y])=>[s*x,1170+y,-147-x*.18+y*.095])
   grid(root,black,1,1,(u,v)=>a[v?3-u:u])
   line(root,gold,[...a,a[0]],4)
  }
  for(const [y,w,d,h,col] of [[42,44,105,42,ink],[88,46,110,5,gold],[116,42,98,23,black],[161,34,43,52,ink]]){
   const o=mesh(root,col,new T.CylinderGeometry(1,1,2,8),s*49,y,y<150?25:0)
   o.scale.set(w,h,d)
  }
 }
 // Pleated bell with wrapped white overpanel; ornaments follow the pleats.
 function skirt(a,v,pad=0){
  const r=122+v*239+v*14*cos(16*a)+pad
  return [r*sin(a),1120-987*v+9*v*cos(8*a),.83*r*cos(a)]
 }
 grid(root,black,lite?48:64,lite?2:6,(u,v)=>skirt(tau*u,v))
 const border=(fn,n=32,r=3)=>line(root,gold,Array.from({length:n+1},(_,i)=>fn(i/n)),r)
 border(u=>skirt(tau*u,1,2),lite?48:64,5)
 for(const side of [0,PI]){
  grid(root,silver[0],lite?22:32,lite?2:3,(u,v)=>{
   const a=.76+u*4.9,r=1-v*.32*sin(PI*u)
   return skirt(side+.72*r*sin(a),.702-.225*r*cos(a),10)
  })
  for(const path of [[[-1,.79],[-.54,.73],[-.32,.69],[-.25,.53],[.05,.39]],[[-.32,.69],[.08,.81],[.46,.86],[.6,1]],[[.08,.81],[-.2,.89],[-.31,1]]])
   line(root,gold,path.map(([a,v])=>skirt(side+a,v,17)),4)
  for(let i=-5;i<=5;i++){
   if(Math.abs(i)<2)continue
   grid(root,silver[(i+5)%4],1,1,(u,v)=>skirt(side+.18*(i+u*(1-v)),1-v*(.1+.07*cos(i)),9))
  }
 }
 for(let j=0;j<3;j++){
  const panel=(u,v)=>skirt(-.29+u*3.72+(.85-u*1.6)*v,v*(.97-j*.21-.19*sin(PI*u)),16+j*12+30*sin(v*PI)*sin(PI*u))
  grid(root,j===1?0xd3c9c4:white,lite?24:32,lite?5:8,panel)
  border(u=>panel(u,1),lite?24:32);border(v=>panel(0,v),10);border(v=>panel(1,v),10)
 }
 loft(root,ink,[[1280,163,128],[1180,150,122],[1070,159,138]],20)
 for(const y of [1275,1075,1170])loft(root,y===1170?red:gold,[[y+5,165,140],[y-5,165,140]],20)
 for(const [z,r,c] of [[150,100,gold],[159,89,ink],[166,78,silver[3]]]){
  mesh(root,c,new T.CylinderGeometry(r,r,12,8),0,1174,z).rotation.x=PI/2
 }
 for(const s of [-1,1]){
  line(root,red,[[s*64,1170,172],[s*151,1196,143],[s*155,1165,136],[s*98,1171,179],[s*136,1077,177],[s*136,1015,182]],8)
  gem(root,gold,s*136,1015,182,14,31,14)
  loft(root,red,[[1000,12,12,s*136,182],[832,27,23,s*145,209]],9)
 }
 // Merge fixed surfaces per material, keeping the animated groups independent.
 const batch=higanModels(T).batch
 for(const p of [root,torso,head,halo,tail]){
  const fixed=group(p,'Fixed')
  for(const o of [...p.children])if(o.isMesh&&!o.material.map){
   if(!o.geometry.index)o.geometry.setIndex(Array.from({length:o.geometry.attributes.position.count},(_,i)=>i))
   fixed.add(o)
  }
  batch(fixed)
 }
 let last
 function pose(id,t,cast=0,gesture=null){
  const straight=id==='tPose'||id==='top',idle=id==='idle',wave=idle?sin(t*tau/3):0
  root.position.y=idle?67+wave*24:0
  halo.rotation.z=idle?t*PI/12:0
  tail.rotation.x=.09+wave*.045
  const {lift=0,strike=0,twist=0,spread=0,lead=0,bow=0,recoil=0}=gesture||{}
  waist.rotation.set(.66*bow-.35*recoil,.12*bow,-.1*bow)
  head.rotation.set(.37*bow-.2*recoil+.16*strike-.12*lift,-twist*.64,.09*lead*lift)
  halo.rotation.z+=1.57*lift+.61*strike
  halo.scale.setScalar(1+.14*lift+.26*strike)
  tail.rotation.x-=.78*bow
  tail.rotation.x+=.18*lift-.08*strike
  for(const [s,arm] of arms){
   const a=straight?0:.91
   if(last!==straight)arm.userData.sew(a)
   const hand=lead===0?1:lead===s?1:.29
   arm.rotation.set(-.73*bow-.12*lift,-s*.38*bow-s*hand*(.36*lift+1.05*strike),
    -s*(a+.41*bow-.38*recoil+.025*wave-cast*(s>0?.99:.59)-hand*(1.23*lift+.42*strike)-spread),'YXZ')
  }
  last=straight
 }
 return {root,pose,halo,head,mats}
}
