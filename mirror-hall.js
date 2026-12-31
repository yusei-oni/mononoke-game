// Resources are loaded only for this arena; studio and battle share the same rig.
let hallAssets
async function prepareHall(T,r){
 const tex=async file=>{
  const map=await new T.TextureLoader().loadAsync(file)
  map.colorSpace=T.SRGBColorSpace
  return map
 }
 hallAssets=await Promise.all([fetch('higan-rig.json').then(r=>r.json()),tex('higan-head.png'),tex('higan-parts.png')])
}
// Measure real time, independent of hit stop, slow motion and the battle clock.
// Reduce only when multiple images were actually drawn. Long gaps (background
// tabs) and single slow windows should not permanently lower the budget.
function mirrorBudget(maxImages,target){
 let limit=maxImages,last,elapsed=0,frames=0,peak=0,slow=0,fast=0
 return (now,drawn)=>{
  const dt=now-last
  last=now
  if(!(dt>0)||dt>500){
   elapsed=frames=peak=slow=fast=0
   return limit
  }
  elapsed+=dt;frames++;peak=Math.max(peak,drawn)
  if(elapsed>=1000){
   const fps=1000*frames/elapsed
   slow=fps<target*.9&&peak>1?slow+1:0
   fast=fps>=target*.97&&peak>=limit?fast+1:0
   if(slow>=2){
    limit=Math.max(1,Math.min(limit,peak)-1)
    slow=0
   }else if(fast>=4){
    limit=Math.min(maxImages,limit+1)
    fast=0
   }
   elapsed=frames=peak=0
  }
  return limit
 }
}
function mirrorHall(T,scene,model,g,renderer){
 const {cos,sin,PI}=Math,oct=PI/4,group=p=>{const o=new T.Group();p.add(o);return o}
 const world=group(scene),sky=group(world),floor=group(world)
 const rig=buildKagerou(T,{scene:world,renderer},...hallAssets),boss=rig.root
 rig.pose('idle',0);boss.scale.setScalar(.00135)
 const mat=(color,lit=false)=>lit?new T.MeshStandardMaterial({color,roughness:.37,metalness:.27,side:T.DoubleSide}):new T.MeshBasicMaterial({color,side:T.DoubleSide})
 const brass=mat(0xc69851),pearl=mat(0xffedb3),ink=mat(0x16132b),voidMat=mat(0x0c071e),moonMat=mat(0xfff2cd),floorMat=mat(0x272337,true)
 function mesh(p,geo,m,x,y,z){
  const o=new T.Mesh(geo,m);p.add(o);o.position.set(x,y,z);return o
 }
 const unit=new T.BoxGeometry(),crystal=new T.OctahedronGeometry()
 function box(p,m,x,y,z,w,h,d){
  const o=mesh(p,unit,m,x,y,z);o.scale.set(w,h,d);return o
 }
 function ring(p,r,y,m,n=8){
  const o=mesh(p,new T.RingGeometry(r-.035,r,n,1,PI/8),m,0,y,0);o.rotation.x=-PI/2
 }
 const key=new T.DirectionalLight(0xffe9fc,2.1)
 scene.add(key,new T.HemisphereLight(0xe6edff,0xbd85d1,1.58))
 scene.background=new T.Color(0x110c25)
 const tile=mesh(floor,new T.CircleGeometry(10.83,8,PI/8),floorMat,0,0,0);tile.rotation.x=-PI/2
 for(const radius of [1.7,1.85,5.8,9.85,10.1,10.7])ring(floor,radius,.015,brass)
 const moon=mesh(sky,new T.SphereGeometry(3.1,32,20),moonMat,0,8,-19)
 // A luminous eclipse high above the arena and its octagonal bronze setting.
 const eclipse=group(world)
 eclipse.position.y=10.8;eclipse.rotation.x=PI/2
 mesh(eclipse,new T.CircleGeometry(2.85,48),moonMat,0,0,0)
 for(const radius of [3.1,3.45,5.5,7.5,9.6])mesh(eclipse,new T.RingGeometry(radius-.045,radius,8),brass,0,0,0)
 const stars=[]
 for(let i=0;i<98;i++){
  const a=i*2.4
  const star=mesh(sky,crystal,i%3?pearl:brass,16*sin(a),i*29%16-3,16*cos(a))
  star.scale.set(.025,.085,.025);stars.push(star)
 }
 const panels=[],candidates=[]
 for(let i=0;i<8;i++){
  const a=i*oct,n=sin(a),m=cos(a),panel=group(world)
  panel.position.set(10*n,0,10*m);panel.rotation.y=a+PI
  const pane=mesh(panel,new T.PlaneGeometry(8.04,7.84),mat(0x4e5182),0,4,0)
  const frame=mat(0xb39568)
  for(const s of [-1,1]){
   box(panel,ink,s*4.08,4,0,.22,8.4,.4)
   box(panel,frame,s*4,4,.2,.058,8.1,.08)
   box(panel,frame,0,4+s*3.94,.1,8,.075,.11)
   for(const h of [1,7])box(panel,frame,s*3.5,h,.18,.07,1.7,.08).rotation.z=s*(h===1?1:-1)*PI/4
   box(panel,brass,s*3.88,4,.24,.032,6,.04)
  }
  const bar=mesh(panel,crystal,frame,0,6,.24);bar.scale.set(.34,.8,.15)
  const star=group(floor);star.rotation.y=a
  for(const s of [-1,1]){
   box(star,brass,s*.54,.023,3.35,.03,.012,5.1).rotation.y=-s*.214
   box(star,ink,s*1.8,.009,7,.036,.009,5.3).rotation.y=s*.27
  }
  panels.push({panel,pane,frame,n,m,a})
 }
 // A reflected room is drawn directly into the main framebuffer. Four planes
 // through the eye and the window edges isolate overlapping octagons. The
 // fifth cuts off weapons and scenery protruding through the near wall.
 function portals(){
  renderer.localClippingEnabled=true
  // Keep the actual sky beyond the reflected floors and walls.
  sky.scale.setScalar(3)
  const V=T.Vector3,view=new T.Frustum(),vp=new T.Matrix4(),center=new V()
  const corners=[[-4.02,.08],[4.02,.08],[4.02,7.92],[-4.02,7.92]].map(([u,h])=>({u,h,v:new V()}))
  const planes=()=>Array.from({length:5},()=>new T.Plane())
  const coated=(material,mask)=>{
   const copy=material.clone()
   copy.clippingPlanes=mask
   return copy
  }
  // Batch static trim once. The same buffers serve all eight reflections.
  function batch(root,skip){
   root.updateWorldMatrix(true,true)
   const inv=root.matrixWorld.clone().invert(),matrix=new T.Matrix4(),v=new V()
   const pos=[],colors=[]
   root.traverse(o=>{
    if(!o.isMesh||o===skip)return
    matrix.multiplyMatrices(inv,o.matrixWorld)
    const {index,attributes:{position}}=o.geometry
    for(let i=0;i<(index||position).count;i++){
     v.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(matrix)
     pos.push(v.x,v.y,v.z)
     const c=o.material.color
     colors.push(c.r,c.g,c.b)
    }
   })
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   return geo
  }
  const trim=batch(panels[0].panel,panels[0].pane)
  const inlay=batch(floor,tile),halo=batch(eclipse,eclipse.children[0])
  const decoration=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  const backing=mat(0x35345b)
  for(const p of panels){
   const {n,m,pane}=p
   pane.material.transparent=true;pane.material.depthWrite=false
   pane.material.side=T.FrontSide
   pane.renderOrder=8
   const root=p.room=group(world),mask=p.mask=planes()
   root.name='Reflected hall'
   root.matrixAutoUpdate=false
   root.matrix.set(1-2*n*n,0,-2*n*m,20*n, 0,1,0,0, -2*n*m,0,1-2*m*m,20*m, 0,0,0,1)
   const metal=coated(decoration,mask)
   p.back=coated(backing,mask)
   p.walls=[]
   for(const q of panels){
    if(q===p)continue
    const wall=group(root)
    wall.position.copy(q.panel.position);wall.rotation.copy(q.panel.rotation)
    mesh(wall,trim,metal,0,0,0)
    p.walls.push([q,mesh(wall,q.pane.geometry,p.back,0,4,0)])
   }
   p.ground=group(root)
   p.stone=coated(floorMat,mask)
   mesh(p.ground,tile.geometry,p.stone,0,0,0).rotation.x=-PI/2
   mesh(p.ground,inlay,metal,0,0,0)
   p.crown=group(root);p.crown.rotation.x=PI/2
   p.light=coated(moonMat,mask)
   mesh(p.crown,eclipse.children[0].geometry,p.light,0,0,0)
   mesh(p.crown,halo,metal,0,0,0)
  }
  // Pooled pose views, no second animation or skinning pass. Reuse live deformed
  // vertex buffers and sample transforms after the fighter's animation.
  function fighter(){
   const root=group(scene),mask=planes(),materials=new Map(),parts=new Map()
   root.name='Reflected fighter';root.matrixAutoUpdate=false
   function coat(m){
    if(!materials.has(m))materials.set(m,coated(m,mask))
    const c=materials.get(m)
    c.opacity=m.opacity
    if(m.color)c.color.copy(m.color)
    if(m.emissive)c.emissive.copy(m.emissive)
    return c
   }
   return p=>{
    root.visible=!!p&&p.room.visible&&model.visible
    if(!root.visible)return
    mask.forEach((plane,i)=>plane.copy(p.mask[i]))
    const {n,m}=p,d=2*p.distance
    root.matrix.copy(p.room.matrix).setPosition(n*d,0,m*d)
    root.matrixWorldNeedsUpdate=true
    for(const o of parts.values())o.visible=false
    model.traverseVisible(src=>{
     if(!src.isMesh)return
     const material=Array.isArray(src.material)?src.material.map(coat):coat(src.material)
     let o=parts.get(src)
     if(!o){
      o=new T.Mesh(src.geometry,material);o.matrixAutoUpdate=false
      o.frustumCulled=false;root.add(o);parts.set(src,o)
     }
     o.visible=true;o.geometry=src.geometry;o.material=material
     o.matrix.copy(src.matrixWorld)
    })
   }
  }
  const capacity=4,actors=Array.from({length:capacity},fighter)
  const budget=mirrorBudget(capacity,30)
  let drawn=0
  // Project a narrow silhouette instead of ranking the pane center. A visible
  // mirror can still put the entire fighter beyond its frame at grazing angles.
  const point=new V(),right=new V(),ndc=new V()
  function score(p,camera){
   const x=2*p.distance*p.n,z=2*p.distance*p.m
   let coverage=0
   for(const height of [.12,.55,1,1.42,1.68]){
    for(let j=-1;j<=1;j++){
     point.set(x,height,z).addScaledVector(right,j*.29)
     if(view.containsPoint(point)&&p.mask.every(plane=>plane.distanceToPoint(point)>=0))
      coverage+=j===0?2:1
    }
   }
   if(!coverage)return 0
   point.set(x,1,z)
   ndc.copy(point).applyMatrix4(vp)
   const central=1/(1+ndc.x*ndc.x+.55*ndc.y*ndc.y)
   const depth=point.distanceTo(camera.position)
   return coverage*central*(1+6/(depth+2))*(p.selected?1.1:1)
  }
  return (camera,x,z)=>{
   view.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   world.updateWorldMatrix(true,false)
   const limit=budget(performance.now(),drawn)
   right.setFromMatrixColumn(camera.matrixWorld,0)
   candidates.length=0
   for(const p of panels){
    const {panel,pane,n,m,mask,room}=p
    p.distance=10-x*n-z*m
    pane.updateWorldMatrix(true,false)
    room.visible=panel.visible&&pane.visible
    if(!room.visible)continue
    center.setFromMatrixPosition(pane.matrixWorld)
    for(const {u,h,v} of corners)v.set(-u*m,h-4,u*n).add(center)
    // A bounding sphere is particularly loose for nearby edge-on panes.
    if(view.planes.some(plane=>corners.every(c=>plane.distanceToPoint(c.v)<0))){
     room.visible=false
     continue
    }
    for(let i=0;i<4;i++){
     const plane=mask[i].setFromCoplanarPoints(camera.position,corners[i].v,corners[(i+1)%4].v)
     if(plane.distanceToPoint(center)<0)plane.negate()
    }
    mask[4].normal.set(n,0,m);mask[4].constant=-p.distance
    p.score=model.visible?score(p,camera):0
    if(p.score>0)candidates.push(p)
    p.ground.position.copy(floor.position);p.ground.rotation.copy(floor.rotation)
    p.crown.position.copy(eclipse.position)
    p.light.color.copy(moonMat.color);p.stone.color.copy(floorMat.color)
    p.back.color.set(g.inverted?0x5e2542:0x363761)
    for(const [q,o] of p.walls)o.visible=q.pane.visible
   }
   candidates.sort((a,b)=>b.score-a.score)
   drawn=Math.min(limit,candidates.length)
   for(const p of panels)p.selected=false
   if(drawn)model.updateWorldMatrix(true,true)
   actors.forEach((show,i)=>{
    const p=i<drawn?candidates[i]:null
    if(p)p.selected=true
    show(p)
   })
  }
 }
 const updateGlass=renderer.isWebGLRenderer?portals():null
 const shadow=mesh(world,new T.SphereGeometry(1,12,5),ink,0,.035,0)
 shadow.scale.y=.009
 const dark=mat(0x180d31),veil=mat(0xb4bef2)
 // One reduced rig supplies all mirror occupants and released doubles.
 // Build outside the scene so the template itself is never drawn.
 const doubles=buildKagerou(T,{scene:new T.Group(),renderer},...hallAssets,true)
 doubles.pose('idle',0)
 const doubleColors=new Map([...doubles.mats].map(([key,m])=>[m,rig.mats.get(key)]))
 function mirrorActor(){
  const root=doubles.root.clone(),materials=new Map(),joints=[],source=[]
  doubles.root.traverse(o=>source.push(o))
  let index=0
  root.traverse(o=>{
   const src=source[index++]
   if(o!==root&&o.children.length)joints.push([o,src])
   if(!o.isMesh)return
   if(!materials.has(src.material))materials.set(src.material,src.material.clone())
   o.material=materials.get(src.material)
  })
  root.name='Mirror occupant'
  world.add(root)
  // Reverse local left/right, independently of the wall's bearing.
  root.scale.set(-.00135,.00135,.00135)
  return {root,key:null,pose(actor,t){
   const inside=actor.wall!=null
   const p=panels[inside?actor.wall:actor.entry]
   root.name=inside?'Mirror occupant':'Released double'
   root.visible=!inside||p.panel.visible&&p.pane.visible&&(!p.room||p.room.visible)
   if(!root.visible)return
   const progress=inside?easeRise((g.until-t)/g.ritualDuration):1
   const age=t-actor.emerged
   const exit=inside?0:p?Math.min(1,Math.max(0,age/.45)):1
   const k=t-actor.attack,slash=k>=0&&k<1.6?sin(Math.max(0,k-.55)*11):0
   doubles.pose('idle',t,(.38+.26*progress)*(1-exit),{strike:Math.abs(slash)*.48})
   for(const [o,src] of joints){
    o.position.copy(src.position);o.quaternion.copy(src.quaternion);o.scale.copy(src.scale)
   }
   // Let the leading hand and cloth cross the surface before the centre.
   const depth=inside?(p.mask?20-10*progress:9.1):0
   const clip=inside&&p.mask?(depth>11?p.mask:(p.openMask??=p.mask.slice(0,4))):null
   for(const [src,m] of materials){
    m.clippingPlanes=clip
    m.color.copy(doubleColors.get(src)?.color??src.color)
    if(m.emissive)m.emissive.set(!inside&&actor.flash>t?0x992222:0x211434)
   }
   const a=p?.a??0
   const y=(.15+.09*sin(t*4+a))*(1-exit)+(.05+.05*sin(5*t))*exit
   const facing=a+PI+.12*sin(t*2+a)
   const diff=inside?0:actor.angle-facing
   const yaw=facing+exit*Math.atan2(sin(diff),cos(diff))
   const scale=inside&&!p.mask ? .48+.52*progress : 1
   root.scale.set(-.00135*scale,.00135*scale,.00135*scale)
   root.position.set(inside?p.n*depth:actor.x,y,inside?p.m*depth:actor.z)
   // The software renderer simulates depth in front of an opaque mirror.
   if(!inside&&p&&!p.mask&&age<.28){
    const d=9.1-.28*Math.sin(Math.max(0,age)*PI/.56)
    root.position.set(p.n*d,y,p.m*d)
   }
   root.rotation.set(.04*sin(t*4)*(1-exit)+.13*Math.abs(slash),yaw+slash,0,'YXZ')
  }}
 }
 const easeRise=f=>Math.max(0,Math.min(1,1-f))
 const ghosts=Array.from({length:4},mirrorActor)

 // The crossing uses the live boss, not an extra copy. Keep portal
 // materials separate so the normal pass retains its unclipped shaders.
 const gateParts=[],gateMaterials=new Map()
 boss.traverse(o=>{
  if(!o.isMesh)return
  const src=o.material
  if(!gateMaterials.has(src))gateMaterials.set(src,src.clone())
  gateParts.push([o,src,gateMaterials.get(src)])
 })
 const scatter=fallingMirrors(T,world)
 const shards=Array.from({length:54},(_,i)=>mesh(world,crystal,i%2?pearl:veil,0,0,0))
 const originals=new Map([...rig.mats].map(([c,m])=>[m,m.color.getHex()]))
 const spells=renderer.isWebGLRenderer?mirrorSpells(T,world):null
 // Follow the current mesh pose in model space for heroes without a dedicated
 // shadow animation. The enemy owns its world position, heading and attack timing.
 function liveShade(body){
  const parts=new Map(),local=new T.Matrix4()
  body.name='Live shadow'
  return (strike,age)=>{
   model.updateWorldMatrix(true,true)
   local.copy(model.matrixWorld).invert()
   body.scale.copy(model.scale)
   body.rotation.x=strike?.18*Math.sin(Math.min(1,age/.45)*PI):0
   for(const o of parts.values())o.visible=false
   model.traverseVisible(src=>{
    if(!src.isMesh)return
    let o=parts.get(src)
    if(!o){
     o=new T.Mesh(src.geometry,dark);o.matrixAutoUpdate=false;o.frustumCulled=false
     body.add(o);parts.set(src,o)
    }
    o.geometry=src.geometry;o.visible=true
    o.matrix.multiplyMatrices(local,src.matrixWorld);o.matrixWorldNeedsUpdate=true
   })
  }
 }
 let thief,playShade
 function draw(x,z,e,yaw,t,camera){
  world.position.set(-x,0,-z)
  const inv=g.inverted,fall=e.fall,final=!!fall
  const age=final?fall.fall:0,flip=Math.max(0,g.flip-t)
  if(fall)fall.root=boss
  const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
  const delta=t-g.release
  const casting=g.spell&&!final&&!flip&&!e.cine&&g.down<=t&&t>=g.cast
  let gesture=null
  if(casting){
   const load=ease((t-g.cast)/Math.max(.1,g.release-g.cast-.17))
   const release=ease((delta+.15)/.15)
   const pin=g.spell==='影縫い',bite=g.spell==='影喰らい',slash=g.spell==='残影'
   const beam=g.spell==='反射光線',palm=g.spell==='影の逆襲'
   const follow=beam?(g.events.find(q=>q.legs)?.endAt??g.flashes?.find(q=>q.legs)?.endAt):null
   const strike=release*(1-ease((t-(follow??g.release)-.06)/.42))
   const lift=load*(1-release)
   const lead=pin?1:bite||slash?-1:0
   const twist=lead*(.44*lift-.49*strike)
   const spread=(g.repair?.83:beam?.21:bite?.34:palm?.55:.12)*lift+(g.spell==='陰陽転換'?.56:0)*strike
   gesture={lift,strike,lead,twist,spread}
  }
  const down=g.down>t?ease((t-g.downStart)/.38)*ease((g.down-t)/.46):0
  const bow=final?fall.kneel:down
  if(final||down)gesture={bow,recoil:final?fall.recoil:0}
  rig.pose('idle',t,final?0:e.cine?.summon??(g.targets.length?.78:0),gesture)
  const {lift=0,strike=0,twist=0}=gesture||{}
  boss.position.set(e.x,boss.position.y*.00135*(1-bow)+e.y+.29*lift,e.z)
  boss.rotation.set(age*.04-.11*lift+.21*strike,e.angle+twist,-.2*twist,'YXZ')
  const crossing=g.events.find(q=>q.kind==='渡')
  const pass=!final&&mirrorPass(crossing,t)
  boss.visible=final||!e.hidden||!!pass
  boss.scale.setScalar(pass?pass.scale:.00135)
  if(pass){
   boss.position.set(pass.x,pass.y,pass.z)
   boss.rotation.set(pass.lean,pass.yaw,-pass.lean*.24,'YXZ')
  }
  floor.rotation.y=flip?PI*flip/2.15:0
  floor.position.y=-Math.sin(flip*PI/2.15)*3.6
  floorMat.color.set(inv?0x917994:0x292642)
  moonMat.color.set(inv?0xff3153:0xfff2cd)
  key.position.set(-6*sin(t*.94),8,-6*cos(t*.94))
  key.color.set(inv?0xffb2cb:0xfff0fe)
  scene.background.set(g.eclipse>t?0x01000b:inv?0x300c28:0x100e28)
  for(const [material,c] of originals){
   material.color.set(inv?(material.name==='Kagerou hair'?0xffffff:c===0x24212c?0xf6edee:c===0xf4eade?0x22172d:c===0xd6a350?0xff3355:c):c)
   material.emissive.set(final&&Math.abs(fall.time-1.32)<.09?0x96bdff:e.flash>t?0x992222:inv&&c===0xd6a350?0x99102a:0)
  }
  for(const [i,p] of panels.entries()){
   const {n,m,pane,frame,panel}=p
   panel.visible=(camera.position.x+x)*n+(camera.position.z+z)*m<9.94
   const target=g.targets.find(q=>q.wall===i),gate=g.events.some(q=>q.wall===i)
   const breaking=final?fall.panes.find(q=>q.wall===i):null
   pane.visible=!g.broken.has(i)&&(!breaking||t<breaking.start)
   const flash=breaking?breaking.start-t<.12:target?.flash>t||t<g.restoredAt+.18
   frame.color.set(target||gate||g.repair?0xffda54:inv?0xe34068:0xbe9857)
   pane.material.color.set(flash?0xffffff:target?0xae5184:gate?0x994460:inv?0x612142:0x423c70)
   if(updateGlass)pane.material.opacity=flash ? .85 : (target||gate ? .28 : .19)
  }
  updateGlass?.(camera,x,z)
  const portal=!final&&!pass&&crossing&&panels[crossing.wall]
  if(portal){
   const depth=portal.mask?11.05:9.1
   boss.visible=portal.panel.visible&&portal.pane.visible&&(!portal.room||portal.room.visible)
   boss.position.set(depth*portal.n,.21+.07*sin(5*t),depth*portal.m)
   boss.rotation.set(-.1*lift,portal.a+PI,0,'YXZ')
   boss.scale.setScalar(.00167)
   for(const [m,copy] of gateMaterials){
    copy.clippingPlanes=portal.mask||null
    copy.color.copy(m.color)
    if(copy.emissive)copy.emissive.set(0x1b1005)
   }
  }
  for(const [part,m,clipped] of gateParts)part.material=portal?clipped:m
  // Keep each body and its materials when a target becomes an active enemy.
  const actors=final?[]:g.targets.concat(g.adds.filter(p=>!p.stolen))
  for(const ghost of ghosts){
   ghost.root.visible=false
   if(!actors.some(p=>(p.originPane??p)===ghost.key))ghost.key=null
  }
  for(const actor of actors){
   const key=actor.originPane??actor
   const ghost=ghosts.find(o=>o.key===key)??ghosts.find(o=>!o.key)
   if(!ghost)continue
   ghost.key=key
   ghost.pose(actor,t)
  }
  if(thief)thief.visible=false
  const stolen=!final&&g.adds.find(p=>p.stolen)
  if(stolen){
   if(!thief){
    thief=group(world)
    const body=group(thief)
    body.scale.copy(model.scale)
    playShade=model.userData.shade?.(body)
    if(!playShade)playShade=liveShade(body)
   }
   const elapsed=t-(stolen.attack??-10)
   playShade?.(elapsed<stolen.duration,elapsed<stolen.duration?Math.max(0,elapsed-stolen.wind):t%1.2)
   thief.traverse(o=>{if(o.isMesh)o.material=dark})
   thief.visible=true
   thief.position.set(stolen.x,.05+.05*sin(5*t),stolen.z)
   thief.rotation.set(0,stolen.angle,0)
  }
  if(g.eclipse>t){
   const a=g.moonAngle+(t-g.eclipse+7)*.43
   eclipse.position.set(g.solar?.x??4.3*sin(a),10.8,g.solar?.z??4.3*cos(a))
  }else eclipse.position.set(0,10.8,0)
  // The overhead ornament would occlude the arena during elevated shots.
  eclipse.visible=camera.position.y<10.7
  shadow.visible=!final
  scatter(final?fall.panes:g.shards,t,!final&&g.repair)
  const recent=g.shards.findLast(p=>p.wall==null)
  for(const [i,o] of shards.entries()){
   const p=final?e:recent
   const f=final?ease((fall.time-1.32)/2.18):p?(t-p.start)/.74:1
   o.visible=!!p&&f>0&&f<1
   if(!o.visible)continue
   if(final){
    const a=i*2.4+f*3.8,d=(.6+i%6*.23)*Math.sin(Math.PI*Math.sqrt(f))
    o.position.set(e.x+sin(a)*d,1.37+.38*sin(i*7)+f*(1+i%7*.33),e.z+cos(a)*d)
    o.rotation.set(i+f*7,a,f*11)
    o.scale.set(.074,.215,.038).multiplyScalar(Math.sin(Math.PI*Math.sqrt(f)))
    continue
   }
   const a=i*2.4,d=f*(1+i%5)*.67
   o.position.set(p.x+sin(a)*d,1+i%8*.22+3*f-5*f*f,p.z+cos(a)*d)
   o.rotation.set(i+f*7,a,f*11)
   o.scale.set(.075,.24,.04).multiplyScalar(1-f)
  }
  spells?.(g,e,t)
  return shadow
 }
 return {draw,spells}
}
// A fixed set of instanced meshes shared by all spells, including doubles.
// Every transform is evaluated from the same timestamp as the floor warning.
function mirrorSpells(T,world){
 const {sin,cos,PI}=Math,turn=2*PI,clamp=u=>Math.min(1,Math.max(0,u))
 const ease=u=>{u=clamp(u);return u*u*(3-2*u)}
 const gold=0xffd889,pearl=0xfff4d8,ice=0x97edff,ink=0x1b0b30,violet=0xbb7cff,ruby=0xff375b
 const dummy=new T.Object3D(),color=new T.Color(),up=new T.Vector3(0,1,0),dir=new T.Vector3()
 const pools=[]
 function batch(geometry,capacity,glow=false){
  const material=new T.MeshBasicMaterial({side:T.DoubleSide,transparent:glow,depthWrite:!glow,
   blending:glow?T.AdditiveBlending:T.NormalBlending,opacity:glow?.38:1})
  const o=new T.InstancedMesh(geometry,material,capacity)
  o.name='Mirror spell';o.frustumCulled=false;o.count=0
  o.instanceMatrix.setUsage(T.DynamicDrawUsage)
  pools.push(o);world.add(o)
  return (c,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>{
   if(o.count>=capacity||Math.min(w,h,d)<.0001)return
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d)
   if(rx===null)dummy.quaternion.setFromUnitVectors(up,dir)
   else dummy.rotation.set(rx,ry,rz,'YXZ')
   dummy.updateMatrix()
   o.setMatrixAt(o.count,dummy.matrix);o.setColorAt(o.count++,color.set(c))
  }
 }
 const gem=batch(new T.OctahedronGeometry(),224),ring=batch(new T.RingGeometry(.955,1,8,1,PI/8),64)
 const rod=batch(new T.CylinderGeometry(1,1,1,6),144),glow=batch(new T.CylinderGeometry(1,1,1,8),64,true)
 function link(draw,c,x,y,z,a,b,d,r){
  dir.set(a-x,b-y,d-z)
  const len=dir.length()
  if(len<.001)return
  dir.multiplyScalar(1/len)
  draw(c,(a+x)/2,(b+y)/2,(d+z)/2,r,len,r,null)
 }
 function seal(c,x,z,r,a,y=.055){ring(c,x,y,z,r,r,1,-PI/2,0,a)}
 function burst(x,z,y,f,c,n=10){
  for(let i=0;i<n;i++){
   const a=i*2.4,r=(.4+i%4*.41)*Math.sqrt(f),k=(1-f)*(.036+.014*(i%3))
   gem(i%3?c:pearl,x+r*sin(a),y+f*(3+i%5*.56)-3*f*f,z+r*cos(a),k,k*3,k,a,f*8,a+f*5)
  }
 }
 function spell(q,t){
  const age=t-q.at,f=clamp(age/.48),hit=age>=0
  const u=clamp((t-q.start)/(q.at-q.start)),snap=ease((age+.16)/.16)
  const {x,z,r,kind:k}=q
  if(q.lines){
   const gate=k==='渡',beam=k==='光',c=beam?ice:gate?gold:violet
   for(const [j,[a,b,d,e]] of q.lines.entries()){
    const yaw=Math.atan2(d-a,e-b),h=gate?1.04:1.34
    const pulse=clamp(u*q.lines.length-j)
    if(beam){
     const leg=q.legs[j],span=leg.end-leg.start
     const tip=clamp((age-leg.start)/span),tail=clamp((age-leg.start-.32)/span)
     const px=a+(d-a)*tip,pz=b+(e-b)*tip
     if(tip<1){
      link(glow,ice,px,h,pz,d,h,e,.016)
      ring(gold,d,h,e,.31,.31,1,0,yaw,t*1.7)
     }
     if(tip>tail){
      const tx=a+(d-a)*tail,tz=b+(e-b)*tail
      link(glow,ice,tx,h,tz,px,h,pz,.22)
      link(rod,ice,tx,h,tz,px,h,pz,.052)
      link(rod,pearl,(px+tx)*.5,h,(pz+tz)*.5,px,h,pz,.077)
     }
     if(age>=leg.start&&age<leg.end){
      gem(pearl,px,h,pz,.33,.52,.33,.4,t*9)
      seal(ice,px,pz,q.r,t*5)
     }
     const bounce=(age-leg.end)/.36
     if(bounce>=0&&bounce<1){
      burst(d,e,h,bounce,ice)
      const w=.28+bounce*.98
      ring(pearl,d,h,e,w,w,1,0,yaw,t*4)
      gem(gold,d,h,e,.09,1.7*(1-bounce),.09)
     }
     continue
    }
    if(!hit){
     const w=.012+.018*snap
     link(glow,c,a,h,b,d,h,e,w)
     const px=a+(d-a)*pulse,pz=b+(e-b)*pulse
     gem(pearl,px,h,pz,.073,.13,.073,t*9,yaw)
     if(gate&&pulse===1){
      const size=.19+.07*sin(10*t+j)
      ring(c,d,h,e,size,size,1,0,yaw,t*2)
      gem(pearl,d,h,e,.068,.19,.068,0,t*4)
     }
    }else{
     const w=(1-f)**2
     link(glow,c,a,h,b,d,h,e,(gate?.64:.39)*w)
     link(rod,pearl,a,h,b,d,h,e,.087*w)
     burst(d,e,h,f,c,6)
    }
    if(gate){
     for(let i=1;i<=9;i++){
      const pos=mirrorPass(q,t-i*.013)
      if(!pos||pos.lean<.04)continue
      const w=(10-i)*.015
      gem(i%2?gold:ice,pos.x,pos.y+1.2,pos.z,w,w*3,w,pos.lean,pos.yaw,t*6)
     }
     if(!hit){
      const radius=1+1.1*(1-u)
      ring(gold,a,1.42,b,.87*radius,1.45*radius,1,0,yaw,0)
     }
     const size=(.38+.62*ease(u*3))*(1-f)
     ring(gold,a,1.42,b,.87*size,1.45*size,1,0,yaw,0)
     ring(pearl,a,1.42,b,.75*size,1.3*size,1,0,yaw,0)
     if(hit)for(let i=0;i<7;i++){
      const v=i/7,w=.13*(1-f)
      gem(i%2?gold:ice,a+(d-a)*v,1.1+sin(PI*v)*.6,b+(e-b)*v,w,.98*(1-f),w,.65,yaw)
     }
    }
   }
   return
  }
  if(q.half){
   const s=sin(q.angle),c=cos(q.angle)
   for(let i=-8;i<=8;i++){
    const v=i*1.15,h=hit?3.6*(1-f):.13+.4*u
    link(glow,q.light?gold:violet,v*c,0,-v*s,v*c,h,-v*s,.07+.15*snap*(1-f))
    if(hit)gem(q.light?pearl:ruby,v*c+3*s,h*.58,-v*s+3*c,.06,h*.58,.06,0,t)
   }
   return
  }
  const size=ease(u*4)*(1-f),c=k==='掌'?ruby:k==='針'?gold:violet
  seal(c,x,z,r*(hit?.88+.12*f:.42+.46*u),u*1.3+f,size*.025+.04)
  if(hit)burst(x,z,.14,f,c,k==='刃'?5:12)
  if(k==='針'||k==='刃'){
   const needle=k==='針',h=needle?1.22+1.7*(1-snap):.98+1.2*(1-snap)
   const tilt=needle?0:.72*sin(q.at*16)
   gem(ink,x,h,z,.16*size,1.42*size,.16*size,0,t*2,tilt)
   gem(pearl,x,h,z,.205*size,1.27*size,.033*size,0,t*2,tilt)
   if(needle){
    ring(gold,x,h+.84,z,.32*size,.32*size,1,0,t*3)
    if(hit)for(let j=0;j<4;j++)link(rod,gold,x,1-f,z,x+sin(j*PI/2)*r,.07,z+cos(j*PI/2)*r,.025*size)
   }
  }else if(k==='奪'){
   // Two rows of fangs fold inward over a contracting shadow.
   for(let i=0;i<16;i++){
    const a=i*PI/8+t*.32,d=r*(.84-.64*snap),h=(i%2?.59:.92)*size
    gem(i%2?ink:0x482049,x+d*sin(a),h*.7,z+d*cos(a),.21*size,h,.18*size,-.17-.92*snap,a)
    gem(violet,x+d*sin(a),h*.7,z+d*cos(a),.04*size,h*1.07,.19*size,-.17-.92*snap,a)
   }
   ring(ruby,x,.08,z,.56*size,.56*size,1,-PI/2,0,-t*2)
  }else if(k==='掌'){
   const h=.29+(1-snap)*(2.45+.6*u),w=r*.22*size
   gem(ink,x,h,z,w*1.38,w*.48,w*1.54,0,.22)
   ring(ruby,x,h+w*.24,z,w*.72,w*.72,1,-PI/2,0,t)
   for(let i=-2;i<=2;i++){
    const a=i*.43,b=x+w*1.45*sin(a),d=z+w*1.62*cos(a)
    link(rod,ink,x+i*w*.39,h,z,b,h+.36*size,d,w*.23)
    link(rod,ink,b,h+.36*size,d,x+2.27*w*sin(a),h-.23*size,z+2.28*w*cos(a),w*.16)
    gem(ruby,x+2.27*w*sin(a),h-.23*size,z+2.28*w*cos(a),w*.11,w*.42,w*.11,.44,a)
   }
  }
 }
 return (g,e,t)=>{
  for(const o of pools)o.count=0
  if(!e.fall){
   for(const q of g.events)spell(q,t)
   for(const q of g.flashes||[])spell(q,t)
   for(const p of g.targets){
    const at=(u,y,d=9.84)=>[p.n*d+p.m*u,y,p.m*d-p.n*u]
    // Illuminate the active frame without revealing the timer.
    for(const side of [-1,1]){
     link(glow,gold,...at(3.89*side,.12),...at(3.89*side,7.86),.13)
     const y=4+side*3.82
     link(glow,gold,...at(-3.9,y),...at(3.9,y),.14)
    }
    if(p.hp<p.max){
     const u=p.hitSide
     for(let i=0;i<8;i++){
      const a=i*PI/4+.22,dx=cos(a),dy=sin(a)
      let x=u,y=1.42
      for(let j=1;j<=3;j++){
       const r=j*(.43+2.2*(1-p.hp/p.max)),w=j%2?.19:-.11
       const b=Math.max(-3.95,Math.min(3.95,u+dx*r-dy*w))
       const h=Math.max(.1,1.42+dy*r+dx*w)
       link(rod,ice,...at(x,y,9.77),...at(b,h,9.77),.023/j)
       x=b;y=h
      }
     }
    }
   }
   for(const p of g.shards)if(p.wall!=null&&t-p.start<.48){
    const f=clamp((t-p.start)/.48)
    burst(p.n*9.6+p.m*p.hitSide,p.m*9.6-p.n*p.hitSide,1.42,f,ice,18)
   }
   if(g.eclipse>t){
    const a=g.moonAngle+(t-g.eclipse+7)*.43,x=g.solar?.x??4.3*sin(a),z=g.solar?.z??4.3*cos(a)
    seal(pearl,x,z,g.solar?.r??3.3,-a)
    for(let i=0;i<24;i++){
     const b=t*.43+i*turn/24
     gem(gold,x+3.25*sin(b),.12+((t*.62+i*.61)%1)**3*1.6,z+3.25*cos(b),.035,.14,.035,0,b)
    }
   }
  }else{
   const {x,z,fall}=e,age=fall.time-1.32
   const gather=ease(fall.time/1.32),wave=clamp(age/1.22)
   if(age<0){
    for(let i=0;i<8;i++){
     const a=i*PI/4+gather*1.9,r=2.8-2.45*gather
     gem(i%2?ice:gold,x+r*sin(a),.1+1.25*gather,z+r*cos(a),.09*gather,.42*gather,.07*gather,0,a,gather)
    }
   }else if(wave<1){
    burst(x,z,1.32,wave,ice,40)
    for(let i=0;i<3;i++){
     const r=5*Math.sqrt(Math.max(0,wave-i*.085))*(1-.12*i)
     if(r>0&&wave<.76+i*.1)seal(i===1?gold:ice,x,z,r,0,.06+i*.037)
    }
    link(glow,pearl,x,0,z,x,8,z,.34*(1-wave)**4)
   }
  }
  for(const o of pools){
   o.visible=o.count>0
   if(o.visible){o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true}
  }
 }
}
// A jittered tessellation covers one full 8.04 x 7.84 pane at the instant
// of fracture. Four concurrent breaks share the same dynamic vertex buffer.
function fallingMirrors(T,world){
 const pieces=[],grid=[],random=i=>Math.abs(Math.sin(i*31.681)*3056.3)%1
 for(let j=0;j<=6;j++){
  const row=grid[j]=[]
  for(let i=0;i<=5;i++){
   const k=j*6+i
   row.push([8.04*(i/5-.5)+(i&&i<5?.96*(random(k)-.5):0),
    .08+7.84*j/6+(j&&j<6?.78*(random(45+k)-.5):0)])
  }
 }
 function triangle(a,b,c){
  const u=(a[0]+b[0]+c[0])/3,v=(a[1]+b[1]+c[1])/3
  pieces.push({u,v,corners:[a,b,c].map(([x,y])=>new T.Vector3(x-u,y-v,0))})
 }
 for(let j=0;j<6;j++)for(let i=0;i<5;i++){
  const a=grid[j][i],b=grid[j][i+1],c=grid[j+1][i],d=grid[j+1][i+1]
  if(random(j*5+i)<.5){triangle(a,b,d);triangle(d,c,a)}
  else{triangle(a,b,c);triangle(c,b,d)}
 }
 const geo=new T.BufferGeometry(),capacity=pieces.length*8*3
 const attribute=()=>new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage)
 const pos=attribute(),colors=attribute()
 geo.setAttribute('position',pos);geo.setAttribute('color',colors)
 const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.82,depthWrite:false}))
 mesh.name='Falling mirror panes';mesh.frustumCulled=false;mesh.renderOrder=9;mesh.visible=false;world.add(mesh)
 const vec=new T.Vector3(),rot=new T.Quaternion(),angles=new T.Euler(),color=new T.Color(),glint=new T.Color(0xfffbea)
 return (events,t,repair)=>{
  let count=0
  const progress=repair?(t-repair.start)/(repair.end-repair.start):0
  for(const p of repair?repair.walls:events){
   if(p.wall==null||count>=capacity||(!repair&&(t<p.start||t-p.start>1.45)))continue
   const age=Math.max(0,t-p.start)
   for(let i=0;i<pieces.length;i++){
    const {u,v,corners}=pieces[i],k=i+75*p.wall,dx=u-(p.hitSide??0)
    const f=repair?Math.min(1,Math.max(0,(progress-.2*random(k))/.8)):0
    const time=repair?1-f*f*(3-2*f):Math.max(0,age-.017*Math.hypot(dx,v-1.4))
    const side=repair?u*(1-time*.55)+Math.sin(time*Math.PI)*1.3:u+dx*.47*time+(random(k)-.5)*2*time
    const depth=9.93-(repair?1.4+random(k+9)*4:1.1+random(k+9)*4.1)*time
    const h=repair?v*(1-time)+.1*time+Math.sin(Math.PI*time)*1.8:v+(1+3.6*random(k+31))*time-9*time*time
    const scale=repair?.985*(1-time*.9):.985*Math.max(0,Math.min(1,(1.29-time)*2.8,(h+.2)*1.3))
    if(scale<=0)continue
    rot.setFromEuler(angles.set((random(k+27)-.5)*14*time,(random(k+56)-.5)*17*time,(random(k+2)-.5)*8*time))
    const gleam=Math.abs(Math.cos(i+time*8))
    for(let j=0;j<3;j++){
     vec.copy(corners[j]).multiplyScalar(scale).applyQuaternion(rot)
     const a=side+vec.x,b=depth+vec.z
     pos.setXYZ(count,p.n*b+p.m*a,h+vec.y,p.m*b-p.n*a)
     color.set(j===0?0xfaffff:j===1?0x88cffe:0x6447a9)
     color.lerp(glint,Math.max(0,1-12*time,gleam**22))
     colors.setXYZ(count++,color.r,color.g,color.b)
    }
   }
  }
  mesh.visible=count>0
  if(count){
   pos.array.fill(0,count*3)
   geo.setDrawRange(0,count);pos.needsUpdate=colors.needsUpdate=true
  }
 }
}
// Move through the arena between gates, then dash out on the marked line.
// The leading edge reaches its destination at the attack's contact time.
function mirrorPass(q,t){
 if(!q?.from)return null
 const entering=t<q.start+q.enter
 if(!entering&&t<q.at-.135)return null
 const u=Math.min(1,Math.max(0,entering?(t-q.start)/q.enter:1+(t-q.at)/.135))
 const f=u*u*(3-2*u),lift=Math.sin(Math.PI*u)
 const [a,b]=entering?q.from:[11.05*q.n,11.05*q.m]
 const [c,d]=entering?[11.05*q.n,11.05*q.m]:q.end
 const yaw=Math.atan2(c-a,d-b),turn=q.angle-yaw
 return {x:a+(c-a)*f,z:b+(d-b)*f,y:.21+lift*(entering?1.36:.38),
  yaw:yaw+Math.atan2(Math.sin(turn),Math.cos(turn))*(entering?f*f:1-f),lean:lift*.58,scale:.00135+.00032*(entering?f:1-f)}
}
