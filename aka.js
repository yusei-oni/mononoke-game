function Vermilion(T,map,face){
const V=(...a)=>new T.Vector3(...a),P=(x,y,z=0)=>V(x,1000-y,z),pi=Math.PI,deg=pi/180,root=new T.Group(),parts=[],M={}
function mat(id,c,r,m,tex=false){
 M[id]=new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,map:tex?map:null,side:T.DoubleSide});M[id].name=id;M[id].atlas=tex
}
mat('lacquer',0xffffff,.26,.24,true);mat('silk',0xffffff,.86,.01,true);mat('portrait',0xffffff,.87,0,true);mat('steel',0xffffff,.2,.39,true)
mat('gold',0xffbb55,.25,.54);mat('edge',0xfbe4ad,.24,.4);mat('red',0xb90818,.23,.3);mat('wine',0x570813,.34,.15);mat('hair',0x241e2a,.56,.08);mat('lock',0x382e38,.48,.08);mat('black',0x211c25,.78,.05);mat('cord',0xf3d9b8,.76,0);mat('skin',0xffc38e,.85,0);mat('iron',0x414050,.32,.5)
M.portrait.map=face
mat('earFold',0xc28057,.84,0)
function group(name,x=0,y=1000,z=0){
 const g=new T.Group();g.name=name;g.position.copy(P(x,y,z));g.bind=g.position.clone();root.add(g);parts.push(g);return g
}
function mesh(g,m,pts,idx,uv=[]){
 const a=new T.BufferGeometry();a.setAttribute('position',new T.Float32BufferAttribute(pts.flatMap(p=>p.clone().sub(g.bind).toArray()),3));a.setIndex(idx)
 if(uv.length)a.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 a.computeVertexNormals();let o=new T.Mesh(a,M[m]);g.add(o);return o
}
function tube(g,m,points,r,n=8){
 let c=new T.CatmullRomCurve3(points.map(a=>P(...a).sub(g.bind))),geo=new T.TubeGeometry(c,points.length===2?1:points.length,r,r<=2?5:n,false)
 g.add(new T.Mesh(geo,M[m]))
}
const clamp=(a,b,c)=>Math.min(c,Math.max(a,b))
// Rows in the reference drawing's coordinate system. Each cross-section has independent width and depth.
function loft(g,m,rows,opts={}){
 const {front=261,back=1077,n=20,pow=1,margin=.94,stretch=1,off=0,cap=true}=opts
 let pts=[],idx=[],uv=[],q=t=>Math.sign(t)*Math.abs(t)**pow
 for(let j=0;j<rows.length;j++){
  let [y,x,z,w,d,ty=y,tw=w,tx=x]=rows[j]
  for(let i=0;i<n;i++){
   let a=2*pi*i/n,u=q(Math.sin(a)),v=q(Math.cos(a))
   const nose=m==='portrait'&&v>0 ? (rows[j][8]||0)*Math.exp(-35*u*u) : 0
   pts.push(P(x+w*u,y,z+d*v+nose))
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
    if(m==='portrait'){
     // Continue past the temples into blank skin, never mirror the eyes.
     const angle=2*pi*(l%n)/n,arc=Math.asin(Math.sin(angle))
     const extent=Math.cos(angle)<0?(i<n/2 ? .49 : -.49):clamp(arc*(yy>=115 ? .34 : .327),-.49,.49)
     // Ease the brow towards the temples, then taper the correction across the lids.
     const r=Math.floor(l/n),distance=Math.abs(extent)
     const tilt=clamp((.139-distance)/.109,-1,1)*clamp(distance/.05,0,1)
     const v=[.01,.015,.15,.26,.38,.54,.703,.825,.955,.99][r]
     const lift=[0,0,.048,.062,.019,0,0,0,0,0][r]
     u.setXY(k,.5+extent,1-v-lift*tilt)
     continue
    }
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
 loft(g,m,Array.from({length:8},(_,i)=>{let a=pi*i/7;return [y-h*Math.cos(a),x,z,Math.max(.1,w*Math.sin(a)),Math.max(.1,d*Math.sin(a))]}),{n:12})
}
const chest=group('Cuirass',0,375),belt=group('Girdle',0,390),head=group('Head',0,152),locks=group('Ponytail',0,42,-64)
loft(chest,'black',[[165,0,0,42,38],[178,0,0,72,55],[194,0,0,141,64],[225,0,0,125,70],[355,0,0,78,57]])
loft(chest,'lacquer',[[169,0,0,78,55],[181,0,0,104,65],[208,0,2,112,75],[249,0,4,110,81],[275,0,3,102,78],[303,0,1,88,69],[320,0,0,80,64]],{pow:.78,margin:.9})
for(let j=0;j<3;j++){
 let y=304+j*19,w=85-j*3
 loft(chest,'lacquer',[[y,0,0,w-3,64-j],[y+6,0,0,w+1,67-j],[y+21,0,0,w-2,65-j]])
 band(chest,'wine',[y+21,0,0,w-1,66-j],2)
}
// Open standing collar. The leading edges dip below the chin.
for(const side of [-1,1]){
 const pts=[],idx=[],rim=[]
 for(let i=0;i<=20;i++){
  const t=i/20,a=.14+(pi-.14)*t,x=side*Math.sin(a),z=Math.cos(a)
  const top=139+19*Math.exp(-t*8)
  pts.push(P(x*33,top,z*34),P(x*37,top+4,z*38),P(x*47,178,z*50))
  rim.push([x*34,top+1,z*35])
  if(i)for(let k=3*i;k<3*i+2;k++)idx.push(k-3,k,k+1,k+1,k-2,k-3)
 }
 mesh(chest,'black',pts,idx)
 tube(chest,'iron',rim,1.3)
 tube(chest,'iron',[rim[0],[side*5,166,43],[side*6,178,51]],1.4)
}
loft(head,'skin',[[100,0,0,28,30],[148,0,0,31,30],[162,0,0,35,34],[179,0,0,45,47]])
loft(head,'portrait',[[35,0,-9,31,30],[54,0,0,51,53],[75,0,3,52,57],[85.5,0,4,50.5,57,85.5,50.5,0,1.5],[96,0,5,49,57,96,49,0,3],[109,0,9,45,53,109,45,0,9],[115,0,11,42,50,115,42,0,2],[125,0,16,37,43],[142,0,28,17,28],[147,0,36,6,14]],{pow:.83,margin:.97,n:40})
loft(head,'hair',[[20,0,-17,13,17],[32,0,-17,47,48],[53,0,-15,61,63],[79,0,-20,58,61],[114,0,-28,49,45],[133,0,-35,33,26],[144,0,-30,22,18]])
function tuft(g,m,rows){loft(g,m,rows.map(([x,y,z,r,d=r*.62])=>[y,x,z,r,d]),{n:8})}
// Swept fringe with the part above the scar.
tuft(head,'hair',[[4,37,36,12],[8,50,49,21],[11,59,54,18],[13,62,56,14,4],[12,65,56,1,2]])
tuft(head,'hair',[[10,28,12,12],[3,40,42,16],[-15,55,60,16],[-18,73,64,13],[-12,89,68,8],[1,102,68,.3]])
tuft(head,'lock',[[13,36,44,5],[-1,48,59,10],[-10,66,69,9],[-8,84,71,5],[-2,95,72,.2]])
tuft(head,'hair',[[10,40,46,8],[2,54,60,7],[-2,69,68,4],[3,82,69,.2]])
tuft(head,'hair',[[5,32,28,11],[-19,45,50,14],[-32,64,54,10],[-31,77,55,5],[-21,88,59,.2]])
for(const s of [-1,1]){
 tuft(head,'hair',[[9,30,22,12],[s*24,42,44,17],[s*37,56,49,14],[s*43,78,48,10],[s*42,100,44,7],[s*34,114,43,.2]])
 tuft(head,'lock',[[s*24,39,34,8],[s*41,54,41,10],[s*47,77,36,9],[s*46,97,33,6],[s*39,121,28,.2]])
 tuft(head,'hair',[[s*46,66,22,9],[s*50,92,19,7],[s*43,111,16,4],[s*37,135,12,.2]])
}
tuft(head,'lock',[[5,37,35,7],[17,44,53,10],[29,57,56,8],[37,76,53,.3]])
for(let i=-3;i<=3;i++){
 const x=i*11
 tuft(head,i%2?'lock':'hair',[[x+18,5+Math.abs(i)*4,0,.3],[x,23+Math.abs(i)*3,13,10],[x-7,38,23,13],[x,58,27,10]])
}
for(let s of [-1,1]){
 tuft(head,'hair',[[s*34,41,29,14],[s*48,61,32,11],[s*52,82,28,8],[s*45,112,21,.3]])
 tuft(head,'lock',[[s*31,41,14,10],[s*55,59,14,10],[s*69,65,6,5],[s*81,61,-1,.15]])
 tuft(head,'hair',[[s*41,46,-10,12],[s*57,62,-8,12],[s*64,76,-8,7],[s*79,85,-12,.2]])
 sculptEar(mesh,P,head,s,51,103,6,15,9,'skin')
 for(let j=0;j<6;j++){
  let z=22-j*14
  tuft(head,j%2?'lock':'hair',[[36*s,42,z,10],[s*52,62+j*7,z,14],[s*56,79+j*7,z,10],[s*([80,66,72,58,55,47][j]),[99,110,118,124,129,134][j],z-10,.2]])
 }
 for(let j=0;j<3;j++)tuft(head,'hair',[[s*15,50,-10-j*14,22],[s*34,34,-14-j*14,15],[s*(54+j*5),26+j*9,-30-j*14,.2]])
 tube(locks,'red',[[s*12,39,-75],[s*18,71,-96],[s*20,121,-105]],2)
 tuft(locks,'gold',[[s*20,118,-105,3],[s*20,131,-105,5]])
}
oval(locks,'red',0,37,-69,24,17,18)
for(let i=-3;i<=3;i++)tuft(locks,i%2?'lock':'hair',[[i*14,10+Math.abs(i)*5,-105,1],[i*9,24,-99,16],[i*6,39,-90,16],[i*9,53,-116,12],[i*13,80-i*5,-145+5*i,.1]])
// Narrow the head and all attached details equally in X/Z. Keep Y and the rig unchanged.
const headScale=.77 // Scale about the front of the neck (z=32) to keep the chin clear of the collar.
for(const part of head.children)part.geometry.scale(headScale,1,headScale).translate(0,0,32*(1-headScale))
// Bring the hair tie forward with the skull without moving the ponytail pivot.
for(const part of locks.children)part.geometry.translate(0,0,(32-locks.bind.z)*(1-headScale))
// Belt, braided cord and hanging tails
loft(belt,'silk',[[352,0,0,79,60],[368,0,0,85,67],[391,0,0,91,69],[413,0,0,91,68]])
for(let k=0;k<3;k++)tube(belt,'cord',Array.from({length:145},(_,i)=>{
 let a=i*pi/72,b=a*23+k*2*pi/3
 return [(89+5*Math.sin(b))*Math.sin(a),379+5*Math.cos(b),(68+5*Math.sin(b))*Math.cos(a)]
}),5,5)
oval(belt,'cord',0,379,78,16,14,11)
const arms=[],legs=[],skirts=[]
const trouserRows=[[404,57,0,55,55,620],[475,64,0,65,68,615],[550,80,0,75,80,621],[606,92,2,80,83,624],[658,100,0,81,79],[679,103,0,75,72],[698,104,0,57,61],[736,103,0,43,45,710]]
for(let s of [-1,1]){
 tube(belt,'cord',[[0,380,82],[s*32,409,84],[s*43,391,78],[s*26,380,82],[s*8,383,90],[s*22,454,104]],6)
 oval(belt,'gold',s*22,454,104,8,8,8)
 tuft(belt,'cord',[[s*22,457,104,7],[s*22,478,106,12],[s*22,504,110,14]])
 for(let j=-2;j<=2;j++)tube(belt,'edge',[[s*22+j*3,460,110],[s*22+j*5,504,118]],.85)
 let thigh=group('Hakama'+s,64*s,425),shin=group('Greave'+s,101*s,714),boot=group('Boot'+s,122*s,915)
 legs.push({s,thigh,shin,boot})
 function side(g,m,rows,opt){loft(g,m,rows.map(([y,x,z,w,d,...r])=>[y,x*s,z,w,d,...r]),opt)}
 side(thigh,'silk',trouserRows,{margin:.84})
 side(shin,'black',[[690,101,0,36,38],[730,104,0,41,43],[818,116,0,36,38],[927,122,0,28,29]])
 side(shin,'lacquer',[[717,103,7,36,45,728],[737,104,6,51,54],[762,108,2,50,53],[777,110,0,53,55],[814,115,-3,48,53],[875,122,0,35,37],[927,122,0,36,37]],{margin:.88})
 for(let [y,x,w] of [[746,104,51],[778,110,54],[926,122,37]])band(shin,'gold',[y,s*x,y<750?6:0,w,w+2],4)
 band(shin,'red',[885,s*122,0,39,40],9)
 side(boot,'silk',[[901,122,0,31,33,919],[935,123,0,35,39],[957,127,15,40,57],[973,130,36,44,82],[991,130,37,45,85]],{pow:.77})
 side(boot,'black',[[987,130,36,46,86],[998,130,36,46,86]],{pow:.7})
 let arm=group('Sleeve'+s,127*s,207),fore=group('Bracer'+s,171*s,342),hand=group('Glove'+s,185*s,487)
 arms.push({s,arm,fore,hand,palm:V()})
 side(arm,'black',[[176,121,0,36,41,300],[234,138,0,43,48,305],[288,153,0,40,43,311],[311,159,0,42,44],[340,171,0,36,38],[363,173,0,30,34,338]],{margin:.77})
 let shoulder=group('Pauldron'+s,127*s,207)
 arms.at(-1).shoulder=shoulder
 for(let j=0;j<4;j++){
   let y=163+32*j,x=117+j*10.8,w=46-j*.7
   side(shoulder,'lacquer',[[y-(j?4:9),x-5,0,j?w-17:10,j?34:13,y+12],[y-2,x-3,0,w-12,44,y+13],[y+7,x,0,w-3,54,y+15],[y+36,x+11,0,w+2,62-j*2,y+32],[y+43,x+12,0,w+3,63-j*2,y+37]],{margin:.78})
   band(shoulder,'gold',[y+43,(x+12)*s,0,w+3,63-j*2],4)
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
 const a=i*pi/4,g=group('Tasset'+i,84*Math.sin(a),398,65*Math.cos(a));skirts.push({g,a,sn:Math.sin(a),cs:Math.cos(a),radius:Math.hypot(91*Math.sin(a),73*Math.cos(a)),flare:0,probes:[]})
 for(let j=0;j<4;j++){
  let pts=[],uv=[],idx=[],trim=[]
  for(let k=0;k<3;k++){
   let y=391+j*48+[0,15,61][k],hem=11*clamp((y-470)/80,0,1),w=91+(y-390)*.36+(k?6:0)+hem,d=73+(y-390)*.24+(k?6:0)+hem
   for(let l=0;l<=10;l++){
    const edge=Math.abs(l/5-1),curl=i===0?13*edge**4*clamp((y-420)/65,0,1):0
    let r=a+(l/10-.5)*.765,x=w*Math.sin(r),z=d*Math.cos(r)+curl,h=y-7*edge
    pts.push(P(x,h,z));uv.push(((i===4?1077:261)+(i===4?-1:1)*clamp(x,-78-(h-390)*.25,78+(h-390)*.25))/1536,1-(Math.min(h,572))/1024)
    if(k===2)trim.push([x,h,z])
    let b=pts.length-1;if(k&&l)idx.push(b-12,b-1,b,b,b-11,b-12)
   }
  }
  // Keep a sparse local profile even after battle meshes are batched.
  for(let row=0;row<3;row++)for(const col of [0,2,5,8,10]){
   const p=pts[row*11+col].clone().sub(g.bind)
   p.lever=Math.max(36,p.length())
   skirts[i].probes.push(p)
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
 for(let {arm,fore,hand,s} of arms){
  const side=s>0?'.L':'.R',a=at(arm.bind)
  // Lower only the forward swing and keep both bone lengths constant.
  const upper=joint('Forearm'+side).p.sub(joint('UpperArm'+side).p).setLength(145)
  const lower=joint('Hand'+side).p.sub(joint('Forearm'+side).p).setLength(149)
  const rise=smooth(-25,96,lower.y)
  const e=a.clone().add(upper.applyAxisAngle(X,deg*13*rise))
  const h=e.clone().add(lower.applyAxisAngle(X,deg*24*rise))
  link(arm,a,e);link(fore,e,h);place(hand,h,fore.quaternion)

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
 fitArmor()
}
// Fit each plate independently from the current pose, including seeks and reversals.
const thighSamples=[]
for(const [y,x,z,w,d] of trouserRows.slice(0,6)){
 for(let i=0;i<16;i++){
  const t=i*pi/8
  thighSamples.push(V(x-64+w*Math.sin(t),425-y,z+d*Math.cos(t)))
 }
}
const hipsInv=Q(),point=V(),origin=V(),local=Q()
// Measure clearance in thigh space before drawing the hem inward.
// Sliding the top out slightly keeps the short upper rows clear as the hem drops.
const fitPoint=V(),fitAxis=V(),fitRotation=Q(),fitCenter=V()
for(const leg of legs)leg.inverse=Q()
function closePlate({g,sn,cs,probes},open){
 let travel=Math.min(.4,open+.15)
 fitRotation.copy(belt.quaternion).multiply(local.setFromAxisAngle(fitAxis.set(cs,0,-sn),-open))
 for(const {thigh,s,inverse} of legs){
  fitCenter.copy(g.position).sub(thigh.position).applyQuaternion(inverse)
  local.copy(inverse).multiply(fitRotation)
  for(const p of probes){
   fitPoint.copy(p).applyQuaternion(local).add(fitCenter)
   const y=425-fitPoint.y/thigh.scale.y
   if(y<290||y>790)continue
   let i=1
   while(i<trouserRows.length-1&&y>trouserRows[i][0])i++
   const lo=trouserRows[i-1],hi=trouserRows[i],u=clamp((y-lo[0])/(hi[0]-lo[0]),0,1)
   const x=64+s*fitPoint.x-lo[1]-u*(hi[1]-lo[1]),z=fitPoint.z-lo[2]-u*(hi[2]-lo[2])
   const w=lo[3]+u*(hi[3]-lo[3]),d=lo[4]+u*(hi[4]-lo[4])
   const gap=(Math.sqrt(x*x/(w*w)+z*z/(d*d))-1)*Math.min(w,d)
   // Ease out above the hip. The upper rows move away from the thigh.
   const above=Math.max(0,trouserRows[0][0]-y)
   const room=gap+above*.64-7+Math.max(0,86-p.lever)*.48
   travel=Math.min(travel,room/Math.max(88,p.lever-42))
  }
 }
 if(travel<=0)return open
 g.position.addScaledVector(fitAxis.set(sn,0,cs).applyQuaternion(belt.quaternion),37*travel)
 return open-travel
}
function fitArmor(){
 for(const {arm,shoulder} of arms){
  shoulder.position.copy(arm.position)
  shoulder.quaternion.copy(arm.quaternion)
  shoulder.scale.y=arm.scale.y
 }
 hipsInv.copy(belt.quaternion).invert()
 for(const panel of skirts)panel.flare=0
 // In belt space each thigh ring supplies a clearance angle at the hinge.
 for(const {thigh,s} of legs){
  origin.copy(thigh.position).sub(belt.position).applyQuaternion(hipsInv)
  local.multiplyQuaternions(hipsInv,thigh.quaternion)
  for(const p of thighSamples){
   point.set(p.x*s,p.y*thigh.scale.y,p.z).applyQuaternion(local).add(origin)
   const drop=-point.y-8
   if(drop>265)continue
   const azimuth=Math.atan2(point.x/91,point.z/73)
   const radius=Math.hypot(point.x,point.z)
   for(const panel of skirts){
    const {a,sn}=panel
    const delta=Math.abs(azimuth-a),gap=Math.min(delta,2*pi-delta)
    if(gap>.94)continue
    const reach=radius-panel.radius
    if(reach<0)continue
    const angle=Math.atan2(reach+4,Math.max(46,drop))-(.225+.09*sn*sn)
    panel.flare=Math.max(panel.flare,angle*(1-smooth(.54,.94,gap))*(1-smooth(211,265,drop)))
   }
  }
 }
 // Limit the outward swing near a glove without changing the grip or sword path.
 for(const {hand,palm} of arms)palm.set(0,-25,0).applyQuaternion(hand.quaternion).add(hand.position).sub(belt.position).applyQuaternion(hipsInv)
 for(const leg of legs)leg.inverse.copy(leg.thigh.quaternion).invert()
 for(const panel of skirts){
  const {g,sn,cs,flare}=panel
  let tilt=flare
  for(const {palm:point} of arms){
   const along=point.x*sn+point.z*cs,across=Math.abs(point.x*cs-point.z*sn)
   const reach=along-101*sn*sn-79*cs*cs
   if(reach<0||reach>290||across>140)continue
   const weight=Math.abs(sn)<.1 ? 1 : Math.abs(sn)>.95 ? .73 : .44+.16*smooth(.65,.82,flare)
   const influence=(1-smooth(75,135,across))*weight*smooth(0,45,reach)*(1-smooth(211,290,reach))
   const limit=Math.atan2(reach-12,Math.max(14,-point.y+35))-.31-.12*smooth(1,1.15,flare)-Math.asin(Math.min(.85,34/Math.hypot(reach,point.y)))
   tilt-=influence*clamp(tilt-limit,0,.35+.02*smooth(1,1.15,flare))
  }
  tilt=Math.max(0,tilt,flare-.32)
  g.position.set((103+9*tilt)*sn,-6+47*smooth(.42,1.1,tilt),(79+9*tilt)*cs).applyQuaternion(belt.quaternion).add(belt.position)
  tilt=closePlate(panel,tilt)
  g.quaternion.copy(belt.quaternion).multiply(local.setFromAxisAngle(point.set(cs,0,-sn),-tilt))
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
 if(t<0){fitArmor();place(blade,V(355,846,0),Q());return}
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
 for(let {arm,fore,hand,s} of arms){
  let a=bodyAt(arm.bind),b=grip.clone().addScaledVector(along,57*s),dir=b.clone().sub(a),distance=dir.length();dir.normalize()
  let pole=V(s*.89,-1,-.65).applyQuaternion(body);pole.addScaledVector(dir,-dir.dot(pole)).normalize()
  let elbow=a.clone().lerp(b,.49).addScaledVector(pole,Math.sqrt(Math.max(0,156**2-(distance*.5)**2)))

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
 fitArmor()
 if(fire)for(let g of parts){
  g.position.applyQuaternion(world);g.quaternion.premultiply(world)
 }
}
pose(-1)
return {root,pose,parts,duration,blade,lengths,advance:t=>sample(t)[5],firePoint:(t,d)=>strike(clamp(t,0,lengths.fire),"fire").point(d)}
}
if(typeof module!=='undefined')module.exports=Vermilion
// Cross sections from the back of the auricle over the helix into the concha.
function sculptEar(mesh,P,head,side,x,y,z,h,w,skin){
 const ring=(radius,depth,shift=0)=>Array.from({length:24},(_,i)=>{
  const t=i*Math.PI/12,v=Math.cos(t),u=Math.sin(t)*(1+.20*v),a=u*radius+shift
  return P(side*(x+depth-.56*w*a+1.9*v*radius),y-h*v*radius+(1-radius)*3,z+w*a+.35*depth-2*v*radius)
 })
 const sections=[ring(.02,-6),ring(.78,-4),ring(1,1),ring(.92,4),ring(.76,5),ring(.63,1.8),ring(.45,3,.09),ring(.28,.5,.28),ring(.01,0,.32)]
 function band(from,to,material){
  const indices=[]
  for(let j=0;j<to-from;j++)for(let i=0;i<24;i++){
   const a=j*24+i,b=j*24+(i+1)%24
   indices.push(a,b,a+24,b,b+24,a+24)
  }
  if(side<0)indices.reverse()
  mesh(head,material,sections.slice(from,to+1).flat(),indices)
 }
 band(0,4,skin);band(4,5,'earFold');band(5,6,skin);band(6,8,'earFold')
}
if(typeof module!=='undefined')module.exports.sculptEar=sculptEar
