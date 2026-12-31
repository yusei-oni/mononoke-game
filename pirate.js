function Mariner(T,map,face){
const V=(...a)=>new T.Vector3(...a),P=(x,y,z=0)=>V(x,1000-y,z),pi=Math.PI,deg=pi/180,root=new T.Group(),parts=[],M={}
function mat(id,c,r,m,tex=false){
 M[id]=new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,map:tex?map:null,side:T.DoubleSide});M[id].name=id;M[id].atlas=tex
}
mat('lacquer',0xffffff,.26,.24,true);mat('silk',0xffffff,.86,.01,true);mat('portrait',0xffffff,.87,0,true);mat('steel',0xffffff,.2,.39,true)
mat('gold',0xffbb55,.25,.54);mat('edge',0xfbe4ad,.24,.4);mat('red',0xb90818,.23,.3);mat('wine',0x570813,.34,.15);mat('hair',0x241e2a,.56,.08);mat('lock',0x382e38,.48,.08);mat('black',0x211c25,.78,.05);mat('cord',0xf3d9b8,.76,0);mat('skin',0xffc38e,.85,0);mat('iron',0x414050,.32,.5)
M.portrait.map=face
mat('earFold',0x9d5839,.84,0)
function group(name,x=0,y=1000,z=0){
 const g=new T.Group();g.name=name;g.position.copy(P(x,y,z));g.bind=g.position.clone();root.add(g);parts.push(g);return g
}
function mesh(g,m,pts,idx,uv=[]){
 const a=new T.BufferGeometry();a.setAttribute('position',new T.Float32BufferAttribute(pts.flatMap(p=>p.clone().sub(g.bind).toArray()),3));a.setIndex(idx)
 if(uv.length)a.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 a.computeVertexNormals();let o=new T.Mesh(a,M[m]);g.add(o);return o
}
function tube(g,m,points,r,n=8){
 let c=new T.CatmullRomCurve3(points.map(a=>P(...a).sub(g.bind))),geo=new T.TubeGeometry(c,Math.max(5,points.length*2),r,n,false)
 g.add(new T.Mesh(geo,M[m]))
}
const clamp=(a,b,c)=>Math.min(c,Math.max(a,b))
mat('linen',0xeee1d2,.91,0);mat('snow',0xe6dcd3,.7,0);mat('shade',0xbeb1ac,.8,0);mat('flesh',0xcb8a5d,.86,0);mat('navy',0x342f41,.91,0);mat('leather',0x553326,.57,.04);mat('brass',0xc38a45,.34,.52);mat('boot',0x301d1c,.68,0);mat('wood',0x854425,.55,.06);mat('silver',0xc3ced3,.22,.61);mat('sea',0x162437,.33,.22)
const hips=group('Pelvis',0,427),body=group('Shirt',0,351),head=group('Captain',0,123),tail=group('Silver ponytail',0,85,-67)
function oval(g,m,x,y,z,w,h,d){
 const small=g!==head&&Math.max(w,h,d)<=10
 const a=new T.SphereGeometry(1,small?10:16,small?7:12);a.scale(w,h,d);a.translate(...P(x,y,z).sub(g.bind).toArray());g.add(new T.Mesh(a,M[m]))
}
function shell(g,m,rows,uvfn,n=32,pow=1){
 const pts=[],idx=[],uv=[],q=a=>Math.sign(a)*Math.abs(a)**pow
 for(let j=0;j<rows.length;j++){
  const [y,x,z,w,d]=rows[j]
  for(let i=0;i<n;i++){
   const a=i*2*pi/n,u=q(Math.sin(a)),v=q(Math.cos(a))
   const nose=g===head&&m==='portrait'?(rows[j][5]||0)*Math.exp(-u*u*42)*Math.max(v,0):0
   // Receding temples and a central point in the swept-back hairline.
   let height=y
   if(g===head&&m==='silk'&&v>0&&y===43){
    height=43+v*(9*Math.exp(-Math.abs(u)*9)-18+21*Math.abs(u)**3)
   }
   pts.push(P(x+w*u,height,z+d*v+nose))
   if(j){let b=j*n+i,c=j*n+(i+1)%n;idx.push(b-n,b,c,c,c-n,b-n)}
  }
 }
 const o=mesh(g,m,pts,idx)
 if(uvfn){
  const a=o.geometry.toNonIndexed()
  for(let k=0;k<idx.length;k++){
   let j=Math.floor(idx[k]/n),i=idx[k]%n,b=Math.floor(k/6)%n,back=b>=n/4&&b<3*n/4
   const [y,x,z,w,d]=rows[j],u=q(Math.sin(i*2*pi/n))
   let [tx,ty]=uvfn(x,y,w,u,back)
   const side=Math.abs(Math.sin((b+.5)*2*pi/n))>.81,depth=z+d*q(Math.cos(i*2*pi/n))
   if(m==='portrait'){
    const angle=i*2*pi/n,arc=Math.asin(Math.sin(angle))
    const extent=Math.cos(angle)<0?(b<n/2 ? .49 : -.49):clamp(arc*(.30-.097*clamp((y-72)/33,0,1)),-.49,.49)
    const strapOffset=y<=32 ? -.054 : y===51 ? -.01 : 0
    uv.push(.5+extent+strapOffset*Math.max(0,1-Math.abs(arc)),1-[.01,.012,.077,.201,.313,.485,.555,.65,.74,.88,.98,.99][j])
    continue
   }
   if(g===body&&back){tx=1250+(b<n/2?-1:1)*(49+Math.abs(u)*17);ty=clamp(y,175,344)}
   if(g===body&&y>273&&!back){tx=280+u*w*.44}
   if(g===hips&&x===0){tx=back?1250-u*w*.7:280+u*w*.63;if(Math.floor(k/(6*n))>=3){tx=227+u*13;ty=478}}
   if(side&&g===head&&m==='silk'){tx=clamp(778-depth*.55,756,799);ty=clamp(10+y*.51,14,56)}
   if(side&&g===tail){tx=758-depth*.87;ty=Math.min(y,275)}
   if(side&&g.name.startsWith('UpperArm')){tx=776-depth*.47;ty=clamp(y,166,319)}
   if(side&&g.name.startsWith('Forearm')){tx=777-depth*.52;ty=clamp(y,348,432)}
   if(g.name.startsWith('Thigh')){
    if(rows[0][0]<600){tx=227+u*13;ty=clamp(y,456,607)}
    else {tx=210+u*32;ty=clamp(y,640,661)}
   }
   if(g.name.startsWith('Hand')){tx=280+x+w*u*.49;ty=clamp(y,459,494)}
   if(side&&g.name.startsWith('Shin')){tx=766-depth*.34;ty=clamp(y,692,879)}
   if(!side&&g.name.startsWith('Shin')){tx=280+x+w*u*.67}
   uv.push(tx/1536,1-ty/1024)
  }
  a.setAttribute('uv',new T.Float32BufferAttribute(uv,2));o.geometry.dispose();o.geometry=a
 }
 for(let j of [0,rows.length-1]){
  let cap=[];for(let i=1;i<n-1;i++)cap.push(0,i,i+1)
  mesh(g,uvfn?(g===head?'snow':g===body?'linen':g===hips?'navy':rows[j][0]>840?'flesh':'linen'):m,pts.slice(j*n,j*n+n),cap)
 }
}
const front=(x,y,w,u)=>[280+x+w*u*.89,y]
const both=(x,y,w,u,b)=>[b?1250-x-w*u*.88:280+x+w*u*.88,y]
shell(body,'silk',[[105,0,0,36,32],[130,0,0,61,44],[150,0,0,95,55],[175,0,0,113,66],[208,0,4,111,78],[235,0,6,103,76],[275,0,4,92,69],[315,0,1,91,71],[331,0,0,99,73],[350,0,0,81,65],[369,0,0,69,57]],(x,y,w,u,b)=>b?[1250-Math.sign(u||1)*(y<288?42+Math.abs(u)*Math.max(0,w-52):w*u*Math.sign(u)*.85),Math.max(163,y)]:[280+u*w*.91,Math.max(119,y)],40,.86)
shell(hips,'silk',[[336,0,0,78,61],[350,0,0,84,69],[380,0,0,88,71],[408,0,0,92,72],[438,0,0,96,73],[462,0,0,92,69],[484,0,0,63,51],[492,0,0,28,24]],both)
shell(hips,'leather',[[375,0,0,89,73],[410,0,0,94,75]])
for(let y of [378,407])shell(hips,'boot',[[y,0,0,95,76],[y+2,0,0,95,76]])
oval(hips,'brass',0,393,76,25,25,7);oval(hips,'boot',0,393,81,20,20,4)
for(let i=0;i<8;i++){
 const a=i*pi/4
 tube(hips,'gold',[[0,393,86],[Math.sin(a)*17,393+17*Math.cos(a),86]],1.6)
}
for(let s of [-1,1])for(let i=1;i<4;i++)oval(hips,'brass',s*(22+12*i),393,76-i*5,2,2,2)
shell(hips,'silk',[[399,61,66,19,11],[440,63,72,20,11],[481,73,80,17,8],[513,74,90,21,8],[551,81,93,14,5],[578,90,94,9,2]],(x,y,w,u)=>[280+x+w*u*.62,y],16,.73)
shell(body,'flesh',[[82,0,0,25,26],[124,0,0,30,28],[141,0,0,40,34]])
const faceRows=[[13,0,-5,16,21],[32,0,-1,43,45],[51,0,0,50,51],[63,0,0,49,53,2],[72,0,0,48,52,7],[83,0,0,46,54,14],[87,0,0,45,53,11],[94,0,1,43,53,3],[105,0,3,37,50],[116,0,10,28,39],[126,0,22,13,21],[129,0,28,4,6]]
shell(head,'portrait',faceRows,(x,y,w,u,b)=>b?[1250-u*w*.78,Math.min(100,y)]:[280+u*w*.98,y],64)
for(let s of [-1,1]){
 const ear=typeof sculptEar==='function'?sculptEar:require('./aka.js').sculptEar
 ear(mesh,P,head,s,49,81,-11,14,8,'flesh')
}
tube(head,'black',[[-28,73,45],[-37,72,37],[-45,67,25],[-50,62,0],[-49,60,-22]],2)
shell(head,'silk',[[6,0,-12,5,7],[11,0,-12,29,35],[22,0,-13,45,51],[21,0,-11,43,46],[43,0,-10,55,61],[65,0,-28,53,40],[86,0,-33,48,31],[105,0,-38,35,18]],(x,y,w,u,b)=>b?[1250-w*u*.83,Math.max(13,y)]:[1250+w*u*.70,clamp(y,16,49)],48)
for(let s of [-1,1])for(let i=0;i<6;i++){
 let x=s*(13+6*i)
 tube(head,i%2?'snow':'shade',[[x*.26,26+i,43],[x,12+i*3,24],[x*1.25,24+i*4,-24],[x*.56,61,-59],[0,85,-69]],i%2?4:1.4)
}
shell(tail,'silk',[[75,0,-62,12,10],[95,0,-75,20,18],[113,3,-94,28,24],[146,5,-108,42,35],[175,7,-115,42,36],[206,2,-116,40,35],[236,-4,-110,35,30],[264,-5,-102,25,21],[289,4,-93,14,11],[310,0,-87,1,1]],(x,y,w,u)=>[1252-x-w*u*.8,y],28)
oval(tail,'wine',0,91,-72,22,11,19)
// Swept locks and loose ends
for(let s of [-1,1]){
 for(let j=0;j<6;j++){
  const a=12+j*6
  tube(head,j%2?'snow':'shade',[[s*a,21+j*3,38-j*3],[s*(a+12),14+5*j,0],[s*(a+13),32+6*j,-42],[s*(a*.73),57+5*j,-62],[0,87,-75]],j%2?3.6:1)
 }
 tube(head,'snow',[[s*34,29,37],[s*51,42,28],[s*55,61,21],[s*61,78,25]],2.5)
 tube(head,'snow',[[s*32,14,23],[s*53,23,11],[s*67,46,5]],1.4)
 for(let j=0;j<4;j++){
  const a=16+7*j
  tube(tail,j%2?'snow':'shade',[[s*9,95,-84],[s*a,136,-112-j*6],[s*(a+6),164,-135+j*6],[s*(a-1),206,-135],[s*(a-7),242,-120],[s*(a-12),277-j*4,-105]],j%2?3.8:1.3)
 }
 tube(tail,'snow',[[0,97,-85],[s*43,148,-115],[s*54,188,-130],[s*48,201,-134]],2.1)
 const collar=[[32,114,33],[53,135,47],[73,177,56],[44,159,73],[25,182,81]].map(([x,y,z])=>P(x*s,y,z))
 mesh(body,'silk',collar,s>0?[0,3,1,1,3,2,0,4,3]:[0,1,3,1,2,3,0,3,4],collar.flatMap(v=>[(280+v.x)/1536,1-(1000-v.y)/1024]))
 tube(body,'shade',[[s*32,115,34],[s*52,135,49],[s*73,177,57],[s*44,159,74]],1.1)
}
// Follow the cheek ellipses down to the chin. Each lock grows out of the
// skin and sweeps inward, with shorter highlights over a darker undercoat.
function beard(){
 const pts=[],idx=[]
 const point=(angle,y,lift)=>{
  const j=faceRows.findIndex(row=>row[0]>=Math.min(126,y))
  const a=faceRows[j-1],b=faceRows[j],t=clamp((y-a[0])/(b[0]-a[0]),0,1)
  const at=k=>a[k]+(b[k]-a[k])*t
  const chin=clamp((y-116)/10,0,1)
  const depth=angle<0&&y<76?Math.min(lift,1.3):lift
  return P((at(3)+depth)*Math.sin(angle),y,at(2)+(at(4)+depth+chin*3)*Math.cos(angle))
 }
 function lock(angle,start,end,width,lift,offset){
  const base=pts.length,sign=Math.sign(angle)
  for(const [t,w,d] of [[0,.01,-.12],[.26,.61,.42],[.58,1,1],[.81,.63,1.03],[1,.01,1.14]]){
   const y=start+t*(end-start),a=angle-sign*t*offset
   for(let k=0;k<6;k++){
    const r=k*pi/3
    pts.push(point(a+Math.cos(r)*width*w,y,d*lift+Math.sin(r)*w*.82))
   }
  }
  for(let j=0;j<4;j++)for(let k=0;k<6;k++){
   const a=base+6*j+k,b=base+6*j+(k+1)%6
   idx.push(a,a+6,b,b,a+6,b+6)
  }
 }
 for(const side of [-1,1]){
  for(let k=0;k<7;k++){
   const a=1.17+k*.06
   lock(side*a,54+k*1.6,98+k*1.4,.081,1.7+.55*Math.sin(k*4),.12)
  }
 }
 for(let i=-21;i<=21;i++){
  const a=i*.069,x=Math.abs(a),u=clamp((x-.62)/.64,0,1)
  const start=113-6*x-33*u+2.6*Math.sin(i*4)
  const end=130-12*x*x+Math.cos(i*3)*1.4
  lock(a,start,end,.104,2.85+.3*Math.cos(i*2),x*.099)
 }
 mesh(head,'shade',pts,idx)
 pts.length=idx.length=0
 for(const side of [-1,1])for(let k=0;k<5;k++){
  lock(side*(1.22+k*.065),56+k*1.6,90+2*k,.048,2.6+.55*Math.cos(k*5),.115)
 }
 for(let i=-27;i<=27;i++){
  const a=i*.052,x=Math.abs(a),u=clamp((x-.62)/.64,0,1)
  lock(a,112-6*x-30*u+2.3*Math.sin(i*4),131-12*x*x+1.45*Math.sin(i*5),.047,3.8+.65*Math.sin(i*4),x*.065+.032*Math.cos(i*3))
 }
 for(let i=-3;i<=3;i++)lock(i*.043,107+Math.abs(i),121+Math.cos(i*2),.046,2.9,.02)
 mesh(head,'snow',pts,idx)
}
beard()
oval(head,'black',-20,70,48,13,10,6)
tube(head,'boot',[[8,52,50],[15,43,48],[25,32,42]],1.5)
for(let s of [-1,1]){
 tube(tail,'shade',[[s*11,99,-80],[s*28,143,-77],[s*21,200,-87],[s*17,255,-94],[s*2,300,-90]],2)
}
// Narrow the head and all attached details equally in X/Z. Keep Y and the rig unchanged.
const headScale=.83
for(const part of head.children)part.geometry.scale(headScale,1,headScale)
// Bring the hair tie forward with the skull without moving the ponytail pivot.
for(const part of tail.children)part.geometry.translate(0,0,tail.bind.z*(headScale-1))
const limbs=[]
for(const s of [-1,1]){
 const side=s<0?'R':'L'
 const arm=group('UpperArm.'+side,s*110,178),fore=group('Forearm.'+side,s*158,327),hand=group('Hand.'+side,s*185,446)
 const thigh=group('Thigh.'+side,s*57,459),leg=group('Shin.'+side,s*76,683),foot=group('Foot.'+side,s*103,915)
 limbs.push({s,arm,fore,hand,thigh,leg,foot})
 const shape=(g,m,r,f=front,p=1)=>shell(g,m,r.map(([y,x,...a])=>[y,s*x,...a]),f,24,p)
 shape(arm,'silk',[[153,101,0,8,14],[163,108,0,32,41],[182,117,0,41,52],[212,122,1,40,51],[245,133,1,36,45],[270,142,0,34,44],[286,149,0,42,46],[301,153,0,35,41],[317,156,0,40,42],[334,160,0,36,37],[341,161,0,26,32]],(x,y,w,u)=>[280+x+w*u*.57,clamp(y,177,316)])
 shape(fore,'silk',[[316,154,0,25,28],[348,160,0,29,30],[371,167,0,30,30],[393,174,0,24,25],[426,182,1,17,19],[449,185,3,16,16],[457,186,4,14,16]],(x,y,w,u)=>[280+x+w*u*.67,clamp(y,349,429)])
 if(s>0)for(let j=-1;j<=1;j++)shell(fore,j?'leather':'brass',[[441+4*j,184,2,20,20],[445+4*j,185,3,20,20]])
 // The palm faces inward. The index finger sits on the forward edge of each hand.
 shape(hand,'flesh',[[441,185,3,14,15],[459,188,4,14,18],[477,191,5,13,24],[491,193,5,11,23],[497,193,5,8,20]],null,.86)
 const digits=[]
 for(let j=0;j<4;j++){
  const z=22-11*j,y=490+[0,-2,0,5][j],x=s*193
  const length=[19,21,19,15][j],tip=[21,23,21,17][j]
  const base=group('Finger'+j+'.'+side,x,y,z),end=group('Tip'+j+'.'+side,x,y+length,z)
  digits.push({base,end,j})
  tube(base,'flesh',[[x,y-3,z],[x,y+length/2,z],[x,y+length,z]],5.8)
  oval(base,'flesh',x,y,z,6,6,6)
  oval(end,'flesh',x,y+length,z,5.6,5.6,5.6)
  tube(end,'flesh',[[x,y+length,z],[x-s*1.5,y+length+tip*.57,z],[x-s*5,y+length+tip,z]],5.1)
  oval(end,'flesh',x-s*5,y+length+tip,z,5.1,5.2,5)
 }
 const thumb=group('Thumb.'+side,s*183,465,17)
 tube(thumb,'flesh',[[s*184,463,16],[s*175,474,25],[s*169,491,31],[s*169,500,31]],7.3)
 oval(thumb,'flesh',s*169,500,31,7,7,7)
 Object.assign(limbs.at(-1),{digits,thumb})
 shape(thigh,'silk',[[420,52,0,42,60],[454,55,0,54,71],[490,56,0,57,72],[555,63,2,58,61],[600,68,2,56,62],[628,72,3,50,55],[646,73,4,48,51],[670,75,5,44,48]],(x,y,w,u,b)=>[b?1250-x-w*u*.75:280+x+w*u*.78,Math.max(y,453)],.86)
 shape(thigh,'silk',[[630,72,2,51,59],[638,73,2,57,62],[661,75,3,55,59],[674,76,4,50,55]],(x,y,w,u)=>[280+x+w*u*.77,clamp(y,639,664)])
 shape(leg,'silk',[[653,75,6,34,42],[688,77,6,33,39],[717,80,2,29,35],[755,85,-8,34,42],[789,89,-10,32,39],[820,93,-9,26,31],[883,101,-7,17,21],[912,103,-6,19,22],[937,104,-5,23,25]],(x,y,w,u,b)=>[b?1250-x-w*u*.83:280+x+w*u*.83,clamp(y,682,905)])
 shape(foot,'flesh',[[903,103,-6,17,20],[935,105,1,25,32],[954,108,21,32,57],[975,110,31,36,73],[985,110,31,36,73]],null)
 shape(foot,'boot',[[981,110,32,39,79],[990,110,32,40,80],[998,110,32,38,77],[1001,110,32,35,75]],null,.75)
 for(let j=0;j<5;j++)oval(foot,'flesh',s*(83+13*j),975,97-j*3,8,8,12)
 for(const [z,y,w] of [[72,948,38],[21,921,32],[-8,907,23]]){
  tube(foot,'leather',[[-w,-0],[-w*.76,-.7],[0,-1],[w*.76,-.7],[w,0]].map(([x,t])=>[s*108+x,980+t*(980-y),z]),7)
 }
 tube(foot,'leather',[[s*134,972,66],[s*131,941,20],[s*124,919,-9],[s*107,930,-29],[s*83,932,-6]],6)
 oval(foot,'brass',s*131,937,16,6,9,9)
}
const blade=group('Cutlass'),gun=group('Flintlock')
const mount=P(-116,373,-107),seat=new T.Quaternion().setFromEuler(new T.Euler(0,0,1.32))
function lathe(g,m,rows,p=1){shell(g,m,rows.map(([y,x,w,d=w,z=0])=>[1000+y,x,z,w,d]),null,20,p)}
function line(g,m,pts,r){tube(g,m,pts.map(([x,y,z=0])=>[x,1000+y,z]),r)}
function ball(g,m,x,y,z,w,h=w,d=w){oval(g,m,x,1000+y,z,w,h,d)}
// Spine and cutting edge diverge towards the belly, then sweep to a clipped point.
const profile=[[32,-13,13],[68,-14,15],[107,-18,16],[145,-26,15],[180,-38,11],[211,-54,4],[238,-72,-6],[257,-88,-18],[270,-88,-30],[282,-91,-45],[296,-101,-65],[310,-114,-89],[323,-128,-127]]
mat('honed',0xeef7ff,.19,.51);mat('fuller',0x72899a,.29,.63)
for(const side of [-1,1]){
 const sections=[[0,0],[.09,5],[.16,5.6],[.22,3.7],[.3,4.6],[.64,5],[.72,4.7],[1,0]]
 for(let j=0;j<sections.length-1;j++){
  const pts=[],idx=[]
  for(const [y,l,r] of profile){
   const i=pts.length
   for(const [u,z] of sections.slice(j,j+2))pts.push(V(l+u*(r-l),-y,side*z*Math.min(1,(r-l)/26)))
   if(i)idx.push(i-2,i,i+1,i-2,i+1,i-1)
  }
  mesh(blade,['iron','honed','fuller','fuller','silver','silver','honed'][j],pts,side<0?idx.reverse():idx)
 }
}
lathe(blade,'boot',[[-61,0,10],[-8,0,11],[24,0,10]])
for(let i=0;i<11;i++)lathe(blade,'brass',[[-60+i*7.5,0,10.5],[-58+i*7.5,0,12],[-54+i*7.5,0,11.7]])
ball(blade,'gold',0,-65,0,12,10,12)
lathe(blade,'brass',[[16,0,16],[21,0,33,21],[26,0,30,21],[33,0,21,15],[35,0,14,9]])
line(blade,'brass',[[0,-60],[27,-58],[43,-38],[46,-7],[39,10],[24,23]],5)
line(blade,'gold',[[0,-60,4],[27,-58,4],[43,-38,4],[46,-7,4],[39,10,4],[24,23,4]],1.5)
for(let i=-2;i<=2;i++)ball(blade,'gold',i*10,24,20-Math.abs(i)*2,2.2)
lathe(gun,'wood',[[-35,-34,10,10],[-22,-30,13,12],[-5,-13,13,12],[10,-6,17,13],[31,-6,13,12],[66,-5,9,9],[95,-3,7,8]])
lathe(gun,'iron',[[-4,7,9],[22,7,9],[28,7,8],[93,7,7],[108,7,8]])
for(let y of [1,25,74,102])lathe(gun,'brass',[[y,7,10],[y+4,7,10]])
ball(gun,'boot',7,108,0,6,1,6)
ball(gun,'brass',-35,-34,0,13,8,13)
line(gun,'brass',[[-16,-5],[-29,3],[-28,21],[-16,29]],3)
line(gun,'iron',[[-14,9],[-23,8],[-24,12]],2)
for(let s of [-1,1]){
 ball(gun,'brass',-1,13,s*12,9,19,3)
 ball(gun,'boot',-1,7,s*15,4)
 line(gun,'iron',[[0,7,16*s],[17,-4,13*s],[25,1,10*s],[23,9,10*s]],3)
 line(gun,'gold',[[9,24,9*s],[21,23,9*s],[25,17,7*s]],3)
 line(gun,'brass',[[-33,-29,11*s],[-22,-15,12*s],[-6,-8,11*s]],2)
}
const sheath=group('Scabbard'),caseG=group('Holster')
const caseRows=profile.map(([y,l,r])=>[y+2,(l+r)/2,(r-l)/2+4.5,10])
lathe(sheath,'sea',caseRows,.62)
for(const i of [0,2,4]){
 const [y,x,w]=caseRows[i]
 lathe(sheath,'brass',[[y,x,w+1,12],[y+6,x-1,w+1.8,12]],.65)
}
lathe(sheath,'brass',caseRows.slice(9).map(([y,x,w])=>[y,x,w+1.5,12]),.7)
for(const [x,y] of [[-52,391],[40,417]]){
 line(hips,'leather',[[x,-615,-59],[x,-607,-94],[x, y-1000,-119],[x+3,y-986,-115]],9)
 ball(hips,'brass',x,y-1000,-128,4)
}
lathe(caseG,'leather',[[22,0,24,21],[47,0,22,19],[110,0,16,14],[118,0,12,10]],.7)
for(let y of [24,111])lathe(caseG,'brass',[[y,0,y<30?25:17,y<30?22:15],[y+3,0,y<30?25:17,y<30?22:15]],.7)
line(sheath,'brass',caseRows.slice(0,10).map(([y,x,w])=>[x+w*.65,y,-10]),1.6)
line(hips,'leather',[[73,-608,51],[98,-600,58],[108,-567,47]],8)
ball(hips,'brass',96,-602,67,4)
const lengths={ready:4,idle:4,run:.54,parry:.54,riposte:1.93,action:2.94,fire:1.85,skill:2.65}
const {sin,cos}=Math,rot=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))
function joint(g,parent,q){
 g.position.copy(g.bind)
 if(parent){
  g.position.sub(parent.bind).applyQuaternion(parent.quaternion).add(parent.position)
  g.quaternion.copy(parent.quaternion).multiply(q)
 }else g.quaternion.copy(q)
}
const ease=t=>(t=clamp(t,0,1),t*t*(3-2*t))
function pose(time,mode='still'){
 if(mode==='riposte'){
  if(time<=.25)return pose(time,'parry')
  if(time>=.43)return pose(time+1.01,'action')
  pose(.25,'parry')
  const start=parts.map(g=>[g.position.clone(),g.quaternion.clone()])
  pose(time+1.01,'action')
  const weight=1-ease((time-.25)/.18)
  parts.forEach((g,i)=>{
   g.position.lerp(start[i][0],weight)
   g.quaternion.slerp(start[i][1],weight)
  })
  root.updateMatrixWorld(true)
  return
 }
 const t=Math.max(0,time),run=mode==='run',cut=mode==='action',fire=mode==='fire',braced=mode==='ready',idle=mode==='idle'||braced
 const a=t*2*pi/(run?lengths.run:1),breathe=idle?sin(a/4):0,stride=run?sin(a):0
 const beat=(a,b)=>ease((t-a)/(b-a)),pulse=(a,b,c,d)=>beat(a,b)*(1-beat(c,d))
 const skill=mode==='skill',parry=mode==='parry',combat=braced||cut||fire||skill||parry
 const guard=parry?pulse(0,.076,.29,.52):0,bat=parry?beat(.095,.235):0
 const ready=cut?pulse(0,.31,1.26,1.61):0
 const first=beat(.32,.55),lift=beat(.59,.88),second=beat(.92,1.18)
 const slash=cut?pulse(.32,.54,.59,.89)+pulse(.92,1.17,1.25,1.58):0
 const aim=cut?pulse(1.26,1.68,2.39,2.88):skill?pulse(.05,.58,1.98,2.56):fire?pulse(.06,.56,1.19,1.81):0
 const charge=skill?pulse(.1,.88,1.29,1.56):0
 const kick=x=>pulse(x,x+.062,x+.078,x+.29)
 const recoil=cut?kick(1.76)+kick(2.14):skill?1.52*kick(1.56):fire?kick(.69):0
 const twist=braced?-.49:guard*(.38-.96*bat)+ready*(-.46+1.03*first-.11*lift-1.02*second)-.91*aim+.24*charge+.09*recoil
 joint(hips,null,rot(0,-.11*stride+.39*twist))
 hips.position.y+=run?19*stride*stride-8-7*sin(2*a):braced?-36:-26*guard-15*ready-14*aim-24*charge
 joint(body,hips,rot((braced?.12:0)+(run?.21:0)+.15*slash+.05*aim+.12*charge-.09*recoil+.012*breathe,.29*stride+.61*twist,-.07*ready))
 body.position.y+=2*breathe
 joint(head,body,rot(run?-.12:braced?-.095-.02*breathe:-.08*slash-.02*breathe,-.8*twist-.16*stride+.055*breathe))
 joint(tail,head,rot(run?.52+.11*sin(2*a):.065*breathe+.18*slash,.09*stride,.09*stride+.17*twist))
 for(const {s,arm,fore,hand,thigh,leg,foot,digits,thumb} of limbs){
  const w=s*stride,fold=run?Math.max(0,s*cos(a)):0
  const r=s<0?ready:0,f=s>0?aim:0,k=s>0?recoil:0
  joint(thigh,hips,rot(-.61*w-.58*fold+s*(.19*ready-.24*aim)-.2*charge,0,s*(.05*ready+.04*aim)))
  if(braced)joint(thigh,hips,rot(-.26-.48*s,0,s*.16))
  joint(leg,thigh,rot(braced?.52:1.33*fold+.27*Math.abs(w)+.16*guard+.18*ready+.13*aim+.4*charge))
  joint(foot,leg,rot(-.13*fold+.16*w-.09*ready))
  if(combat){
   foot.quaternion.copy(rot(0,-s*.1,0))
   foot.position.y=foot.bind.y
  }
  const grip=combat
  joint(arm,body,rot((run?.64*w+.24:0)+(s>0?.34*ready:.28*aim),0,s*(.04*breathe+.25*ready+.23*aim)))
  // World-space arm targets keep the barrel level while the left shoulder leads.
  const direct=(g,q,weight)=>g.quaternion.slerp(q,weight)
  const sweep=-.88+1.95*first-.19*lift-1.91*second
  const down=first-lift+second,across=first-second
  if(guard&&s<0)direct(arm,rot(-.84,.82-1.65*bat,.14),guard)
  if(r)direct(arm,rot(-1.43+1.19*down,sweep,-.12+.32*across),r)
  if(f)direct(arm,rot(-1.39+.86*charge+.12*k,-.15,-.26),f)
  // Keep the cutlass forward for a parry and the pistol just below the sight line.
  const sway=braced?sin(a/2-.55):0
  if(braced)arm.quaternion.copy(s<0?rot(-.63+.035*breathe,.14,-.28):rot(-.52+.04*breathe,-.15,.29))
  joint(fore,arm,rot(run?-1.17+.20*w:0))
  if(guard&&s<0)direct(fore,rot(-1.76,.7-1.36*bat,.14),guard)
  if(r)direct(fore,rot(-1.77+1.56*down,sweep,-.16+.34*across),r)
  if(f)direct(fore,rot(-1.51-.22*charge-.32*k,.025,-.20),f)
  if(braced)fore.quaternion.copy(s<0?rot(-1.68+.045*sway,.22,-.1):rot(-1.34+.055*sway,-.19,.09))
  joint(hand,fore,rot(0,s*(grip?.04:.26),-s*.06))
  if(guard&&s<0)direct(hand,rot(-1.26,.4-1.5*bat,.45-.86*bat),guard)
  if(r)direct(hand,rot(-1.41+1.53*down+.29*(lift-second),sweep,-.12+.32*across),r)
  if(f)direct(hand,rot(-1.51-.46*k,0,0),f)
  if(braced)hand.quaternion.copy(s<0?rot(-1.16+.04*sway,.14,.31+.03*breathe):rot(-1.18+.05*sway,.06,-.13))
  // Roll the grip around the hilt to put the cutting edge along the sweep.
  if(r){
   const roll=(-.91+.26*first)*(1-lift)+(1.21-.52*second)*lift
   const axis=V(0,1,0).applyQuaternion(rot(-1.32+.18*slash,-.12*(1-ready)))
   hand.quaternion.multiply(new T.Quaternion().setFromAxisAngle(axis,roll*r))
  }
  for(const {base,end,j} of digits){
   const trigger=grip&&s>0&&j===0
   joint(base,hand,rot(0,0,-s*(trigger?.52:grip?.66:run?.48:.19)))
   joint(end,base,rot(0,0,-s*(trigger?.71:grip?1.24:run?.85:.38)))
  }
  joint(thumb,hand,rot(grip?.30:0,s*(grip?-.38:0),-s*(grip?.19:.04)))
 }
 for(let g of [sheath,caseG,blade,gun]){
  const isSword=g===sheath||g===blade
  g.position.copy(isSword?mount:P(109,439,54)).sub(hips.bind).applyQuaternion(hips.quaternion).add(hips.position)
  g.quaternion.copy(hips.quaternion).multiply(isSword?seat:rot(.06,pi,-.14))
 }
 if(combat){
  const right=limbs[0].hand,left=limbs[1].hand
  blade.quaternion.copy(right.quaternion).multiply(rot(-1.32+.18*slash,-.12*(1-ready),0)).multiply(rot(0,pi/2,0))
  blade.position.copy(V(10,-39,3).applyQuaternion(right.quaternion)).add(right.position)
  blade.position.add(V(0,-17,0).applyQuaternion(blade.quaternion))
  gun.quaternion.copy(left.quaternion).multiply(rot(-.06,-pi/2,0))
  gun.position.copy(V(-10,-40,10).applyQuaternion(left.quaternion)).add(left.position)
  gun.position.sub(V(-23,17,0).applyQuaternion(gun.quaternion))
 }
 if(mode==='weapon'||mode==='pistol'){
  const item=mode==='weapon'?blade:gun
  item.rotation.set(0,0,0)
  item.position.set(item===blade?40:0,500+(item===blade?124:38),0)
 }
 root.updateMatrixWorld(true)
}
pose(-1)
return {root,parts,blade,gun,pose,lengths,duration:lengths.action}
}
// Keep authored hit frames and weapon effects in animation time.
Mariner.speed=1.5
Mariner.elapsed=(mode,t)=>{
 const start=mode==='riposte'?.25:0
 return ['action','riposte','skill','fire'].includes(mode)&&t>start?start+(t-start)/Mariner.speed:t
}
Mariner.poseTime=(mode,t)=>{
 const start=mode==='riposte'?.25:0
 return ['action','riposte','skill','fire'].includes(mode)&&t>start?start+(t-start)*Mariner.speed:t
}
if(typeof module!=='undefined')module.exports=Mariner
