function mountainOni(T,scene){
 const {sin,cos,PI}=Math,V=(...v)=>new T.Vector3(...v)
 const skin=0xbf3d44,cheek=0xd45044,dark=0x331728,hair=0x21182c,fang=0xffe6ad,steel=0x30344a,gold=0xe2a547,cloth=0x302046
 const group=(p,x=0,y=0,z=0)=>{let g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
 const base=group(scene),torso=group(base,0,.78,0),head=group(torso,0,1.35,.27),mats=new Map()
 function mesh(p,g,c,x=0,y=0,z=0){
  if(!mats.has(c))mats.set(c,new T.MeshPhongMaterial({color:c,side:T.DoubleSide,shininess:[steel,gold].includes(c)?38:9,specular:0x252431}))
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
 function rings(p,c,rows,n=24){
  const coords=[],indices=[]
  rows.forEach(([y,w,d,z],j)=>{
   for(let i=0;i<n;i++){
    const a=2*PI*i/n,k=j*n+i,l=j*n+(i+1)%n
    coords.push(w*sin(a),y,z+d*cos(a))
    if(j)indices.push(k-n,l-n,k,k,l-n,l)
   }
  })
  let g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(coords,3));g.setIndex(indices);g.computeVertexNormals()
  return mesh(p,g,c)
 }
 // Pear-shaped torso and protruding lower belly.
 rings(torso,skin,[[-.28,.28,.3,0],[-.15,.64,.53,.07],[.02,.83,.68,.15],[.26,.944,.84,.2],[.53,.93,.82,.18],[.76,.85,.69,.09],[.97,.84,.57,0],[1.14,.71,.47,0],[1.28,.37,.34,.06],[1.35,.21,.19,.09]])
 bulb(torso,0x772539,0,.34,1.035,.058,.035,.017)
 rings(torso,cloth,[[-.34,.78,.63,.02],[-.1,.88,.72,.13],[.055,.89,.76,.135]])
 rings(torso,gold,[[-.05,.9,.751,.14],[.028,.902,.76,.14]])
 bulb(torso,gold,0,-.02,.909,.17,.16,.05)
 bulb(torso,dark,0,-.02,.95,.105,.103,.021)
 rings(torso,0xab5d29,[[-.49,.5,.2,.6],[-.19,.57,.23,.69],[-.06,.55,.22,.7]])
 for(let j=0;j<18;j++){
  const a=j*PI/9
  bulb(torso,j%3?0x352738:gold,.67*sin(a),1.107-.24*cos(a),.62*cos(a)+.12,.106,.111,.105,8)
 }
 // Brow, cheekbones, tusks and swept horns.
 bulb(head,hair,0,.158,-.118,.558,.556,.492,18)
 bulb(head,skin,0,.045,.085,.495,.49,.425,18)
 bulb(head,cheek,0,-.175,.2,.438,.291,.353,16)
 bulb(head,dark,0,-.202,.53,.296,.106,.047)
 bulb(head,0x922933,0,-.02,.515,.165,.093,.119)
 for(let i=-2;i<=2;i++){
  let x=i*.084
  rod(head,fang,[x,-.142,.574],[x,-.195,.58],.042,.029,6)
 }
 const arms=[],legs=[]
 for(let d of [-1,1]){
  for(let j=0;j<3;j++)bulb(head,hair,d*(.411+j*.034),.32-j*.145,-.04,.189,.25,.27,9)
  rod(head,skin,[d*.36,.04,.06],[d*.77,.24,-.015],.164,.008)
  const horn=[d*.298,.415,.22],bend=[d*.445,.661,.245]
  rod(head,0xbb7838,horn,bend,.144,.08)
  rod(head,fang,bend,[d*.461,.928,.293],.082,.002)
  bulb(head,dark,d*.213,.103,.458,.19,.093,.048).rotation.z=d*.29
  bulb(head,0xffce41,d*.207,.10,.495,.133,.061,.034).rotation.z=d*.28
  bulb(head,0x391827,d*.179,.10,.525,.019,.048,.013,8)
  rod(head,hair,[d*.03,.136,.531],[d*.444,.28,.385],.068,.049)
  rod(head,fang,[d*.255,-.25,.541],[d*.284,-.024,.615],.071,.004)
  bulb(head,0x611d2a,d*.072,-.052,.613,.036,.02,.013,8)
  for(let j=0;j<3;j++)rod(torso,dark,[d*.52,-.14-.11*j,.79],[d*(.12+.07*j),-.17-.11*j,.92-.048*j],.033,.002,6)
  const leg=group(base,d*.49,.77,.01);legs.push(leg)
  bulb(leg,skin,0,-.23,0,.341,.391,.339)
  rod(leg,steel,[0,-.61,0],[0,-.356,0],.242,.288)
  rod(leg,gold,[0,-.43,0],[0,-.39,0],.29,.29)
  bulb(leg,skin,0,-.637,.076,.277,.162,.36)
  for(let j=-1;j<=1;j++)bulb(leg,fang,.136*j,-.679,.375,.07,.05,.127,7)
  const arm=group(torso,d*.809,.946,.01);arms.push(arm)
  bulb(arm,skin,0,-.24,0,.327,.466,.316)
  bulb(arm,steel,0,.015,0,.389,.26,.39)
  for(let j=-1;j<=1;j++)rod(arm,gold,[d*.215,.119,j*.18],[d*.42,.38,j*.227],.088,.006,7)
  rod(arm,steel,[0,-.47,.035],[0,-.85,.13],.294,.225)
  for(let y of [-.52,-.78])rod(arm,gold,[0,y,.1],[0,y-.057,.1],.285,.278)
  bulb(arm,skin,0,-.974,.155,.264,.272,.28)
  for(let j=-1;j<=1;j++)bulb(arm,cheek,d*.075,-1.02+.01*j,.32+j*.01,.131,.157,.136,8).position.x=j*.139
 }
 const club=group(arms[0],0,-.954,.15)
 club.rotation.x=-.28;club.rotation.z=-.15
 rod(club,0x733532,[0,.32,0],[0,-.57,0],.073,.083)
 rod(club,steel,[0,-.4,0],[0,-1.52,0],.13,.235,12)
 for(let j=0;j<4;j++){
  const y=-.54-j*.26,r=.145+j*.026
  rod(club,gold,[0,y,0],[0,y-.037,0],r+.01,r+.016)
  for(let i=0;i<7;i++){
   const a=(i+j*.5)*PI*2/7
   rod(club,0xc6beaa,[r*sin(a),y-.123,r*cos(a)],[(r+.123)*sin(a),y-.13,(r+.123)*cos(a)],.058,.004,5)
  }
 }
 bulb(club,gold,0,-1.52,0,.235,.048,.235)
 const end=group(club,0,-1.52,0)
 scene.add(new T.HemisphereLight(0xf5f3ff,0xa398bd,1.58))
 const key=new T.DirectionalLight(0xffdaba,2.1);key.position.set(4,6,3);scene.add(key)
 const rim=new T.DirectionalLight(0x72cdff,2.3);rim.position.set(-3,3,-5);scene.add(rim)
 function pose(e,x,z,t,walk){
  const phase=t*7,w=walk?sin(phase):0
  const wind=e.phase==='wind',rush=e.phase==='rush'
  const prep=wind?1-e.timer/e.span:0,after=e.phase==='recover'?Math.max(0,t-e.cut):2
  const smooth=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)}
  const load=wind?smooth(prep*3.7):rush?1:1-smooth((after-.09)/.46)
  const swing=e.kind==='sweep'?load:0,charge=e.kind==='rush'?load:0,jump=e.kind==='jump'?load:0
  const cut=wind?smooth((prep-.835)/.25):smooth((after+.08)/.24+.33)
  const air=e.y/2.25, crouch=jump*(1-air)
  const stride=rush?sin(t*21):w
  base.position.set(e.x-x,e.y,e.z-z);base.rotation.y=e.angle;base.visible=e.hp>0
  torso.position.y=.78+.024*sin(t*3)+.055*Math.abs(stride)-.31*crouch-.15*charge
  torso.rotation.set(.56*charge+.32*crouch-.14*air-.18*Math.max(0,(e.flash-t)/.14),swing*(-.81+2.12*cut)+.11*stride,.09*swing-.13*charge)
  head.rotation.y=-torso.rotation.y*.75;head.rotation.x=.11-.36*charge
  for(let j=0;j<2;j++){
   const d=j?1:-1
   legs[j].rotation.x=-.47*d*stride-.64*air
   legs[j].rotation.z=d*(.48*crouch+.18*air)
   legs[j].position.y=.77+Math.max(0,stride*d)*.135-.09*crouch
   arms[j].rotation.z=d*(.345+.73*jump+.32*charge+.16*swing)
   arms[j].rotation.x=j?-.23+.28*stride-.6*swing-1.61*charge-2.23*jump:-.84-.2*stride-.44*swing+2.47*charge-1.65*jump
  }
  club.rotation.z=-.15+.24*swing
  club.rotation.x=-.28+.22*swing+.44*charge
  if(e.cine){
   const {rise,slam,hold}=e.cine,up=rise*(1-slam),down=slam*hold
   arms[0].rotation.x+=-1.93*up+.29*down
   arms[0].rotation.z+=.19*down-.37*up
   arms[1].rotation.z+=.74*up+.52*down
   club.rotation.x+=.17*up-.04*down
   torso.rotation.x+=-.16*up+.18*down
   torso.rotation.y+=.52*up-.26*down
   torso.position.y+=.09*up-.05*down
   head.rotation.x+=-.24*up-.18*down
   head.rotation.y=-torso.rotation.y*.8
  }
  if(e.fall){
   const {kneel:k,recoil:r,fall:f,bounce:b}=e.fall
   e.fall.root=base;base.visible=true
   torso.rotation.set(-.4*r+.38*k+1.06*f-.09*b,.18*r-.14*k,.11*k)
   torso.position.y=.78-.23*k+.41*f+.09*b
   head.rotation.x=-.41*r+.28*k-.31*f
   for(let j=0;j<2;j++){
    const d=j?1:-1
    legs[j].rotation.x=(1.52+.06*d)*k
    legs[j].position.y=.77-.28*k
    arms[j].rotation.x=-.42-.62*r-.52*f
    arms[j].rotation.z=d*(.34+.8*r+.54*f)
   }
   club.rotation.x=-.28+1.13*k;club.rotation.z=-.15-.62*f
  }
  base.updateMatrixWorld()
  return [end.getWorldPosition(V()),club.getWorldPosition(V())]
 }
 return pose
}
