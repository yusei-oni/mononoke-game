// Kongo. Author in turnaround pixels, +Z toward the frontal camera.
function Kongo(T,map){
 const root=new T.Group(),group=(name,parent=root)=>{
  const g=new T.Group();g.name=name;parent.add(g);return g
 }
 const body=group('Kongo'),head=group('Head',body),shield=group('Shield'),spear=group('Spear')
 const mat=(color,metalness=0,roughness=.78,texture=null)=>new T.MeshStandardMaterial({color,metalness,roughness,map:texture,side:T.DoubleSide})
 const silk=mat(0xfffafa,0,.86,map),metal=mat(0xfffaff,.32,.44,map),gold=mat(0xe59835,.52,.36),black=mat(0x281d20,.25),red=mat(0x98271c),hair=mat(0x211718),skin=mat(0xd28755),ivory=mat(0xffdfb5)
 const {sin,cos,PI,abs,pow}=Math,clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
 const batches=new Map()
 let part=body
 // Weld vertices within each surface, split normals at the edges of plates.
 function grid(m,n,h,point){
  if(!batches.has(part))batches.set(part,new Map())
  const set=batches.get(part)
  if(!set.has(m))set.set(m,{p:[],uv:[],ix:[]})
  const {p,uv,ix}=set.get(m)
  for(let j=0;j<=h;j++)for(let i=0;i<=n;i++){
   const [x,y,z,u=1,v=1]=point(i/n,j,i),a=p.length/3
   p.push(x,964-y,z);uv.push(u/1536,1-v/1024)
   if(i&&j)ix.push(a-n-2,a-1,a-n-1,a-n-1,a-1,a)
  }
 }
 const power=(x,e)=>Math.sign(x)*pow(abs(x),e)
 // Rows: height, half width, depth, lateral and depth offsets, profile exponent.
 function loft(rows,m=metal,uv=null,n=10,deform=null){
  for(const s of [1,-1])grid(m,n,rows.length-1,(t,j)=>{
   const [y,w,d,x=0,z=0,e=1]=rows[j],a=(t-.5)*PI
   const X=x+s*w*power(sin(a),e),Z=z+s*d*power(cos(a),e)
   const p=deform?deform(X,y,Z,s,j):[X,y,Z]
   return [...p,...(uv?uv(...p,s,j):[s>0?235+x+.965*(X-x):889-x-.965*(X-x),y])]
  })
 }
 function cord(points,m,n=7){
  const vs=points.map(p=>new T.Vector3(...p)),cross=new T.Vector3(0,0,1)
  const basis=vs.map((p,i)=>{
   const dir=vs[Math.min(i+1,vs.length-1)].clone().sub(vs[Math.max(i-1,0)]).normalize()
   if(abs(cross.dot(dir))>.99)cross.set(1,0,0)
   const a=dir.clone().cross(cross).normalize()
   cross.copy(a).cross(dir).normalize()
   return [a,cross.clone()]
  })
  grid(m,n,vs.length-1,(t,j)=>{
   const r=points[j][3],a=t*2*PI
   return vs[j].clone().addScaledVector(basis[j][0],r*cos(a)).addScaledVector(basis[j][1],r*sin(a)).toArray()
  })
 }

 const front=(x,y)=>[235+x,y]
 part=head
 // Brow, sockets, cheekbones, mouth and squared chin.
 loft([[70,1,1],[82,23,26],[94,26,32],[102,26,34],[107,26,32],[113,25.5,34],[119,25,34],[123,24.7,34],[128,24,33],[133,23,30,0,2],[139,18,22,0,10],[146,11,12,0,19],[150,5,5,0,25],[151,0,0,0,25]],silk,
 (x,y,z,s)=>s>0?[235+x,y]:[550-z,Math.min(143,y)],24,
 (x,y,z,s,j)=>[x,y,z+(s>0?([0,0,0,1,4,7,9,9,3,2,1,1,0,0][j]*Math.exp(-x*x/21)-2*Math.exp(-((abs(x)-13)**2)/30)*(j===4)):0)])
 for(const s of [-1,1]){
  loft([[105,1,1,29*s],[109,5,5,30*s],[117,4,5,29*s],[126,2,2,27*s],[127,0,0,26*s]],silk,(x,y)=>[235+x,y])
  cord([[s*24,95,12,5],[s*26,109,12,3],[s*25,121,15,.1]],hair)
 }
 loft([[55,0,0,0,-5],[64,24,25,0,-6],[76,34,36,0,-5],[88,35,38,0,-5],[102,31,27,0,-7],[117,28,23,0,-14],[133,17,12,0,-19],[135,0,0,0,-20]],silk,
 (x,y,z,s)=>s<0?[890-x*.78,clamp(y,76,120)]:[235+x*.81,clamp(y,73,84)])
 for(let j=0;j<3;j++)for(let i=0;i<13;i++){
  const a=(i+j*.47)*2*PI/13,X=sin(a),Z=cos(a),r=16+j*7,y=70+j*12
  cord([[X*r,y+5,Z*r-8,8],[X*(r+5),y,Z*(r+5)-10,7],[X*(r+10)-Z*6,y-5,Z*(r+10)-9,4],[X*(r+12)-Z*10,y-13+4*sin(i*7),Z*(r+12)-14,.1]],i%3?hair:black)
 }
 cord([[5,80,25,1],[2,74,32,4],[-2,72,35,5],[-6,75,37,5],[-10,82,38,4],[-14,100,36,.1]],gold)
 part=group('chest',body)
 loft([[116,21,23],[144,25,29],[174,28,31],[202,51,43],[223,49,44]],silk,(x,y)=>[235+clamp(x,-21,21),clamp(y,151,189)])
 for(const [y,d,m] of [[139,4,gold],[142,62,black]]){
  grid(m,24,1,(t,j)=>{const a=.57+(2*PI-1.14)*t;return [(58-12*j)*sin(a),y+d*j,(51-10*j)*cos(a)]})
 }
 loft([[157,28,30],[178,76,49],[200,99,62],[241,105,72],[275,94,65],[310,80,53],[345,69,50],[396,68,49]],metal,null,18)
 for(const s of [-1,1]){
  cord([[s*48,191,55,3],[s*53,203,60,6],[s*51,222,64,3],[s*54,246,67,4],[s*55,251,68,7],[s*55,281,71,9],[s*55,282,71,0]],red,10)
  cord([[s*54,240,68,5],[s*54,245,68,5]],gold)
 }
 part=group('waist',body)
 for(let i=0;i<4;i++){
  const y=338+i*13
  loft([[y,74,54],[y+4,82,61],[y+11,81,61],[y+16,73,55]],silk,front,16)
 }
 loft([[345,25,6,0,60,.12],[349,27,8,0,60,.1],[388,27,8,0,60,.1],[391,25,6,0,60,.1]],metal,front)

 // Trouser folds, greaves, sabatons and hip armour.
 part=group('hips',body)
 loft([[377,67,53],[449,90,61],[505,85,60],[531,0,0]],black)
 for(const s of [-1,1]){
  const mirror=rows=>rows.map(([y,w,d,x,z,e])=>[y,w,d,s*x,z,e])
 part=group('thigh'+s,body)
  loft(mirror([[431,42,49,46],[530,49,58,54],[610,55,56,69],[682,63,63,73],[722,66,64,73],[747,58,57,77],[764,41,45,83],[791,29,29,91]]),silk,front,12)
 part=group('shin'+s,body)
  loft(mirror([[749,22,29,93],[759,35,42,94],[780,31,39,96],[796,37,39,98],[806,34,37,98],[846,24,28,96],[869,20,25,96],[877,25,29,96],[885,22,29,96],[908,27,32,97]]),metal,(x,y,z,b)=>[235+s*(88+(abs(x)-96)*.66),y],12)
 part=group('boot'+s,body)
  loft(mirror([[878,19,24,96],[892,27,35,98,6],[907,30,43,99,11],[919,29,53,100,19],[939,32,63,105,27,.7],[945,37,66,109,30,.6],[956,39,69,110,32,.55],[963,39,69,110,32,.55],[964,0,0,110,32]]),metal,(x,y,z,b)=>b>0?[235+s*(94+(y-890)*.18+(abs(x)-105)*.49),y]:[889-s*(98+(abs(x)-106)*.37),y])
  for(const [y,w,z] of [[896,27,37],[917,29,61],[940,32,86]]){
   grid(gold,12,1,(t,j)=>[s*101+w*sin((t-.5)*PI),y+j*6+11*abs(t-.5),z+14*cos((t-.5)*PI)+6*j])
  }
  // The split cloak wraps forward at the hips. The print meets across the back.
 part=group('cloth'+s,body)
  grid(silk,28,10,(t,j)=>{
   const f=j/10,a=t*2.08,r=75+123*f,fold=sin(t*23)*f*5
   const x=5*f+(r+fold)*sin(a),z=-(60+57*f+fold)*cos(a)
   const y=388+379*f+f*(5*sin(t*9)+9*t)
   return [s*x,y,z,889-s*(5*f+(58+97*f)*sin(t*1.52)),Math.min(762,y)]
  })
 part=group('skirt'+s,body)
  for(const [y0,y1,a0,a1,r0,r1] of [[390,627,.42,1.45,79,137],[389,575,.53,1.62,88,132],[391,550,.79,1.66,94,134]]){
   grid(metal,8,4,(t,j)=>{
    const f=j/4,a=a0+t*(a1-a0),x=(r0+(r1-r0)*f)*sin(a),y=y0+(y1-y0-24*t)*f
    return [s*x,y,(67+31*f)*cos(a),235+s*x,y]
   })
   cord(Array.from({length:9},(_,i)=>{const a=a0+i*(a1-a0)/8;return [s*r1*sin(a),y1-i*3,98*cos(a),2.6]}),gold)
  }
  cord([[s*44,387,56,5],[s*55,414,71,4],[s*55,425,76,8],[s*58,474,83,11],[s*58,475,83,0]],red)
  // Arms and gloves
 part=group('upper'+s,body)
  loft(mirror([[184,24,32,97],[224,40,43,113],[269,39,42,125],[301,39,40,128],[318,34,37,136],[336,26,29,146],[368,24,25,153]]),silk,(x,y)=>[235+s*(125+clamp(y-290,0,55)*.39+(abs(x)-(125+clamp(y-290,0,55)*.39))*.56),y])
 part=group('forearm'+s,body)
  loft(mirror([[336,17,23,158],[351,34,37,157],[369,36,38,158],[390,31,34,161],[421,21,24,164],[430,23,26,166],[437,19,23,166],[444,22,26,166],[456,22,25,166]]),metal,(x,y)=>[235+s*((y<345?165:y<400?153:166)+(abs(x)-160)*.47),y])
 part=group('hand'+s,body)
  loft(mirror([[448,17,23,166],[470,20,26,165],[490,17,22,167],[501,12,19,168],[506,0,0,168]]),metal,(x,y)=>[235+s*(166+(abs(x)-166)*.28),y])
  for(let i=0;i<4;i++){
   const z=i*10-16,y=524+6*sin(i)
   cord([[s*173,482,z,6],[s*174,502,z,6],[s*171,514,z,5]],black)
   cord([[s*171,513,z,5],[s*162,y-4,z,5],[s*149,y,z,4],[s*147,y,z,0]],skin)
  }
  cord([[s*157,465,16,8],[s*145,480,20,7],[s*142,493,20,6]],black)
  cord([[s*142,492,20,6],[s*140,505,16,5],[s*141,508,16,0]],skin)
 }
 part=group('apron',body)
 grid(metal,12,8,(t,j)=>{
  const x=(t-.5)*(85+j*4.5),y=391+j*19.6
  return [x,y,68+3*j-x*x/240,235+x,y]
 })
 part=group('rightPlate',body)
 loft([[174,3,4,-119],[187,25,39,-115],[201,34,49,-115],[229,39,52,-122],[256,42,54,-130],[290,43,57,-143],[303,35,46,-142],[306,0,0,-142]],metal,(x,y)=>[235+clamp(x,-113-(y-174)*.54,-92-(y-174)*.27),clamp(y,195,298)])
 // Lion mask. Project its profile on the inner shell and carve the muzzle
 // in lateral elevation, facing the wearer's left.
 part=group('lion',body)
 loft([[136,1,3,106],[149,25,31,107],[169,45,53,110],[192,55,62,119],[214,56,62,120],[237,45,56,122],[260,40,48,126],[282,33,46,132],[300,27,38,132],[305,0,0,132]],metal,(x,y,z,b)=>[b===1?235+clamp(x,76,y<160?111:y<189?143:165):889-clamp(x,85,y<160?104:149),clamp(y,150,295)],14,
 (x,y,z)=>[Math.min(x,137),y,z])
 const mask=[[152,11,144],[165,40,156],[185,56,169],[198,61,175],[206,63,171],[215,62,178],[224,59,177],[232,57,164],[247,52,157],[261,47,163],[273,35,163],[282,16,147]]
 grid(metal,22,mask.length-1,(t,j)=>{
  const [y,w,r]=mask[j],z=(.5-t)*2*w
  return [r-37*pow(abs(2*t-1),4)+1.6*cos(t*28),y,z,576-z*.95,y]
 })
 for(const s of [-1,1]){
  for(let i=0;i<4;i++){
   const y=175+i*22
   cord([[129,y,s*42,6],[124,y-6,s*51,7],[113,y,s*58,5],[102,y-11,s*54,.2]],gold)
  }
  cord([[172,227,s*16,3],[172,237,s*15,.1]],ivory)
 }

 part=shield
 const outline=[[370,0],[398,118],[534,118],[548,107],[598,107],[611,118],[963,118]]
 const ridge=x=>36-.26*abs(x)
 for(const s of [-1,1]){
  for(const face of [1,-1])grid(face>0?metal:black,5,6,(t,j)=>{
   const [y,w]=outline[j],x=s*w*t
   return [x,y,ridge(x)-14*(1-face),1239+x*.988,y]
  })
  grid(gold,1,6,(t,j)=>{
   const [y,w]=outline[j]
   return [s*w,y,ridge(w)-28*t]
  })
  grid(gold,1,1,(t,j)=>[s*118*t,963,ridge(118*t)-j*28])
  for(const y of [625,673,718]){
   grid(metal,6,4,(t,j)=>{
    const x=s*t*116,v=y+t*91+j*3-6
    return [x,v,ridge(x)+[.1,2,5,2,.1][j],1240+x,v]
   })
  }
  grid(metal,1,2,(t,j)=>{
   const x=s*32*t,y=[396+86*t,482,569-87*t][j]
   return [x,y,ridge(x)+(j===1?28*(1-t):1),1240+x,y]
  })
  cord([[s*49,493,-7,9],[s*46,493,-116,8],[0,493,-116,8]],black)
  cord([[s*66,568,-13,12],[s*52,568,-62,12],[0,568,-65,12]],black)
 }
 part=spear
 loft([[198,11,11],[213,10,10],[246,15,15],[261,14,14],[302,9,9],[304,8,8],[871,8,8],[876,10,10],[958,8,8],[964,0,0]],metal,(x,y)=>[1453+.83*x,y],8)
 for(const s of [-1,1])grid(metal,4,5,(t,j,i)=>{
  const y=[53,107,150,168,183,202][j],w=[0,16,22,23,14,10][j],x=s*(2*t-1)*w
  return [x,y,s*[0,4,12,4,0][i]*w/22,1453+x*.93,y]
 })
 for(const y of [210,236,292,364,380,478,488,633,644,874,881,937])cord([[0,y,0,10],[0,y+6,0,10]],gold,12)
 part=group('streamer',spear)
 for(let k=0;k<2;k++){
  const path=k?[10,23,40,50,44,31,40,56,51,36,50]:[10,29,47,60,53,37,29,43,35,22,26]
  grid(silk,5,30,(t,j)=>{
   const f=j/30,i=Math.min(9,Math.floor(f*10)),x=path[i]+(path[i+1]-path[i])*(10*f-i)+(t-.5)*(14+10*sin(f*PI))*(1-f**6)
   return [x,256+(350+25*k)*f,14*sin(f*12+t*2)+k*16-6,1470+t*10,280+t*18+f*7]
  })
 }
 for(const [parent,set] of batches)for(const [material,{p,uv,ix}] of set){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(ix);g.computeVertexNormals()
  parent.add(new T.Mesh(g,material))
 }
 // Closed hands use the weapon grip as local origin and local Y along the shaft.
 const fists=[-1,1].map(s=>{
  const fist=group('grip'+s,body)
  function pad(x,y,z,w,h,d,m){
   const o=new T.Mesh(new T.SphereGeometry(1,10,7),m)
   o.position.set(x,y,z);o.scale.set(w,h,d);fist.add(o)
  }
  pad(0,0,-13,30,32,20,black)
  for(let i=0;i<4;i++){
   pad(-8,17-i*11,10,19,7,12,black)
   pad(8,17-i*11,14,10,6,7,skin)
  }
  pad(19,15,3,10,15,16,black);pad(16,18,14,8,9,9,skin)
  return fist
 })
 return {root,body,head,shield,spear,fists}
}

