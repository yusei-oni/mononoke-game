const M=ChidoriMotion(T,isSui),stage=$('stage'),fx=$('fx'),ctx=fx.getContext('2d'),s=M.S
let clip=10,time=0,playing=false,cache=[],meshes=[],tip,base
function prepare({list,grip}){
 model.userData.readFeet=(right,left)=>{
  const lastPose=katanaActor?.pose
  if(!lastPose)return false
  right.copy(lastPose['Foot.R'].p).multiplyScalar(s).applyMatrix4(model.matrixWorld)
  left.copy(lastPose['Foot.L'].p).multiplyScalar(s).applyMatrix4(model.matrixWorld)
  return true
 }
 ;({meshes,tip,base}=bindKatana(T,M,model,list,grip))
 for(const {o} of meshes){model.add(o);o.position.set(0,0,0);o.quaternion.identity()}
 model.userData.shade=group=>{
  const parts=meshes.map(m=>{
   const o=new T.Mesh(m.o.geometry.clone(),m.o.material)
   o.frustumCulled=false;group.add(o)
   return [m,o.geometry.attributes.position]
  })
  const frames={9:M.sample(9),10:M.sample(12)}
  return (strike,t)=>{
   const p=katanaFrame(M,frames,strike?9:10,t),bones=M.matrices(p)
   for(const [m,a] of parts){m.skin(bones,a.array);a.needsUpdate=true}
   group.position.copy(p.Root.p).multiplyScalar(-s)
  }
 }
 katanaActor=katanaAnimator(T,M,model,meshes,cache)
 select(clip)
}
let katanaActor
function select(i,keep=false){
 if(!model)return
 if(typeof akaActor!=="undefined"&&akaActor){akaActor.change(i,keep);clip=i;time=0;return}
 katanaActor.change(i,keep);clip=i;time=0
}
function frameAt(t){return katanaFrame(M,cache,clip,t)}
function streak(p){
 katanaTrail({model,s,camera,ctx,innerWidth,innerHeight,dist:3,wire:false,clip,time,cache,tip,base,isSui,inDojo,shadow:$('shadow'),enabled:true},p)
}
function animate(dt){
 if(typeof akaActor!=="undefined"&&akaActor){akaActor.draw(clip,time);return}
 const p=katanaActor.draw(clip,time)
 streak(p)
}
if(inDojo)load().catch(e=>{window.frameElement?.duelRoom?.fail(e);$('msg').textContent='モデルを読み込めませんでした';console.error(e)})
