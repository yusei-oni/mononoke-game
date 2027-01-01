// World displacement comes from combat, not the in-place studio timeline.
async function loadHigan(){
 const texture=async name=>{
  const map=await new T.TextureLoader().loadAsync(name)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return map
 }
 const [rig,face,eyes]=await Promise.all([
  fetch('higan-rig.json').then(r=>r.json()),texture('higan-head.png'),texture('higan-parts.png')])
 const actor=higanModels(T).actor(rig,face,eyes)
 model=new T.Group()
 model.scale.setScalar(.00108)
 model.add(actor.root);scene.add(model)
 model.userData.shade=group=>{
  const copy=higanModels(T).actor(rig,face,eyes)
  group.add(copy.root)
  return (strike,t)=>copy.pose(t,strike?'strike':'ready',true,{justAge:-1})
 }
 const feet=actor.root.children.filter(o=>o.name==='Boot')
 model.userData.readFeet=(right,left)=>{
  right.setFromMatrixPosition(feet[0].matrixWorld)
  left.setFromMatrixPosition(feet[1].matrixWorld)
  return true
 }
 actor.pose(0,'ready',true)
 prepareTexturedHero()
 akaActor=higanAnimator(actor,model)
 clip=10;time=0;akaActor.draw(10,0);$('msg').hidden=true;resize();requestAnimationFrame(frame)
}

function higanAnimator(actor,model,overlay=false){
 return {
  justAge:-1,
  change(){},
  draw(i,t){
   if(!overlay)ctx.clearRect(0,0,innerWidth,innerHeight)
   const id=i===11?'glide':i===1?'dodge':i===9?'strike':i===8?(this.skillId??'skill0'):'ready'
   actor.pose(i===1?t*.92/.52:t,id,true,this)
   model.updateWorldMatrix(true,true)
  }
 }
}
