// Midnight express: exterior, uniform and mechanical doors from the original hard encounter.
function midnightExpress(T,scene){
 const S=new T.Group();scene.add(S)
 const hard=true
const pi=Math.PI,{sin,cos,abs,min,max}=Math,clamp=(x,l,h)=>min(h,max(l,x)),mix=(a,b,k)=>a+(b-a)*k
function add(p,o,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
const group=(p,...xyz)=>add(p,new T.Group(),...xyz),cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,10,7),tube=new T.CylinderGeometry(1,1,1,20),ring=new T.TorusGeometry(1,.12,6,24),mats={}
function mesh(p,geo,color,x,y,z,a,b,d){
let mat=color.isMaterial?color:mats[color]??=new T.MeshLambertMaterial({color,flatShading:true})
let o=add(p,new T.Mesh(geo,mat),x,y,z);o.renderOrder=mat.userData.order||0;o.scale.set(a,b,d);return o}
const box=(p,...a)=>mesh(p,cube,...a),egg=(p,...a)=>mesh(p,ball,...a),rod=(p,...a)=>mesh(p,tube,...a),flat=color=>new T.MeshBasicMaterial({color}),ink=0x192039,white=0xfff6de,gold=0xffbb13,red=0xf43621,steel=0x80909a
let roof=group(S),world=group(S),sun=add(S,new T.DirectionalLight(0xffecd2,2.1),5,8,6)
const skyLight=add(S,new T.HemisphereLight(0xffffff,0xb7bacc,2.15))
scene.background=new T.Color(0x070d29)
 scene.fog=new T.FogExp2(0x172348,.02)
for(let s of [-1,1]){
for(let i=0;i<126;i++){let height=4+(i*17%9);let o=box(world,[0x5a839e,0x859fb5,0x92b1ce][i%3],s*(11+i%3*4),height/2-6,3*i-190,4,height,2.8);for(let j=0;j<3;j++)box(o,0xffdfa7,-.502*s,.34-j*.2,0,.01,.05,.8)}
}
// Reuse the full exterior for each coupled car, including its roof.
const carModel=group(roof)
box(carModel,0x555e7a,0,-.23,0,9,.45,32)
for(let s of [-1,1]){
box(carModel,gold,4.25*s,.02,0,.15,.03,32)
for(let i=-15;i<=14;i+=2)box(carModel,0xacb7be,s*3.65,.03,i,.7,.05,1.72)
box(carModel,0x353e55,4.5*s,.3,0,.12,.6,32)}
for(let i=-15;i<16;i+=2)box(carModel,0x333951,0,.005,i,6.6,.01,.03)
const carriage=group(carModel)
box(carriage,0xb9c6cc,0,-2.52,0,8.9,4.22,31.96)
box(carriage,0x173845,0,-4.85,0,8,.55,31.6)
for(let side of [-1,1]){
 const x=side*4.47
 box(carriage,0x008678,x,-3.5,0,.06,.45,31.95)
 box(carriage,gold,x,-3.84,0,.06,.08,31.95)
 for(let j=-5;j<=5;j++){
  let z=j*2.84,door=j%3===0
  if(door)box(carriage,steel,x,-2.63,z,.1,3.83,2.56)
  box(carriage,ink,x+side*.07,-2.1,z,.09,1.85,2.31)
  box(carriage,0xffdb96,x+side*.13,-2.1,z,.06,1.6,2.08)
  box(carriage,ink,x+side*.17,-2.1,z,.04,door?4:1.6,.09)
  if(door)box(carriage,0x123440,x+side*.13,-.81,z,.09,.35,1.6)
 }
 for(let z of [-12,-10,10,12])rod(carriage,ink,3.32*side,-5.08,z,.72,.55,.72).rotation.z=pi/2
}
const carSpacing=32.8
const coupledCars=[]
for(let n of [-1,1,2,3]){
 const car=carModel.clone(true)
 car.position.z=-n*carSpacing
 roof.add(car);coupledCars.push(car)
}
for(let n of [-1,0,1,2]){
 let z=-(n+.5)*carSpacing
 box(roof,0x28353e,0,-2.58,z,3.25,3.6,.84)
 box(roof,0x505867,0,-4.65,z,1.4,.45,.84)
 box(roof,0x465565,0,-.17,z,5.8,.30,.86)
 for(let x of [-1.55,1.55])box(roof,0x58646b,x,-2.6,z,.11,3.6,.88)
}
const track=group(roof),sleepers=group(track)
box(track,0x525d51,0,-6.51,-39,380,.65,400)
box(track,0x797b72,0,-6.03,-39,10.9,.36,400)
box(track,0x9b9587,0,-5.83,-39,8.9,.16,400)
for(let side of [-1,1]){
 // Rail heads meet the bottom of the wheels, at y=-5.44.
 const x=side*3.32
 box(track,0x434b52,x,-5.59,-39,.28,.09,400)
 box(track,0x525a61,x,-5.525,-39,.13,.14,400)
 box(track,0xc0c6c8,x,-5.455,-39,.24,.03,400)
 box(track,0x646d63,side*8,-6.13,-39,3.8,.09,400)
}
const sleeperPitch=2.4
for(let i=-90;i<=68;i++){
 const tie=box(sleepers,i%2===0?0x53504a:0x5e5951,0,-5.68,i*sleeperPitch,8.1,.16,.56)
 for(let side of [-1,1])box(tie,0x373d42,side*3.32/8.1,.53,0,.048,.15,.7)
}
let travel=0,trainSpeed=1
const orb=egg(roof,flat(0xffefab),-25,12,-96,11,11,11)
for(let side of [-1,1]){
 for(let i=0;i<26;i++){
  let h=9+(i*13%17),x=side*(24+i%4*3),z=16-i*4
  box(roof,0x625678,x,h/2-8,z,5,h,4)
  for(let j=0;j<3;j++)box(roof,0xffd293,x-side*2.52,h-9-j*1.6,z,.08,.42,3)
 }
 box(roof,0x37354b,side*6,9,0,.055,.055,155)
}
for(let i=0;i<22;i++){
 let z=192-i*18
 for(let side of [-1,1])box(world,0x393950,side*6,.5,z,.22,18,.22)
 box(world,0x393950,0,9.5,z,12.2,.22,.24)
}
// Each object wraps beyond the camera far plane, with its windows attached.
for(const o of world.children){
 o.userData.startZ=o.position.z
 o.userData.span=abs(o.position.x)>9?378:396
}
function scrollWorld(distance){
 for(const o of world.children){
  const span=o.userData.span
  o.position.z=(o.userData.startZ+distance+span*1.5)%span-span/2
  o.visible=abs(o.position.z)<188&&(!roof.visible||o.position.z<30)
 }
}
const shadowMat=new T.MeshBasicMaterial({color:0x131323,transparent:true,opacity:.33})
function human(p,n,x,z){
let boss=n===99,hero=n===88,root=group(p,x,0,z),body=group(root),head=group(body,0,1.58,0),arms=[],legs=[]
let skin=[0xffbf92,0xffd7b6,0xd99669,0xffc297][n%4],hair=[0x292331,0x56332b,0x292538,0x9b4a27,0x554746][n%5],coat=boss?0x101c36:hero?0x138885:[0x283550,0xc4523b,0x256568,0xd6a13c,0x506584,0x81445f][n%6]
rod(root,shadowMat,0,.014,0,.39,.01,.28)
box(body,coat,0,1.01,0,.55,.65,.34);box(body,white,0,1.19,.174,.21,.3,.025);box(body,boss?gold:red,0,1.09,.195,.078,.4,.04)
rod(body,skin,0,1.36,0,.12,.2,.12)
egg(head,skin,0,0,0,.338,.362,.298);egg(head,hair,0,.17,-.055,.36,.27,.32)
if(!boss){for(let i=-2;i<=2;i++)box(head,hair,i*.116,.246-.02*abs(i),.213,.126,.13+(i+n)%3*.052,.116).rotation.z=.18
if(n%4===1)box(head,hair,0,-.038,-.19,.62,.58,.21)}
for(let s of [-1,1]){
egg(head,skin,s*.329,0,0,.058,.09,.047)
egg(head,white,s*.125,.025,.268,.074,.077,.035);egg(head,ink,s*.124,.025,.299,.032,.052,.014)
box(head,hair,s*.125,.12,.28,.155,.031,.033).rotation.z=s*(boss?.42:-.13)
if(n%3===0&&!boss){for(let j of [-1,1]){box(head,ink,.133*s,.026+j*.092,.325,.241,.018,.022);box(head,ink,.133*s+j*.112,.026,.325,.018,.18,.022)}box(head,ink,0,.047,.325,.05,.018,.025)}
let arm=group(body,.35*s,1.26,0);arms.push(arm);box(arm,coat,0,-.244,0,.162,.51,.23);egg(arm,boss?white:skin,0,-.55,0,.101,.126,.115)
let leg=group(body,.144*s,.72,0);legs.push(leg);box(leg,ink,0,-.314,0,.22,.65,.29);box(leg,0x171623,0,-.64,.05,.244,.148,.39)
if(boss){box(arm,gold,0,-.1,0,.175,.048,.245);box(body,gold,s*.211,1.31,0,.15,.06,.37)}
}
egg(head,hero?red:0xe48768,0,-.047,.3,.054,.048,.056)
let mouth=egg(head,0x53232c,0,-.15,.275,.078,.016,.019)
if(boss){rod(head,ink,0,.32,0,.434,.205,.415);rod(head,gold,0,.267,0,.44,.044,.422);box(head,ink,0,.227,.32,.63,.059,.4);egg(head,gold,0,.342,.42,.057,.057,.025);box(head,hair,0,-.106,.302,.256,.052,.03);rod(arms[1],gold,0,-.56,.4,.045,.95,.045).rotation.x=pi/2}
return {root,body,head,mouth,arms,legs,n,x,z,down:-1}}
const boss=human(roof,99,0,-5)
boss.root.scale.setScalar(1.82)
const regalia=group(boss.body),royalCap=group(boss.head),royalCuffs=boss.arms.map(a=>group(a)),stars=group(roof),trim=flat(0xffd464)
const ruby=0x9d082a,velvet=0x500d29,ivory=0xffebca
// Ceremonial railway uniform: layered cape, ornate shoulders, braid and insignia.
const cape=group(regalia,0,1.32,-.225)
for(let i=-3;i<=3;i++){
 const panel=box(cape,i%2?ruby:velvet,i*.15,-.57,-.07-abs(i)*.018,.17,1.18,.085)
 panel.rotation.z=i*.075;panel.rotation.x=.18
 box(panel,trim,0,-.48,.51,.96,.035,.17)
}
for(let side of [-1,1]){
 box(regalia,gold,side*.30,1.32,0,.30,.11,.46)
 egg(regalia,trim,side*.31,1.38,0,.18,.07,.24)
 for(let j=0;j<6;j++)rod(regalia,trim,side*(.22+j*.041),1.239,.217,.017,.18+(j%2)*.032,.017)
 box(regalia,ivory,side*.28,1.28,-.13,.25,.105,.14)
 for(let j=0;j<4;j++)egg(regalia,trim,side*.13,.78+j*.102,.19,.025,.025,.018)
 for(let j=0;j<3;j++)box(royalCuffs[side===-1?0:1],trim,0,-.39+j*.058,0,.172,.027,.247)
 box(regalia,gold,side*.115,1.22,.19,.092,.085,.018).rotation.z=-side*.42
}
box(regalia,0xcb183e,0,1.08,.226,.115,.69,.042).rotation.z=-.64
for(let x of [-.018,.018])box(regalia,trim,x,1.08,.251,.016,.68,.01).rotation.z=-.64
for(let j=0;j<3;j++){
 box(regalia,[0xcc3033,0x0e60ac,0x0a9e8f][j],-.203+j*.057,1.14,.21,.044,.065,.023)
 egg(regalia,trim,-.203+j*.057,1.08,.226,.035,.037,.014)
}
egg(regalia,trim,.17,1.17,.258,.075,.075,.025)
egg(regalia,0xa00037,.17,1.17,.279,.045,.045,.019)
box(regalia,trim,0,.742,.19,.55,.066,.045)
egg(regalia,trim,0,.742,.236,.095,.058,.025)
rod(royalCap,ruby,0,.348,0,.442,.22,.425)
rod(royalCap,trim,0,.454,0,.448,.038,.432)
rod(royalCap,trim,0,.258,0,.452,.056,.435)
egg(royalCap,trim,0,.355,.438,.095,.09,.037)
egg(royalCap,0xaf092d,0,.355,.472,.046,.046,.021)
for(let side of [-1,1])for(let j=0;j<4;j++){
 let leaf=egg(royalCap,trim,side*(.09+j*.049),.288+j*.022,.439-j*.017,.044,.015,.017)
 leaf.rotation.z=side*(.56+j*.07)
}
const starlight=flat(0xe4efff)
for(let i=0;i<105;i++)box(stars,starlight,40*sin(i*52),4+i*17%25,-29-i%30,.12,.12,.12)
function lighting(){
 regalia.visible=royalCap.visible=stars.visible=hard
 for(const cuff of royalCuffs)cuff.visible=hard
 sun.color.set(hard?0x94afff:0xffecd2);skyLight.intensity=hard?1.12:2.15
 orb.material.color.set(hard?0xe2f4ff:0xffefab)
 orb.material.fog=false
 orb.position.set(hard?-12.7:-25.4,hard?6.6:12,-96)
 orb.scale.setScalar(hard?5.45:10.9)
 if(hard){scene.background.set(0x070d29);scene.fog.color.set(0x172348)}
}
function pose(v,t,run=0,shock=false){
v.body.position.y=abs(sin(t*9))*.085*run
v.head.rotation.z=.047*sin(t*2+v.n)
v.mouth.scale.y=shock?.078:.016
for(let i=0;i<2;i++){let k=i?1:-1;v.legs[i].rotation.x=sin(t*10)*k*run*.76;v.arms[i].rotation.x=-sin(t*10)*k*run*.78+(shock?1.06:.06);v.arms[i].rotation.z=k*(shock?.88:.11)}
}
const doors=group(roof),rows=[]
doors.visible=false
for(let i=0;i<8;i++){
 const row=group(doors,0,0,i+.75)
 rows.push(row)
 for(let side of [-1,1]){
  const panel=group(row)
  box(panel,0xcad7de,0,1.18,0,2.4,2.36,.12)
  box(panel,0x23334a,0,1.57,.07,1.87,1.15,.04)
  box(panel,0x54839a,0,1.57,.1,1.72,1,.03)
  box(panel,0x00867f,0,.68,.07,2.4,.21,.04)
  box(panel,0xff4131,0,2.23,.07,.54,.11,.04)
  box(panel,ink,-side*1.16,1.18,0,.09,2.36,.18)
 }
}
function placeDoors(row,gap){
 row.children.forEach((panel,j)=>panel.position.x=(j?1:-1)*(gap+panel.scale.x*1.2))
}
const commuters=group(roof),packs=[]
commuters.visible=false
for(let i=0;i<3;i++){
 const root=group(commuters)
 const runners=Array.from({length:6},(_,j)=>human(root,i*6+j,0,0))
 packs.push({root,runners})
}
lighting()
for(const row of rows)for(const panel of row.children)panel.scale.x=4.5/2.4
// Combine rigid geometry into indexed vertex-colour batches to keep the moving scenery cheap.
function batch(parts,parent){
 const p=[],n=[],colors=[],indices=[],v=new T.Vector3(),normal=new T.Matrix3()
 parent.updateWorldMatrix(true,true)
 const inv=parent.matrixWorld.clone().invert()
 for(const root of parts){
  root.traverse(o=>{
   if(!o.isMesh)return
   const m=inv.clone().multiply(o.matrixWorld),g=o.geometry,offset=p.length/3
   normal.getNormalMatrix(m)
   for(let i=0;i<g.attributes.position.count;i++){
    v.fromBufferAttribute(g.attributes.position,i).applyMatrix4(m);p.push(v.x,v.y,v.z)
    v.fromBufferAttribute(g.attributes.normal,i).applyNormalMatrix(normal);n.push(v.x,v.y,v.z)
    const c=o.material.color,k=o.material.isMeshBasicMaterial?1:.56+.37*max(0,.48*v.x+.73*v.y+.49*v.z)
    colors.push(c.r*k*.77,c.g*k*.83,c.b*k)
   }
   for(const j of g.index.array)indices.push(offset+j)
  })
  parent.remove(root)
 }
 const g=new T.BufferGeometry()
 for(const [name,values] of [['position',p],['normal',n],['color',colors]])g.setAttribute(name,new T.Float32BufferAttribute(values,3))
 g.setIndex(indices)
 return add(parent,new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true})))
}
batch([...sleepers.children],sleepers)
batch(roof.children.filter(o=>![boss.root,doors,commuters,track,orb,stars].includes(o)),roof)
batch([...stars.children],stars)
for(const row of rows)for(const panel of row.children)batch([...panel.children],panel)
for(const pack of packs)for(const v of pack.runners){
 for(const p of [v.head,...v.arms,...v.legs,v.body])batch(p.children.filter(c=>c.isMesh),p)
}

