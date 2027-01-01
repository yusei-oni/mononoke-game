// Shared by the motion viewer, combat hit checks and charge sounds.
const higanTiming={
 growth:[[.19,1.4],[.43,1.85],[.67,2.35]],
 release:1.25,impactEnd:1.55,skillHit:1.435,skillDuration:2.47,
 cuts:[.49,.9,1.6],chain:[.55,1.1],comboDuration:2.43
}
// Shorter casts skip unused charge beats, preserving the swing and recovery.
higanTiming.skills=[120,175,225,290].map((power,n)=>{
 const skip=(3-n)*.21,growth=higanTiming.growth.slice(0,n)
 return {id:n===3?'skill':'skill'+n,n,power,growth,size:growth.at(-1)?.[1]??1,
  radius:[2.72,3.28,3.91,4.61][n],absorb:[5,10,15,25][n],
  chargeEnd:Math.max(.32,.85-(3-n)*.24),release:higanTiming.release-skip,
  impactEnd:higanTiming.impactEnd-skip,hit:higanTiming.skillHit-skip,duration:higanTiming.skillDuration-skip}
})
// Higan studio geometry. Millimetres, Y up, facing +Z.
function higanModels(T){
 const V=T.Vector3,{sin,cos,PI}=Math,tau=2*PI
 const ink=0x241d2c,black=0x15111d,gold=0xeab769,red=0xb70c2d,ruby=0xf62b46,wine=0x610d25,silver=0xe9dfef,skin=0xffe3d9
 function group(p,name,x=0,y=0,z=0){
  const g=new T.Group();g.name=name;g.position.set(x,y,z);p?.add(g);return g
 }
 const palette=new Map()
 function mesh(p,geo,c){
  if(!palette.has(c))palette.set(c,new T.MeshStandardMaterial({color:c,roughness:c===gold?.32:.76,metalness:c===gold?.42:0,side:T.DoubleSide}))
  const o=new T.Mesh(geo,palette.get(c));p.add(o);return o
 }
 function oval(p,c,x,y,z,a,b,d,n=8){
  const o=mesh(p,new T.SphereGeometry(1,n,Math.max(4,n/2)),c)
  o.position.set(x,y,z);o.scale.set(a,b,d);return o
 }
 function grid(p,c,N,M,fn){
  const a=[],ix=[],g=new T.BufferGeometry()
  for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
   a.push(...fn(i/N,j/M))
   const k=j*(N+1)+i
   if(i<N&&j<M)ix.push(k,k+1,k+N+1,k+1,k+N+2,k+N+1)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setIndex(ix);g.computeVertexNormals()
  return mesh(p,g,c)
 }
 function pipe(p,c,r,points,n=10){
  const path=new T.CatmullRomCurve3(points.map(q=>new V(...q)))
  return mesh(p,new T.TubeGeometry(path,n,r,4,false),c)
 }
 function shaft(p,c,y,h,a,b=a){
  const o=mesh(p,new T.CylinderGeometry(b,a,h,10),c);o.position.y=y+h/2;return o
 }
 function flower(p,size,count=8){
  const g=group(p,'Lycoris');g.scale.setScalar(size/100)
  for(let i=0;i<count;i++){
   const k=group(g,'Petal');k.rotation.z=tau*i/count
   const l=i%2?1:.82
   grid(k,i%2?red:ruby,2,9,(u,t)=>[30*sin(t*5)+(u-.5)*27*sin(PI*t)**.7,l*(85*sin(t*2.2)+12*t),10+28*sin(PI*t)+6*cos(t*6)+6*sin(PI*u)])
   pipe(k,wine,1.8,[[0,0,6],[10,42,18],[36,91,10],[8,116,22]],6)
   oval(k,gold,8,116,22,3,5,3,4)
  }
  oval(g,gold,0,0,25,25,30,14);oval(g,wine,0,0,33,20,25,11);oval(g,ruby,0,0,39,15,20,9)
  return g
 }
 function scythe(){
  const g=group(null,'Kekka')
  shaft(g,black,76,1510,16,19)
  for(const y of [118,840,1190]){
   const h=y===118?128:190
   shaft(g,wine,y,h,19)
   for(let j=0;j<12;j++){
    const a=shaft(g,red,y+j*h/12,h/15,19.6);a.rotation.z=.19
   }
   for(const a of [y,y+h]){shaft(g,gold,a-7,14,22);shaft(g,ink,a-2,4,22.3)}
  }
  shaft(g,gold,0,96,0,27);shaft(g,ink,48,44,15,24);shaft(g,gold,90,30,29,21)
  for(const z of [-1,1]){
   grid(g,ink,1,2,(u,t)=>[(u-.5)*27*sin(PI*t),14+t*75,24*z*sin(PI*t)])
   grid(g,gold,1,2,(u,t)=>[(u-.5)*13*sin(PI*t),21+t*55,26*z*sin(PI*t)])
  }
  shaft(g,gold,1430,113,20,54);shaft(g,black,1450,93,21,48)
  for(const s of [-1,1]){
   // Five ground facets sweep into the point along an elliptical arc.
   for(const [lo,hi,c] of [[0,.035,0xeedcef],[.035,.14,0x584050],[.14,.7,ink],[.7,.76,gold],[.76,.96,red],[.96,1,0xff5260]]){
    grid(g,c,1,26,(u,t)=>{
     const f=lo+(hi-lo)*u,a=t*1.47
     return [(537-75*f*(1-t))*sin(a),1110+476*cos(a)-f*140*(1-t*t),s*(1-t*t)*(3+20*sin(PI*f))]
    })
   }
   pipe(g,gold,3,[[18,1560,25],[100,1544,25],[155,1510,25],[123,1504,25],[118,1518,25]].map(([x,y,z])=>[x,y,z*s]))
   pipe(g,gold,3,[[38,1490,s*27],[121,1470,s*27],[173,1497,s*27],[232,1480,s*24]])
   const pet=flower(g,120,10);pet.position.set(0,1540,s*24);pet.rotation.y=s<0?PI:0
  }
  shaft(g,gold,1509,70,52,48)
  pipe(g,wine,4,[[61,1480,0],[65,1420,0],[65,1370,0]])
  for(const y of [1380,1435])oval(g,gold,65,y,0,10,13,10)
  for(let i=0;i<10;i++){
   const a=tau*i/10
   pipe(g,i%2?red:wine,3.4,[[65,1378,0],[65+8*cos(a),1320,8*sin(a)],[65+17*cos(a),1253+3*sin(i*3),17*sin(a)]],4)
  }
  return g
 }
 function bow(p,x,y,z,r){
  const g=group(p,'Knot',x,y,z)
  for(const s of [-1,1]){
   pipe(g,red,3.8,[[0,0,0],[s*r,-r,3],[s*r*.52,-1.23*r,4],[0,0,0],[s*r*.42,-1.9*r,6]],10)
  }
  oval(g,gold,0,0,5,7,7,6)
 }
 function embroidered(p,s,side,panel){
  // Motif follows the actual cloth, including a curled stamen for each petal.
  const point=(x,y)=>{
   const v=panel(.555-y/650,s*x/85,side)
   v[2]+=side*4
   return v
  }
  for(let i=0;i<9;i++){
   const a=i*tau/9
   grid(p,i%2?red:ruby,1,8,(u,t)=>{
    const angle=a+.92*t,r=65*sin(2.21*t)+(u-.5)*18*sin(t*PI)
    return point(cos(angle)*r,sin(angle)*r)
   })
   grid(p,ruby,1,7,(u,t)=>{
    const angle=a+.32*t
    return point(cos(angle)*(75*t+5)+2*u,sin(angle)*(75*t+5)+3*u)
   })
  }
 }
 function furisode(s,mode){
   const g=group(null,'Furisode')
   const horizontal=mode==='t',ready=mode==='ready'
   const tilt=horizontal?PI/2:ready?.56:.439
   const rotation=new T.Euler(horizontal?0:ready?-.29:-.1,horizontal?0:s*.06,s*tilt)
   const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
   const sections=[[139,1148,18,58,10],[145,1084,41,60,6],[148,1019,29,51,1],[168,950,38,40,-2],[194,895,49,32,-7],[214,843,56,26,-10],[223,803,62,21,-12],[230,763,64,16,-14],[238,726,62,11,-11],[242,675,42,8,-16],[248,622,21,4,-14],[251,562,0,0,-10]]
   const curve=new T.CatmullRomCurve3(sections.map(([x,y,w])=>new V(x,y,w)))
   function panel(t,u,side){
    // The shoulder wraps the actual upper arm, then falls under gravity.
    const theta=Math.min(1,t*11)*PI*.55
    const d=77+17*u
    const peak=new V(s*(37-4*u)*cos(theta),-d,side*(40-3*u)*sin(theta))
    peak.applyEuler(rotation).add(new V(s*100,1193,3))
    const v=curve.getPoint(t),j=Math.min(10,Math.floor(t*11)),a=t*11-j
    const mix=k=>sections[j][k]*(1-a)+sections[j+1][k]*a
    const tip=smooth((t-.72)/.28),edge=(u+1)/2
    const drape=horizontal?1:ready?.23:0
    const x=v.x+v.z*u+tip*5*u+drape*(55-7*t)
    const y=v.y+tip*7*u+drape*(97-78*t)
    const round=Math.sqrt(Math.max(0,1-u*u))
    const depth=mix(3)*(.61+.39*smooth((t-.23)/.30))*(1+.07*sin(PI*u+5*t))
    const free=1-smooth((t-2/11)/(1/11))
    const z=(horizontal?mix(4)*.35:mix(4))+tip*4*u+side*depth*(round+(1-round)*free*edge)
    const blend=smooth((t-.04)/(.151-.010*u))
    return peak.lerp(new V(s*x,y,z),blend).toArray()
   }
   // Use one index per seam vertex, including the curved bottom hem.
   // Only the arm entry and exit have boundary loops.
   const vertices=[],faces=[],seams=new Map(),N=8,M=26
   function index(i,j,side){
    const shared=j===0||j===M||(i===0&&j>=8)||(i===N&&j>=10)
    const key=i+j*(N+1)
    if(shared&&seams.has(key))return seams.get(key)
    const id=vertices.length/3
    const t=j<6?j/66:(j-4)/22
    vertices.push(...panel(t,2*i/N-1,side))
    if(shared)seams.set(key,id)
    return id
   }
   for(const side of [-1,1]){
    const rows=Array.from({length:M+1},(_,j)=>Array.from({length:N+1},(_,i)=>index(i,j,side)))
    for(let j=0;j<M;j++)for(let i=0;i<N;i++){
     const a=rows[j][i],b=rows[j][i+1],c=rows[j+1][i],d=rows[j+1][i+1]
     const quad=i===N-1&&j===M-1?[a,b,d,a,d,c]:[a,b,c,b,d,c]
     faces.push(...(s*side>0?quad.reverse():quad))
    }
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
   geo.setIndex(faces);geo.computeVertexNormals()
   const cloth=mesh(g,geo,0x271d2a)
   const trim=group(g,'Borders')
   for(const side of [-1,1]){
    const band=(u,t,lift)=>{
     const p=panel(t,u,side)
     p[2]+=side*lift
     return p
    }
    grid(trim,wine,6,6,(u,t)=>band(2*u-1,.73+t*.27,1.3))
    grid(trim,red,1,10,(u,t)=>band((u-.5)*.065,.555+t*.445,2.3))
    grid(trim,wine,1,8,(u,t)=>band(1-.15*u*sin(PI*t),(1+2*t)/11,1.8))
    embroidered(trim,s,side,panel)
   }
   batch(trim)
   cloth.name='Tamoto'
   return g
 }
 // Coordinates of the fitted sleeve are axial distance from the shoulder
 // and angle about the arm. Angle zero is uppermost in the T stance.
 function kimonoSleeve(arm,s){
  const g=group(arm,'KimonoSleeve')
  function point(d,a,offset=0){
   const k=Math.min(1,Math.max(0,d/105)),f=Math.max(0,(d-105)/165)
   return [s*(41-5*k-4*f+offset)*cos(a),-d,(55-13*k-9*f+offset)*sin(a)]
  }
  const shade=0x302330
  // Overlapping flaps frame the skin in a curved opening. The longer
  // flap returns underneath the arm. Its inside edge is bound in wine.
  const spans=[
   [-1.24,.58,gold,t=>271-126*(.5-.5*cos(PI*t**1.45))],
   [.58,2.25,wine,t=>145+126*(.5-.5*cos(PI*t**1.28))],
   [2.25,tau-1.24,wine,t=>271]
  ]
  for(const [lo,hi,edge,end] of spans){
   const count=edge===gold?14:hi>PI?7:10
   function surface(u,t,lift=0){
    const a=lo+(hi-lo)*u
    return point(91+(end(u)-91)*t,a,lift)
   }
   grid(g,shade,count,4,(u,t)=>surface(u,t))
   grid(g,edge,count,1,(u,t)=>{
    const angle=lo+(hi-lo)*u
    return point(end(u)-t*(edge===gold?7:3),angle-(edge===gold?.14*t*sin(PI*u):0),1.4)
   })
   grid(g,0x690f20,count,1,(u,t)=>point(end(u)-4*t,lo+(hi-lo)*u,1.1-6*t))
  }
  // Narrow overlaid collar around the upper arm and the gold binding.
  for(const [d,w,c,h] of [[88,17,0xffe9cb,4],[85,4,gold,5],[101,4,0xd69a4c,5],[109,9,wine,4],[111,4,red,5]]){
   grid(g,c,12,1,(u,t)=>point(d+w*t+9*cos(tau*u),tau*u,h))
  }
  const cord=(c,r,points)=>pipe(g,c,r,points.map(([d,a,h])=>point(d,a,h)),8)
  // Bow, two loops and two loose ends cupped over the arm.
  for(const sign of [-1,1]){
   const loop=[[114,-.14,11],[125,.41*sign-.14,13],[139,.63*sign-.14,11],[142,.39*sign-.14,10],[134,.22*sign-.14,12],[114,-.14,11]]
   cord(0xd81231,5.1,loop)
   cord(red,4.5,[[111,-.18,10],[117+sign*6,.43,12],[119+sign*8,1.07,12],[122+sign*6,1.50,10],[121+sign*3,1.67,10]])
  }
  const pin=group(g,'SleeveClasp',...point(112,-.18,12))
  pin.rotation.y=s*PI/2
  oval(pin,0x884323,0,0,0,17,17,6,8)
  oval(pin,gold,0,0,3,15,15,6,8)
  oval(pin,0xffe1a0,0,0,7,10,10,5,8)
  oval(pin,0xc4742d,0,0,10,6,6,4,6)
  batch(g)
  // Retain the ornament on the upper arm. Bend only the lower flap
  // where it crosses the elbow, using the same pose as the forearm.
  const flexible=[]
  g.traverse(o=>{
   if(!o.isMesh)return
   const {position:p,normal:n}=o.geometry.attributes
   const entries=[]
   for(let i=0;i<p.count;i++){
    const v=Math.max(0,Math.min(1,(-p.getY(i)-155)/90))
    if(v)entries.push([i,v*v*(3-2*v),p.getY(i)+200,p.getZ(i),n.getY(i),n.getZ(i)])
   }
   if(entries.length)flexible.push({p,n,entries})
  })
  return angle=>{
   for(const {p,n,entries} of flexible){
    for(const [i,k,y,z,ny,nz] of entries){
     const c=cos(k*angle),b=sin(k*angle)
     p.setY(i,c*y-b*z-200);p.setZ(i,b*y+c*z)
     n.setY(i,c*ny-b*nz);n.setZ(i,b*ny+c*nz)
    }
    p.needsUpdate=n.needsUpdate=true
   }
  }
 }
 function outfit(){
  const g=group(null,'HiganCostume')
  function wrap(p,c,rows){
   grid(p,c,18,rows.length-1,(u,v)=>{
    const [y,w,d,z=0]=rows[Math.round(v*(rows.length-1))],a=tau*u
    return [w*sin(a),y,d*cos(a)+z]
   })
  }
  // Shared neckline: each course meets the following one on exactly the
  // same edge. Drape the front below the nape to form the inner V.
  const courses=[
   [988,103,82,0,0],[1076,96,80,0,0],[1116,103,89,5,0],
   [1157,111,96,8,0],[1198,123,85,5,0],[1219,114,73,3,0],
   [1235,86,61,0,0],[1249,51,47,0,0],[1258,46,45,0,0],
   [1267,41,43,-2,0],[1285,34,34,-5,0],[1303,29,32,-7,0]
  ]
  function torso(a,y,raise=0){
   const j=Math.max(1,courses.findIndex(r=>r[0]>=y))
   const lo=courses[j-1],hi=courses[j],v=(y-lo[0])/(hi[0]-lo[0])
   const [,w,d,z]=lo.map((x,i)=>x+v*(hi[i]-x))
   return [(w+raise)*sin(a),y,z+(d+raise)*cos(a)]
  }
  for(const [i,j,c] of [[0,7,ink],[7,11,skin]]){
   grid(g,c,28,j-i,(u,t)=>torso(u*tau,courses[i+Math.round((j-i)*t)][0]))
  }
  // The white undercollar is inset between overlapping flat lapels.
  grid(g,0xfff4ea,6,8,(u,t)=>{
   const y=1251-72*t
   return torso((1-2*u)*(.85*(1-t)**1.5),y,2)
  })
  for(const side of [-1,1]){
   const seam=(u,t)=>{
    const y=1257-t*(side>0?192:80)
    const x=side*(44-(1257-y)*.56+u)
    const width=torso(PI/2,y)[0]
    return torso(Math.asin(Math.max(-.99,Math.min(.99,x/width))),y,(side>0?9:5)+1.3*cos(u/10))
   }
   for(const [a,b,c] of [[-17,-14,gold],[-14,12,0x302432],[12,14,0xc89257],[14,17,black]]){
    grid(g,c,c===0x302432?4:1,16,(u,t)=>seam(a+(b-a)*u,t))
   }
  }
  // Turned collar behind the neck, tucked beneath both lapels.
  for(const [low,high,c] of [[0,.78,ink],[.78,.87,gold],[.87,1,0xfff2e6]]){
   grid(g,c,21,2,(u,t)=>{
    const a=.83+(tau-1.66)*u,v=low+(high-low)*t
    return [(62-18*v)*sin(a),1235+29*v-9*cos(a),(61-17*v)*cos(a)]
   })
  }
  // Pleated skirt, with distinctly shaded fold valleys and a turned hem.
  for(let i=0;i<16;i++){
   const pleat=(u,t)=>{
    const a=(i+u)*tau/16,k=1+.071*(1-t)*Math.min(1,u*1.1,(1-u)*6)
    return [sin(a)*(169-65*t)*k,704+303*t+2*cos(16*a),cos(a)*(137-51*t)*k]
   }
   grid(g,0x332633,4,3,(u,t)=>pleat(.84*u,t))
   grid(g,black,1,3,(u,t)=>pleat(.84+.16*u,t))
  }
  wrap(g,black,[[948,113,99],[1020,107,90]])
  grid(g,ink,6,4,(u,t)=>[(2*u-1)*(30+6*t),938+74*t+8*(2*u-1)**4,113-12*t-6*(2*u-1)**2])
  for(const s of [-1,1]){
   // Coat skirts originate under the obi. Front and back share the outer
   // ridge; a curled inner edge reveals the scarlet lining below the pleats.
   const widths=[106,126,149,171,187,199,211,221,226,225,218,210,202]
   const heights=[1000,930,852,778,709,645,590,540,493,443,386,324,263]
   for(const side of [-1,1]){
    const lips=side===1?[28,46,69,90,116,143,172,145,165,199,200,199,202]:
     [9,15,28,46,71,111,135,142,148,157,167,183,202]
    const depths=[107,120,137,143,140,124,100,78,69,57,44,24,0]
    const path=new T.CatmullRomCurve3(lips.map((x,i)=>new V(x,heights[i],depths[i])))
    const ridge=new T.CatmullRomCurve3(widths.map((x,i)=>new V(x,heights[i],-16*i/12)))
    function train(u,t){
     const inner=path.getPoint(t),outer=ridge.getPoint(t)
     const angle=PI*.5*u,curve=sin(angle),ripple=sin(u*PI*3+t*4)*4*sin(PI*t)
     return [s*(inner.x+(outer.x-inner.x)*curve+ripple),inner.y,
      outer.z+side*(inner.z*cos(angle)+ripple)]
    }
    grid(g,ink,5,18,train)
    // Piping follows the fold rather than the sleeve embroidery.
    const seam=Array.from({length:25},(_,i)=>train(0,i/24))
    pipe(g,gold,2.4,seam,24)
    grid(g,side>0?0xb90f29:0x860c22,2,14,(u,v)=>{
     const t=(4+v*8)/12,p=train(0,t),q=train(0,Math.min(1,t+.045*sin(PI*v)))
     const span=sin(PI*v)**.78
     return [p[0]*(1-u)+q[0]*u-s*(side>0?30:17)*span*u,p[1],p[2]-side*span*(u*62+9*sin(PI*u))]
    })
   }
   const boot=group(g,'Boot',s*85,0,0)
   wrap(boot,ink,[[19,43,90,38],[45,43,90,38],[68,41,72,23],[99,37,45],[170,39,46],[222,46,51],[222,24,31]])
   wrap(boot,black,[[0,42,91,39],[4,45,94,39],[22,45,94,39]])
   // Downward winding. Match the 18 samples of the welt at ground level.
   const sole=new T.BufferGeometry(),pts=[0,0,39],faces=[]
   for(let i=0;i<18;i++){
    const a=tau*i/18
    pts.push(42*sin(a),0,39+91*cos(a))
    faces.push(0,1+(i+1)%18,i+1)
   }
   sole.setAttribute('position',new T.Float32BufferAttribute(pts,3))
   sole.setIndex(faces);sole.computeVertexNormals()
   mesh(boot,sole,0x231a22)
   wrap(boot,gold,[[18,46,95,39],[23,46,95,39]])
   for(const y of [115,177])wrap(boot,red,[[y,41,49],[y+8,41,49]])
   bow(boot,0,182,54,26)
   for(const k of [-1,1])pipe(boot,gold,2,[[k*21,221,46],[k*11,170,47],[k*13,105,46],[k*31,68,77],[k*41,26,81]],8)
   grid(g,red,3,7,(u,t)=>[s*(4+32*t+46*u),1045-197*t-35*u,-103-55*t-8*sin(PI*t)-5*sin(PI*u)])
  }
  wrap(g,wine,[[994,107,97],[1035,105,96],[1078,104,96]])
  for(const y of [994,1078])wrap(g,red,[[y,108,99],[y+5,108,99]])
  for(const s of [-1,1])grid(g,gold,3,80,(u,t)=>{
   const a=t*tau,b=u*tau
   return [(107+4*cos(b)+s*2*sin(18*a))*sin(a),1039+5*sin(b)+s*5*cos(18*a),(98+4*cos(b)+s*2*sin(18*a))*cos(a)]
  })
  oval(g,gold,0,1039,103,23,23,12);oval(g,wine,0,1039,110,17,17,10)
  pipe(g,gold,2.3,[[0,1039,108],[0,1016,110],[0,1000,113]],4)
  oval(g,ruby,0,995,113,10,18,8)
  // Anchor the spreading petals to a folded sash knot.
  oval(g,wine,0,1037,-105,57,38,26,10)
  for(const s of [-1,1]){
   oval(g,0x970b29,s*43,1037,-108,36,27,21,8).rotation.z=s*.32
  }
  const back=group(g,'SpiderLily',0,1037,-94);back.rotation.y=PI
  // Independent arcing ribbons. Each blade twists about its own tangent.
  function petal(a,span,lift,hand,color,inner){
   const path=new T.CatmullRomCurve3([
    [0,0,32],[hand*14,span*.43,lift*.78],[hand*9,span*.86,lift],
    [-hand*15,span,lift*.74],[-hand*32,span*.89,lift*.44],
    [-hand*34,span*.66,lift*.40]
   ].map(([x,y,z])=>new V(x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z)))
   grid(back,color,3,12,(u,t)=>{
    const q=path.getPoint(t),b=path.getTangent(t)
    const right=new V(b.y,-b.x,0).normalize().applyAxisAngle(b,hand*(t-.44)*1.10)
    const n=right.clone().cross(b)
    const w=(inner?8:12)*sin(t*PI)**.68
    return q.addScaledVector(right,(2*u-1)*w).addScaledVector(n,4*sin(PI*u)*sin(PI*t)).toArray()
   })
  }
  for(let i=0;i<9;i++){
   const a=i*tau/9+.13
   petal(a,93+12*sin(4*i),76+19*cos(5*i),1,i%2?0xcc1330:0xa9082a,false)
   if(i%2===0)petal(a+.27,58+9*sin(i),98+12*sin(i),-1,0xe21c39,true)
  }
  for(const s of [-1,1])for(let i=0;i<4;i++){
   const z=42+16*i
   const tip=[s*(108-15*i),39+i*26,z+16]
   pipe(back,i%2?ruby:red,2.15,[[0,0,28],[s*61,13,z],[s*(116-12*i),17+21*i,z+6],tip],10)
   oval(back,gold,...tip,3.4,5,3.4,5)
  }
  oval(back,wine,0,0,76,24,27,25,10)
  oval(back,ink,0,0,95,17,22,12)
  return g
 }
 function bob(p){
  const hair=group(p,'MoonBob')
  const colors=[0xe8e3ee,0xf3eff6,0xd5ccdf,0xe5dcef]
  grid(hair,0xe9e4ef,20,10,(u,t)=>{
   const a=u*tau,b=(1-t)*(1.78-.48*cos(a))
   return [99*sin(a)*sin(b),111+117*cos(b),10+105*cos(a)*sin(b)]
  })
  oval(hair,0xe9e4ef,0,214,10,32,15,33,12)
  function ribbon(coords,w,color,segments=12,steps=6){
   const path=new T.CatmullRomCurve3(coords.map(c=>new V(...c)))
   grid(hair,color,steps,segments,(u,t)=>{
    const o=path.getPoint(t),dir=path.getTangent(t),side=new V(o.x,0,o.z-8).normalize().cross(dir).normalize(),out=dir.clone().cross(side)
    const radius=w*Math.pow(sin(PI*t),.64)*(1.19-.36*t)
    return o.addScaledVector(side,cos(tau*u)*radius).addScaledVector(out,sin(tau*u)*radius*.28).toArray()
   })
  }
  // A tucked nape with overlapping, turned-out ends. The outer locks
  // break at different heights, with the shorter layer sitting above.
  for(let i=0;i<=18;i++){
   const a=1.03+i*(tau-2.06)/18
   const turn=a<PI?1:-1,wave=sin(i*4.3),h=cos(i*2.8)
   const layers=[[7,230,0],[52,217,.01],[85,184,.025],[104,139,.03],
    [106,85,.055],[97,54,.035],[82+4*wave,30+4*h,-.02],[70+4*wave,14+8*h,-.10]]
   ribbon(layers.map(([r,y,b])=>[r*sin(a+turn*b),y,9+r*1.06*cos(a+turn*b)]),26,colors[i%4],12,4)
  }
  for(const s of [-1,1])for(let j=0;j<6;j++){
   const a=1.05+j*.343,rise=13*cos(j*4.6)
   // Keep the width tangent to the bob when a tip curls back upward.
   const locks=[[87,168,-.13],[102,113,-.05],[108,78+rise,.04],
    [105,46+rise,-.005],[111,36+rise,-.085],[115+9*cos(j),50+rise,-.20]]
   const path=new T.CatmullRomCurve3(locks.map(([r,y,b])=>new V(s*r*sin(a+b),y,9+r*cos(a+b))))
   const lock=grid(hair,colors[(j+1)%4],6,11,(u,t)=>{
    if(s<0)u=1-u
    const v=path.getPoint(t),w=16*sin(PI*t)**.88*(1.4-t)
    const width=w*cos(tau*u),depth=w*.32*sin(tau*u)
    return [v.x+s*(width*cos(a)+depth*sin(a)),v.y+width*t*.42,v.z-width*sin(a)+depth*cos(a)]
   })
   const {normal,position}=lock.geometry.attributes
   for(let i=0;i<position.count;i++){
    const radial=new V(position.getX(i),(position.getY(i)-99)*.44,position.getZ(i)-9).normalize()
    const n=new V().fromBufferAttribute(normal,i).lerp(radial,.58).normalize()
    normal.setXYZ(i,n.x,n.y,n.z)
   }
  }
  for(const s of [-1,1]){
   const tuft=(a,w,i)=>ribbon(a.map(([x,y,z])=>[x*s,y,z]),w,colors[i])
   tuft([[4,230,16],[72,190,62],[91,116,66],[102,82,54],[113,74,44],[126,80,30]],15,0)
   tuft([[5,229,17],[65,182,80],[85,116,77],[78,60,69],[65,35,68],[59,24,59]],15,2)
   tuft([[2,231,16],[54,199,79],[73,143,96],[83,106,87],[99,83,63]],17,1)
   tuft([[4,230,17],[26,204,86],[43,161,113],[61,127,103],[79,101,86]],19,0)
   tuft([[4,225,45],[17,185,107],[25,147,122],[35,126,118],[51,109,105]],15,1)
  }
  ribbon([[-4,228,27],[-3,200,86],[5,163,120],[-4,124,120],[-22,103,115]],19,colors[0])
  ribbon([[0,224,51],[5,177,114],[14,145,123],[10,99,111]],8,colors[1])
  const pin=flower(hair,41,10);pin.position.set(-82,150,87);pin.rotation.y=-.48
  pipe(hair,gold,1.1,[[-97,146,96],[-101,115,92],[-102,86,88]])
  oval(hair,ruby,-102,79,88,5,12,5)
  return hair
 }
 // Merge rigid detail by material in the local frame. Keep joints, morphs
 // and the two hand shapes separate so posing never rewrites static buffers.
 function batch(g){
  const byMaterial=new Map()
  g.updateWorldMatrix(true,true)
  const inv=g.matrixWorld.clone().invert()
  g.traverse(o=>{
   if(!o.isMesh)return
   const geo=o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld))
   if(!byMaterial.has(o.material))byMaterial.set(o.material,{p:[],n:[],i:[]})
   const a=byMaterial.get(o.material),offset=a.p.length/3
   a.p.push(...geo.attributes.position.array)
   a.n.push(...geo.attributes.normal.array)
   for(const i of geo.index.array)a.i.push(offset+i)
  })
  g.clear()
  for(const [material,a] of byMaterial){
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(a.p,3))
   geo.setAttribute('normal',new T.Float32BufferAttribute(a.n,3))
   geo.setIndex(a.i)
   g.add(new T.Mesh(geo,material))
  }
  return g
 }
 function actor(rig,faceTex,eyeTex){
  const root=group(null,'Higan'),body=group(root,'Torso'),head=group(body,'Head',0,1270,0),hair=bob(head)
  const wear=outfit();body.add(wear)
  for(const shoe of wear.children.filter(o=>o.name==="Boot"))root.add(shoe)
  batch(wear);batch(hair)
  for(const boot of root.children.filter(o=>o.name==="Boot"))batch(boot)
  const blinkers=[]
  function part(key,parent,color,map){
   const d=rig[key],geo=new T.BufferGeometry()
   const attr=(name,a,size,scale)=>geo.setAttribute(name,new T.Float32BufferAttribute(a.map(v=>v/scale),size))
   attr('position',d.p,3,100);attr('normal',d.n,3,10000);geo.setIndex(d.ix)
   if(d.uv.length)attr('uv',d.uv,2,65535)
   const m=mesh(parent,geo,color);m.name=key
   if(map){
    m.material=new T.MeshStandardMaterial({map,color,roughness:1,side:T.DoubleSide})
    const pos=geo.attributes.position,base=pos.array.slice()
    blinkers.push(f=>{
     for(let i=0;i<d.blink.length;i+=4){
      const j=3*d.blink[i]
      for(let k=0;k<3;k++)pos.array[j+k]=base[j+k]+f*d.blink[i+1+k]/100
     }
     pos.needsUpdate=true
    })
   }
   return m
  }
  const faceMesh=part('face',head,0xffe9df,faceTex);part('eyes',head,0xffffff,eyeTex)
  const mouth=grid(head,0x915455,16,1,(u,t)=>{
   const x=17*(u-.5),dy=.24-.006*x*x+(t-.5)*1.52*sin(PI*u)**.55
   const ray=new T.Raycaster(new V(x,32+dy,130),new V(0,0,-1))
   const hit=ray.intersectObject(faceMesh,false)[0]
   return [x,32+dy,hit.point.z+.14]
  })
  mouth.name='NeutralMouth'
  part('tights',root,0x362631)
  const smooth=x=>.5-.5*cos(PI*Math.max(0,Math.min(1,x)))
  const arms=[],bendSleeves=[]
  const grips=[]
  for(const s of [-1,1]){
   const arm=group(body,'Sleeve',s*100,1193,3)
   arms.push(arm)
   const fore=group(arm,'Elbow',0,-200,0)
   // A short kimono sleeve opens above the elbow. The hanging leaf is
   // attached separately, leaving the upper arm visible below the lining.
   function rings(p,c,rows){
    grid(p,c,12,rows.length-1,(u,t)=>{
     const [y,x,z,slant=0]=rows[Math.round(t*(rows.length-1))]
     return [-x*sin(tau*u),y-s*slant*sin(tau*u),z*cos(tau*u)]
    })
   }
   rings(arm,ink,[[36,1,1],[29,20,27],[12,38,49],[-8,42,55],[-39,40,51],[-74,38,46],[-96,36,43]])
   bendSleeves.push(kimonoSleeve(arm,s))
   rings(arm,skin,[[-108,29,32],[-144,28,31],[-175,25,27],[-209,23,25]])
   oval(fore,skin,0,0,0,25,22,26,10)
   rings(fore,skin,[[1,24,25],[-42,27,29],[-85,26,27]])
   rings(fore,0x2e2430,[[-71,27,29],[-74,30,31],[-103,28,30],[-161,21,24],[-191,20,23],[-205,21,24]])
   rings(fore,wine,[[-72,30,31],[-76,30.5,31.5]])
   rings(fore,gold,[[-174,24,26],[-177,25,27],[-186,25,27],[-189,24,26]])
   rings(fore,0x986135,[[-185,25.3,27.3],[-188,25.3,27.3]])
   const wrist=group(fore,'Wrist',0,-202,0)
   const hand=part(s<0?'right':'left',wrist,skin)
   hand.rotation.z=-s*PI/2
   // Split the palm mesh at the glove hem, including a notch for the thumb.
   const cut=(geo)=>{
    const {position:P,normal:N}=geo.attributes
    const split=[[],[]],index=geo.index.array
    for(let j=0;j<index.length;j+=3){
     const tri=Array.from(index.slice(j,j+3),i=>{
      const p=new V().fromBufferAttribute(P,i),n=new V().fromBufferAttribute(N,i)
      return {p,n,d:s*p.x-61+Math.max(0,p.z-22)*1.1+Math.max(0,-p.y-14)*.76}
     })
     for(let k=0;k<2;k++){
      const poly=[]
      for(let a=0;a<3;a++){
       const b=tri[a],c=tri[(a+1)%3],inside=b.d>=0
       if(inside===!!k)poly.push(b)
       if(inside!==(c.d>=0)){
        const f=b.d/(b.d-c.d)
        poly.push({p:b.p.clone().lerp(c.p,f),n:b.n.clone().lerp(c.n,f).normalize()})
       }
      }
      for(let i=2;i<poly.length;i++)split[k].push(poly[0],poly[i-1],poly[i])
     }
    }
    return split.map(list=>{
     const g=new T.BufferGeometry()
     for(const [key,out] of [['p','position'],['n','normal']])g.setAttribute(out,new T.Float32BufferAttribute(list.flatMap(v=>v[key].toArray()),3))
     g.setIndex(list.map((_,i)=>i))
     return g
    })
   }
   const [fabric,fingers]=cut(hand.geometry)
   hand.geometry=fingers
   const glove=mesh(hand,fabric,0x2e2430)
   glove.name='FingerlessGlove'
   for(const piece of [hand,glove]){
    const open=piece.geometry,closed=open.clone(),pos=closed.attributes.position
    // In bind coordinates the palm faces -Y and the thumb is on +Z.
    // Wrap the fingers down around the cylinder, opposing the thumb.
    for(let i=0;i<pos.count;i++){
     const x=s*pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
     const thumb=smooth((z-26)/11)*smooth((x-14)/42)
     const angle=Math.max(0,(x-52)/24)
     const r=24+y*.78
     const u=x<52?x:52+r*sin(angle)
     const v=-24+r*cos(angle)
     const ty=-26+.81*(y+26)-.59*(z-29),tz=29+.59*(y+26)+.81*(z-29)
     const dx=u+(x*.88-u)*thumb-52,dy=v+(ty-v)*thumb+24
     // Leave clearance for the cord winding under the forward palm.
     const radial=Math.max(1,(s<0?20:18)/Math.max(.01,Math.hypot(dx,dy)))
     pos.setXYZ(i,s*(52+dx*radial),-24+dy*radial,z+(tz-z)*thumb)
    }
    closed.computeVertexNormals()
    grips.push(armed=>piece.geometry=armed?closed:open)
   }
  }
  const grip=group(body,'Grip'),blade=batch(scythe())
  // Distances along the shaft from the butt to the midpoint between palms.
  const restGrip=720,attackGrip=570
  grip.add(blade);blade.position.y=-restGrip
  // Let the weapon grow lengthwise while keeping the shaft graspable.
  const handle=[]
  for(const o of blade.children){
   const p=o.geometry.attributes.position
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    if((y>790&&y<1050)||(o.material===palette.get(black)&&(Math.abs(y-76)<.01||Math.abs(y-1586)<.01)&&Math.hypot(x,z)<20))handle.push([p,i,x,z])
   }
  }
  function resizeWeapon(size){
   if(size===grip.scale.x)return
   grip.scale.setScalar(size)
   for(const [p,i,x,z] of handle){
    p.setX(i,x/size);p.setZ(i,z/size)
   }
   for(const o of blade.children)o.geometry.attributes.position.needsUpdate=true
  }
  const drapes=new Map()
  let current
  // Time, body yaw, elevation of shaft, roll towards cutting direction,
  // forward reach, lift, scale, forward lean, inertia of hanging fabric.
  const guard=[.14,.51,-PI/2,253,0,1,.015,0]
  const high=[-.65,.69,-.42,206,-52,1,-.04,-65]
  const low=[1.98,-.47,-.42,231,-87,1,.14,112]
  const reverse=[2.12,.63,-PI+.42,202,-48,1,.015,45]
  const down=[-.43,-.47,-PI+.42,234,-88,1,.14,-112]
  const coil=[-3.72,.035,-PI,219,-82,1,.12,-159]
  const finish=[down[0]-tau,.035,-PI,254,-82,1,.12,-133]
  const reset=[guard[0]-tau,...guard.slice(1)]
  // Last column is angular velocity. Carry momentum through the low
  // point of the second diagonal and into one clockwise revolution.
  const combo=[[0,guard],[.28,high],[.54,low],[.79,reverse],[1.1,down,-6],
   [1.49,coil,-10],[1.81,finish],[1.95,finish],[higanTiming.comboDuration,reset]]
  const skills=Object.fromEntries(higanTiming.skills.map(c=>[c.id,c]))
  const moves={
   attack1:[...combo.slice(0,3),[.65,low],[1.08,guard]],
   attack2:[[0,guard],[.4,reverse],[.71,down],[.8,down],[1.2,guard]],
   attack3:[[0,guard],[.29,down,-4],[.68,coil,-10],[1,finish],[1.14,finish],[1.62,reset]],
   strike:combo
  }
  for(const {id,n,size,chargeEnd,release,impactEnd,duration} of higanTiming.skills){
   const weight=n/3
   moves[id]=[[0,guard],[chargeEnd*.45,[.02,.56,-.13,219,-57,1,-.08,-32]],
    [chargeEnd,[-.24-.1*weight,.18,-.09,209,-82,size,-.075,-108]],
    [release,[-.43-.25*weight,.32,-.16,209,-104,size,-.12,-138]],
    [impactEnd,[2.51,-.09,-.09,256,-92,size,.13,184]],
    [impactEnd+.2,[2.54,-.11,-.09,241,-76,1+(size-1)*.82,.12,124]],[duration,guard]]
  }
  function sample(keys,time){
   for(let i=1;i<keys.length;i++){
    const [t,b,v1=0]=keys[i],[prev,a,v0=0]=keys[i-1]
    if(time<=t){
     const u=(time-prev)/(t-prev),out=a.map((v,j)=>v+(b[j]-v)*smooth(u))
     out[0]=a[0]+(b[0]-a[0])*u*u*(3-2*u)+(t-prev)*u*(1-u)*((1-u)*v0-u*v1)
     return out
    }
   }
   return keys.at(-1)[1]
  }
  // Solve shoulder/elbow in torso space. The wrist turns independently
  // so that the closed fingers wrap across the shaft at both contacts.
  const orient=(o,x,y,z)=>o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
  function hold(i,axis,spacing){
   const arm=arms[i],s=i?1:-1,fore=arm.children[0],wrist=fore.getObjectByName('Wrist')
   const target=grip.position.clone().addScaledVector(axis,-s*spacing).sub(arm.position)
   const z=axis.clone()
   const y=target.clone().addScaledVector(z,-target.dot(z)).normalize().negate()
   const x=y.clone().cross(z)
   const reach=target.addScaledVector(y,52).addScaledVector(x,s*24)
   const len=reach.length(),dir=reach.normalize()
   const pole=new V(s*.82,-1,-.42)
   pole.addScaledVector(dir,-pole.dot(dir)).normalize()
   const angle=Math.acos(Math.min(1,(len*len+200*200-202*202)/(400*len)))
   const up=dir.clone().multiplyScalar(-cos(angle)).addScaledVector(pole,-sin(angle))
   const front=dir.clone().multiplyScalar(sin(angle)).addScaledVector(pole,-cos(angle))
   orient(arm,up.clone().cross(front),up,front)
   fore.rotation.x=-Math.acos(Math.min(1,(len*len-200*200-202*202)/(400*202)))
   bendSleeves[i](fore.rotation.x)
   orient(wrist,x,y,z)
   wrist.quaternion.premultiply(arm.quaternion.clone().multiply(fore.quaternion).invert())
  }
  // Deform from the rest mesh on every seek, including the embroidery.
  const rest=new WeakMap()
  function drape(i,lag,wind){
   const cloth=drapes.get('ready')[i],arm=arms[i],s=i?1:-1
   const rot=arm.quaternion.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(-.29,s*.06,s*.56)).invert())
   const v=new V(),q=new V()
   cloth.traverse(o=>{
    if(!o.isMesh)return
    const p=o.geometry.attributes.position
    if(!rest.has(p))rest.set(p,p.array.slice())
    const base=rest.get(p)
    for(let j=0;j<p.count;j++){
     v.fromArray(base,3*j)
     const w=smooth((v.y-790)/244),tail=smooth((1070-v.y)/540)
     q.copy(v).sub(arm.position).applyQuaternion(rot).add(arm.position)
     v.lerp(q,w)
     v.z-=tail*(wind+s*lag)
     v.y+=tail*(Math.abs(lag)*.34+wind*.27)
     v.x+=s*tail*Math.abs(lag)*.34
     p.setXYZ(j,v.x,v.y,v.z)
    }
    p.needsUpdate=true
    o.geometry.computeVertexNormals()
   })
  }
  const boots=root.children.filter(o=>o.name==='Boot')
  const legs=root.getObjectByName('tights').geometry.attributes.position,base=legs.array.slice()
  // Boots and stocking cuffs share a rigid transform. In flight the
  // right knee folds back. On the ground one foot pivots at a time.
  const vertical=new V(0,1,0)
  // Lock the right ankle in world space while the hips travel around it.
  function pivot(id,t,yaw){
   const local=id==='strike'?t-1.1:id==='attack3'?t-.29:-1
   const lock=smooth((local+.13)/.13)*smooth((.84-local)/.13)
   const flight=sin(PI*Math.max(0,Math.min(1,local/.71)))
   const ankle=new V(-177,0,72)
   const offset=ankle.clone().applyAxisAngle(vertical,down[0])
    .sub(ankle.clone().multiplyScalar(1-.56*flight).applyAxisAngle(vertical,yaw)).multiplyScalar(lock)
   return {lock,flight,offset}
  }
  function feet(air,stance,yaw,spin,skill){
   const v=new V(),foot=new V(),hip=new V()
   const brace=skill?1:smooth(yaw/1.15)
   const shin=new V(),pelvis=new V(),kneeOffset=new V(),planted=new V()
   for(const b of boots){
    const s=Math.sign(b.position.x),right=s<0
    const step=PI/2,phase=yaw/step+(right?.25:.75)
    const floor=Math.floor(phase)
    const facing=step*(floor+smooth(2*(phase-floor)-.5)-(right?0:.5))
    // Let the torso follow through while both knees stay over the toes.
    // Negative yaw is also used for the full turn in the third attack.
    const support=facing+(1.03*Math.tanh(yaw/1.03)-facing)*smooth(yaw/.45)
    const swivel=skill?1.06-yaw:(support-yaw)*stance*(1-spin.lock)
    const bend=air*(right?.54:.075)+(right?0:.62*spin.flight)
    const anchor=new V(s*(85+92*stance-36*air),445*(1-cos(bend)),-445*sin(bend)-s*72*stance)
    anchor.z*=1-brace
    if(right)anchor.multiplyScalar(1-.56*spin.flight)
    else{
     anchor.x-=63*spin.flight
     anchor.y+=125*spin.flight
     anchor.z+=152*spin.flight
    }
    anchor.applyAxisAngle(vertical,swivel)
    b.position.copy(anchor)
    b.rotation.set(bend,swivel+s*.23*stance,0,'YXZ')
   }
   for(let i=0;i<legs.count;i++){
    v.fromArray(base,i*3)
    const s=v.x<0?-1:1,b=boots[s<0?0:1]
    const w=smooth((v.y-230)/490),knee=sin(PI*w)
    foot.set(v.x-s*85,v.y,v.z).applyQuaternion(b.quaternion).add(b.position)
    hip.copy(v).applyQuaternion(body.quaternion).add(body.position)
    foot.lerp(hip,w)
    foot.x+=s*stance*knee*24
    foot.z+=knee*(stance*81+air*(s<0?58:8))
    if(brace>0){
     // Blend the twist around each leg's centerline, not across its
     // diameter. Keep knees pointing over the planted toes.
     const dir=b.rotation.y-s*.23*stance
     pelvis.set(s*85,v.y,0).applyQuaternion(body.quaternion).add(body.position)
     shin.set(b.position.x,v.y,b.position.z)
     const weight=w*w
     planted.set(v.x-s*85,0,v.z).applyAxisAngle(vertical,b.rotation.y*(1-weight))
     planted.add(shin.lerp(pelvis,weight))
     planted.add(kneeOffset.set(s*21*knee,0,55*knee).applyAxisAngle(vertical,dir))
     foot.lerp(planted,brace)
    }
    legs.setXYZ(i,foot.x,foot.y,foot.z)
   }
   legs.needsUpdate=true
  }
  // Center the shaft across the line of reach. Both arms extend without
  // overreaching the elbow on the low side of a diagonal cut.
  function shaftFrame(elev,roll,reach,stance){
   const depth=reach+(374-reach)*stance
   const center=new V(-14*(1-stance),1010+103*stance,depth)
   const b=.32*(1-stance)+stance*Math.asin(80*Math.tan(elev)/374)
   const axis=new V(-cos(elev)*cos(b),sin(elev),cos(elev)*sin(b))
   const hook=new V(sin(b),0,cos(b)).applyAxisAngle(axis,roll)
   return {axis,hook,center}
  }
  // Sample the actual cutting edge, independent of frame rate and seek order.
  const cuts={attack1:[[.28,.54]],attack2:[[.4,.71]],attack3:[[.68,1]],
   strike:[[.28,.54],[.79,1.1],[1.49,1.81]],}
  for(const {id,release,impactEnd} of higanTiming.skills)cuts[id]=[[release,impactEnd]]
  // Absolute clip times keep growth, bursts and future battle SFX in sync.
  const burst=group(grip,'GrowthBurst')
  function light(o,color){
   o.material=new T.MeshBasicMaterial({color,transparent:true,side:T.DoubleSide,
    blending:T.AdditiveBlending,depthWrite:false})
   return o
  }
  const halos=[ruby,0xffd793].map((color,i)=>{
   const o=light(mesh(burst,new T.RingGeometry(i?.945:.88,1,48),color),color)
   o.rotation.set(i?.86:-.55,i?.4:-.27,0)
   return o
  })
  const rays=Array.from({length:18},(_,i)=>{
   const o=light(grid(burst,ruby,1,6,(u,v)=>[(u-.5)*26*sin(PI*v),v*164,0]),i%3?ruby:0xffdd95)
   o.rotation.set(.53*sin(i*7),0,i*tau/18,'ZXY')
   return o
  })
  function charge(id,time,size){
   burst.visible=false
   if(!skills[id]||time>=skills[id].chargeEnd)return size
   let value=1
   for(const [start,target] of skills[id].growth){
    const dt=time-start
    if(dt<0)break
    value+=(target-value)*smooth(dt/.105)
    if(dt>=.18)continue
    burst.visible=true
    flash.scale.setScalar(108*(1-dt/.18))
    flash.material.opacity=(1-dt/.18)**2
    const f=dt/.18,fade=sin(PI*f)**.52
    halos.forEach((o,i)=>{
     o.scale.setScalar(45+(i?285:385)*f)
     o.material.opacity=fade
    })
    rays.forEach((o,i)=>{
     o.position.set(0,40+f*(215+93*sin(31*i)),0).applyQuaternion(o.quaternion)
     o.scale.setScalar(fade*(.7+.3*cos(7*i)))
     o.material.opacity=fade
    })
   }
   return value
  }
  const fx=group(root,'MotionFX')
  const ribbons=[0xf30939,0xffedd1,0xff4164,0xff1742].map((c,i)=>{
   const o=grid(fx,c,24,1,()=>[0,0,0])
   o.material=new T.MeshBasicMaterial({color:c,transparent:true,depthWrite:false,side:T.DoubleSide})
   o.name='ScytheSlash'+i
   o.renderOrder=[2,4,3,1][i]
   if(i===3)o.material.blending=T.AdditiveBlending
   o.frustumCulled=false
   return o
  })
  const shadow=mesh(fx,new T.CircleGeometry(1,32),black)
  shadow.material=new T.MeshBasicMaterial({color:black,transparent:true,opacity:.29,depthWrite:false,side:T.DoubleSide})
  shadow.rotation.x=-PI/2
  const windLines=Array.from({length:9},(_,i)=>grid(fx,i%3?wine:gold,6,1,(u,v)=>[
   (i%2?1:-1)*(190+48*(i%4))+(v-.5)*6*sin(u*PI),14+i%3*85+u*u*44,305*u]))
  function effects(id,time,armed,travel,air){
   fx.visible=armed
   if(!armed)return
   fx.quaternion.copy(root.quaternion).invert()
   fx.position.copy(root.position).negate().applyQuaternion(fx.quaternion)
   shadow.scale.set(255-45*air+(moves[id]?60:0),125-28*air+(moves[id]?80:0),1)
   shadow.position.set(0,1,travel)
   if(id==='strike'||id==='attack3')shadow.position.add(root.position)
   windLines.forEach((o,i)=>{
    o.visible=id==='glide'
    const u=(time/.8+i*.382)%1
    o.position.z=560-1490*u
    o.scale.setScalar(sin(PI*u))
   })
   const cast=skills[id],span=cast?.27:.18
   const active=cuts[id]?.find(([a,b])=>time>a&&time<b+span)
   for(const o of ribbons)o.visible=!!active
   flutterCut(cast,time)
   if(!active)return
   const [a,b]=active,fade=1-smooth((time-b)/span)
   const first=Math.max(a,time-span),last=Math.min(time,b)
   for(let j=0;j<=24;j++){
    const u=j/24,t=first+(last-first)*u
    sampleBlade(id,t)
    ribbons.forEach((o,i)=>{
     const p=o.geometry.attributes.position
     const taper=Math.sqrt(u)*fade*smooth((time-a)/.065)
     const [angle,width,,depth]=bands[i]
     for(let side=0;side<2;side++){
      const v=onBlade(angle+side*width*taper)
      // The hook travels nearly tangent to its curve. Draw the inner wash
      // toward the hilt so the slash retains width at grazing angles.
      v.addScaledVector(edgeAxis,-side*depth*taper)
      v.y+=side*depth*.35*taper
      p.setXYZ(j+side*25,v.x,v.y,v.z)
     }
    })
   }
   ribbons.forEach((o,i)=>{
    o.material.opacity=bands[i][2]*fade
    o.geometry.attributes.position.needsUpdate=true
   })
  }
  // Reconstruct the blade in MotionFX space, including the planted foot pivot.
  const bands=[[.28,.81,.63,96],[.28,.064,1,14],[1.19,.095,.91,23],[.12,1.24,.29,136]]
  const edgeBase=new V(),edgeAxis=new V(),edgeHook=new V(),edgePoint=new V()
  function sampleBlade(id,t){
   const [yaw,elev,roll,reach,lift,size,lean]=sample(moves[id],t)
   const {axis,hook,center}=shaftFrame(elev,roll,reach,1)
   const turn=new T.Euler(lean,yaw,0,'YXZ')
   edgeAxis.copy(axis).applyEuler(turn).multiplyScalar(size)
   edgeHook.copy(hook).applyEuler(turn).multiplyScalar(size)
   edgeBase.copy(center);edgeBase.y-=770
   edgeBase.applyEuler(turn).add(pivot(id,t,yaw).offset)
   edgeBase.y+=770+lift
  }
  function onBlade(angle){
   return edgePoint.copy(edgeBase).addScaledVector(edgeAxis,1110-attackGrip+476*cos(angle))
    .addScaledVector(edgeHook,537*sin(angle))
  }
  // One reusable flock. Birth positions depend on clip time, never frame count.
  const wake=group(fx,'ScytheButterflies')
  const wingRim=[[0,5],[27,44],[59,62],[62,40],[52,21],[32,3],[46,-7],
   [37,-28],[22,-33],[15,-53],[10,-25],[0,-7]]
  const wingColors=[0xff1934,0xff5362,0x9e0626,0xffc285].map(c=>new T.Color(c))
  function flutterCut(cast,time){
   wake.visible=!!cast&&time>cast.release&&time<cast.impactEnd+.72
   if(!wake.visible)return
   const count=8+cast.n*3
   wake.children.forEach((bug,i)=>{
    const t=cast.release+(.055+.87*(i*.618034%1))*(cast.impactEnd-cast.release)
    const age=time-t,u=age/(.53+.18*sin(i*7)**2)
    bug.visible=i<count&&u>0&&u<1
    if(!bug.visible)return
    sampleBlade(cast.id,t)
    bug.position.copy(onBlade(.42+.69*(i*.381966%1)))
    bug.position.x+=u*(210*cos(17*i)+95*sin(age*13+i))
    bug.position.z+=u*(221*sin(13*i)+85*cos(age*14+i))
    bug.position.y+=u*(345+425*sin(i*5)**2)+85*sin(12*age+i)*Math.sqrt(u)
    bug.scale.setScalar((1.32+.53*sin(i*3.8)**2)*smooth(u/.12)*(1-smooth((u-.56)/.44)))
    bug.rotation.set(.33*cos(age*9+i),.48*sin(7*i+age*5),.66*cos(i*9+age*6))
    bug.children.forEach((wing,j)=>wing.rotation.y=(j?1:-1)*(.37+.47*sin(34*age+4*i)))
   })
  }
  const swarm=group(root,'JustButterflies')
  for(let i=0;i<11;i++){
   const bug=group(swarm,'Butterfly')
   for(const s of [-1,1]){
    const wing=group(bug,'Wing')
    // Two lobes with a swept forewing, a trailing point and a gold eye.
    const rim=wingRim
    for(const [lo,hi,c] of [[0,.73,ruby],[.73,.88,red],[.88,1,ink]]){
     grid(wing,c,1,rim.length-1,(u,t)=>{
      const [x,y]=rim[Math.round(t*(rim.length-1))],f=lo+u*(hi-lo)
      return [s*x*f,y*f,4*f]
     })
    }
    grid(wing,0xffda86,1,4,(u,t)=>[s*(31+10*cos(PI*t)),25+10*(2*u-1)*sin(PI*t),5])
   }
  }
  // Combine both lobes and markings per wing for one draw call per side.
  const wingMaterial=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  const prototype=group(null,'RedButterfly')
  for(const source of swarm.children[0].children){
   const positions=[],colors=[],indices=[]
   source.children.forEach((part,i)=>{
    const g=part.geometry,start=positions.length/3
    positions.push(...g.attributes.position.array)
    for(const k of g.index.array)indices.push(k+start)
    for(let j=0;j<g.attributes.position.count;j++)colors.push(...wingColors[i].toArray())
   })
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
   geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   geo.setIndex(indices);geo.computeVertexNormals()
   prototype.add(new T.Mesh(geo,wingMaterial))
  }
  for(let i=0;i<17;i++)wake.add(prototype.clone())
  // Keep the stored gold-edged souls distinct from the brief red dodge swarm.
  const souls=group(fx,'SoulButterflies')
  const colors=[0xff5462,0xffbd46,0xffedaa,0xfff9d4].map(color=>
   new T.MeshBasicMaterial({color,side:T.DoubleSide}))
  const orbiters=Array.from({length:3},()=>{
   const bug=swarm.children[0].clone()
   souls.add(bug)
   for(const wing of bug.children)wing.children.forEach((o,i)=>o.material=colors[i])
   return bug
  })
  const sparks=Array.from({length:6},()=>light(oval(fx,gold,0,0,0,1,1,1,5),0xffdc72))
  const flash=light(oval(burst,gold,0,0,0,1,1,1),0xfff6c7)
  const target=new V(),origin=new V()
  function soulFlight(id,time,battle){
   const cast=skills[id],count=cast?.n??battle?.soulCount??0
   const clock=battle?.soulClock??time
   sparks.forEach(o=>o.visible=false)
   souls.visible=count>0
   if(!count)return
   orbiters.forEach((bug,i)=>{
    const at=cast?.growth[i]?.[0]??Infinity
    bug.visible=i<count&&time<at
    if(!bug.visible)return
    const angle=clock*2.35+i*tau/3+.63
    const rise=sin(clock*4.7+i*2.4)
    origin.set(665*cos(angle),1030+155*rise+80*i,520*sin(angle))
    const u=smooth(1+(time-at)/.19)
    bug.position.copy(origin)
    if(u>0){
     // Track the moving socket in MotionFX coordinates, including weapon scale.
     fx.worldToLocal(burst.localToWorld(target.set(0,0,0)))
     const arc=(p,t)=>{
      p.copy(origin).lerp(target,t)
      p.y+=245*sin(PI*t)
      p.x+=135*cos(angle)*sin(PI*t)
     }
     arc(bug.position,u)
     sparks.forEach((o,j)=>{
      const t=u-(j+1)*.062
      o.visible=t>0
      if(!o.visible)return
      arc(o.position,t)
      o.scale.setScalar(22-2.7*j)
      o.material.opacity=(1-j/7)*sin(PI*u)**.45
     })
    }
    bug.rotation.set(.24*rise,.48*sin(angle),.42*cos(angle)+u*.7)
    bug.scale.setScalar(1.38*(1-.87*smooth((u-.76)/.24)))
    bug.children.forEach((w,j)=>w.rotation.y=(j?1:-1)*(.57+.52*sin(clock*25+i*2)))
   })
  }
  function pose(time,id,armed,battle=null){
   const tPose=id==='tPose',ready=armed
   const mode=tPose?'t':ready?'ready':'stand'
   if(mode!==current){
    if(current)body.remove(...drapes.get(current))
    if(!drapes.has(mode))drapes.set(mode,[-1,1].map(s=>furisode(s,mode)))
    body.add(...drapes.get(mode));current=mode
   }
   const glide=id==='glide',dodge=id==='dodge'||id==='just'
   const wave=sin(time*tau/(glide?1.6:3))
   let [yaw,elev,roll,reach,lift,size,lean,lag]=moves[id]?sample(moves[id],time):guard
   let air=0,travel=0
   const stance=moves[id]?smooth(time/.25)*smooth((moves[id].at(-1)[0]-time)/.36):0
   if(glide){
    air=.88+.12*wave;lift=158+32*wave;lean=.23+.026*wave
    yaw=-.25;elev=.23+.045*wave;lag=28*wave;travel=68*sin(time*tau/1.6)
   }else if(dodge){
    const spin=smooth((time-.07)/.67)
    air=.88+.12*sin(PI*spin);yaw-=tau*spin;lift=158+38*sin(PI*spin);lean=.23
    elev+=.32*sin(PI*spin);lag=-163*sin(PI*spin);travel=-358*sin(PI*smooth(time/.92))
   }else if(armed&&!moves[id])elev+=.024*wave
   if(dodge)roll=-.29
   if(battle)travel=0
   const airborne=glide||dodge,grounded=!!moves[id]
   // Apply the forward tilt after the spin so the tilted spine stays fixed.
   root.rotation.set(airborne?lean:0,armed?yaw:0,0,'XYZ')
   root.position.set(0,airborne?lift:0,travel).add(new V(0,770,0)).sub(new V(0,770,0).applyQuaternion(root.quaternion))
   body.rotation.x=armed&&!airborne?lean:0
   body.position.set(0,770+(grounded?lift:0),0).sub(new V(0,770,0).applyQuaternion(body.quaternion))
   const spin=pivot(id,time,yaw)
   root.position.add(spin.offset)
   feet(air,skills[id]?1:stance,yaw,spin,!!skills[id])
   const flutter=battle?battle.justAge:id==='just'?time-.14:-1
   swarm.visible=flutter>0&&flutter<1.18
   if(swarm.visible){
    swarm.quaternion.copy(root.quaternion).invert()
    swarm.position.copy(new V(0,0,-160).sub(root.position).applyQuaternion(swarm.quaternion))
    swarm.children.forEach((bug,i)=>{
     const f=flutter/1.18,a=i*2.4-f*2.5,r=138+655*f
     bug.position.set(r*cos(a),490+900*f+260*sin(i*7+f*3),r*sin(a))
     bug.rotation.set(.26*sin(a),.75*sin(a),.55*cos(a))
     bug.scale.setScalar(1.28*sin(PI*f)**.6)
     bug.children.forEach((w,j)=>w.rotation.y=(j?1:-1)*(.48+.59*sin(flutter*37+i)))
    })
   }
   grips.forEach(set=>set(armed))
   blinkers.forEach(fn=>fn(Math.max(0,1-Math.abs(time%3-2.45)*11)))
   head.rotation.set(.025*wave+(ready?.085-lean*.65:0),ready&&!dodge?-.42*sin(yaw):0,.018*wave)
   body.scale.y=armed?1:1+.003*wave
   blade.visible=armed
   // Scythe local +Y runs along the handle, +X points to the hook.
   // Roll it over between cuts so the hook leads on the reverse stroke.
   const {axis,hook,center}=shaftFrame(elev,roll,reach,stance)
   effects(id,time,armed,travel,air)
   shadow.visible=!battle
   orient(grip,hook,axis,hook.clone().cross(axis))
   grip.position.copy(center)
   if(armed&&!moves[id])grip.position.y+=9*wave
   blade.position.y=-restGrip+(restGrip-attackGrip)*stance
   burst.position.y=1540+blade.position.y
   resizeWeapon(charge(id,time,size))
   soulFlight(id,time,battle)
   for(const [i,arm] of arms.entries()){
    const s=i?1:-1
    if(armed){hold(i,axis,145+125*stance);drape(i,lag,air*162);continue}
    arm.children[0].getObjectByName('Wrist').quaternion.identity()
    arm.rotation.set(tPose?0:-.1-.02*wave,tPose?0:s*.06,s*(tPose?PI/2:.439))
    arm.children[0].rotation.x=tPose?0:-.18
    bendSleeves[i](arm.children[0].rotation.x)
   }
  }
  return {root,head,hair,pose}
 }
 return {actor,scythe,group,batch}
}
