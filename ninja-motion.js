// Kasumi works in model units (+Z forward). Sample Rin's exact locomotion curves.
function KasumiMotion(T,m,scene){
 const rin=ChidoriMotion(T),v=(...args)=>new T.Vector3(...args),q=()=>new T.Quaternion()
 const {sin,cos,PI,max,min}=Math,cl=x=>min(1,max(0,x)),smooth=t=>cl(t)**2*(3-2*cl(t))
 const rot=(x,y,z)=>q().setFromEuler(new T.Euler(x,y,z,'YXZ'))
 const fromTo=(a,b)=>q().setFromUnitVectors(a.clone().normalize(),b.clone().normalize())
 const mat=(a,b,r)=>new T.Matrix4().makeRotationFromQuaternion(r).setPosition(b.clone().sub(a.clone().applyQuaternion(r)))
 const relative=(a,b)=>a.clone().sub(b),sides=[-1,1],hip=v(0,566,0),neck=v(0,846,0)
 const ankles=[v(),v()]
 const wrists=sides.map(s=>v(185*s,559,0)),shoulders=sides.map(s=>v(83*s,805,0))
 const bases=m.tools.map(g=>g.matrix.clone())
 m.root.updateMatrixWorld(true)
 m.tools.forEach((g,i)=>bases[i].copy(g.matrix))
 const gloveRest=sides.map(s=>m.body.getObjectByName('Glove'+s).matrixWorld.clone().invert())
 const data=[]
 // Cache the bind positions, smooth joint weights and their original local frames.
 m.body.traverse(o=>{
 if(!o.isMesh)return
 let g=o,arm=-1,leg=-1,hand=false,rack=false
 while(g&&g!==m.body){
 if(g===m.head)return
 if(m.arms.includes(g))arm=m.arms.indexOf(g)
 if(m.legs.includes(g))leg=m.legs.indexOf(g)
 hand ||= g.name.startsWith('Glove');rack ||= g.name==='Kunai rack'
 g=g.parent
 }
 const geo=o.geometry,p=geo.attributes.position,n=geo.attributes.normal,inv=o.matrixWorld.clone().invert()
 const bind=p.clone().applyMatrix4(o.matrixWorld),norm=n.clone().transformDirection(o.matrixWorld)
 // Run-only bind shape in the palm frame. Leave the relaxed pose untouched.
 const digit=o.userData.digit
 let straight=null,straightN=null
 if(digit){
 const {i,base,len,f}=digit
 straight=bind.clone().applyMatrix4(gloveRest[arm])
 const world=gloveRest[arm].clone().invert()
 for(let j=0;j<p.count;j++){
 const u=cl((base-straight.getY(j))/len)
 const bend=u<.58?u*3.45:2+5*smooth((u-.58)/.39)
 const spread=(i===3?7*sides[arm]:0)-f
 straight.setXYZ(j,straight.getX(j)+spread*u,straight.getY(j),straight.getZ(j)+bend)
 }
 straight.applyMatrix4(world)
 const adjusted=geo.clone();adjusted.setAttribute('position',straight);adjusted.computeVertexNormals()
 straightN=adjusted.attributes.normal;adjusted.dispose()
 }
 const parts=[]
 for(let j=0;j<p.count;j++){
 let y=bind.getY(j),x=bind.getX(j),a,b,w
 if(hand){a=b=12+arm;w=0}
 else if(arm>=0){a=2+2*arm;b=a+1;w=smooth((714-y)/70)}
 else if(leg>=0){
 a=6+3*leg;b=a+1;w=rack?0:smooth((380-y)/76)
 if(y<158){a++;b++;w=smooth((135-y)/68)}
 }else{
 a=0;b=1;w=smooth((y-575)/145)
 if(y<587){b=x<0?6:9;w=smooth((590-y)/62)*.83*smooth((Math.abs(x)+15)/60)}
 }
 parts.push([a,b,w])
 }
 o.frustumCulled=false
 data.push({p,n,inv,bind,norm,straight,straightN,parts,orig:p.array.slice(),on:n.array.slice()})
 })
 const headBase=m.head.position.clone(),a=v(),b=v(),c=v(),d=v()
 function skin(bones,run){
 for(const item of data){
 const {p,n,inv,parts}=item
 const bind=run&&item.straight||item.bind,norm=run&&item.straightN||item.norm
 for(let j=0;j<p.count;j++){
 const [i,k,w]=parts[j],A=bones[i],B=bones[k]
 a.fromBufferAttribute(bind,j);b.copy(a)
 a.applyMatrix4(A).lerp(b.applyMatrix4(B),w).applyMatrix4(inv)
 p.setXYZ(j,a.x,a.y,a.z)
 c.fromBufferAttribute(norm,j);d.copy(c)
 c.transformDirection(A).lerp(d.transformDirection(B),w).transformDirection(inv)
 n.setXYZ(j,c.x,c.y,c.z)
 }
 p.needsUpdate=n.needsUpdate=true
 }}
 const target=new T.Group(),burst=new T.Group()
 scene.add(target,burst)
 for(const r of [82,52,18]){
 const ring=new T.Mesh(new T.TorusGeometry(r,r===18?12:5,6,36),new T.MeshBasicMaterial({color:0xb73259}))
 target.add(ring)
 }
 // A practice target with a nose and floor arrow to indicate its facing.
 const stand=new T.Group();scene.add(stand);stand.visible=false
 function block(w,h,d,x,y,z,col){
 const o=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:col}))
 o.position.set(x,y,z);stand.add(o)
 }
 block(40,570,40,0,285,0,0x65435a)
 block(300,20,210,0,10,0,0x53344a)
 block(200,220,85,0,645,0,0x7d4c5c)
 block(110,110,110,0,821,0,0x53344a)
 block(92,23,12,0,834,-60,0xffb773)
 block(40,16,195,0,12,-180,0x971943)
 for(let s of [-1,1]){
 block(32,16,150,s*47,12,-244,0x971943)
 stand.children.at(-1).rotation.y=s*.78
 }
 const incoming=new T.Mesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xeb513a}))
 incoming.scale.set(33,35,140);incoming.visible=false;scene.add(incoming)
 const fragments=[]
 for(let i=0;i<26;i++){
 let p=new T.Mesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:i%2?0xff78a2:0xffe5ec}))
 fragments.push(p);burst.add(p)
 }
 const held=m.arms.map((arm,i)=>{
 const glove=arm.getObjectByName('Glove'+sides[i])
 const fist=new T.Group()
 for(let j=0;j<4;j++){
 const finger=new T.Mesh(new T.SphereGeometry(1,9,6),new T.MeshStandardMaterial({color:j===0?0xffc8aa:0x28213a}))
 finger.scale.set(12,6,14);finger.position.y=14-9*j;fist.add(finger)
 }
 m.body.add(fist);fist.visible=false
 return {fist,glove}
 })
 // Closed two-finger seal. Local +Z is the projectile direction.
 const seal=new T.Group()
 function pad(color,x,y,z,w,h,d){
 const piece=new T.Mesh(new T.SphereGeometry(1,12,8),new T.MeshStandardMaterial({color}))
 piece.position.set(x,y,z);piece.scale.set(w,h,d);seal.add(piece)
 }
 pad(0x25213e,0,0,16,13,18,25)
 for(let y of [5,14]){
 pad(0x25213e,0,y,42,5,5,12)
 pad(0xffc4a6,0,y,65,4.6,4.55,18)
 }
 for(let y of [-5,-14])pad(0xffc4a6,6,y,34,9,5,7)
 pad(0x29233b,11,0,26,6,15,6)
 seal.visible=false;m.body.add(seal)
 let active=false
 function reset(){
 if(!active)return
 arrival.visible=smoke.visible=ribbon.visible=false
 for(const arc of arcs)arc.visible=false
 for(const {p,n,orig,on} of data){p.array.set(orig);n.array.set(on);p.needsUpdate=n.needsUpdate=true}
 m.head.position.copy(headBase);m.head.rotation.set(0,0,0)
 stand.visible=incoming.visible=seal.visible=false;m.root.rotation.y=0;m.root.position.set(0,0,0);m.root.visible=true
 m.tools.forEach((g,i)=>{bases[i].decompose(g.position,g.quaternion,g.scale);g.visible=true})
 for(let {fist,glove} of held){fist.visible=false;glove.visible=true}
 target.visible=burst.visible=active=false
 }
 target.visible=burst.visible=false
 const arcs=sides.map(s=>{
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(new Float32Array(3*6*14),3))
 const o=new T.Mesh(geo,new T.MeshBasicMaterial({color:s<0?0xff669c:0xffc3d6,transparent:true,opacity:.68,depthWrite:false,side:T.DoubleSide}))
 o.name='KasumiSlash'+s;o.frustumCulled=false;o.visible=false;scene.add(o);return o
 })
 function trail(i,start,tip,amount,vertical,normal){
 const arc=arcs[i];arc.visible=amount>0
 if(!arc.visible)return
 arc.material.color.setHex(normal?(i?0xff60b7:0xee238b):(sides[i]<0?0xff669c:0xffc3d6))
 const pos=arc.geometry.attributes.position,s=sides[i],end=tip.clone().sub(start)
 const point=(k,inner)=>{
 const u=k/14
 return end.clone().applyAxisAngle(v(vertical*.52,1,0).normalize(),s*u*(normal?1.57:1.28)).multiplyScalar(1-u*.22-inner*(normal?.21:.16)*(1-u)).add(start)
 }
 for(let j=0;j<14;j++){
 const a=point(j,0),b=point(j,1),c=point(j+1,0),d=point(j+1,1)
 ;[a,b,c,b,d,c].forEach((x,k)=>pos.setXYZ(j*6+k,x.x,x.y,x.z))
 }
 pos.needsUpdate=true;arc.material.opacity=(normal?.92:.7)*amount
 }
 // Effects live outside the hidden character. Convert fixed arena points back
 // into the rotating model frame on every sample, including after landing.
 const arrival=new T.Group(),smoke=new T.Group(),ribbon=new T.Group(),up=v(0,1,0)
 smoke.name='warpPetals';ribbon.name='kunaiTrail'
 arrival.visible=smoke.visible=ribbon.visible=false;scene.add(smoke,ribbon,arrival)
 const ink=(color,opacity)=>new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide})
 const shape=new T.Shape()
 shape.moveTo(0,-1)
 shape.bezierCurveTo(-1.2,.1,-.55,1.45,0,.68)
 shape.bezierCurveTo(.55,1.45,1.2,.1,0,-1)
 const leaf=new T.ShapeGeometry(shape,5),cloud=new T.SphereGeometry(1,10,7)
 const colors=[0xff4587,0xff9cc6,0xffe5ef].map(c=>ink(c,1))
 const petals=Array.from({length:42},(_,i)=>new T.Mesh(leaf,colors[i%3]))
 const puffs=Array.from({length:9},(_,i)=>new T.Mesh(cloud,ink(i%2?0xffbad6:0xffe5f2,.22)))
 smoke.add(...puffs,...petals)
 arrival.name='arrivalPetals'
 const pink=colors.map(mat=>mat.clone())
 for(let i=0;i<30;i++)arrival.add(new T.Mesh(leaf,pink[i%3]))
 function bloom(t,b){
  arrival.visible=t>=0&&t<.6
  if(!arrival.visible)return
  if(b){
   arrival.position.copy(local(b.shadow.destination||b,b,0))
   arrival.rotation.y=-scene.rotation.y
  }else arrival.position.copy(m.root.position)
  const u=t/.6,out=1-(1-u)**3,fade=1-smooth((u-.42)/.58)
  for(const mat of pink)mat.opacity=fade
  arrival.children.forEach((p,i)=>{
   const a=i*2.4+u*1.6,r=105+(236+i%6*49)*out
   p.position.set(r*cos(a),86+i%9*88+(160+i%4*60)*out-250*u*u,r*sin(a))
   p.rotation.set(i+6*u,a+9*u,a-5*u)
   p.scale.setScalar((23+i%4*5)*Math.sqrt(fade))
  })
 }
 for(const [width,angle,color] of [[28,0,0xff669c],[26,PI/2,0xff88b0],[10,.7,0xffedf7]]){
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute([-width,0,0,width,0,0,0,0,-1],3))
  const strip=new T.Mesh(geom,ink(color,.8))
  strip.rotation.z=angle;ribbon.add(strip)
 }
 function local(k,b,h){
  return v(k.x-b.x,h,k.z-b.z).applyAxisAngle(up,-scene.rotation.y).multiplyScalar(1/scene.scale.x)
 }
 function vanish(age,b,counter){
  smoke.visible=age>=0&&age<.8
  if(!smoke.visible)return
  if(b){
   smoke.position.copy(local(b.shadow.origin||b,b,0));smoke.rotation.y=-scene.rotation.y
  }else{
   smoke.position.set(counter?-476:0,0,0);smoke.rotation.y=0
  }
  const u=age/.8,out=1-Math.exp(-6*u),fade=1-smooth((u-.53)/.47)
  puffs.forEach((p,i)=>{
   const a=i*2.4,r=130+210*out,l=1-smooth((age-.06)/(.31+.06*(i%3)))
   p.visible=l>0;p.material.opacity=.21*l
   p.position.set(r*cos(a),205+i*77+age*390,r*sin(a))
   p.scale.setScalar((191+139*out)*Math.sqrt(l))
  })
  for(const mat of colors)mat.opacity=fade
  petals.forEach((p,i)=>{
   const a=i*2.4+u*1.48,r=117+(202+i%7*66)*out+125*u
   p.position.set(r*cos(a),120+i%11*70+(244+i%5*70)*out-527*u*u,r*sin(a))
   p.rotation.set(a+6*u,i+u*11,a+u*5)
   p.scale.setScalar((24+i%5*6)*Math.sqrt(fade))
  })
 }
 const hits=[.21,.43,.65,.87,1.13]
 const times=[0,4,0,.5,1.14,1.14,1.14,1.14,1.65,2.18,2.18,2.18]
 function frame(mode,t,battle=null){
 active=true
 const idle=mode===1,counter=mode===11,run=mode===3,dodge=mode>=4&&mode<=7||counter&&t%times[mode]<.78,move=run||dodge,combo=mode===8,skill=mode===9||mode===10
 const time=t%times[mode],dt=move?min(.35,max(0,time-.18)):0
 const p=move?rin.solve(run?11:counter?3:mode-3,run?time:dt,{},1/60):null
 if(dodge){
 const travel=p.Root.p.clone(),weight=smooth((time-.04)/.14)*(1-smooth((time-.53)/.23))
 const idle=rin.solve(10,time,{},1/60)
 for(const [name,bone] of Object.entries(p)){
 if(name==="Root")continue
 bone.p.lerp(idle[name].p.clone().add(travel),1-weight);bone.r.slerp(idle[name].r,1-weight)
 }
 }
 const step=(l,r)=>smooth((time-l)/(r-l)),pulse=(l,h,r)=>step(l,h)*(1-step(h,r))
 const launch=.33,contact=.65
 const end=v(mode===10?360:0,652,1300)
 target.position.copy(end);target.visible=skill
 const shot=v(72,669,347).lerp(v(0,652,1300),cl((time-launch)/(contact-launch)))
 // Test the entire flight segment up to this sample so seeking and low FPS cannot skip contact.
 const flight=new T.Line3(v(72,669,347),shot)
 const contactPoint=flight.closestPointToPoint(end,true,v())
 const hit=battle?battle.shadow.cross:counter?time>=.61:skill&&end.distanceToSquared(contactPoint)<=90*90
 stand.visible=counter
 stand.position.copy(end);stand.position.y=0
 stand.rotation.x=counter?-.19*pulse(1.18,1.28,1.55):0
 target.visible=!battle&&(skill&&!hit||counter)
 if(counter)target.position.z-=52
 incoming.visible=counter&&time<.69
 incoming.position.set(0,620,1120-2200*time)

 const warp=hit&&time>=.78?1:0,close=hit?pulse(.74,1.03,1.20):0,open=hit?pulse(1.03,1.22,1.68):0
 const recovery=skill||counter?1-step(1.8,2.15):1
 m.root.position.set(0,0,warp*(end.z-270)*recovery)
 if(dodge)m.root.position.copy(p.Root.p).multiplyScalar(counter?.34:1-step(.87,1.13))
 m.root.rotation.y=counter&&time>=.78?PI:0
 if(counter&&time>=.78)m.root.position.z=end.z+305
 seal.visible=false
 m.root.visible=!(hit&&time>=.68&&time<.78||counter&&time>2.11)
 if(battle){m.root.position.set(0,0,0);m.root.visible=!hit||battle.shadow.landed}
 const back=battle?battle.shadow.back:counter
 const age=(min(time,.78)-.68)/(back?1:.4)+max(0,time-.78)/1.5
 vanish(hit?age:-1,battle,counter)
 bloom(hit&&(battle?battle.shadow.landed:warp)?max(0,time-.78): -1,battle)
 burst.visible=hit&&time>=.78&&time<1.52
 if(burst.visible)fragments.forEach((f,i)=>{
 if(i%3===0){f.visible=false;return}
 const u=cl((time-(i%3===1?.75:1.15))/.34),angle=2.4*i
 f.position.set((counter&&i%3===0?-470:0)+280*u*cos(angle),600+350*u*sin(angle),i%3===0?0:(counter?1540:1050)+150*u*cos(i))
 if(battle)f.position.z-=warp*1030
 f.scale.set(8,25,6).multiplyScalar(sin(PI*u));f.rotation.z=angle
 })
 const cuts=hits.map((h,i)=>combo?pulse(h-.17,h,h+.19):0)
 const drive=cuts.reduce((a,b)=>a+b,0),twist=cuts.reduce((a,b,i)=>a+b*(i%2?-1:1),0)
 const wind=skill?pulse(0,.19,.335):0,throwing=skill?step(.195,.33)*(1-step(.675,.8)):0
 const low=hit?step(.73,.95)*(1-step(1.36,1.73)):0
 const chop=hit?pulse(1.01,1.21,1.55):0
 // The four-second guard and the five cuts share a planted left lead.
 const phase=idle?time*PI/2:0,breath=sin(phase*2),shift=sin(phase)
 const guard=idle?1:combo?1-step(0,.15)+step(1.24,1.61):0
 const wide=combo||idle?1:low
 // Keep both feet planted throughout the five strikes, carrying weight onto the left.
 const press=combo?step(.015,.18)*(1-step(1.19,1.56)):0
 const lean=move?0:.13+.15*press+.115*drive+.13*throwing+.47*low+.34*chop+guard*(.113-.014*breath)
 const yaw=move?0:twist*.36+.74*wind+.29*throwing-guard*(.32+.023*shift)
 const B=[],pelvis=move?p.Hips.p.clone().sub(p.Root.p).multiplyScalar(1.11):v(guard*(7+5*shift),522-24*wide-6*drive-64*low-14*chop-guard*(22-5*breath),46*press+30*drive-36*low+guard*(27+6*shift))
 const H=move?p.Hips.r:rot(.045,yaw*.21,0),C=move?p.Chest.r:rot(lean,yaw,0)
 if(run){
 pelvis.x*=.22
 for(const r of [H,C,p.Head.r]){
 const e=new T.Euler().setFromQuaternion(r,'YXZ')
 e.y*=.32;e.z*=.2;r.setFromEuler(e)
 }
 }
 B[0]=mat(hip,pelvis,H);B[1]=mat(hip,pelvis,C)
 m.head.position.copy(neck).applyMatrix4(B[1]);m.head.quaternion.copy(move?p.Head.r:rot(.04+.44*low+.25*chop+guard*(.026-.011*breath),yaw*.23,0))
 m.tail.rotation.x=idle?.22+.034*sin(phase*2-.6):.085*sin(time*12)+(move?.89:.22)
 const clothTime=idle?.34*sin(phase)+.12*sin(phase*2):time
 m.flutter(clothTime,run?.93:dodge?.85:cl(.54*drive+.52*throwing+.74*low),yaw)
 m.sway(clothTime,move?1.5:1)
 for(let i=0;i<2;i++){
 const s=sides[i],suffix=i?'.L':'.R'
 const bone=n=>p[n+suffix].p
 const hipJoint=v(46*s,577,0),knee=v(76*s,350,3),ankle=v(106*s,60,0)
 const start=hipJoint.clone().applyMatrix4(B[0])
 const thigh=move?relative(bone('Shin'),bone('Thigh')).normalize().multiplyScalar(230):v((38+62*wide)*s,-206+54*low,77+28*s+48*low)
 const bend=start.clone().add(thigh)
 const foot=move?relative(bone('Foot'),bone('Shin')).normalize().multiplyScalar(288).add(bend):v((128+72*wide+22*low)*s,60,88*s)
 if(combo||idle){
 foot.set(120*s,60,i?220:-126)
 const axis=relative(foot,start),length=axis.length()
 axis.normalize()
 const pole=v(s*.35,0,1);pole.addScaledVector(axis,-axis.dot(pole)).normalize()
 const upper=hipJoint.distanceTo(knee),lower=knee.distanceTo(ankle)
 const along=(upper**2-lower**2+length**2)/(2*length)
 bend.copy(start).addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(max(0,upper**2-along**2)))
 thigh.copy(bend).sub(start)
 }
 if(move&&bone('Foot').y-p.Root.p.y<90)foot.y=60+(bone('Foot').y-p.Root.p.y-51)
 B[6+i*3]=mat(hipJoint,start,fromTo(relative(knee,hipJoint),thigh))
 B[7+i*3]=mat(knee,bend,fromTo(relative(ankle,knee),relative(foot,bend)))
 ankles[i].copy(foot)
 B[8+i*3]=mat(ankle,foot,move?p['Foot'+suffix].r:rot(0,.21*s,0))
 const shoulder=shoulders[i],elbow=v(s*132,702,0),wrist=wrists[i],origin=shoulder.clone().applyMatrix4(B[1])
 let joint,tip,blade=v(s*.56,-.74,-.58),grip=!move
 if(move){
 joint=relative(bone('Forearm'),bone('UpperArm')).setLength(115).add(origin)
 if(run)joint.x=origin.x+s*47
 tip=relative(bone('Hand'),bone('Forearm')).setLength(151).add(joint)
 if(run){
 const fore=relative(tip,joint);fore.x=s*36
 tip.copy(joint).add(fore.setLength(151))
 }
 }else{
 let aim=v(95*s,-144,120)
 if(guard){
 // Right kunai high by the sternum, left short blade guarding the lead leg.
 aim.lerp(i?v(-35,-85+5*breath,207+5*shift):v(57,-8+6*breath,174-4*shift),guard)
 blade.lerp(i?v(.86,-.42+.036*breath,.29):v(-.94,.20+.04*breath,.18),guard)
 }
 if(combo)hits.forEach((h,j)=>{
 if(j%2!==i)return
 const u=step(h-.117,h+.117),weight=step(h-.20,h-.115)*(1-step(h+.115,h+.225))
 const high=j===2||j===3?-1:1
 aim.lerp(v(s*(235-527*u),high*(141-291*u),54+255*sin(PI*u)),weight)
 blade.lerp(v(s*(.75-.58*u),-high*.72,-.56+.94*sin(PI*u)),weight)
 })
 if(skill||counter){
 if(i===0&&skill){
 aim.lerp(v(213,-29,143),wind).lerp(v(70,-43,267),throwing)
 blade.lerp(v(.8,0,-.8),wind).lerp(v(-1,0,.16),throwing)
 grip=time<launch||hit&&time>.72||time>1.88
 }
 aim.lerp(v(-211*s,i?-48:18,147),close).lerp(v(s*234,-147,89),open)
 blade.lerp(v(s*.78,-.62,.18),close).lerp(v(-s*.24,-.84,-.55),open)
 }
 const L=min(265,max(48,aim.length())),dir=aim.normalize(),pole=v(s*.87,-1,-.45)
 const along=(115**2-151**2+L*L)/(2*L)
 joint=origin.clone().addScaledVector(dir,along).add(pole.addScaledVector(dir,-pole.dot(dir)).setLength(Math.sqrt(max(0,115**2-along**2))))
 tip=origin.clone().addScaledVector(dir,L)
 }
 B[2+i*2]=mat(shoulder,origin,fromTo(relative(elbow,shoulder),relative(joint,origin)))
 B[3+i*2]=mat(elbow,joint,fromTo(relative(wrist,elbow),relative(tip,joint)))
 B[12+i]=B[3+i*2]
 if(run){
 const up=relative(joint,tip).normalize(),out=v(s,0,0)
 out.addScaledVector(up,-up.dot(out)).normalize()
 const across=v().crossVectors(up,out)
 B[12+i]=new T.Matrix4().makeBasis(across,up,out).setPosition(tip).multiply(gloveRest[i])
 }
 const {fist,glove}=held[i]
 const pointing=skill&&i===0&&!grip&&time<(hit?.73:.79)
 glove.visible=!grip&&!pointing;fist.visible=grip
 if(pointing){
 seal.visible=true;seal.position.copy(tip)
 seal.quaternion.copy(fromTo(v(0,0,1),v(-.075,-.02,1)))
 }
 fist.position.copy(tip).add(relative(tip,joint).setLength(11))
 fist.quaternion.copy(fromTo(v(0,-1,0),blade))
 if(grip){
 const n=i?2:skill&&hit&&time<1.88?1:0,g=m.tools[n]
 g.visible=true
 g.quaternion.copy(fromTo(v(0,-1,0),blade));g.rotateY(i?PI*.48:-PI*.48)
 g.position.copy(fist.position).addScaledVector(blade.normalize(),i?30:13)
 }
 }
 for(let i=0;i<2;i++){
 const j=hits.findIndex((h,j)=>j%2===i&&time>h-.065&&time<h+.205)
 const amount=combo&&j>=0?pulse(hits[j]-.065,hits[j]+.02,hits[j]+.205):0
 const g=m.tools[i?2:0],edge=v(0,i?-140:-71,0).applyQuaternion(g.quaternion).add(g.position)
 trail(i,shoulders[i].clone().applyMatrix4(B[1]),edge,skill&&!i&&time<launch?pulse(.21,.3,.34):amount,j===2||j===3?-1:1,combo)
 }
 skin(B,run)
 for(let j=0;j<4;j++){
 const g=m.tools[j]
 if(!move&&(j===2||j===0&&(!skill||time<launch||time>1.88)||j===1&&skill&&hit&&time>.72&&time<=1.88))continue
 g.visible=true
 if(j===0&&skill){
 g.visible=battle?!!battle.shadow.shot:time<(hit?.68:.84)
 g.position.copy(shot);if(!hit&&time>contact)g.position.z+=(time-contact)*3000
 g.quaternion.copy(rot(-PI/2,1.43+48*(time-launch),0));continue
 }
 const transform=(j<2?B[6]:B[0]).clone().multiply(bases[j])
 transform.decompose(g.position,g.quaternion,g.scale)
 }
 const k=battle&&(battle.shadow.shot||battle.shadow.impact)
 const strength=battle?(k?(hit?1-smooth(age/.15):1):0):1-step(hit?.65:.77,hit?.72:.85)
 ribbon.visible=skill&&time>=launch&&strength>0
 if(ribbon.visible){
  const tool=m.tools[0]
  if(k)tool.position.copy(local(k,battle,1.12))
  ribbon.position.copy(tool.position)
  const dir=k?v(k.dx,0,k.dz).applyAxisAngle(up,-scene.rotation.y):v(-72,-17,953).normalize()
  ribbon.quaternion.copy(fromTo(v(0,0,1),dir))
  const len=k?Math.hypot(k.x-(battle.shadow.origin||battle).x,k.z-(battle.shadow.origin||battle).z)/scene.scale.x:(time-launch)*2987
  ribbon.scale.set(strength,strength,min(k?1750:680,len)*strength)
  ribbon.children.forEach((o,i)=>o.material.opacity=(i===2?.95:.71)*strength)
 }
 if(hit&&time>=1.04&&time<1.41){
 const u=step(1.04,1.23),gain=pulse(1.04,1.2,1.41)
 for(let i=0;i<2;i++){
 const s=sides[i],arc=arcs[i],p=arc.geometry.attributes.position
 arc.visible=true;arc.material.opacity=.87*gain
 function at(k,inner){
 const t=k/14,x=(t-.5)*720*u
 return [s*x,676-x*.77-230*u+58*sin(PI*t)-inner*42*sin(PI*t),(battle?560:1280)+60*sin(PI*t)]
 }
 for(let k=0;k<14;k++){
 const a=at(k,0),b=at(k,1),c=at(k+1,0),d=at(k+1,1)
 ;[a,b,c,b,d,c].forEach((pt,j)=>p.setXYZ(k*6+j,...pt))
 }
 p.needsUpdate=true
 }}
 return {time,hit,warp,z:m.root.position.z}
 }
 return {frame,reset,times,ankles}
}