// Motion is sampled from absolute clip time, including when scrubbing backwards.
// Authored seconds per real second. The two guard windows use battle time.
const kongoCounter={radius:2.85,perfectScale:1.5,power:62}
const kongoTempo={walk:1.2,combo:1.5,plant:.18,release:1.4,impact:1.65}
const kongoHits=[.34,.84,1.34,1.84,2.76]
const kongoEdges=[0,.54,1.035,1.54,2.05,3.8]
function kongoMotion(T,model){
 const {body,shield,spear,fists}=model, P=Object.fromEntries(body.children.map(o=>[o.name,o]))
 const v=(...a)=>new T.Vector3(...a),rot=(...a)=>new T.Quaternion().setFromEuler(new T.Euler(...a))
 const {sin,cos,PI,max,min,sqrt}=Math
 const streamer=spear.getObjectByName('streamer')
 const ribbon=streamer.children[0].geometry.attributes.position,rest=ribbon.array.slice()
 function place(o,p,q,origin=v()){
  o.quaternion.copy(q)
  o.position.copy(p).sub(origin.clone().multiply(o.scale).applyQuaternion(q))
 }
 function segment(o,a,b,p,q){
  const dir=q.clone().sub(p),axis=b.clone().sub(a)
  o.scale.set(1,dir.length()/axis.length(),1)
  place(o,p,new T.Quaternion().setFromUnitVectors(axis.multiply(o.scale).normalize(),dir.normalize()),a)
 }
 function joint(a,b,pole,L,R){
  const n=b.clone().sub(a),d=n.length();n.normalize()
  const u=min(d,(d*d+L*L-R*R)/(2*d))
  return a.clone().addScaledVector(n,u).addScaledVector(pole.addScaledVector(n,-pole.dot(n)).normalize(),sqrt(max(0,L*L-u*u)))
 }
 function sample(id,t,only=-1){
  const skill=id==='skill',guard=id==='guard'||id==='perfect'||id==='just',attack=id==='combo'
  const moving=id==='walk'||id==='braceWalk'
  const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
  const ramp=(a,b)=>smooth((t-a)/(b-a))
  const pulse=(a,b,c,d)=>ramp(a,b)*(1-ramp(c,d))
  const wave=t*PI*2/(id==='walk'?1.16:id==='braceWalk'?1.7:guard?2.4:attack?kongoEdges.at(-1):3.2)
  const flutter=wave*(moving?2:attack?6:guard?3:5)
  const breath=id==='idle'?sin(wave):0
  let hit=0,load=0,high=0,low=0,bash=0,step=0,lag=0,lift=0
  if(attack)kongoHits.forEach((h,i)=>{
   if(only>=0&&i!==only)return
   const wind=[.17,.17,.20,.19,.5][i],speed=[.16,.19,.17,.18,.21][i],finish=i===4
   const h0=h-speed,recover=finish?.63:.31
   const w=pulse(h0-wind,h0,h0,h),f=pulse(h0,h,h+(finish?.14:.06),h+recover)
   const strength=[.74,.84,1,.88,1][i]
   load+=w*strength
   if(i===2)bash=f
   else hit+=f*strength
   if(i===1)high=w+f
   if(i===3)low=w+f
   if(finish){step=pulse(2.53,2.77,3.07,3.67);lift=pulse(2.49,2.63,2.65,2.755)+pulse(3.07,3.25,3.31,3.67)}
   lag+=pulse(h0+.073,h+.085,h+.133,h+recover+.06)*strength
  })
  const plant=guard?pulse(0,kongoTempo.plant,1.78,2.38):skill?pulse(0,.36,2.48,3.15):id==='braceWalk'?1:0
  const raise=guard?pulse(0,.075,.085,kongoTempo.plant):skill?pulse(0,.14,.15,.36):0
  const recoil=guard?pulse(.82,.91,.94,1.22)*(id==='guard'?1:.42):0
  const charge=skill?pulse(.4,1.14,1.185,1.44):0
  if(skill){hit=pulse(1.185,1.44,1.66,2.32);step=pulse(1.2,1.44,1.77,2.52);load=charge}
  const stride=moving?cos(wave)*(id==='walk'?104:48):0
  const cy=568-44-28*load-24*hit-38*plant-14*bash-22*low-13*recoil+4*breath+(moving?14*sin(wave)**2:0)
  const cz=54*hit+65*bash-46*load+57*step-25*recoil
  const yaw=-.38-.41*load+.82*hit-.36*bash+.25*plant+.0009*stride
  const lean=.12+.27*hit+.13*bash+.07*load+.12*plant+.09*low-.12*recoil
  const base=v(-22*load+19*hit,cy,cz),waist=v(0,568,0),q=rot(lean,yaw,-.06*load,'YXZ')
  const chest=p=>p.sub(waist).applyQuaternion(q).add(base)
  place(P.chest,base,q,waist)
  place(P.Head,chest(v(0,817,0)),rot(.035+lean*.26,yaw*.18,0),v(0,817,0))
  for(const name of ['hips','waist','apron'])place(P[name],base,rot(name==='apron'?-.33-.23*plant:.04,yaw*.43,0),waist)
  // Shield centre of mass trails the torso. Anchor the lower edge during guard.
  const angle=.24-.2*plant+.29*lag+.13*load*(1-plant)-.2*bash
  const tilt=-.09*(1-plant)+.11*raise-.14*bash
  const sq=rot(tilt,angle,0,'YXZ')
  shield.scale.setScalar(1.232)
  const bottom=v(135-(skill?12:69)*plant+22*load*(1-plant)+32*lag,48*(1-plant)+92*raise+8*breath+19*bash+15*load*(1-plant),358+153*bash-48*load*(1-plant)+42*lag+30*plant-24*recoil)
  place(shield,bottom,sq,v(0,1,0))
  const left=v(0,471,-116).multiply(shield.scale).applyQuaternion(sq).add(shield.position)
  // The right shoulder leads the point. Keep the grip fixed on the shaft.
  const shoulder=chest(v(-114,747,0))
  const grip=shoulder.clone().add(v(-63+32*hit,-159+120*hit+(33+47*hit)*high-93*low+18*charge,102+169*hit-(skill?133:105)*load-62*bash))
  const pitch=.18-.15*hit+.12*high-.27*low+.2*raise+.18*bash-.14*charge+.017*breath
  const shaft=rot(PI/2-pitch,.095+.018*high-.06*load,0,'YXZ')
  spear.scale.set(1.25,1.53,1.25)
  place(spear,grip,shaft,v(0,332,0))
  const tip=v(0,911,0).multiply(spear.scale).applyQuaternion(shaft).add(spear.position)
  // Keep the ribbon under gravity in spear space, with drag on the forward stroke.
  for(let i=0;i<ribbon.count;i++){
   const x=rest[i*3],y=rest[i*3+1],z=rest[i*3+2],f=Math.max(0,(708-y)/375)
   ribbon.setXYZ(i,x*.27+f*26*sin(flutter+9*f),708-(708-y)*(.46+.51*hit),z+292*f*(1-.78*hit)+f*18*sin(flutter+wave+7*f))
  }
  ribbon.needsUpdate=true
  for(const s of [-1,1]){
   const l=s===1,hand=l?left:grip,sh=l?chest(v(114,747,0)):shoulder
   // A fixed pole can line up with the cocked spear arm. Build the bend
   // plane from the wrist trajectory: elbow behind on draw, down on thrust.
   const pole=v(s*.72,-1,-.48)
   if(!l&&(skill||attack)){
    const axis=hand.clone().sub(sh)
    const bend=v(0,-axis.z,axis.y).normalize()
    bend.x=-.48
    pole.lerp(bend,attack?1:pulse(.36,.65,2.49,2.85))
   }
   const elbow=joint(sh,hand,pole,133,155)
   segment(P['upper'+s],v(s*114,747,0),v(s*146,625,0),sh,elbow)
   segment(P['forearm'+s],v(s*150,625,0),v(s*166,488,0),elbow,hand)
   const plate=l?P.lion:P.rightPlate
   place(plate,sh,q.clone().slerp(P['upper'+s].quaternion,.34),v(s*114,747,0))
   const fist=fists[l?1:0]
   place(fist,hand,l?sq.clone().multiply(rot(0,0,-PI/2)):shaft)
   const hip=base.clone().add(v(s*60,-28,0)),up=moving?max(0,s*sin(wave))*43:l?lift*54:0
   const foot=v(s*(138+15*plant),up,s*103+(l?112*step:0)-s*stride)
   const ankle=foot.clone().add(v(0,76,0))
   const knee=joint(hip,ankle,v(s*.48,0,1),313,134)
   segment(P['thigh'+s],v(s*46,540,0),v(s*90,197,0),hip,knee)
   segment(P['shin'+s],v(s*93,197,0),v(s*96,76,0),knee,ankle)
   place(P['boot'+s],foot,rot(0,l?.12:-.47,0),v(s*98,0,0))
   place(P['cloth'+s],base,rot(.25+.18*hit+.1*load+.0007*s*stride,yaw*.27,s*.055),waist)
   place(P['skirt'+s],base,rot(-.15-(l?.25:.05)-.17*plant+.001*s*stride,yaw*.28,s*.24),waist)
  }
  return {tip,shaft,charge,skill,only,defending:id==='braceWalk'||(guard&&t<1.78)}
 }
 return {sample,reset(active){
  for(const o of body.children){
   o.position.set(0,0,0);o.quaternion.identity();o.scale.setScalar(1)
   if(o.name.startsWith('hand'))o.visible=!active
  }
  for(const f of fists)f.visible=active
  ribbon.array.set(rest);ribbon.needsUpdate=true
 }}
}
// Sculpt the apparition in model units. Batch the static relief by finish.
function sculptGuardian(T,nio){
 const shade=0xd88724,gold=0xf5ac39,light=0xffd264,bronze=0xb86313,deep=0x6c2b08,ivory=0xfff3ac
 const groups=new Map()
 const V=(...a)=>new T.Vector3(...a)
 function add(g,c,x=0,y=0,z=0){
  if(!groups.has(c))groups.set(c,{pos:[],idx:[],norm:[]})
  const {pos,idx,norm}=groups.get(c),offset=pos.length/3
  g.translate(x,y,z)
  const p=g.attributes.position
  for(let i=0;i<p.array.length;i++)pos.push(p.array[i])
  for(const n of g.attributes.normal.array)norm.push(n)
  for(const i of g.index.array)idx.push(offset+i)
 }
 function oval(c,x,y,z,a,b,d,roll=0,pitch=0){
  add(new T.SphereGeometry(1,12,8).scale(a,b,d).rotateX(pitch).rotateZ(roll),c,x,y,z)
 }
 // Cross sections from the lower attachment up to the insertion.
 function loft(c,rows,n=16){
  const points=[],faces=[]
  rows.forEach(([x,y,z,w,d],i)=>{
   for(let j=0;j<n;j++){
    const a=j*2*Math.PI/n
    points.push(x+w*Math.sin(a),y,z+d*Math.cos(a))
    if(i){
     const k=(i-1)*n+j,l=(i-1)*n+(j+1)%n
     faces.push(k,l,k+n,k+n,l,l+n)
    }
   }
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setIndex(faces);g.computeVertexNormals();add(g,c)
 }
 function cord(c,r,...ps){
  const path=new T.CatmullRomCurve3(ps.map(p=>V(...p)))
  add(new T.TubeGeometry(path,ps.length*3,r,6,false),c)
 }
 // Sash finishes the lower edge of the apparition.
 for(let i=0;i<3;i++)oval(i===1?bronze:light,0,388+i*25,0,148+i*5,24,106+i*5,i===1?-.09:.075)
 oval(light,0,416,109,36,36,17)
 oval(bronze,0,416,120,23,23,12)
 // Ribcage, neck and jaw
 loft(gold,[[0,349,0,1,1],[0,371,0,111,73],[0,456,0,144,92],[0,536,0,141,99],[0,658,-5,207,119],[0,752,0,223,130],[0,800,0,204,107],[0,852,-7,96,84],[0,916,3,70,61],[0,931,0,1,1]],22)
 loft(gold,[[0,846,86,1,1],[0,858,70,45,49],[0,894,39,82,78],[0,960,24,108,97],[0,1021,15,106,100],[0,1081,0,83,80],[0,1100,0,1,1]],18)
 oval(bronze,0,1031,-20,124,101,112)
 oval(bronze,0,1158,-15,64,61,59)
 oval(light,0,1114,-15,65,15,59)
 oval(deep,0,910,120,46,22,9)
 oval(ivory,0,918,128,36,6,5)
 oval(light,0,888,116,30,7,8)
 oval(gold,0,960,122,16,38,17)
 oval(light,0,938,137,25,13,14)
 for(const s of [-1,1]){
  const side=(c,r,...ps)=>cord(c,r,...ps.map(([x,y,z])=>[s*x,y,z]))
  // Swept locks, brows, cheeks and earrings
  for(let j=0;j<4;j++){
   const a=.37*j
   side(bronze,17,[18+28*j,1020-9*j,96-26*j],[47+23*j,1079,65-32*j],[40+13*j,1111,-22-17*j],[20+32*Math.sin(a),1095,-73-21*j])
   side(gold,6,[17+24*j,1081,-106+12*j],[12+21*j,1031,-132+10*j],[10+20*j,967,-105+7*j])
  }
  oval(gold,s*108,954,5,24,46,22,-s*.3)
  add(new T.TorusGeometry(28,7,5,18),light,s*117,903,12)
  oval(deep,s*50,976,112,38,17,10,s*.34)
  oval(ivory,s*48,977,121,25,8,5,s*.34)
  oval(deep,s*42,976,126,5,8,4)
  side(bronze,12,[10,992,131],[45,1007,121],[86,1021,90],[112,1044,42])
  oval(light,s*66,947,98,32,14,14,s*.51)
  side(bronze,5,[25,941,134],[46,924,119],[55,891,99])
  // Broad scapulae, tapered lats, paired spinal muscles and rear deltoid.
  oval(gold,s*102,810,-70,57,133,47,s*.97)
  side(shade,7,[12,846,-90],[8,791,-124],[8,705,-126],[8,652,-118])
  side(light,5,[25,857,-82],[61,823,-118],[114,796,-133],[163,785,-137])
  side(shade,7,[183,760,-145],[148,724,-137],[103,702,-132],[58,652,-126])
  side(shade,6,[203,718,-109],[174,669,-130],[118,617,-136],[69,551,-107])
  side(light,5,[212,809,-116],[247,795,-128],[278,763,-110])
  side(shade,5,[263,750,-118],[284,720,-100],[339,681,-101],[367,663,-72])
  side(light,4,[297,738,-104],[322,715,-109],[354,685,-97])
  side(light,5,[393,686,-66],[415,741,-52],[419,810,-24])
  loft(gold,[[s*55,450,-60,2,2],[s*93,538,-69,48,33],[s*121,632,-80,76,54],[s*145,709,-78,82,59],[s*160,774,-61,61,32],[s*145,800,-60,2,2]])
  oval(gold,s*46,743,-103,44,118,38,s*.29)
  oval(gold,s*33,551,-87,26,141,32,-s*.13)
  oval(gold,s*143,764,-103,85,47,42,s*.34)
  oval(gold,s*228,768,-8,94,90,104,s*.38)
  oval(gold,s*227,775,-79,86,58,53,s*.21)
  oval(gold,s*119,749,93,121,74,67,s*.17)
  for(let j=0;j<3;j++)oval(gold,s*54,640-65*j,105-j*6,52-j*3,39,31,s*.12)
  for(let j=0;j<3;j++)oval(gold,s*(157-12*j),677-44*j,71,49,23,29,s*.64)
  // Triceps sweep out from the shoulder to a distinct elbow, then up to the fist.
  oval(gold,s*305,706,-6,73,131,78,s*1.08)
  oval(gold,s*308,701,-54,48,108,49,s*1.05)
  oval(gold,s*322,736,42,60,108,54,s*1.19)
  loft(gold,[[s*374,606,0,2,2],[s*386,634,0,51,55],[s*398,706,14,77,81],[s*411,780,42,72,74],[s*404,869,73,46,47],[s*403,920,84,38,35],[s*403,933,89,1,1]])
  oval(gold,s*427,757,-14,41,101,32,-s*.13,.33)
  for(let j=0;j<3;j++)oval(j===1?bronze:light,s*405,844+j*19,67+j*6,65-j*3,16,64-j*3,0,.28)
  oval(gold,s*393,951,100,79,78,67)
  for(let j=0;j<4;j++){
   const x=s*(338+j*35),y=997-5*j
   oval(light,x,y,123,21,36,35,s*.18)
   oval(gold,x,y-29,149,21,24,22,s*.18)
   side(light,4,[Math.abs(x),y,91],[361+j*23,956,42],[381+j*13,909,59])
  }
  oval(gold,s*344,940,155,26,49,24,s*.75)
  // Flowing silk stays outside the shoulder blades.
  side(light,16,[94,410,-14],[222,456,-95],[309,550,-130],[272,805,-144],[347,879,-140],[490,808,-103],[551,857,-32],[532,939,14])
  side(bronze,8,[99,389,-12],[238,441,-95],[332,546,-130],[290,800,-144],[348,858,-140],[492,786,-103],[572,857,-32],[532,939,14])
  for(let j=0;j<7;j++){
   const a=.19+j*.207
   oval(light,s*235*Math.sin(a),995+235*Math.cos(a),-95,6,j%2?16:30,6,-s*a)
  }
 }
 add(new T.TorusGeometry(278,7,6,60),ivory,0,995,-55)
 add(new T.TorusGeometry(263,4,5,60),light,0,995,-55)
 for(const [color,{pos,idx,norm}] of groups){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  geo.setIndex(idx)
  const mat=color===ivory?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.18,metalness:.38,roughness:.36})
  nio.add(new T.Mesh(geo,mat))
 }
}
function kongoEffects(T,stage,model,rig){
 const {sin,cos,PI}=Math
 const fx=new T.Group();stage.scene.add(fx)
 const amber=0xffb528,white=0xfff8cf
 function mesh(parent,geo,color,opacity=1){
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1,side:T.DoubleSide}))
  parent.add(m);return m
 }
 // Cache actual spear-tip poses, so the light follows each thrust during
 // hit stop, skipped frames and backwards seeking in the viewer.
 const paths=kongoHits.map((hit,i)=>{
  const start=hit-[.16,.19,.17,.18,.21][i],end=hit+(i===4?.14:.06)
  const points=Array.from({length:17},(_,j)=>rig.sample('combo',start+(end-start)*j/16,i).tip)
  return {start,end,points}
 })
 rig.reset(true)
 const trail=new T.Group();trail.name='SpearTrail';fx.add(trail)
 const glint=mesh(trail,new T.OctahedronGeometry(1),white,.95)
 const strips=[0xffac0c,0xffed78].map((color,i)=>{
  const geo=new T.BufferGeometry(),indices=[]
  for(let j=0;j<16;j++)for(let side=0;side<4;side++){
   const a=4*j+side,b=4*j+(side+1)%4
   indices.push(a,b,a+4,b,b+4,a+4)
  }
  geo.setIndex(indices)
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array(17*4*3),3))
  const o=mesh(trail,geo,color,.5)
  o.renderOrder=2+i;o.frustumCulled=false
  return o
 })
 const point=new T.Vector3()
 function spearTrail(id,t,state){
  const span=.22
  const index=id==='combo'?paths.findIndex(({start,end},i)=>
   (state.only<0||state.only===i)&&t>start&&t<end+span):-1
  trail.visible=index>=0
  if(!trail.visible)return
  const {start,end,points}=paths[index]
  const fade=Math.min(1,(t-start)/.065,1-(t-end)/span)
  const first=Math.max(start,t-span),last=Math.min(t,end)
  glint.position.copy(state.tip);glint.quaternion.copy(state.shaft)
  glint.scale.set(27,62,27).multiplyScalar(fade*(index===4?1.45:1))
  strips.forEach((o,i)=>{
   const pos=o.geometry.attributes.position
   for(let j=0;j<=16;j++){
    const u=j/16,k=(first+(last-first)*u-start)/(end-start)*16,n=Math.min(15,Math.floor(k))
    point.copy(points[n]).lerp(points[n+1],k-n)
    if(j===16)point.copy(state.tip)
    const r=(i?10:34)*u*fade*(index===4?1.4:1)
    const {x,y,z}=point
    pos.setXYZ(j*4,x-r,y,z);pos.setXYZ(j*4+1,x,y+r,z)
    pos.setXYZ(j*4+2,x+r,y,z);pos.setXYZ(j*4+3,x,y-r,z)
   }
   pos.needsUpdate=true;o.material.opacity=(i?.96:.49)*fade
  })
 }
 const ring=mesh(fx,new T.TorusGeometry(1,.021,5,64),amber)
 ring.rotation.x=Math.PI/2
 const field=new T.Group();fx.add(field)
 // Parent stays attached to the shield. Expand the engraving about its center.
 const center=new T.Group(),panel=new T.Group()
 center.name='GuardBloom';center.position.y=560;panel.position.y=-560
 field.add(center);center.add(panel)
 const outline=new T.Shape()
 outline.moveTo(-424,0)
 for(const [x,y] of [[-424,959],[0,1120],[424,959],[424,0],[-424,0]])outline.lineTo(x,y)
 if(stage.renderer.isWebGLRenderer)mesh(panel,new T.ShapeGeometry(outline),amber,.14)
 function line(parent,points,r,c){
  const path=new T.CurvePath()
  for(let i=1;i<points.length;i++)path.add(new T.LineCurve3(new T.Vector3(...points[i-1]),new T.Vector3(...points[i])))
  return mesh(parent,new T.TubeGeometry(path,points.length*5,r,5,false),c)
 }
 for(const s of [-1,1]){
  line(panel,[[0,1120,0],[424*s,959,0],[424*s,0,0],[0,0,0]],7,white)
  line(panel,[[0,1035,0],[142*s,763,0],[0,491,0]],6,amber)
  for(let i=0;i<3;i++)line(panel,[[0,405-i*83,0],[424*s,160-i*76,0]],5,amber)
 }
 const ripples=[white,amber].map((color,i)=>{
  const o=line(center,[[0,560,0],[424,399,0],[424,-560,0],[-424,-560,0],[-424,399,0],[0,560,0]],i?6:10,color)
  o.position.z=9+i*3
  Object.assign(o.material,{transparent:true,blending:T.AdditiveBlending,depthWrite:false})
  return o
 })
 const bolt=new T.Group();fx.add(bolt)
 for(let i=0;i<7;i++){
  const points=Array.from({length:15},(_,j)=>[sin(i*17+j*3.7)*(15+j*4),-j*35,cos(i*19+j*2.4)*(15+j*5)])
  line(bolt,points,i%2?3:5,i%2?white:amber)
 }
 const spark=new T.Group();fx.add(spark)
 for(let i=0;i<14;i++){
  const a=i*PI/7,r=i%2?73:131
  const ray=mesh(spark,new T.OctahedronGeometry(1),i%2?white:amber)
  ray.scale.set(6,r*.53,6);ray.position.set(-sin(a)*r,cos(a)*r,45+sin(a*4)*40);ray.rotation.z=a
 }
 const flight=new T.Group();fx.add(flight)
 const shot=new T.Group();shot.name='LanceShot';flight.add(shot)
 mesh(shot,new T.OctahedronGeometry(1),white).scale.set(45,243,45)
 mesh(shot,new T.OctahedronGeometry(1),amber,.46).scale.set(86,310,86)
 // The first frame of contact is held during hit stop, so start with a visible flash.
 const burst=new T.Group(),pillar=new T.Group()
 burst.name='LanceImpact';flight.add(burst);burst.add(pillar)
 const core=mesh(pillar,new T.CylinderGeometry(37,136,3200,12),0xfffee9)
 core.position.y=1600
 if(stage.renderer.isWebGLRenderer){
  const veil=mesh(pillar,new T.CylinderGeometry(96,310,3070,12,1,true),amber,.29)
  veil.position.y=1535;veil.material.blending=T.AdditiveBlending
 }
 const crown=new T.Group();pillar.add(crown)
 for(let i=0;i<16;i++){
  const a=i*PI/8,r=i%2?460:266,h=i%2?1010+180*sin(i*5):1840+350*sin(i*4)
  const o=mesh(crown,new T.OctahedronGeometry(1),i%2?white:amber)
  o.position.set(r*cos(a),h*.46,r*sin(a))
  o.scale.set(i%2?35:53,h*.57,38)
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(r*cos(a),h,r*sin(a)).normalize())
 }
 const waves=[amber,white].map(color=>{
  const o=mesh(burst,new T.TorusGeometry(1,.014,5,64),color)
  o.rotation.x=PI/2
  return o
 })
 // Two batches of diamonds follow ballistic paths, sampled directly from clip time.
 const sparks=[0xffb21f,0xfff8bd].map(color=>{
  const g=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(36*4*3),3)
  g.setAttribute('position',pos)
  const indices=[]
  for(let i=0;i<144;i+=4)indices.push(i,i+1,i+2,i,i+2,i+3)
  g.setIndex(indices)
  const o=mesh(burst,g,color);o.frustumCulled=false
  return pos
 })
 function impactAt(age,range){
  burst.visible=age>=0&&age<1
  if(!burst.visible)return
  burst.position.set(0,0,range)
  const rise=1-(1-Math.min(1,age/.15))**3
  const fade=Math.max(0,1-Math.max(0,age-.26)/.54)
  pillar.visible=fade>0
  pillar.scale.setScalar((.42+.58*rise)*fade)
  pillar.scale.y=(.28+.72*rise)*Math.sqrt(fade)
  crown.rotation.y=age*1.8
  waves.forEach((o,i)=>{
   const u=(age-i*.105)/.59
   o.visible=u>=0&&u<1
   if(!o.visible)return
   const radius=110+(1-(1-u)**3)*(i?1200:1500)
   o.position.y=22+u*105
   o.scale.set(radius,radius,1500*(1-u))
  })
  sparks.forEach((pos,k)=>{
   for(let j=0;j<36;j++){
    const i=2*j+k,a=i*2.4,life=.56+.44*(i%13)/12
    const u=Math.min(1,age/life),r=120+(620+790*(i%9)/8)*u
    const x=r*cos(a),z=r*sin(a),y=300*(1-u)+4*u*(1-u)*(380+1240*(i%17)/16)
    const w=(10+i%5*4)*(1-u),h=w*(3+i%6),dx=cos(a)*h*.6,dz=sin(a)*h*.6
    pos.setXYZ(4*j,x-dx,y-h,z-dz)
    pos.setXYZ(4*j+1,x+w*sin(a),y,z-w*cos(a))
    pos.setXYZ(4*j+2,x+dx,y+h,z+dz)
    pos.setXYZ(4*j+3,x-w*sin(a),y,z+w*cos(a))
   }
   pos.needsUpdate=true
  })
 }
 // Golden guardian apparition with a topknot, halo and raised fists.
 const nio=new T.Group();fx.add(nio)
 sculptGuardian(T,nio)
 // Small rising flames around the opaque guardian, independent of its scale.
 const aura=new T.Group();nio.add(aura)
 if(stage.renderer.isWebGLRenderer){
  const pixels=new Uint8Array(64*64*4)
  for(let i=0;i<4096;i++){
   const d=Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32
   pixels.set([255,255,255,Math.round(255*Math.max(0,1-d*d)**2)],4*i)
  }
  const map=new T.DataTexture(pixels,64,64)
  map.magFilter=T.LinearFilter;map.needsUpdate=true
  const sun=new T.Sprite(new T.SpriteMaterial({map,color:0xffb115,transparent:true,opacity:.62,blending:T.AdditiveBlending,depthWrite:false}))
  sun.position.set(0,825,-165);sun.scale.set(1480,1610,1);nio.add(sun)
  const flare=sun.clone()
  flare.position.set(0,520,0);flare.scale.set(2500,2700,1);pillar.add(flare)
 }
 const glow=new T.MeshBasicMaterial({color:0xffc229,transparent:true,opacity:.4,blending:T.AdditiveBlending,depthWrite:false})
 const flame=new T.OctahedronGeometry(1)
 for(let i=0;i<38;i++)aura.add(new T.Mesh(flame,glow))
 field.name="GuardLight";nio.name="Guardian"
 return (id,t,state)=>{
  fx.visible=!!state
  if(!state)return
  spearTrail(id,t,state)
  const {skill,tip,shaft,charge}=state
  const p=state.lance
  const range=p?p.range/model.root.scale.x:1640
  const progress=(start,len)=>Math.min(1,Math.max(0,(t-start)/len))
  const show=(o,f)=>{o.visible=f>.001;o.scale.setScalar(Math.max(.001,f))}
  const wave=(id==='perfect'||id==='just')&&t>.83
  const f=progress(wave?.83:skill?.36:kongoTempo.plant,wave?.57:.28)
  show(spark,id==='perfect'||id==='just'?progress(.83,.06)*(1-progress(.92,.21))*(id==='perfect'?1.6:1):0)
  spark.position.set(77,530,445)
  ring.visible=(skill||id==='guard'||id==='just'||id==='perfect')&&f>0&&f<1
  ring.position.set(0,8,395);ring.scale.setScalar(48+(wave?670*(id==='perfect'?kongoCounter.perfectScale:1):209)*f)
  // Follow the metal face without inheriting the physical shield's scale.
  field.visible=state.defending
  field.quaternion.copy(model.shield.quaternion)
  field.position.set(0,1.232,52).applyQuaternion(field.quaternion).add(model.shield.position)
  const success=id==='perfect'||id==='just'
  const justAge=state.guardFlashAge??(success?t-.84:Infinity)
  if(field.visible){
   const age=Math.max(0,state.guardAge??t)
   const bloom=1-(1-Math.min(1,age/.24))**3
   center.scale.setScalar(.025+.975*bloom)
   const cycle=justAge>=0&&justAge<age?justAge:age
   ripples.forEach((o,i)=>{
    const u=(cycle%1.24-i*.135)/(justAge>=0&&justAge<.6?.34:.58)
    o.visible=u>=0&&u<1
    if(!o.visible)return
    o.scale.setScalar(.04+.96*(1-(1-u)**2))
    o.material.opacity=(1-u*u)*(i?.68:1)
   })
  }
  nio.visible=(skill&&t>=1.32&&t<1.52)||(justAge>=0&&justAge<.2)
  if(nio.visible)aura.children.forEach((o,i)=>{
   const a=i*2.4,p=(i*.37+(skill?t:justAge)*.84)%1,r=230+310*sin(p*PI)
   o.position.set(r*cos(a),350+1020*p,175*sin(a))
   o.scale.set(10,45+86*sin(i)**2,10).multiplyScalar(sin(p*PI))
   o.rotation.z=.22*sin(5*t+i)
  })
  nio.position.set(0,158,-390)
  show(bolt,charge);bolt.position.copy(tip);bolt.quaternion.copy(shaft).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),t*13))
  // In battle undo the player's displacement and turn since launch.
  const flightTime=p?p.t:!state.launch&&skill?t:-1
  if(p){
   const inverse=model.root.quaternion.clone().invert()
   flight.position.set(p.dx,0,p.dz).divideScalar(model.root.scale.x).applyQuaternion(inverse)
   flight.rotation.set(0,p.yaw,0)
   flight.quaternion.premultiply(inverse)
  }
  show(shot,flightTime>=kongoTempo.release&&flightTime<kongoTempo.impact?1.4:0)
  if(shot.visible){
   const from=state.launch??state
   shot.position.copy(from.tip).lerp(new T.Vector3(0,545,range),(flightTime-kongoTempo.release)/(kongoTempo.impact-kongoTempo.release))
   shot.quaternion.copy(from.shaft)
  }
  impactAt(flightTime-kongoTempo.impact,range)
  // A counter remains visible if the player releases guard on impact.
  if(state.counterAge>=0&&state.counterAge<.57){
   ring.visible=true;ring.position.set(0,8,0)
   ring.scale.setScalar(50+((state.counterRadius??kongoCounter.radius)/model.root.scale.x-50)*state.counterAge/.57)
  }
 }
}
