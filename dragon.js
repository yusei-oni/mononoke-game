function flameDragon(T,scene){
 const {sin,cos,PI}=Math,V=(...v)=>new T.Vector3(...v)
 const dark=0x331728,fang=0xfff4d9
 const hide=0xdb2c28,plate=0x96182a,ruby=0xfa4833,bronze=0xed9540,ivory=0xffdda1
 // The volcanic arena is unlit vertex colour geometry, but the dragon uses Phong shading.
 scene.add(new T.HemisphereLight(0xfff1eb,0xffad96,1.85))
 const key=new T.DirectionalLight(0xfff4ee,2.1)
 key.position.set(4,7,4);scene.add(key)
 const rim=new T.DirectionalLight(0xffb877,1.76)
 rim.position.set(-4,3,-6);scene.add(rim)
 const group=(p,x=0,y=0,z=0)=>{let g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
 const base=group(scene),torso=group(base),head=group(torso,0,1.94,.64),mats=new Map()
 function mesh(p,g,c,x=0,y=0,z=0){
  if(!mats.has(c)){
   const mat=new T.MeshPhongMaterial({color:c,side:T.DoubleSide,shininess:[bronze,fang,ivory].includes(c)?36:14,specular:0x362122})
   mat.emissive.copy(mat.color).multiplyScalar(.18)
   mat.userData.fill=.24
   mats.set(c,mat)
  }
  const o=new T.Mesh(g,mats.get(c));o.position.set(x,y,z);p.add(o);return o
 }
 function bulb(p,c,x,y,z,w,h,d,n=12){
  const o=mesh(p,new T.SphereGeometry(1,n,Math.max(6,n/2)),c,x,y,z);o.scale.set(w,h,d);return o
 }
 function rod(p,c,a,b,r,s=r,n=10){
  let start=V(...a),end=V(...b),v=end.clone().sub(start),mid=start.lerp(end,.5)
  const o=mesh(p,new T.CylinderGeometry(s,r,v.length(),n),c,...mid.toArray())
  o.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return o
 }

 function loft(p,c,rows,n=14){
  let xyz=[],ix=[]
  rows.forEach(([z,y,w,h],j)=>{
   for(let i=0;i<n;i++){
    const a=2*PI*i/n,k=j*n+i,l=j*n+(i+1)%n
    xyz.push(w*cos(a),y+h*sin(a),z)
    if(j)ix.push(k-n,l-n,k,k,l-n,l)
   }
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(ix);g.computeVertexNormals()
  return mesh(p,g,c)
 }
 loft(torso,hide,[[-2,.77,.08,.1],[-1.42,.9,.51,.45],[-.65,1.05,.75,.69],[0,1.21,.72,.8],[.38,1.41,.54,.62],[.54,1.82,.37,.47],[.72,1.98,.28,.26]])
 for(let i=0;i<6;i++)bulb(torso,i%2?bronze:0xd2632a,0,.7+i*.207,.35+i*.068,.44-i*.037,.2,.23)
 const tail=group(torso,0,.87,-1.35)
 let last=tail
 const joints=[]
 for(let j=0;j<8;j++){
  const b=group(last,0,0,j?-.42:0),r=.391-.043*j
  rod(b,hide,[0,0,0],[0,0,-.46],r,r-.04)
  rod(b,bronze,[0,r*.65,-.08],[0,r+.25,-.36],r*.51,.001)
  joints.push(b);last=b
 }
 for(let i=0;i<7;i++)rod(torso,ruby,[0,1.23+.155*i,-1.54+i*.33],[0,1.65+.18*i,-1.85+i*.33],.18,.005)
 loft(head,ruby,[[-.5,.07,.03,.03],[-.26,.14,.44,.4],[.1,.12,.51,.41],[.4,.04,.37,.28],[.82,-.035,.3,.195],[.96,-.04,.18,.13],[.98,-.055,0,0]])
 const jaw=group(head,0,-.15,.19)
 loft(jaw,hide,[[-.17,0,.1,.08],[.12,-.055,.354,.18],[.65,-.095,.29,.1],[.78,-.06,.025,.03]])
 bulb(jaw,0xff4418,0,.02,.38,.25,.076,.38)
 const wings=[],legs=[]
 for(const d of [-1,1]){
  // Crown, barbed cheek, luminous eyes and two rows of fangs.
  rod(head,bronze,[d*.31,.32,.02],[d*.56,.64,-.32],.175,.113)
  rod(head,ivory,[d*.56,.64,-.32],[d*.63,.91,-.77],.115,.002)
  rod(head,plate,[d*.3,.01,.3],[d*.81,.38,-.48],.215,.01)
  rod(head,bronze,[d*.29,.02,.27],[d*.74,-.1,-.34],.15,.002)
  bulb(head,0xffed58,d*.352,.159,.385,.097,.093,.165).rotation.z=d*.42
  bulb(head,0x251222,d*.388,.16,.484,.019,.079,.034)
  rod(head,plate,[d*.208,.194,.586],[d*.57,.356,.01],.059,.116)
  bulb(head,dark,d*.182,.091,.834,.058,.039,.077)
  // Small back teeth leave room for the two pairs of interlocking canines.
  for(let j=0;j<3;j++){
   const z=.32+.097*j,w=.304-j*.017
   rod(head,ivory,[d*w,-.112,z],[d*w,-.248,z+.034],.043,.003,7)
   rod(jaw,ivory,[d*w,-.04,z-.14],[d*w,.076,z-.137],.039,.002,7)
  }
  for(const upper of [true,false]){
   const curve=new T.QuadraticBezierCurve3(...(upper?
    [V(d*.264,-.072,.689),V(d*.39,-.335,.745),V(d*.307,-.599,.567)]:
    [V(d*.168,-.109,.665),V(d*.198,.141,.846),V(d*.174,.346,.755)]))
   const g=new T.TubeGeometry(curve,12,1,12,false),pos=g.attributes.position
   for(let i=0;i<=12;i++){
    const t=i/12,center=curve.getPointAt(t),r=(upper?.115:.096)*(1-t*t)*(.99-.48*t)+.001
    for(let j=0;j<=12;j++){
     const k=i*13+j,v=V().fromBufferAttribute(pos,k).sub(center).multiplyScalar(r).add(center)
     pos.setXYZ(k,v.x,v.y,v.z)
    }
   }
   g.computeVertexNormals()
   mesh(upper?head:jaw,g,fang).name=(upper?'UpperFang':'LowerFang')+(d<0?'L':'R')
  }
  for(const h of [0,1]){
   const leg=group(torso,d*(h?.52:.59),h?.96:1.18,h?-1.07:.06)
   legs.push([leg,d*(h?-1:1)])
   const n=h?.96:1.18
   bulb(leg,h?hide:plate,d*.12,-.23,.02,.3,.449,.338)
   rod(leg,ruby,[d*.15,-.35,.035],[d*.26,-n+.147,.27],.208,.126)
   bulb(leg,plate,d*.26,-n+.135,.42,.23,.16,.32)
   for(let k=-1;k<=1;k++)rod(leg,ivory,[d*.26+k*.124,-n+.126,.58],[d*.26+k*.159,-n+.032,.84-.04*Math.abs(k)],.075,.003,7)
  }
  const wing=group(torso,d*.4,1.64,-.29)
  wings.push([wing,d])
  const wrist=[d*1.18,1.27,-.47],elbow=[d*.5,.41,-.1]
  rod(wing,plate,[0,0,0],elbow,.19,.137)
  rod(wing,hide,elbow,wrist,.14,.085)
  rod(wing,ivory,wrist,[d*1.26,1.57,-.39],.092,.001)
  const tips=[[2.8,.88,-1],[2.58,-.12,-1.45],[1.93,-.62,-1.74],[1.14,-.77,-1.75],[.18,-.53,-1.12],[0,0,0]].map(([x,y,z])=>[x*d,y,z])
  tips.forEach((tip,i)=>{
   rod(wing,i?plate:bronze,wrist,tip,i?.062:.096,.009)
   if(!i)return
   const a=tips[i-1],m=a.map((q,j)=>(q+tip[j])*.4+wrist[j]*.2)
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute([...wrist,...a,...m,...tip],3));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals()
   mesh(wing,g,i%2?0xe52829:0xff5035)
  })
 }
 const throat=bulb(torso,hide,0,1.88,.56,.34,.57,.34)
 const core=bulb(head,0xffc64b,0,-.19,.92,.1,.1,.1)
 for(const c of [0xffed58,0xffc64b])mats.get(c).emissive.setHex(c).multiplyScalar(.92)
 return (e,x,z,t,walk)=>{
  const sky=e.kind==='sky'&&(e.phase==='wind'||e.phase==='landing'),tailing=e.kind==='tail'
  const prep=sky?Math.min(1,e.y/4.2):e.phase==='wind'?1-e.timer/e.span:0,age=e.phase==='recover'?t-e.cut:10
  const fire=sky||e.kind==='fire',bite=e.kind==='bite',air=Math.min(1,e.y/3)
  const blowing=e.kind==='fire'&&e.phase==='recover'&&age<e.breathDuration
  const sustain=blowing?Math.min(1,(e.breathDuration-age)/.31):0
  const open=Math.min(1,prep*2.7+Math.max(sustain,1-age/(fire?.68:.18)))
  const step=walk?sin(t*8):0,attack=Math.max(.78*sustain,1-age/.34)
  base.position.set(e.x-x,e.y,e.z-z);base.rotation.y=e.angle;base.visible=e.hp>0
  if(tailing){
   const u=e.phase==='wind'?Math.max(0,(prep-.72)/.28):0
   // The tail crosses the forward axis at impact and completes a full turn.
   base.rotation.y+=e.phase==='wind'?-.85*Math.min(1,prep*2)+(PI+.85)*u:age<.32?PI*(1+Math.sin(age/.32*PI/2)):0
  }
  // Brace, rear up and inhale, then pitch forward just as the existing hit frame arrives.
  const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
  const charging=e.kind==='fire'&&e.phase==='wind'
  const dip=charging?Math.sin(PI*ease(prep/.34)):0
  const inhale=charging?ease((prep-.15)/.52)*(1-ease((prep-.846)/.154)):0
  const release=charging?ease((prep-.846)/.154):e.kind==='fire'?attack:0
  const lift=.29*inhale-.085*dip
  torso.rotation.x=-lift
  torso.position.y=.038*sin(t*3)+.048*Math.abs(step)+.27*inhale-.14*dip
  torso.scale.x=1+.105*inhale
  const neck=charging?.34*inhale:.26*prep
  throat.visible=charging
  throat.position.y=1.82+neck*.46
  throat.scale.y=.33+neck*.64
  head.position.set(0,1.93+.09*sin(t*3)+neck-.17*dip-(bite?.64:.28)*attack-.28*(charging?release:0),.64-(charging?.21*inhale:.18*prep)+(bite?.62:.09)*attack+.09*(charging?release:0))
  head.rotation.y=head.rotation.z=0
  head.rotation.x=sky?.72:.12+.25*attack+(charging?.24*dip-.42*inhale+.25*release:-.2*prep)-.22*Math.max(0,(e.flash-t)/.14)
  jaw.rotation.x=charging?.12+ease(prep/.68)*(.91-.22*release):.12+.69*open
  core.visible=fire&&prep>.1
  core.scale.setScalar(charging?(.06+.239*ease(prep/.81))*(1+.08*sin(42*t))*(1-release):.045+prep*.25)
  for(const [w,d] of wings){
   w.rotation.z=d*(.11*sin(t*3)+(charging?.73*inhale-.32*dip-.2*release:.35*prep)+.49*air*sin(t*12)-.2*attack)
   w.rotation.y=d*.28*inhale
  }
  for(const [l,d] of legs){
   const rest=l.position.z>0?1.18:.96
   l.position.y=charging?(rest-torso.position.y-l.position.z*Math.sin(lift))/Math.cos(lift):rest
   l.rotation.x=lift+.39*step*d+.55*air
  }
  if(e.cine){
   const {rise,slam,hold}=e.cine
   const roar=slam*hold,brace=rise*(1-slam)
   torso.rotation.x=.22*brace-.33*roar
   torso.position.y+=.22*roar-.26*brace
   torso.scale.x+=.13*roar
   head.position.y+=.43*roar-.29*brace
   head.position.z-=.2*roar
   head.rotation.x+=.36*brace-1.04*roar+.038*roar*sin(31*t)
   jaw.rotation.x+=roar*(.97+.07*sin(34*t))
   throat.visible=roar>.05;throat.scale.y=.33+.38*roar
   core.visible=false
   for(const [w,d] of wings){w.rotation.z+=d*(.88*roar-.36*brace);w.rotation.y=d*.32*roar}
   for(const [l] of legs){
    const lift=-torso.rotation.x
    l.position.y=((l.position.z>0?1.18:.96)-torso.position.y-l.position.z*Math.sin(lift))/Math.cos(lift)
    l.rotation.x=lift
   }
  }
  if(e.fall){
   const {kneel:k,recoil:r,fall:f,bounce:b}=e.fall
   e.fall.root=base;base.visible=true
   torso.position.y=.19*r-.36*k-.13*f+.09*b
   torso.rotation.x=-.18*r+.14*f
   head.position.set(.34*f,1.93+.33*r-.25*k-.41*f+.17*b,.64+.24*k)
   head.rotation.set(.12-.88*r+.12*k-.24*f,.43*f,.2*f)
   jaw.rotation.x=.12+.84*r+.1*k
   for(const [w,d] of wings){w.rotation.z=d*(.46*r-.38*k-.12*f);w.rotation.y=d*(.78*k+.25*f)}
   for(const [l,d] of legs){l.rotation.x=-(l.position.z>0?.57:.4)*k-.16*f;l.rotation.z=d*.28*k}
  }else for(const [l] of legs)l.rotation.z=0
  tail.rotation.x=-torso.rotation.x
  joints.forEach((j,i)=>{j.rotation.y=tailing&&(prep>0||age<.32)?.04*sin(i-t*10):.155*sin(t*2-i*.43)+.06;j.rotation.x=-.085+.027*i})
  return []
 }
}
