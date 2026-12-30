function Vermilion(T,map){
const V=(...a)=>new T.Vector3(...a),P=(x,y,z=0)=>V(x,1000-y,z),pi=Math.PI,deg=pi/180,root=new T.Group(),parts=[],M={}
function mat(id,c,r,m,tex=false){
 M[id]=new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,map:tex?map:null,side:T.DoubleSide});M[id].name=id;M[id].atlas=tex
}
mat('lacquer',0xffffff,.26,.24,true);mat('silk',0xffffff,.86,.01,true);mat('portrait',0xffffff,.87,0,true);mat('steel',0xffffff,.2,.39,true)
mat('gold',0xffbb55,.25,.54);mat('edge',0xfbe4ad,.24,.4);mat('red',0xb90818,.23,.3);mat('wine',0x570813,.34,.15);mat('hair',0x241e2a,.56,.08);mat('lock',0x382e38,.48,.08);mat('black',0x211c25,.78,.05);mat('cord',0xf3d9b8,.76,0);mat('skin',0xffc38e,.85,0);mat('iron',0x414050,.32,.5)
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
// Rows in the reference drawing's coordinate system. Each cross-section has independent width and depth.
function loft(g,m,rows,opts={}){
 const {front=261,back=1077,n=28,pow=1,margin=.94,stretch=1,off=0,cap=true}=opts
 let pts=[],idx=[],uv=[],q=t=>Math.sign(t)*Math.abs(t)**pow
 for(let j=0;j<rows.length;j++){
  let [y,x,z,w,d,ty=y,tw=w,tx=x]=rows[j]
  for(let i=0;i<n;i++){
   let a=2*pi*i/n,u=q(Math.sin(a)),v=q(Math.cos(a))
   pts.push(P(x+w*u,y,z+d*v))
   let rear=i>n/4&&i<3*n/4
   uv.push(((rear?back:front)+(rear?-1:1)*(tx+clamp(u,-margin,margin)*tw)*stretch+off)/1536,1-ty/1024)
   if(j){let b=j*n+i,c=j*n+(i+1)%n;idx.push(b-n,b,c,c,c-n,b-n)}
  }
 }
 if(cap&&!M[m].atlas)for(let i=1,h=(rows.length-1)*n;i<n-1;i++)idx.push(0,i,i+1,h,h+i+1,h+i)
 // Split atlas islands exactly at the silhouette, retaining shared surface normals.
 if(cap&&M[m].atlas)for(let row of [rows[0],rows.at(-1)]){
  let [y,x,z,w,d]=row
  loft(g,m==='lacquer'?'wine':m==='portrait'?(y<60?'hair':'skin'):'black',[[y-.15,x,z,w,d],[y+.15,x,z,w,d]],{n,pow})
 }
 let o=mesh(g,m,pts,idx,uv)
 if(M[m].atlas){
  let a=o.geometry.toNonIndexed(),u=a.attributes.uv
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<n;i++){
   let rear=i>=n/4&&i<3*n/4
   for(let h=0;h<6;h++){
    let k=(j*n+i)*6+h,l=idx[k],row=rows[Math.floor(l/n)],s=clamp(q(Math.sin(2*pi*(l%n)/n)),-margin,margin)
    if(g!==chest&&g!==head&&g!==belt)rear=false;let yy=row[5]??row[0],xx=(row[7]??row[1])+s*(row[6]??row[3]),sign=Math.sign(row[1])
    if(g.name.startsWith('Hakama'))xx=sign*(90+32*s)
    if(g.name.startsWith('Greave'))xx=sign*(yy<780?90:yy<860?101:110)+s*18
    if(g.name.startsWith('Boot'))xx=sign*120+s*18
    if(g.name.startsWith('Sleeve')||g.name.startsWith('Pauldron')){
     if(m==='silk'){xx=sign*151+s*13;yy=clamp(yy,306,338)}
     else{yy=clamp(yy,183,284);xx=sign*(131+(yy-182)*.34)+s*12}
    }
    if(g.name.startsWith('Bracer')){xx=sign*(yy<399?164:178)+s*12;yy=clamp(yy,374,477)}
    if(g===head&&yy<65)xx*=.6
    if(g===head && rear){xx*=.7;yy=Math.min(yy,108)}
    if(g===head&&!rear&&yy>108)xx*=.9
    if(g===chest&&m==='silk')xx*=.7
    u.setXY(k,((rear?back:front)+(rear?-1:1)*xx*stretch+off)/1536,1-yy/1024)
   }
  }o.geometry.dispose();o.geometry=a
 }
}
function band(g,m,row,h=3){
 let [y,x,z,w,d]=row
 loft(g,m,[[y-h,x,z,w,d],[y-h*.5,x,z,w+1.4,d+1.4],[y,x,z,w,d]],{cap:false})
}
function oval(g,m,x,y,z,w,h,d){
 loft(g,m,Array.from({length:11},(_,i)=>{let a=pi*i/10;return [y-h*Math.cos(a),x,z,Math.max(.1,w*Math.sin(a)),Math.max(.1,d*Math.sin(a))]}),{n:16})
}
const chest=group('Cuirass',0,375),belt=group('Girdle',0,390),head=group('Head',0,152),locks=group('Ponytail',0,42,-64)
loft(chest,'black',[[135,0,0,39,38],[160,0,0,62,53],[194,0,0,141,64],[225,0,0,125,70],[355,0,0,78,57]])
loft(chest,'lacquer',[[169,0,0,78,55],[181,0,0,104,65],[208,0,2,112,75],[249,0,4,110,81],[275,0,3,102,78],[303,0,1,88,69],[320,0,0,80,64]],{pow:.78,margin:.9})
for(let j=0;j<3;j++){
 let y=304+j*19,w=85-j*3
 loft(chest,'lacquer',[[y,0,0,w-3,64-j],[y+6,0,0,w+1,67-j],[y+21,0,0,w-2,65-j]])
 band(chest,'wine',[y+21,0,0,w-1,66-j],2)
}
loft(chest,'silk',[[123,0,0,40,37,146],[149,0,0,46,42],[178,0,0,50,47]])
band(chest,'gold',[148,0,0,46,42],2)
loft(head,'skin',[[100,0,0,28,30],[165,0,0,34,33]])
loft(head,'portrait',[[32,0,-3,35,40],[54,0,0,51,53],[75,0,3,52,57],[96,0,5,49,57],[111,0,9,44,52],[125,0,16,37,43],[142,0,28,17,28],[147,0,36,6,14]],{pow:.83,margin:.97,n:40})
loft(head,'hair',[[20,0,-17,13,17],[32,0,-17,47,48],[53,0,-15,61,63],[79,0,-20,58,61],[114,0,-28,49,45],[137,0,-35,33,26]])
function tuft(g,m,rows){loft(g,m,rows.map(([x,y,z,r,d=r*.62])=>[y,x,z,r,d]),{n:8})}
for(let i=-4;i<=4;i++){
 let t=i/4,x=t*52,z=59-30*t*t,end=[115,79,84,102,72,66,78,86,119][i+4]
 tuft(head,i%2?'hair':'lock',[[x*.48+6,23,-6,4],[x*.82,38,z*.69,15],[x,54,z,12],[x-6,Math.min(end-5,end*.75+8),z+6,7],[x+(i<=0?-14:10),end,z+11,.25]])
}
for(let i=-3;i<=3;i++){
 const x=i*11
 tuft(head,i%2?'lock':'hair',[[x+18,5+Math.abs(i)*4,0,.3],[x,23+Math.abs(i)*3,13,10],[x-7,38,23,13],[x,58,27,10]])
}
for(let s of [-1,1]){
 oval(head,'skin',s*49,103,5,10,16,9)
 for(let j=0;j<6;j++){
  let z=22-j*14
  tuft(head,j%2?'lock':'hair',[[36*s,42,z,10],[s*52,62+j*7,z,14],[s*57,79+j*8,z,9],[s*(j%2?80:61),85+j*9,z-10,.2]])
 }
 for(let j=0;j<3;j++)tuft(head,'hair',[[s*15,50,-10-j*14,22],[s*34,34,-14-j*14,15],[s*(54+j*5),26+j*9,-30-j*14,.2]])
 tube(locks,'red',[[s*12,39,-75],[s*18,71,-96],[s*20,121,-105]],2)
 tuft(locks,'gold',[[s*20,118,-105,3],[s*20,131,-105,5]])
}
oval(locks,'red',0,37,-69,24,17,18)
for(let i=-3;i<=3;i++)tuft(locks,i%2?'lock':'hair',[[i*14,10+Math.abs(i)*5,-105,1],[i*9,24,-99,16],[i*6,39,-90,16],[i*9,53,-116,12],[i*13,80-i*5,-145+5*i,.1]])
// Belt, braided cord and hanging tails
loft(belt,'silk',[[352,0,0,79,60],[368,0,0,85,67],[391,0,0,91,69],[413,0,0,91,68]])
for(let k=0;k<3;k++)tube(belt,'cord',Array.from({length:145},(_,i)=>{
 let a=i*pi/72,b=a*23+k*2*pi/3
 return [(89+5*Math.sin(b))*Math.sin(a),379+5*Math.cos(b),(68+5*Math.sin(b))*Math.cos(a)]
}),5,6)
oval(belt,'cord',0,379,78,16,14,11)
const arms=[],legs=[],skirts=[]
for(let s of [-1,1]){
 tube(belt,'cord',[[0,380,82],[s*32,409,84],[s*43,391,78],[s*26,380,82],[s*8,383,90],[s*22,454,104]],6)
 oval(belt,'gold',s*22,454,104,8,8,8)
 tuft(belt,'cord',[[s*22,457,104,7],[s*22,478,106,12],[s*22,504,110,14]])
 for(let j=-2;j<=2;j++)tube(belt,'edge',[[s*22+j*3,460,110],[s*22+j*5,504,118]],.85)
 let thigh=group('Hakama'+s,64*s,425),shin=group('Greave'+s,101*s,714),boot=group('Boot'+s,122*s,915)
 legs.push({s,thigh,shin,boot})
 function side(g,m,rows,opt){loft(g,m,rows.map(([y,x,z,w,d,...r])=>[y,x*s,z,w,d,...r]),opt)}
 side(thigh,'silk',[[404,57,0,55,55,620],[475,64,0,65,68,615],[550,80,0,75,80,621],[606,92,2,80,83,624],[658,100,0,81,79],[679,103,0,75,72],[698,104,0,57,61],[736,103,0,43,45,710]],{margin:.84})
 side(shin,'black',[[690,101,0,36,38],[730,104,0,41,43],[818,116,0,36,38],[927,122,0,28,29]])
 side(shin,'lacquer',[[717,103,7,36,45,728],[737,104,6,51,54],[762,108,2,50,53],[777,110,0,53,55],[814,115,-3,48,53],[875,122,0,35,37],[927,122,0,36,37]],{margin:.88})
 for(let [y,x,w] of [[746,104,51],[778,110,54],[926,122,37]])band(shin,'gold',[y,s*x,y<750?6:0,w,w+2],4)
 band(shin,'red',[885,s*122,0,39,40],9)
 side(boot,'silk',[[901,122,0,31,33,919],[935,123,0,35,39],[957,127,15,40,57],[973,130,36,44,82],[991,130,37,45,85]],{pow:.77})
 side(boot,'black',[[987,130,36,46,86],[998,130,36,46,86]],{pow:.7})
 let arm=group('Sleeve'+s,127*s,207),fore=group('Bracer'+s,171*s,342),hand=group('Glove'+s,185*s,487)
 arms.push({s,arm,fore,hand})
 side(arm,'black',[[176,121,0,36,41,300],[234,138,0,43,48,305],[288,153,0,40,43,311],[311,159,0,42,44],[340,171,0,36,38],[363,173,0,30,34,338]],{margin:.77})
 let shoulder=group('Pauldron'+s,127*s,207)
 arms.at(-1).shoulder=shoulder
 for(let j=0;j<4;j++){
   let y=153+35*j,x=121+j*16,w=39-j*1.6
   side(shoulder,'lacquer',[[y-(j?4:10),x-7,0,w-17,34,y+12],[y+7,x,0,w-3,54,y+15],[y+36,x+9,0,w+2,62-j*2,y+32],[y+43,x+10,0,w+3,63-j*2,y+37]],{margin:.78})
   band(shoulder,'gold',[y+43,(x+10)*s,0,w+3,63-j*2],4)
   for(let z of [-1,1])oval(shoulder,'gold',s*(x+20),y+24,z*(55-j*2),3,4,3)
 }
 side(fore,'black',[[318,166,0,30,32],[381,176,0,34,36],[490,185,0,25,25]])
 side(fore,'lacquer',[[349,172,0,29,34,363],[373,175,0,41,43],[409,178,0,36,38],[448,183,0,27,30],[473,185,0,32,32],[493,185,0,29,30]],{margin:.85})
 for(let [y,x,w] of [[377,175,42],[451,183,29],[470,185,32]])band(fore,'gold',[y,s*x,0,w,w+1],4)
 oval(hand,'black',s*186,510,0,29,34,24)
 for(let i=-1.5;i<2;i++)oval(hand,'black',s*(186+12*i),533-Math.abs(i)*4,7,7,20,11)
 oval(hand,'black',s*160,514,8,10,20,12)
}
// Individual overlapping tassets
for(let i=0;i<8;i++){
 const a=i*pi/4,g=group('Tasset'+i,84*Math.sin(a),398,65*Math.cos(a));skirts.push({g,a})
 for(let j=0;j<4;j++){
  let pts=[],uv=[],idx=[],trim=[]
  for(let k=0;k<3;k++){
   let y=391+j*48+[0,15,61][k],w=91+(y-390)*.36+(k?6:0),d=73+(y-390)*.24+(k?6:0)
   for(let l=0;l<=10;l++){
    let r=a+(l/10-.5)*.765,x=w*Math.sin(r),z=d*Math.cos(r),h=y-7*Math.abs(l/5-1)
    pts.push(P(x,h,z));uv.push(((i===4?1077:261)+(i===4?-1:1)*clamp(x,-78-(h-390)*.25,78+(h-390)*.25))/1536,1-(Math.min(h,572))/1024)
    if(k===2)trim.push([x,h,z])
    let b=pts.length-1;if(k&&l)idx.push(b-12,b-1,b,b,b-11,b-12)
   }
  }
  mesh(g,'lacquer',pts,idx,uv);tube(g,'gold',trim,2)
  for(let l of [0,10])tube(g,'gold',[l,l+11,l+22].map(b=>[pts[b].x,1000-pts[b].y,pts[b].z]),1.5)
  if(j)for(let l of [2,8]){let p=pts[11+l];oval(g,'wine',p.x,1000-p.y,p.z,4,10,4)}
 }
}
const blade=group('Greatsword',0,154)
loft(blade,'silk',[[58,0,0,13,13],[75,0,0,12,12],[215,0,0,12,12],[249,0,0,19,19]],{front:1419,back:1419})
for(let y of [60,76,220,236,245])band(blade,'gold',[y,0,0,y>219?18:14,y>219?18:14],5)
tuft(blade,'gold',[[0,43,0,2],[0,53,0,21],[0,69,0,15]])
function plate(outline,m,d,scale=1){
 const poly=outline.map(([x,y])=>new T.Vector2(x,y)),ids=T.ShapeUtils.triangulateShape(poly,[]).flat()
 for(let s of [1,-1])mesh(blade,m,outline.map(([x,y])=>P(x-1419,y,s*d)),s>0?ids.slice().reverse():ids,outline.flatMap(([x,y])=>[x/1536,1-y/1024]))
 for(let i=0;i<outline.length;i++){
  let [x,y]=outline[i],[u,v]=outline[(i+1)%outline.length]
  mesh(blade,m==='steel'?'iron':'gold',[P(x-1419,y,d),P(u-1419,v,d),P(u-1419,v,-d),P(x-1419,y,-d)],[0,1,2,2,3,0])
 }
}
plate([[1372,305],[1466,305],[1457,848],[1370,995]],'steel',6)
plate([[1327,258],[1370,258],[1419,232],[1464,258],[1510,258],[1494,284],[1474,293],[1481,345],[1455,337],[1442,303],[1419,332],[1398,303],[1382,340],[1359,345],[1366,298],[1341,281]],'lacquer',13)
band(blade,'wine',[229,0,0,15,15],13)
for(let s of [-1,1])tube(blade,'edge',[[s*47,312,6],[s*42-4,841,6]],1)
const Y=V(0,1,0),X=V(1,0,0),Z=V(0,0,1),Q=()=>new T.Quaternion(),axis=(v,a)=>Q().setFromAxisAngle(v,a*deg)
function place(g,p,q){g.position.copy(p);g.quaternion.copy(q)}
function orient(g,target){
 let u=target.clone().sub(g.position).normalize(),v=g.axis
 g.quaternion.setFromUnitVectors(v,u)
}
for(let {arm,fore,hand} of arms){arm.axis=fore.bind.clone().sub(arm.bind).normalize();fore.axis=hand.bind.clone().sub(fore.bind).normalize()}
for(let {thigh,shin,boot} of legs){thigh.axis=shin.bind.clone().sub(thigh.bind).normalize();shin.axis=boot.bind.clone().sub(shin.bind).normalize()}
// t, hips, torso, lean, sink, advance, hand x y z, sword yaw, elevation, roll
let frames=[
[0,-14,-24,5,18,0,-135,532,235,-55,53,-30],
[.36,-28,-60,10,60,-78,-296,608,146,-113,52,-68],
[.62,-34,-73,5,70,-80,-300,714,82,-138,34,-72],
[.72,-23,-52,8,62,-50,-270,715,164,-112,30,-68],
[.88,16,24,21,83,135,62,527,411,6,-2,-60],
[1.04,42,76,23,99,222,335,355,163,111,-16,-51],
[1.23,43,81,22,95,227,322,357,106,132,-10,-46],
[1.51,26,62,12,75,210,268,486,138,125,9,64],
[1.68,-14,-14,16,66,224,8,579,395,12,12,74],
[1.87,-38,-80,9,42,265,-323,713,86,-124,26,77],
[2.12,-34,-67,3,32,255,-268,822,81,-145,48,52],
[2.42,-16,-27,-9,8,230,-83,1026,94,-171,42,8],
[2.62,-11,-15,-10,9,248,-35,1046,120,-178,36,3],
[2.78,8,3,18,67,380,12,723,394,-177,139,0],
[2.91,23,20,32,125,465,61,404,430,-174,194,0],
[3.05,24,24,35,132,477,67,354,405,-172,199,0],
[3.43,23,22,30,121,467,65,387,394,-173,197,0],
[3.94,5,1,10,53,374,0,502,309,-204,170,44],
[4.39,-14,-24,5,18,0,-135,532,235,-55,53,-30]]
const duration=4.39
function sample(t){
 let i=0;while(i<frames.length-2&&frames[i+1][0]<t)i++
 const key=k=>{let row=frames[clamp(k,0,frames.length-1)].slice();if(k>=frames.length-1){row[9]-=180;row[10]=180-row[10];row[11]+=180}return row}
 let a=key(i-1),b=key(i),c=key(i+1),d=key(i+2),u=clamp((t-b[0])/(c[0]-b[0]),0,1)
 return b.map((x,j)=>x+(c[j]-x)*u*u*(3-2*u)+.5*u*(1-u)*((1-u)*(c[j]-a[j])-u*(d[j]-x)))
}
const lengths={ready:5,action:duration,run:1/.6,dodge:.35,fire:2.55}
const smooth=(a,b,t)=>{let u=clamp((t-a)/(b-a),0,1);return u*u*(3-2*u)}
let running
function run(t,drive=0){
 if(!running)running=(typeof ChidoriMotion==='function'?ChidoriMotion:require('./motion.js'))(T).sample(0)
 const u=(t%1)*60,k=Math.floor(u),f=u-k
 function joint(name){
  const a=running[k][name],b=running[k+1][name]
  return {p:a.p.clone().lerp(b.p,f),r:a.r.clone().slerp(b.r,f)}
 }
 const hips=joint('Hips'),body=joint('Chest').r,center=hips.p.clone().multiplyScalar(1.105).add(V(0,22,0))
 body.multiply(axis(X,drive*13))
 center.y-=drive*32
 const at=v=>v.clone().sub(V(0,575,0)).applyQuaternion(body).add(center)
 place(belt,at(belt.bind),hips.r);place(chest,at(chest.bind),body)
 place(head,at(head.bind),joint('Head').r)
 place(locks,locks.bind.clone().sub(head.bind).applyQuaternion(head.quaternion).add(head.position),head.quaternion.clone().multiply(axis(X,12*Math.sin(8*pi*t))))
 place(blade,at(V(-217,884,-149)),body.clone().multiply(axis(Z,27)))
 function link(g,a,b){
  g.position.copy(a);orient(g,b)
 }
 for(let {arm,fore,hand,s,shoulder} of arms){
  const side=s>0?'.L':'.R',a=at(arm.bind)
  // Lower only the forward swing and keep both bone lengths constant.
  const upper=joint('Forearm'+side).p.sub(joint('UpperArm'+side).p).setLength(145)
  const lower=joint('Hand'+side).p.sub(joint('Forearm'+side).p).setLength(149)
  const rise=smooth(-25,96,lower.y)
  const e=a.clone().add(upper.applyAxisAngle(X,deg*13*rise))
  const h=e.clone().add(lower.applyAxisAngle(X,deg*24*rise))
  link(arm,a,e);link(fore,e,h);place(hand,h,fore.quaternion)
  place(shoulder,a,body.clone().slerp(arm.quaternion,.48))
 }
 for(let {thigh,shin,boot,s} of legs){
  const side=s>0?'.L':'.R',foot=joint('Foot'+side)
  const a=center.clone().add(V(s*63,0,0).applyQuaternion(hips.r))
  const b=joint('Shin'+side).p.multiplyScalar(1.105).add(V(s*19,23,0))
  const c=foot.p.multiplyScalar(1.105).add(V(s*20,24,0))
  if(drive){
   c.z*=1+.13*drive
   const dir=c.clone().sub(a),dist=dir.length();dir.normalize()
   const pole=b.clone().sub(a);pole.addScaledVector(dir,-pole.dot(dir)).normalize()
   const along=(dist*dist+291**2-202**2)/(2*dist)
   b.lerp(a.clone().addScaledVector(dir,along).addScaledVector(pole,Math.sqrt(Math.max(0,291**2-along**2))),smooth(0,.45,drive))
  }
  link(thigh,a,b);link(shin,b,c);place(boot,c,foot.r)
  thigh.scale.y=a.distanceTo(b)/291;shin.scale.y=b.distanceTo(c)/202
 }
 for(let {g,a} of skirts){
  const shin=joint('Shin'+(Math.sin(a)>0?'.L':'.R')).p
  const flare=10+Math.max(0,Math.cos(a)*shin.z*.22)
  place(g,g.bind.clone().sub(V(0,575,0)).applyQuaternion(hips.r).add(center),hips.r.clone().multiply(axis(Y,a/deg)).multiply(axis(X,-flare)).multiply(axis(Y,-a/deg)))
 }
}
// Continuous travel around the vertical axis with a counter-turn in the windup.
const bankAngle=t=>9*smooth(.45,.82,t)*(1-smooth(1.54,1.9,t))
const stanceWidth=t=>139*smooth(.05,.4,t)*(1-smooth(.53,.86,t))
                    +154*smooth(1.53,1.89,t)*(1-smooth(2.13,2.53,t))