for(const s of [-1,1])for(let j=0;j<14;j++){
 const parts=world.children.filter(o=>o.userData.span===378&&Math.sign(o.position.x)===s&&Math.floor((o.position.z+190)/27)===j)
 if(parts.length){
  const m=batch(parts,world)
  m.userData.startZ=parts[0].position.z;m.userData.span=378
  m.geometry.translate(0,0,-m.userData.startZ)
 }
}
const shadow=rod(roof,shadowMat,0,.079,0,.45,.01,.28)
let prev=0
return (e,x,z,t)=>{
 const a=e.rail,kind=a?.kind,r=a?a.t-a.wind:0,f=a?clamp(a.t/a.wind,0,1):0
 const dt=max(0,t-prev);prev=t
 if(!t){trainSpeed=1;travel=0}
 trainSpeed=kind==='brake'?max(.04,trainSpeed-dt*3.8):min(1,trainSpeed+dt*.52)
 travel+=dt*12*trainSpeed;scrollWorld(travel);sleepers.position.z=travel%sleeperPitch
 S.position.set(-x,-.064,-z)
 boss.root.position.set(e.x,.07+e.y,e.z);boss.root.visible=e.hp>0
 pose(boss,t,0,true)
 boss.head.rotation.x=0;boss.root.rotation.y=0;cape.rotation.x=0
 boss.body.rotation.set(kind==='brake'?.28*(1-f):-.13*clamp((e.flash-t)/.14,0,1),kind==='cross'&&r>=0&&r<.48?r*13:0,0)
 if(kind==='stamp'){
  boss.legs[0].rotation.x=-.8*e.y/4.6;boss.legs[1].rotation.x=.55*e.y/4.6
  boss.arms[0].rotation.z=1.6*e.y/4.6
 }
 if(['stamp','line','cross'].includes(kind))boss.arms[1].rotation.x=r<0?2.65:1.36
 if(e.cine){
  const {rise,slam,hold}=e.cine
  boss.root.rotation.y=-.7*(1-rise)
  boss.head.rotation.x=.29*(1-slam)-.12*slam*hold
  boss.arms[0].rotation.x=.17+rise*1.88*(1-slam)+.9*slam
  boss.arms[0].rotation.z=-.13-.52*slam
  boss.arms[1].rotation.x=.16+2.75*rise-1.32*slam
  boss.arms[1].rotation.z=.1+.68*rise*(1-slam)
  boss.body.rotation.y=.48*rise-.78*slam
  boss.body.rotation.x=.14*slam
  cape.rotation.x=.37+.16*sin(t*9)
 }
 boss.body.position.z=0
 if(e.fall){
  const {kneel:k,recoil:r,fall:f,bounce:b}=e.fall
  e.fall.root=boss.root;boss.root.visible=true
  boss.body.rotation.set(-.27*r+.28*k+1.24*f-.09*b,.19*r*(1-k),.13*k*(1-f))
  boss.body.position.y=.06*r+.39*f+.08*b
  boss.body.position.z=-.36*k
  boss.head.rotation.x=-.34*r+.48*k-.58*f
  cape.rotation.x=.65*r+.19*k
  for(let i=0;i<2;i++){
   boss.legs[i].rotation.x=(i?-.55:.55)*r-.12*k
   boss.arms[i].rotation.x=.93*r-.12*k+.8*f
   boss.arms[i].rotation.z=(i?1:-1)*(.19+.88*r+.6*f)
  }
 }
 doors.visible=kind==='doors'
 if(doors.visible){
  boss.arms[0].rotation.z=1.5*f
  rows.forEach((row,i)=>{
   const age=r-i*.12
   row.visible=age<.6&&row.position.z<z+.65
   placeDoors(row,railGap(age))
  })
 }
 commuters.visible=kind==='crowd'
 if(commuters.visible){
  for(const {root} of packs)root.visible=false
  for(const [i,w] of a.waves.entries()){
   const p=packs[i%3],depth=-12+(a.t-i*.94)*15
   if(depth< -12||depth>12)continue
   p.root.visible=true;p.root.position.z=depth
   let j=0
   for(let lane=-4;lane<=4;lane++)if(abs(lane-w.gap)>1){
    const v=p.runners[j++];v.root.position.x=lane;pose(v,t*1.45+j*.51,1,true)
   }
  }
 }
 return shadow
}
}
function railGap(t){
 const sat=u=>Math.max(0,Math.min(1,u))
 return t<0?4.28*(1-sat(1+t/.32)**2):4.5*sat((t-.18)/.42)
}
