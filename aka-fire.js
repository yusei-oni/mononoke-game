// Geometry trails sampled directly from the moving blade. No frame history required for scrubbing.
function inferno(T,scene,model,unit=1){
 const layers=[0xdc2405,0xff6105,0xffba18,0xfff7a6].map((color,i)=>{
  const a=new T.BufferGeometry(),buf=new T.BufferAttribute(new Float32Array(36000),3)
  a.setAttribute('position',buf)
  const obj=new T.Mesh(a,new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,depthWrite:false,opacity:[.56,.74,.94,1][i],blending:i<2?T.NormalBlending:T.AdditiveBlending}))
  obj.frustumCulled=false;obj.renderOrder=2+i;scene.add(obj)
  return {a,buf,obj,n:0}
 })
 const v=(...args)=>new T.Vector3(...args),sin=Math.sin,cos=Math.cos
 const glow=new T.PointLight(0xff7423,0,930*unit,1.5);scene.add(glow)
 function tri(i,...points){let l=layers[i];for(let p of points)l.buf.setXYZ(l.n++,p.x,p.y,p.z)}
 const quad=(i,a,b,c,d)=>{tri(i,a,b,c);tri(i,c,d,a)}
 const clamp=x=>Math.min(1,Math.max(0,x))
 return function(t){
  const amount=clamp((t-.08)/.41)*clamp((2.34-t)/.52)
  for(let l of layers){l.obj.visible=amount>0;l.n=0}
  glow.intensity=amount*.95
  if(!amount)return
  const blade=model.blade,edge=v(1,0,0).applyQuaternion(blade.quaternion),side=v(0,0,1).applyQuaternion(blade.quaternion)
  const point=d=>v(0,-d,0).applyQuaternion(blade.quaternion).add(blade.position)
  glow.position.copy(point(285)).addScaledVector(side,90)
  const fast=clamp((t-.44)/.34)*clamp((2-t)/.38)
  const path=[]
  for(let i=0;i<=52;i++){
   const u=i/52,at=t-u*(.045+.245*fast)
   path.push([model.firePoint(at,182),model.firePoint(at,850)])
  }
  const trail=(i,d)=>path[i][0].clone().lerp(path[i][1],d)
  for(let i=0;i<52;i++){
   const s=i/52
   for(let j=0;j<4;j++){
    let w=amount*fast*(1-s)*(j===0?.66:j===1?.31:j===2?.14:.038)*(1+.17*sin(i*.8-t*24))
    if(w<.003)continue
    const start=j===0?.92:j===1?.87:j===2?.89:.94
    let a=start+.024*sin(14*s+11*t+j),b=start+.024*sin(14*(s+1/52)+11*t+j)
    quad(j,trail(i,a),trail(i,a-w),trail(i+1,b-w),trail(i+1,b))
   }
  }
  for(let i=0;i<72;i++){
   const k=2+Math.floor(i*45/72),u=k/52,phase=13*t+i*2.38
   const h=amount*fast*(1-u)*(50+108*(1+sin(phase))*.5)
   if(h<1)continue
   const d=.48+.37*cos(i*3.8)
   const tip=trail(k+4,d+.07).add(v(0,h,0))
   const a=trail(k-2,d-.09),b=trail(k+2,d+.07)
   const mid=trail(k+1,d+.03).add(v(0,h*.53,0))
   tri(1,a,b,mid);tri(1,mid,b,tip)
   tri(2,a,b,mid.clone().lerp(tip,.18))
  }
  for(let i=0;i<48;i++){
   const u=i/48,d=182+647*u,phase=i*2.4+t*19,up=v(0,1,0)
   const b=point(d).addScaledVector(side,i%2?13:-13).addScaledVector(edge,32*sin(i*9))
   const length=amount*(66+54*(.5+.5*sin(phase))+36*sin(phase*1.56))
   const end=b.clone().addScaledVector(up,length*(1-.53*fast)).addScaledVector(edge,-length*(.36+1.25*fast)).addScaledVector(side,28*sin(phase)*amount)
   const mid=b.clone().lerp(end,.55).addScaledVector(side,21*amount*cos(phase))
   for(let j=0;j<3;j++){
    const w=(31-j*9)*amount,spread=side.clone().multiplyScalar(w).addScaledVector(up,w*.65).addScaledVector(edge,w*.45)
    const left=mid.clone().addScaledVector(spread,.62),right=mid.clone().addScaledVector(spread,-.62)
    quad(j,b.clone().add(spread),b.clone().sub(spread),right,left)
    tri(j,left,right,mid.clone().lerp(end,1-j*.32))
   }
  }
  for(let i=0;i<96;i++){
   let age=(i*.618+t*(1.4+i%4*.23))%1,r=amount*(1-age)*(3+i%4)
   let pos=trail(Math.floor(age*51),.14+.94*(i*.721%1)).add(v(sin(i)*155,90+230*(i*.168%1),cos(i)*175).multiplyScalar(age))
   for(let axis of [v(r,0,0),v(0,0,r)])quad(1+i%3,pos.clone().add(axis),pos.clone().add(v(r,3*r,0)),pos.clone().sub(axis),pos.clone().sub(v(r,r*2,0)))
  }
  for(let l of layers){l.a.setDrawRange(0,l.n);l.buf.needsUpdate=true}
 }
}
