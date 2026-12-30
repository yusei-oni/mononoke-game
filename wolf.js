// Moonlit lake. Coordinates are relative to the player, like the other arenas.
function iceLake(T,scene,gpu=false){
 const world=new T.Group(),tau=Math.PI*2,S=Math.sin,C=Math.cos
 scene.add(world,new T.HemisphereLight(0xcdefff,0x8591bf,1.7))
 const sun=new T.DirectionalLight(0xfffaff,2);sun.position.set(4,8,3);scene.add(sun)
 const rim=new T.DirectionalLight(0x51eefe,2.3);rim.position.set(-4,4,-5);scene.add(rim)
 let seed=371
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 function group(parent,x=0,y=0,z=0){let g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
 const mats=new Map(),sphere=new T.SphereGeometry(1,10,7),cone=new T.ConeGeometry(1,1,6)
 function part(g,color,x,y,z,w,h,d,geo=sphere,unlit=false){
  const id=color+'-'+unlit
  if(!mats.has(id))mats.set(id,new (unlit?T.MeshBasicMaterial:T.MeshPhongMaterial)({color,...(unlit?{}:{flatShading:true}),side:T.DoubleSide}))
  let o=new T.Mesh(geo,mats.get(id));o.position.set(x,y,z);o.scale.set(w,h,d);g.add(o);return o
 }
 const ice=0x49dafc,snow=0xe3f3ff,grey=0x819aba,ink=0x122341
 // Bake the static peaks, pines and ice inclusions into one vertex-coloured mesh.
 const pts=[],rgb=[]
 function tri(a,b,c,col,k=1){const color=new T.Color(col).multiplyScalar(k);pts.push(...a,...b,...c);for(let i=0;i<3;i++)rgb.push(color.r,color.g,color.b)}
 const polar=(a,r,y)=>[S(a)*r,y,C(a)*r]
 function peak(x,z,y,r,h,col){
  for(let j=0;j<7;j++){
   let p=i=>[x+r*S(i*tau/7),y,z+r*C(i*tau/7)]
   tri(p(j),p(j+1),[x,y+h,z],col,.65+.33*S(j+1))
  }
 }
 for(let i=0;i<70;i++){
  const a=i*tau/70,b=(i+1)*tau/70
  for(let j=0;j<30;j++){
   const A=polar(a,j,0),B=polar(b,j,0),D=polar(a,j+1,0),E=polar(b,j+1,0)
   const br=.86+.05*random()+.14*C(3*a+j*.35)
   tri(A,D,E,0x346889,br);tri(A,B,E,0x346889,br)
  }
  for(let [y,h,c,d] of [[-3,7,0x719bce,0x4768a6],[7,18,0x4768a6,0x10183e],[18,50,0x10183e,0x050c2a]]){
   let A=polar(a,46,y),B=polar(b,46,y),D=polar(a,46,h),E=polar(b,46,h)
   tri(A,B,D,c);tri(B,D,E,d)
   const high=new T.Color(d).toArray()
   rgb.splice(rgb.length-12,3,...high);rgb.splice(rgb.length-9,3,...new T.Color(c).toArray())
  }
  const r=29+random()*10,h=5+random()*9,X=S(a)*r,Z=C(a)*r
  peak(X,Z,-1,7,h,0x394d78);peak(X,Z,h*.59-1,3,h*.42,0xc8dcfb)
  for(let j=0;j<2;j++){
   let b=a+j*.04,l=18+random()*7,u=S(b)*l,v=C(b)*l,m=1.4+random()*3.8
   for(let q=0;q<3;q++){peak(u,v,q*m*.22,m*(.26-q*.043),m*.59,0x193959);peak(u,v,q*m*.22+.14*m,m*(.21-q*.032),m*.49,0xadd7f1)}
  }
  let p=polar(a,14,.012),q=polar(b,14,.012)
  tri(p,q,polar(a,14.15,.012),0x9bf9ff);tri(q,polar(b,14.15,.012),polar(a,14.15,.012),0x9bf9ff)
  for(let j=0;j<4;j++){
   const u=random()*30-15,v=random()*30-15
   tri([u,.008,v],[u+.03,.008,v+.04],[u+random()*2,.008,v+random()-.5],0x74a2c1)
  }
 }
 for(let i=0;i<300;i++){
  let a=random()*tau,y=5+random()*24
  tri(polar(a,41,y),polar(a+.0016,41,y),polar(a,41,y+.09),0xc1edff)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 world.add(new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))
 const moon=part(world,0xd8ffff,1,10,-25,3,3,3,new T.SphereGeometry(1,36,24),true)
 const aurora=group(world)
 for(let j=0;j<2;j++){
  const p=[],c=[],idx=[]
  for(let i=0;i<=120;i++){
   let a=i*tau/120,y=11+3*S(4*a+j)+2*S(7*a)+j*4
   p.push(...polar(a,37,y),...polar(a,37,y+4+2*C(3*a)))
   c.push(.02,.66,.65,.04,.04,.22)
   if(i){let n=i*2;idx.push(n-2,n-1,n,n,n-1,n+1)}
  }
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(idx)
  aurora.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.53,depthWrite:false,blending:T.AdditiveBlending})))
 }
 const irises=[]
 const root=group(scene),body=group(root,0,1.23),head=group(body,0,.46,.97),tail=group(body,0,.1,-1.12),legs=[]
 const slate=0x425c81,steel=0x6988ac,silver=0xb7d0e7,white=0xf3faff
 // Loft a continuous silhouette through elliptical cross sections.
 function loft(parent,color,sections,n=12,lit=true){
  const vs=[],ix=[]
  sections.forEach(([z,y,w,h,x=0],j)=>{
   for(let i=0;i<n;i++){
    const a=tau*i/n,k=j*n+i,l=j*n+(i+1)%n
    vs.push(x+w*C(a),y+h*S(a),z)
    if(j)ix.push(k-n,l-n,k,k,l-n,l)
   }
  })
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vs,3));geo.setIndex(ix);geo.computeVertexNormals()
  return part(parent,color,0,0,0,1,1,1,geo,!lit)
 }
 // Pointed, curved locks and crystals with a broad shoulder.
 function lock(parent,color,start,end,w,h=w,bend=0,shine=false){
  const [x,y,z]=start,dx=end[0]-x,dy=end[1]-y,dz=end[2]-z,l=Math.hypot(dx,dy,dz)
  const o=loft(parent,color,[[0,0,.06*w,.06*h],[l*.26,bend*.6,w,h],[l*.6,bend,w*.72,h*.65],[l,0,.001,.001]],shine?5:6,!shine)
  o.position.set(x,y,z);o.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(dx,dy,dz).normalize())
  return o
 }
 loft(body,steel,[[-1.55,.09,.02,.02],[-1.34,.08,.39,.44],[-1,.09,.51,.52],[-.5,.12,.39,.42],[-.08,.07,.5,.55],[.43,.06,.61,.73],[.83,.16,.6,.73],[1.08,.25,.42,.53],[1.27,.35,.01,.01]],16)
 loft(body,silver,[[-.61,-.16,.02,.02],[.09,-.19,.37,.41],[.63,-.1,.5,.63],[.95,.03,.53,.59],[1.27,.28,.08,.12]])
 lock(body,white,[0,.61,.94],[0,-.74,1.13],.44,.34,.12)
 loft(head,silver,[[-.47,.04,.05,.06],[-.18,.13,.53,.55],[.13,.15,.55,.51],[.39,.11,.46,.42],[.6,.09,.29,.27],[.81,.04,.22,.16],[1.02,.015,.17,.12],[1.07,0,.01,.01]],16)
 loft(head,slate,[[-.38,.38,.02,.02],[-.13,.41,.41,.31],[.24,.37,.41,.26],[.49,.26,.26,.15],[.76,.18,.066,.035]],12)
 loft(head,white,[[-.26,.62,.04,.04],[.15,.56,.14,.115],[.38,.44,.083,.085],[.63,.26,.016,.028]],8)
 loft(head,ink,[[.23,-.145,.1,.1],[.5,-.105,.315,.093],[.91,-.094,.225,.055],[1.05,-.067,.15,.04]])
 loft(head,white,[[.24,.015,.28,.16],[.46,.004,.324,.156],[.72,.018,.252,.12],[.99,.018,.208,.107],[1.065,.018,.001,.001]])
 loft(head,0x101c30,[[.9,.085,.15,.1],[1.026,.098,.202,.131],[1.115,.079,.165,.098],[1.15,.093,0,0]],10)
 const jaw=group(head,0,-.13,.36),ears=[],spikes=[]
 loft(jaw,white,[[-.21,-.065,.06,.04],[.07,-.065,.266,.121],[.48,-.052,.215,.087],[.65,-.041,.16,.065],[.7,-.04,.001,.001]])
 part(jaw,0x341f39,0,.009,.33,.206,.044,.354)
 for(const s of [-1,1]){
  const ear=group(head,s*.315,.42,-.084);ears.push({ear,s})
  lock(ear,slate,[0,-.19,0],[s*.225,.63,-.11],.242,.158)
  lock(ear,ink,[0,-.09,.095],[s*.203,.53,-.026],.154,.084)
  lock(ear,silver,[-s*.085,-.08,.155],[s*.13,.31,.072],.088,.05)
  const eye=group(head,s*.318,.207,.532)
  eye.rotation.order='YXZ';eye.rotation.y=s*.58;eye.rotation.z=s*.32
  part(eye,ink,0,0,0,.191,.079,.063)
  irises.push(part(eye,0x49ffff,0,.005,.047,.121,.043,.029,sphere,true))
  part(eye,0x113866,0,0,.077,.014,.042,.009,sphere,true)
  part(eye,white,-s*.036,.022,.078,.024,.014,.012,sphere,true)
  lock(head,slate,[s*.12,.218,.603],[s*.57,.399,.204],.083,.081)
  lock(head,snow,[s*.15,.272,.598],[s*.524,.472,.18],.061,.054)
  lock(head,white,[s*.22,.1,.491],[s*.65,.14,.04],.124,.126)
  lock(head,slate,[s*.31,.133,.484],[s*.67,.026,-.07],.068,.072)
  for(let j=0;j<3;j++){
   const h=.15-j*.134
   lock(head,j===1?white:silver,[s*.29,h,.32],[s*(.785-.057*j),h-.12-j*.113,-.27-j*.079],.18,.21,.07)
  }
  for(let j=0;j<4;j++){
   lock(body,j%2?silver:snow,[s*.29,.62-j*.177,.955],[s*(.9-.046*j+.067*S(4*j)),.46-j*.325,.21-j*.051+.13*S(5*j)],.228,.235,.048)
   lock(body,j%2?steel:grey,[s*.36,.48-j*.164,.66],[s*(.86-.041*j),.46-j*.28,-.21+.135*C(j*4)],.165,.2)
  }
  for(let j=0;j<3;j++)lock(head,white,[s*.205,-.08,.895-j*.122],[s*.194,-(j?.226:.357),.843-j*.128],j?.036:.053)
  for(const f of [-1,1]){
   const hip=group(body,s*.405,.02,f*.87),knee=group(hip,0,-.59,f>0?-.1:.17)

   const front=f>0
   part(hip,front?silver:grey,0,-.104,0,.248,.477,front?.285:.384)
   lock(hip,front?snow:steel,[0,.075,0],[0,-.745,front?-.155:.22],.224,.26)
   if(front){
    lock(knee,silver,[0,.175,-.029],[0,-.59,.11],.149,.167)
    lock(knee,white,[s*.046,.091,-.018],[s*.066,-.438,-.19],.075,.105)
   }else{
    lock(knee,grey,[0,.155,.017],[0,-.325,-.43],.176,.177)
    part(knee,steel,0,-.232,-.322,.12,.136,.136)
   }
   const foot=front?.148:-.21
   lock(knee,snow,[0,front?-.04:-.18,front?.023:-.324],[0,-.67,foot],.104,.123)
   const ankle=group(knee,0,-.536,foot)
   legs.push({hip,knee,ankle,s,f})
   part(ankle,white,0,0,0,.157,.127,.201)
   for(let j=-1;j<=1;j++){
    const z=.151-.031*Math.abs(j)
    part(ankle,silver,j*.093,-.046,z,.077,.082,.129)
    lock(ankle,ink,[j*.093,-.032,z+.06],[j*.103,-.104,z+.215],.036,.046)
   }
  }
 }
 loft(tail,grey,[[-1.81,-.6,.005,.005],[-1.29,-.56,.234,.26],[-.85,-.33,.32,.354],[-.42,-.135,.268,.296],[0,0,.146,.19],[.2,0,.01,.01]])
 for(let j=-1;j<=1;j++)lock(tail,snow,[j*.095,-.355,-.89],[j*.15,-.67+j*.16,-1.95+.2*Math.abs(j)],.172,.192)
 for(let j=0;j<7;j++){
  const z=.82-j*.246,h=[.66,1.12,.77,.86,.48,.56,.24][j],y=.68-j*.035
  for(const s of [-1,1]){
   const a=[s*.24,y-.25,z],b=[s*(.37+h*.275),y+h*.81,z-.25-h*.37]
   lock(body,0x287cad,a,b,.139,.126)
   spikes.push(lock(body,ice,[a[0],a[1],a[2]+.04],[b[0],b[1]+.034,b[2]+.02],.097,.113,0,true))
  }
 }
 // Combine rigid parts per joint and material so the coat adds few draw calls.
 function batch(node){
  const groups=new Map()
  for(const child of node.children){
   if(!child.isMesh){batch(child);continue}
   if(!groups.has(child.material))groups.set(child.material,[])
   groups.get(child.material).push(child)
  }
  for(const [material,parts] of groups){
   if(parts.length<2)continue
   const positions=[],normals=[],indices=[]
   for(const mesh of parts){
    mesh.updateMatrix()
    const g=mesh.geometry.clone().applyMatrix4(mesh.matrix),offset=positions.length/3
    positions.push(...g.attributes.position.array);normals.push(...g.attributes.normal.array)
    for(const i of g.index.array)indices.push(i+offset)
    node.remove(mesh)
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
   g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
   g.setIndex(indices);node.add(new T.Mesh(g,material))
  }
 }
 batch(root)
 const chargeColor=new T.Color(0xe8ffff)
 const phantom=root.clone()
 // Depth-tested halos stay on the visible side of the muzzle.
 const glare=new T.MeshBasicMaterial({color:0xff1028,transparent:true,opacity:.45,depthWrite:false,blending:T.AdditiveBlending})
 glare.userData.iceAlpha=.45
 const halos=irises.map(iris=>{
  const glow=new T.Mesh(sphere,glare)
  glow.position.set(0,.005,.066);glow.visible=false
  iris.parent.add(glow)
  return glow
 })
 function phantomTint(color,opacity){
  const material=new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false})
  material.userData.iceAlpha=opacity
  return material
 }
 const blue=phantomTint(0x268ce9,.78),shadow=phantomTint(0x164fa9,.86)
 const frost=phantomTint(0x66edff,.93),eyes=phantomTint(0xf3ffff,1)
 phantom.traverse(o=>{
  if(!o.isMesh)return
  const c=o.material.color.getHex()
  o.material=c===0x49ffff?eyes:c===ice?frost:c===ink||c===grey?shadow:blue
 })
 scene.add(phantom);phantom.visible=false
 // Bind the copied hierarchy once, keeping the summoned wolf independent.
 const joints=new Map()
 function bind(source,copy){
  if(source.isMesh)return
  joints.set(source,copy)
  source.children.forEach((child,i)=>bind(child,copy.children[i]))
 }
 bind(root,phantom)
 const trunk=joints.get(body),muzzle=joints.get(head),plume=joints.get(tail)
 const runners=legs.map(({hip,knee,ankle,s,f})=>({hip:joints.get(hip),knee:joints.get(knee),ankle:joints.get(ankle),s,f}))
 function gallop(e,x,z,t){
  const p=e.clone
  phantom.position.set(p.x-x,0,p.z-z);phantom.rotation.y=p.a
  const rush=e.phase==='rush',travel=e.travel||0
  // A stride follows distance, so hit stop and JUST time dilation stay in sync.
  const phase=tau*travel/6.4,stride=rush?Math.min(1,travel/1.35):0
  const tuck=(1-stride)*(rush?1:e.motion||0)
  trunk.position.y=1.23-.23*tuck+stride*(.082*C(phase*2)+.01)+.024*S(t*5)*(1-stride)
  trunk.position.z=-.21*tuck
  trunk.rotation.x=.15*tuck+stride*(.04+.09*S(phase))
  muzzle.rotation.x=-.12*tuck-.08*stride*S(phase+.5)
  joints.get(jaw).rotation.x=.18+.24*tuck+.15*stride
  plume.rotation.x=.23+.39*tuck+stride*(.16+.17*S(phase-.7))
  plume.rotation.y=.15*S(t*4)*(1-stride)+.11*stride*C(phase)
  for(const {ear} of ears)joints.get(ear).rotation.x=-.84*(tuck+stride)
  let lowest=Infinity
  for(const {hip,knee,ankle,s,f} of runners){
   const a=phase+.29*s+(f<0?.21:0)
   const fold=Math.max(0,-f*S(a)),front=f>0
   hip.rotation.x=(front?.18:-.64)*tuck+stride*(-f*.95*C(a)-f*.38*fold)
   hip.rotation.z=s*.14*tuck
   knee.rotation.x=(front?-.98:1.17)*tuck+stride*f*(.84*fold-.19)
   ankle.rotation.x=(front?.61:-.52)*tuck+stride*(f*.33*C(a)+.68*fold)
   ankle.updateWorldMatrix(true,false)
   const mat=ankle.matrixWorld.elements
   lowest=Math.min(lowest,mat[13]-.13,mat[13]-.104*mat[5]+.34*mat[9])
  }
  if(lowest<0)trunk.position.y-=lowest
 }
 const reflection=group(world)
 for(let i=0;i<34;i++){
  let o=part(reflection,0x6092ac,0,.014,i*.1,.3,.001,.022,sphere,true)
  o.scale.x=.14+.4*random()
 }
 const cracks=group(world)
 for(let i=0;i<16;i++){
  let branch=group(cracks);branch.rotation.y=i*2.4
  for(let j=0;j<5;j++){
   let o=part(branch,0x8deaff,0,.027,j*1.65+.8,.028,.003,1.04,sphere,true)
   o.rotation.y=(j%2?1:-1)*.23
  }
 }
 // Tapered hexagonal ice with a broad base and the same footprint as its warning.
 const crystal=new T.CylinderGeometry(.78,1,2,8,1,true)
 const cap=new T.ConeGeometry(.78,.85,8)
 const shell=group(scene)
 function facet(geometry,y,color,opacity){
  const mat=new T.MeshPhongMaterial({color,transparent:true,opacity,depthWrite:false,flatShading:true,shininess:80})
  mat.userData.iceAlpha=opacity
  const mesh=new T.Mesh(geometry,mat)
  mesh.position.y=y;mesh.renderOrder=6;shell.add(mesh)
 }
 facet(crystal,1,0x53ceff,.42);facet(cap,2.425,0xb9faff,.56)
 for(let j=0;j<8;j++){
  const a=j*tau/8
  const line=part(shell,0xe4ffff,S(a)*.89,1,C(a)*.89,.016,1.01,.016,sphere,true)
  line.rotation.order='YXZ';line.rotation.y=a;line.rotation.x=-.11
 }
 shell.visible=false
 const pillars=Array.from({length:80},(_,i)=>{
  let g=group(world)
  for(let s of [-1,0,1])part(g,s?0x72cbee:0xc9faff,s*.36,s?.65:1.24,0,.5,s?1.55:2.8,.46,cone).rotation.z=-s*.34
  g.children.forEach((shard,j)=>{
   const opacity=j===1?.5:.42
   const glass=shard.material.clone()
   Object.assign(glass,{transparent:true,opacity,depthWrite:false,side:T.FrontSide,shininess:80})
   glass.userData.iceAlpha=opacity
   shard.userData.opaque=shard.material
   shard.userData.glass=glass
  })
  return g
 })
 const shadows=[0,1].map(()=>part(world,0x244564,0,.018,0,.48,.015,.41,sphere,true))
 // The UVs are fixed in lake coordinates. Reveal the ice along the breath arc
 // without stretching the cracks or overpainting the fighter.
 const surface=new T.BufferGeometry(),rows=12,cols=56
 const pos=new T.BufferAttribute(new Float32Array((rows+1)*(cols+1)*3),3)
 const uv=new T.BufferAttribute(new Float32Array((rows+1)*(cols+1)*2),2)
 const faces=[]
 for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
  const a=i*(rows+1)+j,b=a+rows+1
  faces.push(a,b,a+1,b,b+1,a+1)
 }
 surface.setAttribute('position',pos);surface.setAttribute('uv',uv);surface.setIndex(faces)
 const glaze=new T.MeshBasicMaterial({color:0x8feaff,side:T.DoubleSide})
 const sheet=new T.Mesh(surface,glaze)
 sheet.frustumCulled=false;sheet.visible=false;world.add(sheet)
 if(typeof Image!=='undefined')new T.TextureLoader().load('glacier.webp',tex=>{
  tex.colorSpace=T.SRGBColorSpace;tex.flipY=false
  glaze.map=tex;glaze.color.set(0xffffff);glaze.needsUpdate=true
  if(!gpu){
   const c=document.createElement('canvas');c.width=c.height=512
   const g=c.getContext('2d');g.drawImage(tex.image,0,0,512,512)
   glaze.userData.img=g.getImageData(0,0,512,512)
  }
 })
 let lastZone,extent,origin
 function drawGlaze(p){
  sheet.visible=!!p
  if(!p||lastZone===p&&extent===p.to&&origin===p.from)return
  lastZone=p;extent=p.to;origin=p.from
  sheet.position.set(p.x,.032,p.z);sheet.rotation.y=p.angle
  for(let i=0;i<=cols;i++){
   const q=p.from+(p.to-p.from)*i/cols
   for(let j=0;j<=rows;j++){
    const d=p.min+(p.max-p.min)*j/rows,k=i*(rows+1)+j
    const u=d*S(q),v=d*C(q)
    pos.setXYZ(k,u,0,v);uv.setXY(k,.5+.49*u/p.max,.5+.49*v/p.max)
   }
  }
  pos.needsUpdate=uv.needsUpdate=true
 }

 function draw(x,z,e,a,t){
  drawGlaze(!e.fall&&e.zones?.[0])
  cracks.visible=e.kind==='eclipse'||!!e.enraged
  cracks.scale.setScalar(e.enraged?1:Math.max(.01,e.motion||0))
  reflection.position.set(e.x,0,e.z);reflection.rotation.y=a
  reflection.visible=!e.hidden&&!e.fall
  reflection.children.forEach((o,i)=>{o.position.x=.09*S(t*2+i);o.position.z=i*.074+.13})
  world.position.set(-x,0,-z);aurora.rotation.y=t*.027
  moon.material.color.set(e.kind==='eclipse'?0xff899d:0xd8ffff)
  const caster=e.clone||e
  shadows[1].position.set(caster.x,.018,caster.z);shadows[1].scale.set(.8,.014,1.52)
  shadows[1].rotation.y=e.clone?caster.a:e.angle;shadows[1].visible=!e.fall&&(!e.hidden||!!e.clone)
  let list=e.cine&&e.cine.slam>0?Array.from({length:12},(_,i)=>({x:e.x+3*S(i*tau/12),z:e.z+3*C(i*tau/12),size:e.cine.slam*e.cine.hold})):e.ice||[]
  pillars.forEach((g,i)=>{
   const p=list[i]
   g.visible=!!p&&!e.fall
   if(!g.visible)return
   const solid=!!p.radius
   g.position.set(p.x,0,p.z)
   const w=p.size*(solid?(p.radius>1.5?1.3:1.18):1)
   g.scale.set(w,p.size,w)
   if(g.userData.solid!==solid){
    g.userData.solid=solid
    for(const shard of g.children)shard.material=solid?shard.userData.glass:shard.userData.opaque
   }
  })
  return shadows[0]
 }
 function actor(e,x,z,t){
  const red=!!e.enraged
  irises[0].material.color.setHex(red?0xff1025:0x49ffff)
  for(const iris of irises)iris.scale.set(red?.154:.121,red?.059:.043,.029)
  glare.opacity=glare.userData.iceAlpha=.41+.095*S(t*9)
  for(const halo of halos){
   halo.visible=red
   if(!e.fall)halo.scale.set(.224,.093,.084)
  }
  shell.visible=!!e.frozen&&!e.fall
  if(shell.visible)shell.scale.set(.91*e.frozen,.88*e.frozen,.91*e.frozen)
  const f=e.fall,m=f?0:e.motion||0,run=!f&&e.walking?S(t*14):0,howl=f?f.howl||0:e.cine?e.cine.howl||0:['ring','eclipse','spires'].includes(e.kind)&&e.phase==='wind'?1:0
  root.position.set(e.x-x,e.y,e.z-z);root.rotation.y=e.angle
  root.visible=!e.hidden||!!f
  if(e.cine)root.rotation.y+=.38*(1-e.cine.slam)
  const claw=e.kind==='claw'&&e.phase==='wind'&&!f
  const lift=claw?Math.sin(Math.min(1,m/.68)*Math.PI/2)*Math.min(1,(1-m)/.16):0
  const swing=claw?Math.max(0,(m-.84)/.16):0
  const rear=lift*(e.stage===2?1:.62)
  body.rotation.y=.57*e.paw*lift
  body.position.z=-.34*lift+.39*swing
  body.position.y=.39*rear+1.23+.04*S(t*4)+.12*Math.abs(run)-(f?.kneel||0)*.57
  body.rotation.z=-.2*lift*e.paw+(f?.fall||0)*1.51
  body.rotation.x=.09*run-.16*howl+.18*m-.64*rear
  head.rotation.set(-.94*howl+.21*m-(f?.recoil||0)*.4,(e.sweep||0)-.49*e.paw*lift,.06*S(t*3));jaw.rotation.x=.17+.47*howl+.45*m
  tail.rotation.y=.42*S(t*3);tail.rotation.x=.22+.16*S(t*4)
  for(const {hip,knee,ankle,s,f} of legs){
   ankle.rotation.set(0,0,0)
   const raised=f>0&&(s===e.paw||e.stage===2)&&claw
   hip.rotation.x=s*f*run*.69+(raised?-1.72*lift-1.08*swing:0)
   hip.rotation.z=raised?s*.62*lift:0
   knee.rotation.x=Math.max(0,run*s*f)*.76+(raised?.82*lift:0)
  }

  if(e.kind==='claw'&&e.stage===2)head.position.z=.97+m*.44
  else head.position.z=.97
  if(e.kind==='mist'&&!f){
   const charging=e.phase==='wind',firing=e.phase==='rush'
   jaw.rotation.x=charging?-.095:firing?.94+.035*S(t*19):.17+.77*m*m
   body.rotation.x=charging?-.07*m:.07*m
   head.rotation.x=charging?-.11*m:.033*m
   if(firing){
    for(const leg of legs){
     const step=S(t*12+leg.s*leg.f*Math.PI/2)
     leg.hip.rotation.z=.17*step*leg.f*e.pivot
     leg.knee.rotation.x=.4*Math.max(0,step)*Math.abs(e.pivot)
    }
   }
  }
  if(e.kind==='pack'&&!e.clone&&!f){
   const dive=e.phase==='wind'?Math.min(1,e.y/2.8):0
   const land=e.phase==='recover'&&e.landing?Math.min(1,(t-e.landing.t)/.29):1
   const brace=S(land*Math.PI)*(1-land)*1.35
   body.position.y-=.32*brace
   body.rotation.x=.45*dive+.1*brace
   head.rotation.x=.14*dive-.17*brace
   tail.rotation.x=.22+.89*dive+.28*brace
   for(const leg of legs){
    const fore=leg.f>0
    leg.hip.rotation.x=(fore?-.91:.68)*dive+(fore?.32:-.74)*brace
    leg.hip.rotation.z=leg.s*.2*brace
    leg.knee.rotation.x=(fore?-.99:1.4)*brace
    leg.ankle.rotation.x=(fore?.56:-.65)*brace
   }
  }
  // Wind up with a rearward weight shift, planted paws and a brief hold.
  const winding=!f&&e.kind==='dash'&&e.phase==='wind'
  const rushing=!f&&e.kind==='dash'&&e.phase==='rush'
  const smooth=q=>{q=Math.max(0,Math.min(1,q));return q*q*(3-2*q)}
  const load=winding?smooth(m/.67):rushing?1-smooth(e.travel/2.6):0
  const launch=rushing?1-load:0
  for(const {ear,s} of ears){
   ear.rotation.x=-load*1.04-.51*launch+.05*S(3*t+s)
   ear.rotation.z=s*(.23*load+.025*S(5*t+s))
  }
  if(winding||rushing){
   const bob=.028*S(t*19)*load
   body.position.z=-.42*load
   body.position.y=1.23-.37*load+bob+.065*launch*run
   body.rotation.x=.245*load+.025*launch
   head.rotation.x=-.198*load+.06*launch
   head.position.z=.97+.18*load
   jaw.rotation.x=.15+.37*load+.12*launch
   tail.rotation.y=.14*S(t*7)
   tail.rotation.x=.22+.49*load+.2*launch
   for(const {hip,knee,ankle,s,f:side} of legs){
    const fore=side>0
    const drop=body.position.y-.104-.87*side*S(body.rotation.x)
    const reach=load*(fore?.83+.075*s:.15-.08*s)
    const upper=Math.hypot(knee.position.y,knee.position.z),lower=Math.hypot(ankle.position.y,ankle.position.z)
    const dist=Math.hypot(drop,reach)
    const bend=(fore?1:-1)*Math.acos(Math.min(1,(dist*dist-upper*upper-lower*lower)/(2*upper*lower)))
    const angle=Math.atan2(lower*S(bend),upper+lower*C(bend))-Math.atan2(reach,drop)
    const upperRest=Math.atan2(-knee.position.z,-knee.position.y)
    const lowerRest=Math.atan2(-ankle.position.z,-ankle.position.y)
    hip.rotation.x=angle-upperRest-body.rotation.x+launch*(fore?-.83:.94)
    hip.rotation.z=s*load*(fore?.25:.17)
    knee.rotation.x=-bend+upperRest-lowerRest+launch*side*run*.42
    ankle.rotation.x=-(body.rotation.x+hip.rotation.x+knee.rotation.x)*(1-launch)
    ankle.rotation.z=-hip.rotation.z
   }
  }
  spikes[0].material.color.set(e.flash>t?0xffffff:e.enraged?0x00ffff:0x49dafc).lerp(chargeColor,load)
  if(e.cine||f){
   const dip=e.cine?.dip||0,down=f?.kneel||0,roll=f?.fall||0,bump=f?.bounce||0
   body.position.y+=.17*howl-.24*dip+.1*bump
   body.position.z+=.18*dip-.18*howl-.22*down
   body.rotation.x+=.16*dip+.16*down*(1-roll)
   body.rotation.z+=.11*down*(1-roll)-.12*bump
   head.rotation.x=.32*dip-1.12*howl+.44*down-.29*roll+.045*S(t*17)*howl
   head.rotation.y=.14*S(t*3)*howl+.26*down
   jaw.rotation.x=.08+howl*(.64+.055*S(t*21))+.13*down
   tail.rotation.y=.31*S(t*3)*(1-down)-.67*down
   tail.rotation.x=.16-.35*howl+.39*down
   for(const leg of legs){
    const fore=leg.f>0,fold=(fore?dip+.91*down:down*down+.25*dip)
    leg.hip.rotation.x=(fore?-.83:.89)*fold+(fore?.29:-.17)*howl
    leg.knee.rotation.x=(fore?1.43:-1.59)*fold
    leg.hip.rotation.z=leg.s*.17*fold-.42*roll
   }
  }
  if(f)f.root=root
  phantom.visible=!!e.clone&&!f
  if(phantom.visible)gallop(e,x,z,t)
 }
 return {draw,actor}
}
