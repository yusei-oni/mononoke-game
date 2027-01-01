// Battle owns position, opening angles, projectile contact and warp timing.
async function loadKasumi(){
 const silk=await new T.TextureLoader().loadAsync('ninja-silk.png')
 silk.colorSpace=T.SRGBColorSpace;silk.anisotropy=4
 const actor=Kunoichi(T,silk),unit=.00178
 model=new T.Group();model.scale.setScalar(unit)
 model.userData.shade=group=>{
  const copy=Kunoichi(T,silk),motion=KasumiMotion(T,copy,group)
  group.add(copy.root)
  return (strike,t)=>motion.frame(strike?8:1,t)
 }
 const motion=KasumiMotion(T,actor,model)
 model.add(actor.root);scene.add(model)
 model.userData.readFeet=(right,left)=>{
  if(!actor.root.visible)return false
  right.copy(motion.ankles[0]).applyMatrix4(actor.root.matrixWorld)
  left.copy(motion.ankles[1]).applyMatrix4(actor.root.matrixWorld)
  return true
 }
 prepareTexturedHero()
 akaActor=kasumiAnimator(motion,model)
 clip=10;time=0;akaActor.draw(10,0);$('msg').hidden=true;resize();requestAnimationFrame(frame)
}

function prepareTexturedHero(){
 if(r.isWebGLRenderer){
  const key=new T.DirectionalLight(0xfff3e4,1.15)
  key.position.set(-3,5,4);scene.add(key,new T.HemisphereLight(0xfff8ef,0xc8c2dd,1.1))
 }else{
  const images=new Map()
  model.traverse(o=>{
   if(!o.isMesh)return
   const mat=o.material;mat.userData.fill=.48
   if(!mat.map)return
   if(!images.has(mat.map)){
    const img=mat.map.image,{width,height}=img,c=document.createElement('canvas')
    c.width=width;c.height=height
    const cc=c.getContext('2d')
    cc.translate(0,height);cc.scale(1,-1)
    if(img.data){
     const tmp=document.createElement('canvas');tmp.width=width;tmp.height=height
     tmp.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(img.data),width,height),0,0)
     cc.drawImage(tmp,0,0)
    }else cc.drawImage(img,0,0)
    images.set(mat.map,cc.getImageData(0,0,width,height))
   }
   mat.userData.img=images.get(mat.map)
  })
 }
}

function kasumiAnimator(motion,model,overlay=false){
 return {
  change(i){if(i===10)motion.reset()},
  draw(i,t){
   if(!overlay)ctx.clearRect(0,0,innerWidth,innerHeight)
   const state=this.battle
   if(i===10){
    motion.frame(1,t)
   }else{
    motion.frame(i===11?3:i===1?4:i===9?8:9,i===1?t+.18:t,state)
   }
   model.updateWorldMatrix(true,true)
  }
 }
}
