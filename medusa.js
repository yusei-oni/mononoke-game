const stoneRadius=.88
// The charge, hit sectors and telegraph share the projected length of
// the red serpent's 32 rigid links. Keep the distal half nearly straight.
const redSweep=(()=>{
 const dirs=[]
 let x=0,z=0
 for(let j=0;j<32;j++){
  const tilt=Math.max(0,1.49-.32*j)
  const yaw=.27*Math.sin(2*Math.PI*j/31)
  dirs.push({tilt,yaw})
  x+=.48*Math.cos(tilt)*Math.sin(yaw)
  z+=.48*Math.cos(tilt)*Math.cos(yaw)
 }
 return {dirs,bearing:Math.atan2(x,z),reach:Math.hypot(x,z),start:1.13,arc:1.32,recovery:.86}
})()
// The pose, chevrons and collision all sample one signed circular path.
function patrolPath(s,i,t){
 const inner=(s.lanes?.[i]??i%2)===0,sign=inner?1:-1
 return {r:inner?8:11.7,sign,a:i*2*Math.PI/3+(s.offsets?.[i]||0)+sign*t*(inner?.69:.51)}
}
// Shared world path for targeting and rendering.
function snakeExchange(s,i,t){
 const p=s.exchange,age=t-s.swap
 const ease=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)}
 const {a,r}=patrolPath(s,i,t)
 if(i===s.previous){
  const f=ease(age/.986),lead=p.forward*age*(1-f)
  return {x:(1-f)*p.x+f*r*Math.sin(a)+lead*Math.sin(p.yaw),z:(1-f)*p.z+f*r*Math.cos(a)+lead*Math.cos(p.yaw),weight:1-f}
 }
 const f=ease((age-p.delay)/(p.duration-p.delay)),theta=a+p.arc*ease(age/(p.delay+.16))
 return {x:(1-f)*r*Math.sin(theta)+f*p.tx,z:(1-f)*r*Math.cos(theta)+f*p.tz,weight:f,theta}
}
function snakeRoutePoint(m,age){
 const keys=m.keys,last=keys.length-1
 const u=Math.max(0,Math.min(last,(age-keys[0].at)/(keys[last].at-keys[0].at)*last))
 const j=Math.min(last-1,Math.floor(u)),a=keys[j],b=keys[j+1],f=u-j
 return {x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,yaw:a.yaw+(b.yaw-a.yaw)*f}
}
function patrolDistance(s,i,t,x,z){
 if(s.swap&&(i===s.previous||i===(s.previous+1)%3))return Infinity
 const {a,r,sign}=patrolPath(s,i,t)
 const tail=([32,40,36][i]-5)*2*Math.asin(.48*.69/(2*r)),nose=1.47/r
 const center=a+sign*(nose-tail)/2,half=(nose+tail)/2
 const delta=Math.atan2(x,z)-center
 const near=center+Math.max(-half,Math.min(half,Math.atan2(Math.sin(delta),Math.cos(delta))))
 return Math.hypot(x-r*Math.sin(near),z-r*Math.cos(near))
}
// Forgotten court. Local +Z faces the player. Share geometry across the three forms.
function stoneCourt(T,scene){
 const {sin,cos,PI}=Math,V=(...p)=>new T.Vector3(...p)
 function group(p,x=0,y=0,z=0){
  const g=new T.Group();p.add(g);g.position.set(x,y,z);return g
 }
 const root=group(scene),world=group(scene),gold=0xf4ba55,ink=0x18142e,skin=0xe4bb9b,ivory=0xffefbf
 const palettes=[[0xb82640,0x53152d],[0x1db897,0x093f51],[0x9952d9,0x422058]]
 const ball=new T.SphereGeometry(1,14,10),gem=new T.OctahedronGeometry(1),box=new T.BoxGeometry(),post=new T.CylinderGeometry(1,1,1,10)
 const mats=new Map()
 function obj(g,geo,c,x,y,z,w,h,d,lit=true){
  const key=c+':'+lit
  if(!mats.has(key))mats.set(key,lit?new T.MeshPhongMaterial({color:c,shininess:c===gold?44:16}):new T.MeshBasicMaterial({color:c}))
  const m=new T.Mesh(geo,mats.get(key));m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m
 }
 const orb=(g,...a)=>obj(g,ball,...a)
 function band(g,c,y,r,h){return obj(g,post,c,0,y,0,r,h,r)}
 function horn(g,x,y,z,r,l,c,tilt=0){
  const o=obj(g,new T.ConeGeometry(r,l,7),c,x,y,z,1,1,1);o.rotation.z=tilt;return o
 }
 function tube(g,c,p,r){return obj(g,new T.TubeGeometry(new T.CatmullRomCurve3(p.map(a=>V(...a))),16,r,7,false),c,0,0,0,1,1,1)}
 function head(g,i){
  const [c,d]=palettes[i],o=group(g)
  orb(o,d,0,-.08,0,.59,.39,.69)
  orb(o,c,0,.055,.14,.55,.33,.67)
  orb(o,ink,0,-.18,.49,.49,.14,.49)
  orb(o,c,0,-.035,.55,.52,.2,.48)
  const jaw=group(o,0,-.18,.15)
  orb(jaw,ivory,0,-.075,.38,.43,.085,.42)
  orb(jaw,d,0,-.14,.34,.45,.09,.47)
  for(const s of [-1,1]){
   horn(o,s*.304,-.267,.77,.075,.34,ivory,PI+s*.11)
   orb(o,ink,s*.34,.128,.58,.191,.133,.14)
   orb(o,0xffbe36,s*.359,.143,.625,.156,.096,.123,false)
   orb(o,ink,s*.37,.146,.735,.028,.083,.028)
   orb(o,c,s*.313,.239,.47,.283,.088,.237).rotation.z=.31*s
   orb(o,d,s*.145,.052,.968,.05,.037,.039)
   horn(o,.44*s,.31,-.03,.12,.52,i===1?ivory:gold,-.66*s)
   if(i===2){
    orb(o,d,s*.49,-.38,-.29,.51,.89,.18).rotation.z=-s*.45
    orb(o,gold,s*.64,-.23,-.143,.186,.35,.045).rotation.z=-s*.45
    orb(o,c,s*.64,-.23,-.102,.144,.27,.04).rotation.z=-s*.45
   }
  }
  obj(o,gem,gold,0,.314,.39,.216,.233,.21)
  const jewel=obj(o,gem,0xfffc99,0,.356,.456,.153,.2,.19,false)
  return {o,jaw,jewel}
 }
 // Bind once along -Z. Joint centres never change their local translations.
 function snake(i){
  const g=group(world),h=head(g,i),n=[32,40,36][i],step=.48,k=8
  const radius=[.49,.365,.42][i],geo=new T.BufferGeometry()
  const points=[],colors=[],indices=[],weights=[],skin=[],bones=[]
  for(let j=0;j<=n;j++){
   const bone=new T.Bone()
   bone.name='snake'+i+'.spine.'+j
   if(j){bone.position.z=-step;bones[j-1].add(bone)}
   bones.push(bone)
   const u=j/n,r=radius*(.83+.19*sin(Math.min(1,u*2)*PI))*(1-.975*smooth((u-.56)/.44))
   for(let l=0;l<k;l++){
    const a=2*PI*l/k,b=j*k+l,c=j*k+(l+1)%k
    points.push(r*cos(a),r*sin(a),-step*j)
    const stripe=(j+Math.abs(l-2))%6
    colors.push(...new T.Color(l>=5&&l<=7?0xdaba80:stripe===0?gold:palettes[i][+(stripe<3)]).toArray())
    skin.push(Math.max(0,j-1),j,0,0);weights.push(.5,.5,0,0)
    if(j<n)indices.push(b,b+k,c,c,b+k,c+k)
   }
  }
  for(let l=1;l<k-1;l++)indices.push(n*k,n*k+l+1,n*k+l)
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(skin,4))
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  geo.setIndex(indices);geo.computeVertexNormals()
  const body=new T.SkinnedMesh(geo,new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide}))
  body.frustumCulled=false;body.add(bones[0]);body.bind(new T.Skeleton(bones));g.add(body)
  // Walk the pose guide with rigid links, then convert their frames to parent space.
  const matrix=new T.Matrix4(),previous=new T.Quaternion(),rotation=new T.Quaternion()
  const filtered=bones.map(()=>new T.Quaternion())
  function pose(guide,dt,fixed=false,underground=false,coils=null,queen=false){
   const poly=fixed?guide:new T.CatmullRomCurve3(guide).getPoints(n*4)
   const p=guide[0].clone(),back=V(),right=V(1,0,0),vertical=V()
   // Orient the underside toward the floor, even when the head points
   // straight up. Use the grounded neck tangent as the roll reference.
   if(fixed){
    right.subVectors(guide[5],guide[6]).cross(up).negate()
    if(right.lengthSq()<1e-8)right.set(1,0,0)
    else right.normalize()
   }
   if(!coils){bones[0].position.copy(p);h.o.position.copy(p)}
   previous.identity()
   let f=1,neckYaw=0
   for(let j=0;j<n;j++){
    if(coils&&p.y*.69<3.55){
     const r=j===0?.46:radius*.69*(1-smooth((j/n-.56)/.44))
     coils.push({x:p.x*.69,z:p.z*.69,r})
    }
    if(fixed)back.copy(guide[j]).sub(guide[j+1]).normalize()
    else{
    while(f<poly.length-1&&p.distanceToSquared(poly[f])<step*step)f++
    const target=poly[f],from=poly[f-1],d=target.clone().sub(from)
    const delta=from.clone().sub(p),a=d.lengthSq(),b=delta.dot(d)
    const alpha=Math.min(1,(-b+Math.sqrt(Math.max(0,b*b-a*(delta.lengthSq()-step*step))))/(a||1))
    if(target.distanceToSquared(p)>=step*step)back.copy(p).sub(from).addScaledVector(d,-alpha).normalize()
    else if(!j)back.set(0,0,1)
    // The queen's shorter, tightly coiled rig also supplies pillar collisions.
    if(queen&&j)steer(V(0,0,1).applyQuaternion(previous),back,.68)
    if(!underground&&p.y-back.y*step<.12){
     const y=Math.max(-1,(p.y-.12)/step)
     back.y=0
     if(back.lengthSq()<1e-9)back.z=1
     back.setLength(Math.sqrt(1-y*y));back.y=y
    }
    }
    // Filter the direction before solving the joint. Filtering rotations after
    // the solve would move the next link away from its actual parent.
    const history=coils?null:filtered[j]
    if(!queen&&!fixed&&!underground&&dt){
     const old=V(0,0,1).applyQuaternion(history)
     steer(old,back,dt*19)
    }
    if(!j)neckYaw=Math.atan2(back.x,back.z)
    if(!queen&&j)steer(V(0,0,1).applyQuaternion(previous),back,.48)
    if(fixed&&j>=5&&Math.abs(back.y)<.55)right.crossVectors(up,back).normalize()
    if(Math.abs(back.dot(right))>.998)right.set(0,1,0)
    vertical.crossVectors(back,right).normalize()
    right.crossVectors(vertical,back).normalize()
    rotation.setFromRotationMatrix(matrix.makeBasis(right,vertical,back))
    if(queen&&dt&&!coils){
     const diff=history.angleTo(rotation)
     if(diff>.26)rotation.copy(history.slerp(rotation,Math.min(1,dt*19/diff)))
    }
    if(!coils){
     history.copy(rotation)
     bones[j].quaternion.copy(previous).invert().multiply(rotation)
    }
    previous.copy(rotation);p.addScaledVector(back,-step)
   }
   return neckYaw
  }
  g.name='Serpent'+i;return {g,...h,pose,motion:{}}
 }
 const smooth=u=>{u=Math.min(1,Math.max(0,u));return u*u*(3-2*u)}
 const turn=(a,b,k)=>a+Math.atan2(sin(b-a),cos(b-a))*k
 const up=V(0,1,0)
 // Shortest turn with a stable axis even at a complete reversal.
 function steer(from,to,limit){
  if(to.lengthSq()<1e-9)return to.copy(from)
  const dot=from.dot(to)
  if(dot>=cos(limit))return to
  const axis=from.clone().cross(to)
  if(axis.lengthSq()<1e-9)axis.crossVectors(from,Math.abs(from.y)<.98?up:V(1,0,0))
  return to.copy(from).applyAxisAngle(axis.normalize(),limit)
 }
 // Keep each joint's last ground position in arena space so turning
 // in place never rotates the tail with the head.
 function trailPose(m,a,b,yaw,scale,i){
  const len=.48*scale,anchor=V(a,0,b)
  const follow=m.follow||(m.follow=[])
  const limit=follow[0]?Math.min(.4,anchor.distanceTo(follow[0])/len):0
  const points=[],p=V(0,.4,0)
  points.push(p)
  for(let j=0;j<5;j++)points.unshift(V())
  // A reversal can put several breadcrumbs inside one link. Follow the
  // preceding joint in world space instead of jumping across the hairpin.
  const axis=anchor.clone()
  let heading
  for(let j=1;j<=36;j++){
   const past=follow[j],d=j*len
   const target=past||V(.58*sin(d*.57),0,-d).applyAxisAngle(up,yaw).add(anchor)
   const dir=target.clone().sub(axis)
   let desired=Math.atan2(dir.x,dir.z)
   if(past){
    const prev=past.bearing
    desired=prev+Math.max(-limit,Math.min(limit,turn(prev,desired,1)-prev))
   }
   if(j>1)desired=heading+Math.max(-.39,Math.min(.39,turn(heading,desired,1)-heading))
   heading=desired
   axis.x+=len*sin(heading);axis.z+=len*cos(heading)
   const joint=follow[j]||(follow[j]=V())
   joint.copy(axis);joint.bearing=heading
   const v=axis.clone().sub(anchor).applyAxisAngle(up,-yaw).multiplyScalar(1/scale)
   v.y=.4-.31*smooth((j-[14,22,18][i])/13)
   const last=points.at(-1)
   points.push(v.sub(last).normalize().multiplyScalar(.48).add(last))
  }
  follow[0]=anchor
  return points
 }
 // Continue the ground tangent into the first neck links, then lift toward the head.
 function easeSpine(pts,travel,wave,lower){
  const tangent=pts[5].clone().sub(pts[6])
  const base=Math.atan2(tangent.x,tangent.z)
  // Lift along the trail first. Change bearing at the top of the neck
  // where the links are almost vertical, without dragging the tail.
  for(let j=0;j<5;j++){
   const tilt=([.25,.67,1.08,1.49,1.55][j]-.08*travel+.014*sin(wave-j*.56))*(1-lower)
   const yaw=base*(j<4?1:0)+.05*sin(wave)*j/4
   pts[4-j].copy(pts[5-j]).addScaledVector(V(sin(yaw)*cos(tilt),sin(tilt),cos(yaw)*cos(tilt)),.48)
  }
 }
 function sweepPose(pts,score,age,angle){
  const u=(age-score.start)/score.arc
  const w=smooth(age/score.start)*(1-smooth((age-score.start-score.arc)/score.recovery))
  if(!w)return
  const az=score.a-angle-2.26+4.52*Math.min(1,Math.max(0,u))
  const {dirs}=redSweep
  const base=az-redSweep.bearing
  const delta=pts[6].clone().sub(pts[5])
  const bearing=Math.atan2(delta.x,delta.z)
  const offset=turn(bearing,base,w)
  let restYaw=bearing
  const rest=pts.slice(0,33).map(p=>p.clone())
  pts[0].x*=1-w;pts[0].z*=1-w
  for(let j=0;j<32;j++){
   delta.subVectors(rest[j+1],rest[j])
   if(j>=5)restYaw=turn(restYaw,Math.atan2(delta.x,delta.z),1)
   const tilt=(1-w)*Math.atan2(-delta.y,Math.hypot(delta.x,delta.z))+w*dirs[j].tilt
   const yaw=offset+(restYaw-bearing)*(1-w)+w*dirs[j].yaw
   pts[j+1].copy(pts[j]).addScaledVector(V(sin(yaw)*cos(tilt),-sin(tilt),cos(yaw)*cos(tilt)),.48)
  }
  const dy=.4-pts[6].y
  for(const p of pts)p.y+=dy
 }
 // Pin the rear spine to the path while the front reaches out to bite.
 function anchorNeck(pts,rest){
  const end=14,goal=pts[0].clone(),anchor=rest[end]
  if(goal.distanceTo(anchor)>end*.48-.02)goal.sub(anchor).setLength(end*.48-.02).add(anchor)
  for(let pass=0;pass<12;pass++){
   pts[0].copy(goal)
   for(let j=1;j<end;j++)pts[j].sub(pts[j-1]).setLength(.48).add(pts[j-1])
   for(let j=end-1;j>=0;j--)pts[j].sub(pts[j+1]).setLength(.48).add(pts[j+1])
  }
 }
 // Parametric head path. Sample the body backwards by arc length so the
 // tail follows through the same hole and crests after the head.
 function breach(score,age,rest,yaw){
  const rise=score.rise,dir=score.dir-yaw
  if(age<rise){
   const d=Math.max(0,age-.32)*9.2
   const route=[V(0,0,1.94),V(0,1.43,1.76),V(0,2.62,1.04),...rest]
   const curve=new T.CatmullRomCurve3(route).getSpacedPoints(128)
   const out=[]
   for(let j=0;j<63;j++){
    const offset=3.65-d+j*.48
    if(offset<0)out.push(V(0,offset,1.94))
    else {
     const u=Math.min(127.999,offset/curve[0].distanceTo(curve[1])),j=Math.floor(u)
     out.push(curve[j].clone().lerp(curve[j+1],u-j))
    }
   }
   const w=smooth(age/.33)
   for(let j=0;j<rest.length;j++)out[j].lerp(rest[j],1-w)
   return out
  }
  const u=Math.min(1,(age-rise)/(score.land-rise)),advance=8*u
  const route=[]
  for(let j=0;j<=105;j++){
   const k=u-j/86
   route.push(V(0,k<0?26*k:.44+6.9*(k<.5?sin(PI*k):.5+.5*cos(2*PI*(k-.5))),k<0?-advance:k*8-advance).applyAxisAngle(up,dir))
  }
  return route
 }
 const snakes=[0,1,2].map(snake)
 // Elliptical cross sections, ordered from bottom to top. Offset Z shapes the jaw and nose.
 function contour(g,c,rows,n=24){
  const xyz=[],idx=[]
  rows.forEach(([y,w,d,z=0],j)=>{
   for(let i=0;i<n;i++){
    const a=i*2*PI/n,k=j*n+i,l=j*n+(i+1)%n
    xyz.push(w*sin(a),y,z+d*cos(a))
    if(j)idx.push(k-n,l-n,k,k,l-n,l)
   }
  })
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setIndex(idx);geo.computeVertexNormals()
  return obj(g,geo,c,0,0,0,1,1,1)
 }
 function princess(parent){
  const base=group(parent),torso=group(base,0,1.44,0),face=group(torso,0,1.606,0),hair=[],eyes=[],arms=[],elbows=[]
  const jade=0x14746c,deep=0x0d3742,bronze=0xb06a34,light=0xffdf8e
  // Batch rigid details locally so the neck, arms and individual locks stay mobile.
  function details(parent,build){
   const g=new T.Group()
   build(g);batchStatic(g);parent.add(g)
  }
  function jewel(g,x,y,z,r){
   obj(g,gem,gold,x,y,z,r,r*1.52,r*.58)
   obj(g,gem,0x1defc4,x,y,z+r*.29,r*.72,r*1.14,r*.53,false)
  }
  details(base,g=>{
   const spiral=[]
   for(let j=0;j<=108;j++){
    const u=j/108,a=6.35*PI*u-.7,r=1.08-.57*u
    spiral.push(V(r*sin(a),.31+1.28*u,r*cos(a)))
   }
   const curve=new T.CatmullRomCurve3(spiral)
   obj(g,new T.TubeGeometry(curve,144,.313,12,false),deep,0,0,0,1,1,1)
   // Small raised overlapping scutes follow the coil rather than horizontal rings.
   const tile=new T.OctahedronGeometry(1)
   for(let j=0;j<130;j++){
    const u=j/130,a=u*6.35*PI-.7,p=curve.getPoint(u)
    for(let k=-1;k<=1;k++){
     const theta=a+(k?.077:0),r=1.08-.57*u+(k?.275:.308)
     const v=obj(g,tile,k===1&&j%3===0?gold:(j+k)%2?jade:0x235460,r*sin(theta),p.y+.132*k,r*cos(theta),.117-.047*u,.118,.042)
     v.rotation.set(-k*.46,theta,.14,'YXZ')
    }
   }
   for(let j=0;j<2;j++){
    const ridge=spiral.map((p,i)=>V(p.x, p.y+(j?.194:-.19), p.z).add(V(sin(i*6.35*PI/108-.7)*.247,0,cos(i*6.35*PI/108-.7)*.247)))
    obj(g,new T.TubeGeometry(new T.CatmullRomCurve3(ridge),146,.021,5,false),bronze,0,0,0,1,1,1)
   }
  })
  details(torso,g=>{
   contour(g,deep,[[-.38,.68,.5],[-.13,.59,.435],[.14,.435,.32],[.36,.354,.266],[.56,.403,.31],[.76,.488,.393,.031],[.86,.502,.381,.018],[.98,.538,.29],[1.06,.456,.247],[1.14,.182,.167]])
   contour(g,skin,[[1.06,.231,.192],[1.19,.151,.135],[1.46,.167,.164]])
   for(const y of [1.105,1.165,1.217])band(g,gold,y,.197,.036)
   for(let j=0;j<14;j++){
    const a=j*PI/7
    const blade=obj(g,gem,j%2?jade:bronze,.523*sin(a),-.006,.416*cos(a),.135,.335,.067)
    blade.rotation.set(-.38,a,0,'YXZ')
   }
   for(const s of [-1,1]){
    for(let j=0;j<3;j++){
     const h=j*.084
     tube(g,j===1?jade:gold,[[0,.61+h,.409],[s*.247,.73+h,.377],[s*.427,.883+h,.24],[s*.48,.976+h,.044]],j===1?.051:.02)
     tube(g,j===1?bronze:gold,[[s*.34,.64,.246],[s*(.31-h),.43,.19+h*.6],[s*.073,.15+h,.33]],.016)
    }
    for(let i=0;i<6;i++){
     const f=i/5
     orb(g,i%2?light:gold,s*(.065+f*.23),.962+.093*f*f,.314-.1*f*f,.027,.032,.027)
    }
    tube(g,light,[[s*.22,1.1,.165],[s*.145,1.005,.28],[0,.96,.31]],.018)
   }
   jewel(g,0,.751,.438,.126);jewel(g,0,.15,.362,.115)
  })
  details(face,g=>{
   orb(g,ink,0,.145,-.136,.469,.542,.449)
   contour(g,skin,[[-.355,.018,.028,.205],[-.328,.115,.107,.182],[-.255,.208,.19,.15],[-.159,.292,.26,.105],[-.044,.349,.324,.064],[.033,.36,.335,.05],[.1,.356,.331,.048],[.203,.365,.342,.04],[.32,.334,.317,.026],[.45,.219,.22,0],[.51,.02,.02]],32)
   contour(g,skin,[[-.105,.038,.03,.377],[-.083,.056,.057,.397],[-.056,.044,.052,.396],[.108,.03,.023,.368]],12)
   orb(g,0xb95056,0,-.178,.371,.098,.023,.016)
   orb(g,0x812e47,0,-.165,.377,.109,.011,.013)
   for(const s of [-1,1]){
    orb(g,skin,.351*s,-.046,.02,.063,.114,.06)
    const eye=group(g,.151*s,.036,.348)
    eye.rotation.set(0,.396*s,.156*s,'YXZ')
    orb(eye,ink,0,.004,.005,.126,.052,.021)
    orb(eye,ivory,0,-.004,.013,.107,.038,.019)
    orb(eye,0xd99a25,0,-.003,.031,.042,.041,.01,false)
    orb(eye,ink,0,-.003,.041,.01,.036,.004)
    orb(eye,ivory,-.013,.011,.047,.009,.009,.004,false)
    tube(eye,ink,[[-.107*s,.001,.014],[0,.044,.017],[.094*s,.027,.01],[s*.15,.044,-.006]],.012)
    tube(eye,ink,[[-.111*s,.069,.002],[.033*s,.108,-.002],[.111*s,.087,-.025]],.016)
    tube(eye,bronze,[[.065*s,-.052,.007],[.101*s,-.079,-.015],[.139*s,-.074,-.035]],.009)
    tube(g,0x8e3547,[[0,-.157,.381],[s*.039,-.149,.38],[s*.103,-.163,.361]],.012)
    const hoop=obj(g,new T.TorusGeometry(.078,.014,6,18),gold,.39*s,-.173,.092,1,1.32,1)
    hoop.rotation.y=.44*s
    jewel(g,.398*s,-.295,.116,.06)
    for(let j=0;j<3;j++){
     const path=[[0,.22+j*.069,.394-j*.026],[s*.149,.288+j*.061,.352-j*.027],[s*.307,.254+j*.066,.239-j*.047],[s*.425,.068+j*.111,.082],[s*.362,-.241,-.17]]
     tube(g,j===0?gold:j===1?deep:bronze,path,j===1?.051:.022)
    }
    for(let j=0;j<2;j++)tube(g,j?jade:deep,[[s*.3,.38,.191],[s*.388,.211,.148],[s*.34,-.02,.18],[s*(.41+j*.054),-.326,.104],[s*.338,-.515,.047]],j?.025:.047)
   }
   for(let i=-3;i<=3;i++){
    const u=Math.abs(i)
    const blade=obj(g,gem,gold,.115*i,.476-.033*u,.265-.044*u,.092,.365-.044*u,.065)
    blade.rotation.z=-i*.254
    obj(g,gem,deep,.115*i,.49-.033*u,.293-.044*u,.054,.247-.029*u,.045).rotation.z=-i*.254
   }
   jewel(g,0,.32,.389,.113)
  })
  for(const s of [-1,1]){
   eyes.push(orb(face,0xffdc45,.151*s,.035,.391,.1,.04,.032,false))
   eyes.at(-1).rotation.set(0,.396*s,.156*s,'YXZ')
   const arm=group(torso,s*.531,.939,0);arms.push(arm)
   details(arm,g=>{
    contour(g,skin,[[-.741,.088,.094],[-.62,.096,.104],[-.33,.131,.132],[-.101,.155,.15],[.047,.11,.124]],14)
    for(let j=0;j<3;j++){
     const w=.26-j*.026
     orb(g,j===1?jade:gold,0,.054-j*.084,0,w,.097,w)
    }
    jewel(g,0,-.076,.219,.075)
    for(const y of [-.37,-.441])band(g,gold,y,.139,.044)
   })
   const elbow=group(arm,0,-.697,0);elbows.push(elbow)
   details(elbow,fore=>{
    contour(fore,deep,[[-.647,.083,.069],[-.415,.101,.098],[-.167,.138,.133],[-.031,.113,.115]],14)
    for(const [y,r] of [[-.07,.144],[-.151,.146],[-.527,.107],[-.61,.1]])band(fore,gold,y,r,.039)
    jewel(fore,0,-.31,.115,.076)
    orb(fore,skin,0,-.74,0,.091,.145,.063)
    orb(fore,skin,-s*.085,-.762,.037,.032,.096,.033).rotation.z=-s*.49
    for(let j=0;j<4;j++){
     const l=[.176,.203,.187,.151][j],x=s*(j-1.5)*.041
     const finger=group(fore,x,-.831,0);finger.rotation.z=(j-1.5)*s*.084
     orb(finger,skin,0,-l*.31,0,.021,l*.415,.023)
     orb(finger,skin,0,-l*.8,.021,.018,l*.305,.021).rotation.x=-.56
    }
   })
   for(let j=0;j<5;j++){
    const h=group(face,0,.16,-.21),u=s*(.64+.34*sin(j*.65)),v=.78-.353*j
    details(h,g=>{
     const c=j%2?jade:deep
     const points=[[.11*s,.18,-.07],[s*.454,.383-j*.157,-.245],[u,v+.236,-.142],[u+.135*s,v+.061,.058],[u+.11*s,v,.239]]
     tube(g,c,points,.088)
     tube(g,0x42ab8a,points.map(([x,y,z])=>[x,y+.074,z+.022]),.016)
     const neck=new T.CatmullRomCurve3(points.map(p=>V(...p)))
     for(let k=1;k<=7;k++){
      const t=.19+k*.102,v=neck.getPointAt(t)
      const ring=obj(g,new T.TorusGeometry(.088,.009,4,9),k===7?gold:0x205253,v.x,v.y,v.z,1,1,1)
      ring.quaternion.setFromUnitVectors(V(0,0,1),neck.getTangentAt(t))
     }
     const hood=group(g,u+.11*s,v,.286);hood.rotation.y=s*(.28-j*.142)
     orb(hood,c,0,0,0,.129,.091,.172)
     orb(hood,bronze,0,-.046,.059,.11,.049,.13)
     orb(hood,ink,0,-.026,.117,.112,.012,.085)
     for(const side of [-1,1]){
      orb(hood,0xffd55a,side*.085,.024,.106,.035,.026,.03,false)
      orb(hood,ink,side*.085,.024,.133,.007,.023,.006)
      horn(hood,side*.053,-.063,.166,.016,.082,ivory,PI)
     }
    })
    hair.push(h)
   }
  }
  return {base,torso,face,hair,eyes,arms,elbows}
 }
 const lady=princess(root),statue={base:lady.base.clone()}
 const mouth=orb(lady.face,0x461227,0,-.177,.38,.088,.074,.022,false)
 const stone=new T.MeshPhongMaterial({color:0x86839a})
 statue.base.traverse(o=>{if(o.isMesh)o.material=stone})
 batchStatic(statue.base);world.add(statue.base)
 statue.base.position.set(0,0,-19);statue.base.scale.setScalar(1.9)
 const floor=group(world)
 // Subdivide the surface so near-plane culling on the CPU renderer
 // cannot drop a sector spanning the entire arena during a low shot.
 obj(floor,new T.CylinderGeometry(14.45,14.45,.36,80,1,true),0x37354b,0,-.2,0,1,1,1)
 obj(floor,new T.RingGeometry(0,14.45,80,14),0x37354b,0,-.02,0,1,1,1).rotation.x=-PI/2
 for(let j=1;j<=7;j++)obj(floor,new T.TorusGeometry(j*2,.027,4,96),j%3?0x83755e:gold,0,0,0,1,1,1).rotation.x=PI/2
 for(let i=0;i<40;i++){
  const a=i*PI/20
  obj(floor,box,0x78624d,7*sin(a),-.005,7*cos(a),.025,.025,14).rotation.y=a
  obj(floor,gem,gold,13.64*sin(a),.012,13.64*cos(a),.124,.04,.32).rotation.y=a
 }
 function pillar(g){
  const p=group(g)
  band(p,0x777389,1.63,.75,3.26)
  for(const y of [.17,3.14]){band(p,0x484259,y,.94,.31);band(p,gold,y+.15,.92,.06)}
  for(let i=0;i<5;i++){
   const a=i*PI*.4
   obj(p,gem,0xc6b588,.718*sin(a),1.6,.718*cos(a),.127,1.21,.127)
  }
  return p
 }
 const backdrop=Array.from({length:12},(_,j)=>({g:group(world),a:j*PI/6}))
 function scenery(a){
  return backdrop[Math.round(a*6/PI)%12].g
 }
 for(let j=0;j<26;j++){
  const a=2*PI*j/26,sector=scenery(a),p=pillar(sector)
  p.position.set(17*sin(a),-.3,17*cos(a));p.scale.y=j%4===1?.6:2.1+.5*cos(5*a)
  p.rotation.z=.12*sin(3*a)
  if(j%3===0){
   const q=group(sector,15*sin(a),0,15*cos(a));band(q,ink,.8,.38,1.6)
   orb(q,0xffbd64,0,1.91,0,.245,.56,.245,false)
  }
 }
 // Stone sentinels around the ruined colonnade
 for(let j=0;j<10;j++){
  const a=j*PI/5+.13,p=group(scenery(a),15.4*sin(a),0,15.4*cos(a))
  p.rotation.y=a+PI;p.scale.setScalar(1+.22*cos(3*a))
  const c=0x666077
  band(p,0x4e475f,.32,.73,.64)
  orb(p,c,0,1.59,0,.44,.77,.32)
  orb(p,c,0,2.42,.09,.254,.326,.282)
  for(const s of [-1,1]){
   orb(p,c,.18*s,.94,0,.16,.59,.17)
   orb(p,c,s*.46,1.93,.18,.126,.42,.15).rotation.x=-.5
   orb(p,c,s*.31,2.18,.41,.12,.38,.125).rotation.z=.65*s
  }
 }
 orb(world,0xfff4ce,7,14,-33,4,4,4,false)
 scene.background=new T.Color(0x201c39);scene.fog=new T.FogExp2(0x342946,.026)
 const light=new T.DirectionalLight(0xffdfbb,1.42);light.position.set(3,9,4)
 scene.add(light,new T.HemisphereLight(0xffeaff,0x967fb6,1.14))
 const lash=group(root)
 const lashRings=[]
 for(let i=0;i<19;i++){
  const q=orb(lash,i%4===1?gold:0x1c6969,0,0,0,.37,.33,.38)
  lashRings.push(q)
 }
 // Merge the static garden into material batches for mobile WebGL.
 function batchStatic(parent){
  const groups=new Map()
  parent.updateMatrixWorld(true)
  parent.traverse(o=>{
   if(!o.isMesh)return
   if(!groups.has(o.material))groups.set(o.material,[])
   groups.get(o.material).push(o)
  })
  for(const [mat,parts] of groups){
   const points=[],normals=[],indices=[]
   for(const part of parts){
    const geo=part.geometry.clone().applyMatrix4(part.matrixWorld)
    const offset=points.length/3
    points.push(...geo.attributes.position.array);normals.push(...geo.attributes.normal.array)
    if(geo.index)for(const j of geo.index.array)indices.push(j+offset)
    else for(let j=0;j<geo.attributes.position.count;j++)indices.push(j+offset)
    part.removeFromParent()
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
   geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
   geo.setIndex(indices);parent.add(new T.Mesh(geo,mat))
  }
 }
 batchStatic(floor)
 for(const {g} of backdrop)batchStatic(g)
 // Depth-tested poison. Reuse the same meshes across casts.
 const pools=[],disc=new T.CircleGeometry(1,40),rim=new T.RingGeometry(.955,1,40)
 function drawPools(list,t){
  while(pools.length<list.length){
   const g=group(world)
   obj(g,disc,0x7523a5,0,0,0,1,1,1,false).rotation.x=-PI/2
   obj(g,rim,0xff88f6,0,.006,0,1,1,1,false).rotation.x=-PI/2
   const foam=Array.from({length:5},(_,j)=>orb(g,j%2?0xdb73ff:0xa541dc,0,0,0,1,1,1,false))
   pools.push({g,foam})
  }
  pools.forEach(({g,foam},i)=>{
   const q=list[i]
   g.visible=!!q&&t<q.end
   if(!g.visible)return
   g.position.set(q.x,.041+i*.001,q.z);g.scale.set(q.r,1,q.r)
   foam.forEach((v,j)=>{
    const a=j*2.4+i+t*.37,d=.23+j*.134,k=.046+.033*sin(5*t+j*1.77)
    v.position.set(d*sin(a),.005,d*cos(a));v.scale.set(k,k*.87,k)
   })
  })
 }
 const cannon=group(world),charge=group(cannon),ray=group(cannon)
 const core=orb(charge,0xfffada,0,0,0,1,1,1,false)
 for(let j=0;j<3;j++){
  const halo=obj(charge,new T.TorusGeometry(1.18+j*.13,.055,6,36),j?0xcc67ff:0x86ffcb,0,0,0,1,1,1,false)
  halo.rotation.set(j*PI/3,j*.8,0)
 }
 const motes=Array.from({length:32},(_,j)=>obj(cannon,gem,j%3?0xeb7bff:0x94ffe1,0,0,0,1,1,1,false))
 obj(ray,post,0xfff3ce,0,0,.5,1,1,1,false).rotation.x=PI/2
 for(let j=0;j<3;j++){
  const helix=Array.from({length:49},(_,k)=>{
   const a=j*2*PI/3+k*PI/6
   return V(1.46*sin(a),1.46*cos(a),k*18/48)
  })
  obj(ray,new T.TubeGeometry(new T.CatmullRomCurve3(helix),64,.32,6,false),j?0xc747ff:0x75ffda,0,0,0,1,1,1/18,false)
 }
 function castCannon(e,s,t,head){
  cannon.visible=s.label==='妖蛇砲'
  if(!cannon.visible)return
  const dt=t-s.begin-s.motion.contact,p=smooth((t-s.begin)/s.motion.contact)
  const fade=1-smooth((dt-.24)/.39)
  cannon.position.set(e.x,0,e.z);cannon.rotation.y=e.angle
  charge.position.copy(head.position).add(V(0,-.17,.86).applyQuaternion(head.quaternion))
  charge.scale.setScalar(.001+(.1+.85*p+.05*sin(t*31))*fade)
  charge.rotation.set(t*3,t*4,t*6)
  core.scale.setScalar(.81+.1*sin(28*t))
  ray.visible=dt>=0&&fade>0
  const end=V(0,.68,s.motion.lane.len),delta=end.clone().sub(charge.position)
  if(ray.visible){
   ray.position.copy(charge.position)
   ray.quaternion.setFromUnitVectors(V(0,0,1),delta.clone().normalize())
   ray.rotateZ(t*17)
   ray.scale.set(.73*fade,.73*fade,delta.length())
  }
  motes.forEach((v,j)=>{
   const u=(j*.618+t*1.78)%1,a=j*2.4+t*5,r=dt<0?3*(1-u):1.37
   v.position.copy(charge.position).add(V(sin(a)*r,cos(a)*r,dt<0?r*cos(j*4):0))
   if(dt>=0)v.position.addScaledVector(delta,u)
   const k=.11*sin(PI*u)*fade
   v.scale.set(k,k,dt<0?k:6*k)
  })
 }
 // The shadow starts at the same projected depth used by shelter().
 const shadows=Array.from({length:8},()=>{
  const geo=new T.BufferGeometry(),indices=[]
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array(34*3),3))
  for(let i=0;i<32;i+=2)indices.push(i,i+1,i+2,i+2,i+1,i+3)
  geo.setIndex(indices)
  const o=new T.Mesh(geo,new T.MeshBasicMaterial({color:0x28fbc3,transparent:true,opacity:.49,depthWrite:false,side:T.DoubleSide}))
  o.material.userData.iceAlpha=.49;o.name='StoneCover';o.frustumCulled=false;world.add(o);return o
 })
 function drawCover(e,s){
  const cast=['石化の魔眼','千年の静寂'].includes(s.label)&&s.events.some(q=>!q.done)
  shadows.forEach((o,i)=>{
   const c=s.pillars[i]
   o.visible=cast&&!!c
   if(!o.visible)return
   const dx=c.x-e.x,dz=c.z-e.z,r=Math.hypot(dx,dz),a=Math.atan2(dx,dz)
   const w=Math.asin(Math.min(1,stoneRadius/(r||.001))),p=o.geometry.attributes.position
   for(let j=0;j<=16;j++){
    const angle=a+w*(j/8-1),u=sin(angle),v=cos(angle),dot=e.x*u+e.z*v
    const far=Math.sqrt(Math.max(0,196-e.x**2-e.z**2+dot*dot))-dot
    const near=Math.min(far,dx*u+dz*v)
    p.setXYZ(2*j,e.x+near*u,.085,e.z+near*v)
    p.setXYZ(2*j+1,e.x+far*u,.085,e.z+far*v)
   }
   p.needsUpdate=true
  })
 }
 const shots=[]
 function drawVenom(s,t,head){
  let count=0
  for(const q of s.events){
   if(!q.launch||q.done||t<q.launch||t>q.at)continue
   if(!shots[count]){
    const g=group(world)
    orb(g,0x230832,0,0,0,1,1,1,false)
    orb(g,0x9927c9,-.28,.41,.73,.34,.19,.22,false)
    for(let j=0;j<3;j++)orb(g,j===1?0x631382:0x351148,.22*cos(j*4),1+j*.52,.2*sin(j*4),.44-j*.1,.75,.44-j*.1,false)
    shots.push(g)
   }
   const g=shots[count++],u=Math.min(1,(t-q.launch)/q.air)
   if(!q.origin)q.origin=world.worldToLocal(head.localToWorld(V(0,-.16,.86)))
   const p=q.origin,r=q.rain?.31:q.r>3?.95:.49
   const f=q.rain?smooth((u-.18)/.48):u
   const y=q.rain?u<.46?p.y+(14-p.y)*sin(u/.46*PI/2):14*(1-((u-.46)/.54)**2):p.y*(1-u)+4*q.peak*u*(1-u)
   g.visible=true;g.position.set(p.x+(q.x-p.x)*f,y,p.z+(q.z-p.z)*f)
   g.scale.set(r,r*(q.rain?1.3:1),r)
   g.rotation.set(0,t*6,q.rain?PI*(1-f):PI*(1-u))
  }
  for(let j=count;j<shots.length;j++)shots[j].visible=false
 }
 const walls=Array.from({length:8},()=>pillar(world))
 // Trails of scales follow each serpent up into the crown.
 const scales=Array.from({length:63},(_,j)=>obj(world,gem,[0xff7045,0x49ffd6,0xdf84ff][j%3],0,0,0,.08,.19,.08,false))
 const bits=Array.from({length:36},()=>obj(world,gem,0xd8cdac,0,0,0,.1,.16,.1))
 // Three temporary summoning seals. Allocate once, outside the gameplay path.
 const seals=group(world)
 seals.name='TrioSeals'
 const sealColors=[0xff482c,0x34ffb8,0xd674ff]
 const sealsByHead=sealColors.map((color,i)=>{
  const base=group(seals),stamp=group(base)
  const ring=(r,w,c,y)=>{
   const o=obj(stamp,new T.RingGeometry(r-w,r,72),c,0,y,0,1,1,1,false)
   o.rotation.x=-PI/2
  }
  ring(1.73,.045,color,0);ring(1.6,.018,0xffdf9a,.006);ring(1.08,.032,color,.01)
  for(let j=0;j<24;j++){
   const a=j*PI/12,large=j%3===0
   obj(stamp,gem,large?0xffeaad:color,1.34*sin(a),.022,1.34*cos(a),large?.095:.048,.019,large?.22:.103,false).rotation.y=a
  }
  batchStatic(stamp)
  const sparks=Array.from({length:24},(_,j)=>obj(base,gem,j%4?color:0xffeabc,0,0,0,1,1,1,false))
  return {base,stamp,sparks}
 })
 function summon(trio,e,t){
  seals.visible=!!trio
  if(!trio)return
  sealsByHead.forEach(({base,stamp,sparks},i)=>{
   const {age}=trio.heads[i],side=[0,1,-1][i]
   const glow=smooth((age+.42)/.48)*(1-smooth((age-1.08)/1.04))
   base.visible=glow>0
   if(!base.visible)return
   const offset=side*3.12,depth=i?-.7:0
   base.position.set(e.x+offset*cos(e.angle)+depth*sin(e.angle),.072,e.z-offset*sin(e.angle)+depth*cos(e.angle))
   stamp.rotation.y=(i===2?-1:1)*t*.81
   stamp.scale.setScalar(Math.max(.001,glow**.42))
   sparks.forEach((v,j)=>{
    const u=(t*.81+j*.618)%1,a=j*2.4+u*1.67,r=(.5+j%7*.18)*(1-.55*u)
    v.position.set(sin(a)*r,u*(1.5+j%4*.56),cos(a)*r)
    v.scale.setScalar(glow*.052*sin(PI*u));v.scale.y*=3.3;v.rotation.z=.28*sin(a)
   })
  })
 }
 // One shared dynamic mesh, also depth-tested by the canvas renderer.
 const grit=Array.from({length:620},()=>{
  const a=Math.random()*2*PI,r=15.2*Math.sqrt(Math.random())
  return {x:r*sin(a),z:r*cos(a),phase:Math.random(),speed:.08+.15*Math.random(),
   size:.009+.032*Math.random()**2,drift:.4+Math.random()*1.6,spin:2+Math.random()*5}
 })
 const grains=new T.BufferAttribute(new Float32Array(grit.length*9),3).setUsage(T.DynamicDrawUsage)
 const dust=new T.Mesh(new T.BufferGeometry().setAttribute('position',grains),
  new T.MeshBasicMaterial({color:0xc4c1bd,side:T.DoubleSide,transparent:true,opacity:.68,depthWrite:false}))
 dust.name='StoneDust';dust.frustumCulled=false;world.add(dust)
 function driftDust(s,t){
  dust.visible=!!s.angry
  if(!dust.visible)return
  const wind=1.8*sin(t*.58)
  grit.forEach(({x,z,phase,speed,size,drift,spin},j)=>{
   const u=(phase+t*speed)%1,a=t*spin+100*phase
   const h=6.8*(1-u),w=size*Math.min(1,12*u,12*(1-u))
   const px=x+wind+drift*sin(a*.24+h*.35),pz=z+drift*cos(a*.19)
   const dx=w*cos(a),dz=w*sin(a)
   grains.setXYZ(3*j,px-dx,h-w*.6,pz-dz)
   grains.setXYZ(3*j+1,px+dx,h-w*.4,pz+dz)
   grains.setXYZ(3*j+2,px+dz*.55,h+w*1.5,pz-dx*.55)
  })
  grains.needsUpdate=true
 }
 const playerShadow=orb(world,0x211e36,0,.018,0,.43,.008,.25,false)
 playerShadow.visible=false
 function draw(x,z,e,yaw,t,view){
  driftDust(e.serpent,t)
  summon(e.cine?.trio,e,t)
  const s=e.serpent
  world.position.set(-x,0,-z);root.position.set(e.x-x,0,e.z-z);root.rotation.y=e.angle
  const cx=x+(view?.position.x??10*sin(yaw)),cz=z+(view?.position.z??10*cos(yaw))
  const bearing=Math.atan2(cx,cz)
  for(const {g,a} of backdrop)g.visible=cos(a-bearing)<.045
  scales.forEach((v,j)=>{
   const age=t-s.transition,u=(age-1.02-(j%21)*.061)/1.73
   v.visible=!!s.transition&&u>0&&u<1
   if(!v.visible)return
   const a=2*PI*(j%3)/3+u*6.4+j*.021,r=4.8*(1-u)+.51
   v.position.set(r*sin(a),.37+4.6*u,r*cos(a));v.rotation.set(u*PI,a,1-u)
   v.scale.setScalar(.12*sin(PI*u));v.scale.y*=2.7
  })
  drawCover(e,s)
  drawPools(s.pools||[],t)
  statue.base.visible=!s.queen&&(s.transition>0||cos(bearing)>-.28)
  const f=s.transition?smooth((t-s.transition-.46)/2.18):0
  statue.base.position.z=-19*(1-f);statue.base.scale.setScalar(1.9-.9*f)
  if(s.angry)scene.fog.color.setHex(0x787484)
  else scene.fog.color.setHex(0x342946)
  walls.forEach((o,i)=>{
   const c=s.pillars[i];o.visible=!!c
   if(c){o.position.set(c.x,c.born==null?0:-3.54*(1-smooth((t-c.born)*(c.rate||1)/.32)),c.z);o.scale.y=s.label!=='千年の静寂'&&c.breakAt-t<.52?.9+.1*sin(40*t):1}
  })
  const br=s.broken&&t-s.broken.t<.56?s.broken:s.shards&&t>=s.shards?{t:s.shards,x,z}:null
  bits.forEach((o,j)=>{
   o.visible=!!br&&t-br.t<.56
   if(o.visible){const a=j*2.4,u=t-br.t;o.position.set(br.x+u*3*sin(a),j%9*.25+u*4-10*u*u,br.z+u*3*cos(a));o.rotation.x=a+7*u}
  })
  return playerShadow
 }
 // Fixed-step contact samples and interpolated bones use the same guide.
 // Keep neck smoothing histories separate so rendering cannot move a hitbox.
 function queenGuide(e,t,i,m,dt,strikes,pulseHit){
  const s=e.serpent,fall=e.fall,drop=fall?.kneel||0,side=i-1,phase=2*PI*i/3
  const rate=s.motion?.rate||1,age=(t-s.begin)*rate
  const target=s.label==='千年の静寂'&&s.pillars.filter(p=>Number.isFinite(p.breakAt)).sort((a,b)=>a.breakAt-b.breakAt)[0]
  const h=side*3.05+.29*sin(2.5*t+phase),y=side?4.45:6.37
  const snout=V(h,y+.17*cos(t*2+i),.25+pulseHit*1.55)
  for(const key of strikes)if(key.kind==='bite'){
   const u=age-key.at
   snout.lerp(V(key.side,.72,key.front-.26).multiplyScalar(1/.69),smooth((u+.35)/.30)*(1-smooth((u-.04)/.43)))
  }
  if(target&&Math.floor((target.breakAt-s.begin)*rate*2.44)%3===i){
   const v=V(target.x-e.x,2.88,target.z-e.z).applyAxisAngle(V(0,1,0),-e.angle).multiplyScalar(1/.69)
   snout.lerp(v,Math.max(0,1-(target.breakAt-t)*rate/.55))
  }
  if(fall)snout.lerp(V(h,1.12,side?.95+cos(phase):-1.4),drop)
  if(!m.neck)m.neck=snout.clone()
  m.neck.lerp(snout,1-Math.exp(-dt*20*rate))
  const spine=[m.neck,V(h*1.16+.22*sin(t*2+phase-.6),(y-.53)*(1-drop)+1.35*drop,-.72+.36*pulseHit),V(h*.82,3.17-1.72*drop,-1.28),V(0,2.08,-.49)]
  for(let j=0;j<19;j++){
   const a=j*.53+phase,r=1.28+j*.068
   spine.push(V(r*sin(a),1.68-j*.079,r*cos(a)-1.8))
  }
  return spine
 }
 function sampleCoils(e,t,dt){
  const s=e.serpent
  if(!s.queen||s.transition||!s.pillars.length){s.coils=null;s.contacts=null;return}
  s.contacts??=snakes.map(()=>({}))
  const coils=s.coils=[]
  snakes.forEach(({pose},i)=>{
   const strikes=(s.label&&s.motion?.keys||[]).filter(q=>q.actor===i)
   let pulse=0
   for(const q of strikes){
    const u=(t-s.begin)*(s.motion.rate||1)-q.at
    pulse=Math.max(pulse,smooth((u+.36)/.23)*(1-smooth((u+.03)/.23)))
   }
   pose(queenGuide(e,t,i,s.contacts[i],dt,strikes,pulse),dt,false,false,coils,true)
  })
 }
 function actor(e,x,z,t){
  const s=e.serpent,fall=e.fall,rate=s.motion?.rate||1,age=(t-s.begin)*rate,cast=s.label==='石化の魔眼'||s.label==='千年の静寂'||s.label==='呪縛の眼光'
  const rise=s.transition?smooth((t-s.transition-2.65)/1.25):1

  const spin=s.label==='蛇姫の輪舞'
  lash.visible=spin
  if(spin){
   const strike=s.events.find(q=>q.kind==='cut'&&q.at>t-.23/rate)
   const u=strike?Math.max(0,Math.min(1,((t-strike.at)*rate+.38)/.61)):0
   lash.rotation.y=u*2*PI
   lashRings.forEach((q,j)=>{
    const b=j*.055,r=.3+j*.272
    q.position.set(r*sin(b),.42+.23*sin(j*.32+t*8),r*cos(b))
    q.scale.setScalar(.4-j*.014)
   })
  }
  lady.base.visible=!!s.queen;lady.base.scale.setScalar(.001+.999*rise)
  const collapse=fall?.fall||0,drop=fall?.kneel||0
  const shout=(u,d)=>smooth(u/.26)*(1-smooth((u-d)/.43))
  const cry=fall?fall.cry||0:s.transition?shout(t-s.transition-2.71,1.45):
   s.label==='千年の静寂'?shout(age-5.59,1.35):0
  const summon=s.label==='石槍葬'?smooth(age/.88)*(1-smooth((age-1.75)/.55)):0
  const lift=fall?cry:Math.max(cry,summon,cast?smooth(age/.43):0)
  lady.torso.position.y=1.44+.09*cry-.18*drop
  lady.torso.rotation.y=.1*sin(t*2)*(1-drop)+(spin?age*PI*2:0)
  lady.torso.rotation.x=.06*sin(t*3)*(1-drop)-.25*cry+.94*collapse
  lady.torso.rotation.z=.13*drop
  lady.face.rotation.x=(cast?-.21:.08*sin(t*2))*(1-drop)-.64*cry+.39*drop
  mouth.visible=cry>.04;mouth.scale.y=.081*cry
  lady.eyes.forEach(o=>o.visible=!fall&&(cast||!!s.angry))
  lady.hair.forEach((o,j)=>{
   o.rotation.z=.103*sin(t*2.45+j*1.8)
   o.rotation.x=.078*cos(t*2.2+j*1.8)
   o.rotation.y=.093*sin(t*1.76+j*.82)
  })
  lady.arms.forEach((o,j)=>{
   const rest=.64+.16*sin(t*3+j*.45)
   o.rotation.order='XYZ'
   o.rotation.z=(j?1:-1)*((rest+(2.39+.36*cry-rest)*lift)*(1-drop)+.31*drop)
   o.rotation.x=-1.37*collapse+.14*lift
   lady.elbows[j].rotation.x=-.97+.6*lift+.85*drop
  })
  if(fall)fall.root=root
  const trio=e.cine?.trio,orbitTime=trio?.orbitTime??t
  snakes.forEach(({g,o,jaw,jewel,pose,motion:m},i)=>{
   // Keep the final patrol pose across the switch to the battle clock.
   if(m.arrived&&!trio)m.time=t
   m.arrived=trio?.release>.96
   const reset=m.state!==s||t<m.time||t-m.time>.4||m.queen!==s.queen
   const dt=reset?0:Math.max(0,t-m.time)
   if(reset)Object.assign(m,{state:s,queen:s.queen,follow:null,wave:i*2,travel:0,neck:null})
   m.time=t
   const active=i===s.active,side=i-1,phase=2*PI*i/3,patrol=patrolPath(s,i,orbitTime)
   const parent=s.queen?root:world
   if(g.parent!==parent)parent.add(g)
   const pulse=sin(3*t+phase)
   const score=s.label?s.motion:null
   let weight=active?1:0
   const exchange=s.swap&&s.exchange&&(i===s.previous||i===(s.previous+1)%3)?snakeExchange(s,i,t):null
   if(exchange)weight=exchange.weight
   else if(s.swap){
    const u=(t-s.swap)/1.16
    weight=i===s.previous?1-smooth(u/.85):i===(s.previous+1)%3?smooth((u-.15)/.85):0
   }
   let scale=.69+.31*weight
   let a=patrol.r*sin(patrol.a),b=patrol.r*cos(patrol.a),angle=patrol.a+patrol.sign*PI/2
   function blend(px,pz,w){
    a+=(px-a)*w;b+=(pz-b)*w
   }
   if(exchange){
    a=exchange.x;b=exchange.z
    if(exchange.theta!=null){patrol.a=exchange.theta;angle=patrol.a+patrol.sign*PI/2}
   }else blend(e.x,e.z,weight)
   angle=turn(angle,e.angle,weight)
   const intro=trio?.heads[i],poseWeight=trio?1-trio.release:0
   if(intro){
    const side=[0,1,-1][i],offset=side*3.12,depth=i?-.7:0
    blend(e.x+offset*cos(e.angle)+depth*sin(e.angle),e.z-offset*sin(e.angle)+depth*cos(e.angle),poseWeight)
    angle=turn(angle,e.angle-side*.43+(i?.16:.05)*sin(t*3+phase),poseWeight)
    scale+=((i?.92:1.13)-scale)*poseWeight
   }
   if(s.transition&&!s.queen){
    const age=t-s.transition,f=smooth((age-.55)/2.1)
    const r=(active?Math.hypot(s.from.x,s.from.z):patrol.r)*(1-f)
    const start=active?Math.atan2(s.from.x,s.from.z):patrolPath(s,i,s.transition).a
    const theta=start+patrol.sign*(f*2.4+sin(PI*f)*.23)
    a=r*sin(theta);b=r*cos(theta)
    scale*=1-.997*smooth((age-2.06)/.59)
   }
   const dive=active&&s.label==='地穿ち'

   const distance=reset?0:Math.hypot(a-m.a,b-m.b)
   const moving=Math.min(1,distance/(dt*4.5||1))
   if(!reset&&distance>.001&&(!active||s.swap||s.slither)&&!s.queen&&!trio)
    angle=turn(angle,Math.atan2(a-m.a,b-m.b),moving)
   if(active&&score?.radius&&age>=score.keys[0].at&&age<=score.keys.at(-1).at)
    angle=snakeRoutePoint(score,age).yaw
   const tracking=active&&!score&&!s.queen&&!trio&&!s.swap
   const deltaYaw=reset?0:turn(m.yaw,angle,1-Math.exp(-dt*(active?12:9)))-m.yaw
   m.yaw=reset?angle:m.yaw+(tracking?Math.max(-4.6*dt,Math.min(4.6*dt,deltaYaw)):deltaYaw)
   m.a=a;m.b=b
   m.travel+=(moving-m.travel)*(1-Math.exp(-dt*(moving>m.travel?9:3)))
   m.wave+=dt*(1.45+m.travel*3.9)+Math.min(distance,.75)*.6
   const wave=m.wave,travel=m.travel
   angle=m.yaw
   let open=0,pitch=0,headYaw=.16*cos(wave)
   const strikes=(score?.keys||[]).filter(q=>q.actor===i)
   for(const q of strikes){
    const u=age-q.at
    open=Math.max(open,smooth((u+.36)/.23)*(1-smooth((u+.03)/.23)))
   }
   if(intro){
    open=Math.max(intro.open*.92,intro.strike)*poseWeight
    pitch+=(-.42*intro.open+.27*intro.strike)*poseWeight
   }
   const pulseHit=open
   if(s.queen){
    a=b=0;scale=.69*rise;angle=0
    pose(queenGuide(e,t,i,m,dt,strikes,pulseHit),dt,false,false,null,true)
   }else{
    if(dive&&age>=score.rise&&m.exit!==score){
     m.exit=score;m.follow=null;angle=score.dir;m.yaw=angle
    }
    const rest=trailPose(m,a,b,angle,scale,i)
    if(weight<1&&(!s.transition||t-s.transition<1.51)){
     const {a:theta,r,sign}=patrol
     const step=2*Math.asin(.48*scale/(2*r))
     for(let j=6;j<rest.length;j++){
      const arc=theta-sign*(j-5)*step
      const v=V((sin(arc)-sin(theta))*r/scale,rest[j].y,(cos(arc)-cos(theta))*r/scale)
      rest[j].lerp(v.applyAxisAngle(up,-angle),(1-weight)*(1-poseWeight)*(s.transition?1-smooth((t-s.transition-.51)):1))
     }
    }
    if(intro){
     // Follow a curled path under each seal, drawn tight at the base of the neck.
     const sign=i===2?-1:1
     for(let j=6;j<rest.length;j++){
      const arc=(j-5)*.39,r=1.12+(j-5)*.018
      const v=V(sign*r*(1-cos(arc)),rest[j].y,-r*sin(arc)-.052*(j-5))
      rest[j].lerp(v,poseWeight)
     }
    }
    easeSpine(rest,travel,wave,intro?(1-intro.rise)*poseWeight:s.transition?.94*smooth((t-s.transition)/.52):0)
    let pts=rest.map(p=>p.clone()),fixed=true,underground=false
    if(intro){
     const lift=intro.open*poseWeight,lunge=intro.strike*poseWeight
     pts[0].add(V(.18*sin(t*5+phase)*lift,.68*lift-.61*lunge,-.52*lift+1.41*lunge))
     pts[1].add(V(0,.42*lift-.46*lunge,-.36*lift+1.02*lunge))
     anchorNeck(pts,rest)
    }
    if(active&&score){
     // Head and base of neck lead the strike, the next links follow in sequence.
     const local=(side,y,front)=>V(side,y,front).applyAxisAngle(up,score.a-angle)
     for(const key of score.keys)if(key.actor===i&&key.kind==='bite'){
      const u=age-key.at,coil=smooth((u+.57)/.29)*(1-smooth((u+.28)/.2))
      const strike=smooth((u+.26)/.26)*(1-smooth((u-.07)/.32))
      if(u<-.57||u>.41)continue
      fixed=false
      pts[0].add(V(-key.side*.42,.61,-.78).multiplyScalar(coil)).lerp(local(key.side,.68,key.front-.38),strike)
      pts[1].lerp(local(key.side*.59,1.04,key.front*.49),strike)
      pts[2].lerp(local(key.side*.25,.67,.24),strike)
      pitch+=.36*strike-.22*coil
      open=Math.max(open,smooth((u+.42)/.26)*(1-smooth((u+.04)/.105)))
     }
     if(score.id==='大蛇落とし'){
      fixed=false
      const w=smooth(age/1.04)*(1-smooth((age-score.contact-.12)/1.05))
      const swing=smooth((age-score.release)/(score.contact-score.release)),arc=1.72*(1-swing)
      const reach=score.reach-.54
      for(let j=0;j<=22;j++){
       const f=1-j/22
       pts[j].lerp(local(.47*sin(f*PI)*(1-swing),.43+reach*.89*f*sin(arc),reach*f*cos(arc)),w)
      }
      pitch-=w*arc*.49
     }
     if(score.id==='蛇尾薙ぎ')sweepPose(pts,score,age,angle)
     if(score.id==='波蛇行'){
      // The moving root is the contact centre. Bring the raised head over it.
      const w=smooth(age/.96)*(1-smooth((age-3.02)/.46))
      headYaw=turn(headYaw,snakeRoutePoint(score,age).yaw-angle,w)
      pts[0].x*=1-w;pts[0].z*=1-w
      anchorNeck(pts,rest)
     }
     if(score.id==='蛇牢'){
      fixed=false
      const u=Math.min(1,Math.max(0,(age-1.06)/3.56))
      const w=smooth(age/1.06)*(1-smooth((age-4.62)/.82))
      const theta=score.rot+u*3.8*PI
      for(let j=0;j<pts.length;j++){
       const r0=4.45-4.02*u
       const radius=Math.sqrt(r0*r0+2*.337*j*.53)
       const arc=theta-(radius-r0)/.337
       const v=V(score.x+radius*sin(arc)-a,.41+.51*Math.exp(-j*.52),score.z+radius*cos(arc)-b).applyAxisAngle(up,-angle)
       pts[j].lerp(v,w)
      }
      const head=snakeRoutePoint(score,age)
      const pos=V(head.x-a,.92,head.z-b).applyAxisAngle(up,-angle)
      pts[0].copy(rest[0]).lerp(pos,w)
      const toward=Math.atan2(x-head.x,z-head.z)
      const gaze=head.yaw+Math.max(-.46,Math.min(.46,turn(head.yaw,toward,1)-head.yaw))
      headYaw=turn(headYaw,gaze-angle,w)
      pitch+=.13*w
     }
     if(score.id==='妖蛇砲'||score.id==='毒雨'||score.id==='毒沼'){
      fixed=false
      const rain=score.id==='毒雨',beam=score.id==='妖蛇砲'
      const w=smooth(age/.66)*(1-smooth((t-s.until+.55)/.55))
      const recoil=beam?smooth((age-score.contact+.17)/.17)*(1-smooth((age-score.contact-.11)/.44)):open
      pts[0].lerp(V(.12*sin(wave),rain?3.26:beam?3.64-1.88*recoil:2.75,beam?-1.66+3.18*recoil:-.64+recoil*1.05),w)
      pts[1].lerp(V(.19*cos(wave),beam?3.08-1.56*recoil:1.86,beam?-1.93+2.95*recoil:-1.19),w)
      pitch+=w*(rain?-1.49:beam?-.39+.51*recoil:-.32);open=Math.max(open,w*.8)
     }
     if(dive){
      fixed=false;underground=true
      const out=breach(score,age,rest,angle)
      const settle=smooth((age-score.land)/.93)
      if(settle>0){
       underground=false
       const curve=new T.CatmullRomCurve3(out)
       pts=rest.map((v,j)=>curve.getPointAt(j/53).lerp(v,settle))
      }else pts=out
      const u=Math.min(1,(age-score.rise)/(score.land-score.rise))
      const slope=6.9*PI*(u<.5?cos(PI*u):-sin(2*PI*(u-.5)))
      const chin=smooth((u-.66)/.32)
      pitch=u<0?1.35*smooth(age/.53):(-Math.atan2(slope,8)*(1-chin)-.23*chin)*(1-settle)

     }
    }
    if(!fixed&&['双牙乱舞','毒雨','毒沼','妖蛇砲'].includes(score.id)){
     anchorNeck(pts,rest);fixed=true
    }
    const neckYaw=pose(pts,dt,fixed,underground)
    if(active&&score?.id==='蛇牢'&&age>=1.06&&age<=4.62){
     const diff=turn(neckYaw,headYaw,1)-neckYaw
     headYaw=neckYaw+Math.max(-.46,Math.min(.46,diff))
    }
   }
   g.visible=!intro||intro.age>0
   const sink=intro?-(1-smooth(intro.age/.67))*1.22:0
   g.position.set(a,sink,b);g.scale.setScalar(Math.max(.001,scale));g.rotation.y=angle
   g.rotation.x=collapse*.24
   o.rotation.set(.13+.063*pulse+pitch,headYaw,.08*sin(wave-.3))
   jaw.rotation.x=.08+open*.74+.046*pulse
   if(i===2){castCannon(e,s,t,o);drawVenom(s,t,o)}
   jewel.visible=poseWeight>.5||!!s.queen||active||s.next-t<3&&i===(s.active+1)%3&&sin(17*t)>0
   jewel.scale.y=.25+.053*pulse
  })
 }
 const frozen=new Map()
 function petrify(actor,on){
  if(on&&!frozen.size)actor.traverse(o=>{
   if(o.isMesh){frozen.set(o,o.material);o.material=stone}
  })
  if(!on&&frozen.size){
   for(const [obj,mat] of frozen)obj.material=mat
   frozen.clear()
  }
 }
 return {draw,actor,petrify,sampleCoils}
}