function spin(t){
 const wind=smooth(0,.52,t),swing=smooth(.46,1.89,t),settle=smooth(1.8,2.55,t)
 const tension=wind-settle,reach=smooth(.45,.82,t)-smooth(1.61,2.19,t)
 const turn=-57*tension+720*swing
 const twist=-22*tension+52*reach
 return [t,0,twist,5+10*tension,18+61*tension+19*Math.sin(swing*4*pi)+.12*stanceWidth(t),0,
  -135-86*tension+325*reach,532+74*tension-76*reach+92*Math.sin(2*pi*swing),235-94*tension+252*reach,
  -55-39*tension+108*reach,53-33*tension-16*reach+10*Math.cos(2*pi*swing)*reach,-30+30*reach,turn]
}
// A heavy two-handed guard. The hilt settles just after the shoulders.
function highGuard(t){
 const f=t*2*pi/lengths.ready,b=Math.sin(2*f),w=Math.sin(f),lag=Math.sin(2*f-.66)
 return [t,-15,-29+2*w,11-1.5*b,65-5*b,0,-137+6*w,508+10*lag,215+6*w,-34+2*w,54+2*lag,-32]
}
function strike(t,mode){
 const [,hip,twist,lean,sink,fwd,hx,hy,hz,yaw,elev,roll,turn=0]=mode==='ready'?highGuard(t):mode==='fire'?spin(t):sample(t)
 const offset=V(0,-sink,fwd),waist=chest.bind.clone().add(offset),body=axis(Y,twist).multiply(axis(X,lean)),pelvis=axis(Y,hip)
 // Local -X is the swordsman's right, even after turning through 720 degrees.
 if(mode==='fire')body.multiply(axis(Z,bankAngle(t)))
 const bodyAt=p=>p.clone().sub(chest.bind).applyQuaternion(body).add(waist)
 const grip=V(hx,hy,fwd+hz),rot=axis(Y,yaw).multiply(axis(X,-90-elev)).multiply(axis(Y,roll)),along=Y.clone().applyQuaternion(rot)
 for(let k=0;k<5;k++)for(let {arm,s} of arms){
  let a=bodyAt(arm.bind),r=grip.clone().addScaledVector(along,57*s).sub(a)
  if(r.length()>316)grip.addScaledVector(r,316/r.length()-1)
 }
 // Roll around the handle only. Project forward/down onto the plane normal to the blade.
 if(mode==='ready'){
  const edge=V(0,-1,1).applyQuaternion(rot.clone().invert())
  rot.multiply(axis(Y,Math.atan2(-edge.z,edge.x)/deg))
 }
 const world=axis(Y,turn)
 const point=d=>grip.clone().addScaledVector(along,-d).applyQuaternion(world)
 return {hip,twist,lean,sink,fwd,offset,waist,body,pelvis,bodyAt,grip,rot,along,world,point}
}
function pose(t,mode='action',alternate=false){
 for(let g of parts){place(g,g.bind,Q());g.scale.setScalar(1)}
 if(t<0){place(blade,V(355,846,0),Q());return}
 if(mode==='run')return run(t*.6)
 if(mode==='dodge'){
  // Exactly 15 source frames from one support foot to the other.
  const u=clamp(t/lengths.dodge,0,1),phase=u*(2-u)
  return run((3+15*phase+(alternate?15:0))/60,Math.sin(pi*phase))
 }
 const ready=mode==='ready',fire=mode==='fire'
 const {hip,twist,lean,sink,fwd,offset,waist,body,pelvis,bodyAt,grip,rot,along,world}=strike(t,mode)
 place(chest,waist,body);place(belt,belt.bind.clone().add(offset),pelvis)
 place(head,bodyAt(head.bind),axis(Y,twist*.38).multiply(axis(X,lean*.48)).multiply(axis(Z,fire?bankAngle(t)*.52:0)))
 place(locks,locks.bind.clone().sub(head.bind).applyQuaternion(head.quaternion).add(head.position),head.quaternion.clone().multiply(axis(X,ready?3*Math.sin(4*pi*t/lengths.ready-.6):12*Math.sin(t*2*pi*6/lengths[mode]))))
 // +X is the polished cutting edge. Remove the longitudinal part of the velocity before rolling the hilt.
 const windows=ready?[]:fire?[[.66,1.73]]:[[.67,1.055],[1.505,1.85],[2.64,2.95]]
 for(const [a,b] of windows){
  const mix=smooth(a-.23,a,t)*(1-smooth(b,b+.2,t))
  if(!mix)continue
  const h=clamp(t,a,b),velocity=strike(h+.002,mode).point(780).sub(strike(h-.002,mode).point(780))
  const ref=strike(h,mode),local=velocity.applyQuaternion(ref.world.clone().multiply(ref.rot).invert())
  rot.multiply(axis(Y,Math.atan2(-local.z,local.x)/deg*mix))
 }
 place(blade,grip,rot)
 for(let {arm,fore,hand,s,shoulder} of arms){
  let a=bodyAt(arm.bind),b=grip.clone().addScaledVector(along,57*s),dir=b.clone().sub(a),distance=dir.length();dir.normalize()
  let pole=V(s*.89,-1,-.65).applyQuaternion(body);pole.addScaledVector(dir,-dir.dot(pole)).normalize()
  let elbow=a.clone().lerp(b,.49).addScaledVector(pole,Math.sqrt(Math.max(0,156**2-(distance*.5)**2)))
  place(shoulder,a.clone().add(V(4*s,0,0).applyQuaternion(body)),body.clone().multiply(axis(Z,s*clamp((elbow.y-a.y+140)*.12,0,30))))
  arm.position.copy(a);orient(arm,elbow);fore.position.copy(elbow);orient(fore,b)
  arm.scale.y=elbow.distanceTo(a)/142;fore.scale.y=b.distanceTo(elbow)/167
  let q=Q().setFromUnitVectors(V(0,-1,0),dir)
  place(hand,b.clone().addScaledVector(dir,-24),q)
 }
 for(let {s,thigh,shin,boot} of legs){
  let left=s>0
  const ease=(a,b)=>{let u=clamp((t-a)/(b-a),0,1);return u*u*(3-2*u)}
  let step=left?ease(.48,.94):ease(1.24,1.84),recover=left?ease(3.98,4.39):ease(3.59,4.02)
  let finish=left?ease(2.5,2.91):0
  let z=(left?84:-84)+(left?255:330)*(step-recover)+307*finish*(1-recover)
  let lift=44*(Math.sin(pi*step)+Math.sin(pi*recover)+Math.sin(pi*finish)*(1-recover))
  let a=V(64*s,575-sink,fwd).applyAxisAngle(Y,0),b=V(s*(137+36*(1-recover)*step),85+lift,z)
  if(ready)b.set(s*163,85,s*144)
  if(fire){
   const progress=smooth(.46,1.89,t),bounce=Math.sin(progress*4*pi)
   // Pivot the planted boot under the hip, advance the other foot in the air.
   const stride=progress*2+(s>0?0:.5),phase=stride%1
   const footYaw=(smooth(0,.5,phase)-phase-.25)*155*Math.sin(pi*progress)
   b.set(s*(137-37*Math.sin(progress*pi)),85+Math.max(0,s*bounce)*96,s*(84+71*Math.sin(progress*4*pi)+stanceWidth(t))).applyAxisAngle(Y,footYaw*deg)
  }
  let dir=b.clone().sub(a),length=dir.length();dir.normalize()
  let pole=V(.08*s,0,1);pole.addScaledVector(dir,-dir.dot(pole)).normalize()
  let mid=a.clone().lerp(b,.57).addScaledVector(pole,Math.sqrt(Math.max(0,251**2-(length*.5)**2)))
  thigh.position.copy(a);orient(thigh,mid);shin.position.copy(mid);orient(shin,b)
  thigh.scale.y=a.distanceTo(mid)/291;shin.scale.y=b.distanceTo(mid)/202
  place(boot,b,axis(Y,s*13+hip*.3))
 }
 for(let {g,a} of skirts){
  let p=g.bind.clone().sub(belt.bind).applyQuaternion(pelvis).add(belt.position)
  let angle=a+hip*deg
  let flare=(fire?1+22*Math.sin(pi*smooth(.46,1.89,t))+.07*stanceWidth(t):1)+sink*.12+Math.max(0,Math.cos(angle))*sink*.29
  place(g,p,axis(Y,angle/deg).multiply(axis(X,-flare)).multiply(axis(Y,-a/deg)))
 }
 if(fire)for(let g of parts){
  g.position.applyQuaternion(world);g.quaternion.premultiply(world)
 }
}
pose(-1)
return {root,pose,parts,duration,blade,lengths,advance:t=>sample(t)[5],firePoint:(t,d)=>strike(clamp(t,0,lengths.fire),"fire").point(d)}
}
if(typeof module!=='undefined')module.exports=Vermilion
