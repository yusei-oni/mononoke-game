async function loadKatana(T,isSui,r,material,lines){
 const grip=await (await fetch("grip.json")).json()
 let b=await (await fetch(isSui?'SuiStudio.glb':'Studio.glb')).arrayBuffer(),len=new DataView(b).getUint32(12,true)
 let d=JSON.parse(new TextDecoder().decode(new Uint8Array(b,20,len)))
 function attr(idx){
 let a=d.accessors[idx],v=d.bufferViews[a.bufferView],n=a.type==='SCALAR'?1:a.type==='VEC2'?2:3
 return new T.BufferAttribute(new (n===1?Uint32Array:Float32Array)(b,28+len+v.byteOffset,n*a.count),n)
 }
 const mats=[material]
 for(let entry of d.images||[]){
 let h=d.bufferViews[entry.bufferView],url=URL.createObjectURL(new Blob([new Uint8Array(b,28+len+h.byteOffset,h.byteLength)],{type:entry.mimeType}))
 let im=new Image();im.src=url;await im.decode();URL.revokeObjectURL(url)
 let tex=new T.Texture(im);tex.colorSpace=T.SRGBColorSpace;tex.flipY=false;tex.needsUpdate=true;tex.anisotropy=4
 let mat=material.clone();mat.map=tex
 if(!r.isWebGLRenderer){
 let c=document.createElement('canvas'),ctx=c.getContext('2d');c.width=im.width;c.height=im.height;ctx.drawImage(im,0,0)
 mat.userData.img=ctx.getImageData(0,0,c.width,c.height)
 }
 mats.push(mat)
 }
 let count=0
 const list=d.nodes.map(n=>{
 let o
 if(n.mesh==null)o=new T.Group()
 else{
 let p=d.meshes[n.mesh].primitives[0],g=new T.BufferGeometry()
 for(let [k,v] of Object.entries({POSITION:'position',NORMAL:'normal',COLOR_0:'color'}))g.setAttribute(v,attr(p.attributes[k]))
 g.setIndex(attr(p.indices));count+=g.index.count/3
 if(p.attributes.TEXCOORD_0!=null)g.setAttribute('uv',attr(p.attributes.TEXCOORD_0))
 o=new T.Mesh(g,mats[p.material]);o.userData.mat=o.material
 if(lines&&r.isWebGLRenderer){
 let edges=[],I=g.index.array
 for(let i=0;i<I.length;i+=6){let [a,b,c,,,d]=I.subarray(i,i+6);edges.push(a,b,b,c,c,d,d,a)}
 let e=new T.BufferGeometry();e.setAttribute("position",g.attributes.position);e.setIndex(edges)
 let w=new T.LineSegments(e,lines);w.userData.edge=true;w.visible=false;o.add(w)
 }}
 if(n.rotation)o.quaternion.fromArray(n.rotation);o.name=n.name;o.position.fromArray(n.translation||[0,0,0]);return o
 })
 d.nodes.forEach((n,i)=>n.children?.forEach(k=>list[i].add(list[k])))
 const model=list[0]
 return {grip,list,model,count}
}
function bindKatana(T,M,model,list,grip){
 const s=M.S,meshes=[]
 model.updateMatrixWorld(true)
 for(let o of list)if(o.isMesh){
  const a=o.geometry.attributes.position,original=a.array.slice()
  if(o.name==='Skin.Hand.R')a.array.set(grip.closed)
  const src=a.clone()
  if(o.name==='Katana')src.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().fromArray(grip.rot)).setPosition(...grip.pos))
  else src.applyMatrix4(o.matrixWorld)
  const sheathed=o.name==='Katana'?M.deform('Saya',a.clone().applyMatrix4(o.matrixWorld).array)
   :o.name==='Skin.Hand.R'?M.deform(o.name,original):null
  meshes.push({o,a,original,sheathed,p:o.position.clone(),q:o.quaternion.clone(),parent:o.parent,skin:M.deform(o.name,src.array.slice())})
  a.array.set(original)
  o.frustumCulled=false;o.children.forEach(c=>c.frustumCulled=false)
 }
 const tip=new T.Vector3(0,-314,14).applyQuaternion(new T.Quaternion().fromArray(grip.rot)).add(new T.Vector3().fromArray(grip.pos).divideScalar(s))
 const base=new T.Vector3(0,-4,0).applyQuaternion(new T.Quaternion().fromArray(grip.rot)).add(new T.Vector3().fromArray(grip.pos).divideScalar(s))
 return {meshes,tip,base}
}
function katanaFrame(M,cache,clip,t){
 let f=cache[clip],k=Math.min(f.length-1,t*60),j=Math.floor(k),a=f[j],b=f[Math.min(j+1,f.length-1)],u=k-j
 const P={}
 for(let n in a){
 let r=a[n].r.clone().slerp(b[n].r,u),p=a[n].p.clone().lerp(b[n].p,u),o=p.clone().sub(M.rest[n].clone().applyQuaternion(r))
 P[n]={r,p,o,point:v=>v.clone().applyQuaternion(r).add(o)}
 }
 return P
}
function katanaTrail({model,s,camera,ctx,innerWidth,innerHeight,dist,wire,clip,time,cache,tip,base,isSui,inDojo,shadow,enabled,overlay=false},p){
function project(pt){
 let p=pt.clone().multiplyScalar(s).applyMatrix4(model.matrixWorld).project(camera)
 return [(p.x+1)*innerWidth*.5,(1-p.y)*innerHeight*.5,p.z]
}
function streak(p){
 if(!overlay)ctx.clearRect(0,0,innerWidth,innerHeight)
 let root=p.Root.p,xy=project(root),w=innerHeight/(dist*.2102)*.67
 if(shadow)shadow.style.cssText='left:'+xy[0]+'px;top:'+xy[1]+'px;width:'+w+'px;height:'+w*.115+'px'
 if(wire||clip>=10||clip<5||!enabled)return
 let strike=clip===8,span=strike?.113:.082
 let cuts=clip===8&&isSui?[.56]:clip===8?[.416,.766,1.09,1.56,2.02]:[14/60,40/60,70/60]
 let sec=time+(clip===6?29/60:clip===7?54/60:0)
 let power=Math.max(...cuts.map(c=>Math.exp(-(((sec-c-.038)/(c===1.56?.161:strike?.102:.075))**2))))
 if(power<.05)return
 let steps=[]
 for(let i=0;i<=12;i++){
  let t=Math.max(0,time-span*i/12),k=60*t,j=Math.floor(k),poses=cache[clip]
  let hand=poses[j]['Hand.R'],next=(poses[j+1]||poses[j])['Hand.R']
  let pt=v=>hand.point(v).lerp(next.point(v),k-j)
  let a=pt(tip),b=pt(base)
  if(!inDojo&&strike&&project(a)[2]>project(p.Chest.p)[2]+.00007)continue
  steps.push([project(a),project(b)])
 }
 if(steps.length<2)return
 ctx.save()
 for(let j=1;j<steps.length;j++){
 let [a,b]=steps[j-1],[c,d]=steps[j]
 ctx.globalAlpha=power*(1-j/14)
 let g=ctx.createLinearGradient(...a.slice(0,2),...b.slice(0,2))
 g.addColorStop(0,'#ffffff');g.addColorStop(.16,isSui?'#cbffb1ef':'#baffffdf');g.addColorStop(.58,isSui?'#32e891cb':strike?'#0092f0ca':'#31cee8b5');g.addColorStop(1,'#a0f5ffa1')
 ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...c);ctx.lineTo(...d);ctx.lineTo(...b);ctx.fill()
 ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...c);ctx.strokeStyle='white';ctx.lineWidth=strike?3:1.6;ctx.shadowBlur=9;ctx.shadowColor=isSui?'#0eb475':'#0095eb';ctx.stroke();ctx.shadowBlur=0
 if(strike){
 let q=(j*.618)%1,X=c[0]+(d[0]-c[0])*q+6*Math.sin(j*34),Y=c[1]+(d[1]-c[1])*q+6*Math.cos(j*95)
 ctx.fillStyle='#f5ffff';ctx.fillRect(X-1,Y-3,2,6);ctx.fillRect(X-3,Y-1,6,2)
 }
 }
 ctx.restore()
}
 streak(p)
}

// Each actor owns its blend history, even when two seats use the same hero.
function katanaAnimator(T,M,model,meshes,cache){
 const s=M.S
 let lastPose,fromPose,lastOrigin,fromOrigin
 function change(i,keep){
  fromPose=keep?lastPose:null;fromOrigin=lastOrigin
  cache[i]??=M.sample(i===10?12:i)
 }
 function draw(clip,time){
  let p=katanaFrame(M,cache,clip,time)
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
  model.updateWorldMatrix(true,true)
  return p
 }
 return {change,draw,get pose(){return lastPose}}
}
