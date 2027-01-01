// Shared rig with the motion viewer. Batch rigid pieces within each joint for mobile.
let akaActor
function batchArmor(g){
 const byMaterial=new Map()
 for(let child of g.children){
  let m=child.material
  if(!byMaterial.has(m))byMaterial.set(m,[])
  byMaterial.get(m).push(child.geometry)
 }
 g.clear()
 for(const [material,group] of byMaterial){
  const geo=new T.BufferGeometry(),pos=[],idx=[],normal=[],uv=[]
  for(let a of group){
   const base=pos.length/3
   for(let value of a.attributes.position.array)pos.push(value)
   for(let value of a.attributes.normal.array)normal.push(value)
   if(material.map)for(let value of a.attributes.uv.array)uv.push(value)
   if(a.index)for(let value of a.index.array)idx.push(base+value)
   else for(let i=0;i<a.attributes.position.count;i++)idx.push(base+i)
   a.dispose()
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  if(uv.length)geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(idx);g.add(new T.Mesh(geo,material))
 }
}
async function loadAka(){
 const base=isPirate?'pirate':'aka',loader=new T.TextureLoader()
 const [map,face]=await Promise.all(['.png','-face.png'].map(ext=>loader.loadAsync(base+ext)))
 for(const tex of [map,face]){tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4}
 const actor=isPirate?Mariner(T,map,face):Vermilion(T,map,face),unit=isPirate?.00188:.00184
 model=new T.Group();model.scale.setScalar(unit)
 model.userData.shade=group=>{
  const copy=isPirate?Mariner(T,map,face):Vermilion(T,map,face)
  copy.parts.forEach(batchArmor);group.add(copy.root)
  return (strike,t)=>{
   copy.pose(t,strike?(isPirate?'action':undefined):'ready')
   if(!isPirate)copy.root.position.z=strike?-copy.advance(t):0
  }
 }
 const rightFoot=actor.root.getObjectByName(isPirate?'Foot.R':'Boot-1')
 const leftFoot=actor.root.getObjectByName(isPirate?'Foot.L':'Boot1')
 model.userData.readFeet=(right,left)=>{
  right.setFromMatrixPosition(rightFoot.matrixWorld)
  left.setFromMatrixPosition(leftFoot.matrixWorld)
  return true
 }
 actor.parts.forEach(batchArmor)
 model.add(actor.root);scene.add(model)
 const ribbon=bladeRibbon(T,actor,camera,canvas,ctx)
 const fire=isPirate?()=>{}:inferno(T,model,actor,unit)
 if(!r.isWebGLRenderer){
  const images=new Map()
  for(const tex of [map,face]){
   const c=document.createElement('canvas'),context=c.getContext('2d')
   c.width=tex.image.width;c.height=tex.image.height
   context.translate(0,c.height);context.scale(1,-1);context.drawImage(tex.image,0,0)
   images.set(tex,context.getImageData(0,0,c.width,c.height))
  }
  actor.root.traverse(o=>{if(o.isMesh){o.material.userData.fill=.5;if(o.material.map)o.material.userData.img=images.get(o.material.map)}})
 }else{
  actor.root.traverse(o=>{if(o.isMesh){
   const m=o.material;m.emissive.copy(m.color);m.emissiveMap=m.map;m.emissiveIntensity=.27
  }})
  const key=new T.DirectionalLight(0xffe8c9,trainScene()?1:1.65)
  key.position.set(-3,5,4)
  scene.add(key,new T.HemisphereLight(0xfff8ef,0xc8c2dd,trainScene()?.55:1.75))
 }
 function trainScene(){return location.search.includes('boss=train')}
 akaActor=armoredAnimator(actor,model,isPirate,fire,ribbon)
 clip=10;time=0;akaActor.draw(10,0);$('msg').hidden=true;resize();requestAnimationFrame(frame)
}

function armoredAnimator(actor,model,isPirate,fire,ribbon,overlay=false){
 let returningFire=false,previous=null,alternate=false,runOffset=0
 return {
  change(i,blend,previousClip=clip){
   returningFire=isPirate&&i===9&&previousClip===1
   if(!isPirate&&i===1)alternate=actor.root.getObjectByName('Boot-1').position.z>actor.root.getObjectByName('Boot1').position.z
   if(i===11)runOffset=previousClip===1?(alternate?3:18)/36:0
   previous=blend?actor.parts.map(g=>[g.position.clone(),g.quaternion.clone(),g.scale.clone()]):null
  },
  draw(i,t){
   if(!overlay)ctx.clearRect(0,0,innerWidth,innerHeight)
   actor.root.position.set(0,0,0)
   if(returningFire)actor.pose(t-1.01,"riposte")
   else if(isPirate)actor.pose(t,({1:'parry',8:'skill',9:'action',11:'run'})[i]||'ready')
   else if(i===9){
    actor.pose(t);actor.root.position.z=-actor.advance(t)
   }else if(i===8)actor.pose(t,'fire')
   else if(i===11)actor.pose(t+runOffset,'run')
   else if(i===1)actor.pose(t,'dodge',alternate)
   else actor.pose(t,'ready')
   if(previous){
    const u=Math.min(1,t/(i===1?.055:.135)),a=1-u*u*(3-2*u)
    actor.parts.forEach((g,j)=>{
     const [p,q,s]=previous[j]
     g.position.lerp(p,a);g.quaternion.slerp(q,a);g.scale.lerp(s,a)
    })
    if(u===1)previous=null
   }
   fire(i===8?t:-1)
   model.updateWorldMatrix(true,true)
   ribbon(i===9?t:-1)
   if(isPirate){
    const v=actor.gun.localToWorld(new T.Vector3(7,-109,0))
    this.muzzle=v
   }
  }
 }
}
