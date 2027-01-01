// Each seat drives its own pose and renders the last received partner pose.
async function coopAvatar(T,r,id,root){
 const group=new T.Group()
 root.add(group)
 // Solo pose drivers consume the same clip/time on both screens. Each
 // instance owns its transitions, so one player cannot reset the other.
 function drive(actor,configure,after){
  let previous=-1,lastTime=0
  return (t,m,u,c,d,l,j,fx,clock,x,z,gun)=>{
   const clip=c>=0?8:d>=0&&id!=='kongo'?1:u>=0?9:m?11:10
   if(previous!==clip||clip===9&&t<lastTime){
    actor.change(clip,previous!==-1,previous)
    previous=clip
   }
   lastTime=t
   configure?.(actor,l,j,fx,clock,x,z)
   const pose=actor.draw(clip,t)
   after?.(actor,clip,t,pose,gun)
  }
 }
 async function map(file){
  const m=await new T.TextureLoader().loadAsync(file+'.png')
  m.colorSpace=T.SRGBColorSpace
  return m
 }
 if(id==='chidori'||id==='sui'){
  const sui=id==='sui',M=ChidoriMotion(T,sui),cache=[]
  const {model,list,grip}=await loadKatana(T,sui,r,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  const {meshes,tip,base}=bindKatana(T,M,model,list,grip)
  group.add(model)
  for(const {o} of meshes){model.add(o);o.position.setScalar(0);o.quaternion.identity()}
  return drive(katanaAnimator(T,M,model,meshes,cache),null,(_,clip,time,pose)=>{
   katanaTrail({model,s:M.S,camera,ctx,innerWidth,innerHeight,clip,time,cache,tip,base,
    isSui:sui,inDojo:true,enabled:true,overlay:true,dist:3},pose)
  })
 }
 if(id==='higan'){
  const actor=higanModels(T).actor(...await Promise.all([fetch('higan-rig.json').then(r=>r.json()),map('higan-head'),map('higan-parts')]))
  group.scale.setScalar(.00108);group.add(actor.root)
  return drive(higanAnimator(actor,group,true),(state,layers,justAge,fx,clock)=>{
   Object.assign(state,{skillId:higanTiming.skills[layers].id,justAge,soulCount:layers,soulClock:clock})
  })
 }
 if(id==='kongo'){
  const a=Kongo(T,await map('kongo')),motion=kongoMotion(T,a)
  a.root.scale.setScalar(.002);group.add(a.root)
  const layer=new T.Group()
  group.add(layer);layer.scale.copy(a.root.scale)
  const effects=kongoEffects(T,{scene:layer,renderer:r},a,motion)
  return drive(kongoAnimator(motion,a.root,layer,effects,true),(state,l,j,fx)=>{
   a.root.rotation.y=root.rotation.y;root.rotation.y=0
   const [guard,at,guardAge,guardFlashAge,counterAge,counterRadius]=fx?.shield||['',0,10,10,10,0]
   Object.assign(state,{guard:guard?{id:guard,t:at}:null,guardAge,guardFlashAge,counterAge,counterRadius,lance:null})
   if(fx?.lance){
    const [t,dx,dz,yaw,range]=fx.lance
    state.lance={t,dx,dz,yaw,range}
   }
  })
 }
 if(id==='kasumi'){
  const a=Kunoichi(T,await map('ninja-silk')),motion=KasumiMotion(T,a,group)
  group.scale.setScalar(.00178);group.add(a.root)
  return drive(kasumiAnimator(motion,group,true),(state,l,j,fx,clock,x,z)=>{
   const [cross,back,landed,shot,kx,kz,dx,dz,ox,oz]=fx?.shadow||[]
   const k={x:kx,z:kz,dx,dz}
   const shadow={cross,back,landed,shot:shot?k:null,impact:cross&&!back?k:null,origin:{x:ox,z:oz}}
   group.rotation.y=root.rotation.y;root.rotation.y=0
   state.battle={shadow,x,z}
  })
 }
 const sea=id==='pirate',a=(sea?Mariner:Vermilion)(T,...await Promise.all([map(id),map(id+'-face')]))
 a.parts.forEach(batchArmor);group.scale.setScalar(sea?.00188:.00184);group.add(a.root)
 const ribbon=bladeRibbon(T,a,camera,r.domElement,ctx)
 const fire=sea?()=>{}:inferno(T,group,a,.00184)
 return drive(armoredAnimator(a,group,sea,fire,ribbon,true),null,(state,clip,time,pose,gun)=>{
  if(sea&&(clip===8||clip===9))gun(state.muzzle,clip,time)
 })
}

function coopReward(s,self,local,maximum,b,mode){
 const box=$('loot'),claim=$('claim')
 box.hidden=false
 if(local&&self){box.textContent='同じブラウザでは作成者の画面で受け取れます。';return}
 const loot=Forge.rollLoot(b,s.life[self],maximum,mode)
 Forge.drawLoot(loot,Forge.read(),true)
 claim.hidden=false
 $('retry').textContent='受け取って連戦'
 claim.onclick=()=>{
  if(claim.disabled)return
  claim.disabled=true
  let inventory
  try{inventory=Forge.claimLoot(loot)}catch{
   claim.textContent='保存失敗・再試行';claim.disabled=false;return
  }
  claim.textContent='受け取り済み'
  $('retry').textContent='同じメンバーで連戦'
  Forge.drawLoot(loot,inventory,true)
 }
}
