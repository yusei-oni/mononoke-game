// Use the studio skeleton and clock in world units. Keep VFX out of reflections.
async function loadKongo(){
 const map=await new T.TextureLoader().loadAsync('kongo.png')
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const actor=Kongo(T,map),rig=kongoMotion(T,actor)
 model=actor.root
 model.scale.setScalar(.002)
 scene.add(model)
 const layer=new T.Group()
 scene.add(layer)
 model.userData.kongoEffects=layer
 const effects=kongoEffects(T,{scene:layer,renderer:r},actor,rig)
 model.userData.shade=group=>{
  const copy=Kongo(T,map),motion=kongoMotion(T,copy)
  group.add(copy.root)
  motion.reset(true)
  return (strike,t)=>motion.sample(strike?'combo':'idle',strike?t*kongoTempo.combo:t)
 }
 const feet=[-1,1].map(s=>model.getObjectByName('boot'+s))
 model.userData.readFeet=(right,left)=>{
  feet.forEach((o,i)=>(i?left:right).set(i?98:-98,0,0).applyMatrix4(o.matrixWorld))
  return true
 }
 prepareTexturedHero()
 akaActor=kongoAnimator(rig,model,layer,effects)
 clip=10;time=0;akaActor.draw(10,0);$('msg').hidden=true;resize();requestAnimationFrame(frame)
}

function kongoAnimator(rig,model,layer,effects,overlay=false){
 rig.reset(true)
 const launch=rig.sample('skill',kongoTempo.release)
 rig.reset(true)
 return {
  change(){},
  draw(i,t){
   if(!overlay)ctx.clearRect(0,0,innerWidth,innerHeight)
   const id=this.guard?.id??(i===11?'walk':i===9?'combo':i===8?'skill':'idle')
   const at=this.guard?.t??t,state=rig.sample(id,at)
   state.guardAge=this.guardAge
   state.guardFlashAge=this.guardFlashAge
   state.counterAge=this.counterAge
   state.counterRadius=this.counterRadius
   state.launch=launch
   state.lance=this.lance
   layer.position.copy(model.position);layer.quaternion.copy(model.quaternion);layer.scale.copy(model.scale)
   effects(id,at,state)
   model.updateWorldMatrix(true,true)
  }
 }
}
