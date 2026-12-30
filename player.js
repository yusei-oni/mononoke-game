const M=ChidoriMotion(T,isSui),stage=$('stage'),fx=$('fx'),ctx=fx.getContext('2d'),s=M.S
let clip=10,time=0,playing=false,cache=[],meshes=[],tip,base
function prepare({list,grip}){
 model.userData.readFeet=(right,left)=>{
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
 select(clip)
}
let lastPose,fromPose,lastOrigin,fromOrigin
function select(i,keep=false){
 if(!model)return
 if(typeof akaActor!=="undefined"&&akaActor){akaActor.change(i,keep);clip=i;time=0;return}
 fromPose=keep?lastPose:null;fromOrigin=lastOrigin;clip=i;time=0
 if(!cache[i])cache[i]=M.sample(i===10?12:i)
}
function frameAt(t){return katanaFrame(M,cache,clip,t)}
function streak(p){
 katanaTrail({model,s,camera,ctx,innerWidth,innerHeight,dist:3,wire:false,clip,time,cache,tip,base,isSui,inDojo,shadow:$('shadow'),enabled:true},p)
}
function animate(dt){
 if(typeof akaActor!=="undefined"&&akaActor){akaActor.draw(clip,time);return}
 let p=frameAt(time)
 const blendLength=clip===9?.09:clip===1?.055:.13
 if(fromPose&&time<blendLength){
  let u=time/blendLength;u=u*u*(3-2*u)
  const rootBeforeBlend=p.Root.p.clone()
  for(let n in p){
   let r=fromPose[n].r.clone().slerp(p[n].r,u)
   let target=p[n].p.clone().sub(rootBeforeBlend)
   let v=fromPose[n].p.clone().sub(fromOrigin).lerp(target,u)
   let o=v.clone().sub(M.rest[n].clone().applyQuaternion(r))
   p[n]={r,p:v,o,point:a=>a.clone().applyQuaternion(r).add(o)}
  }
 }else fromPose=null
 lastPose=p
 let mat=M.matrices(p)
 for(let m of meshes){((clip<=4||clip===11)&&m.sheathed||m.skin)(mat,m.a.array);m.a.needsUpdate=true}
 lastOrigin=fromPose?new T.Vector3():p.Root.p.clone()
 model.position.copy(lastOrigin).multiplyScalar(-s).applyQuaternion(model.quaternion)
 model.updateMatrixWorld()
 streak(p)
}
if(inDojo)load().catch(e=>{$('msg').textContent='モデルを読み込めませんでした';console.error(e)})
