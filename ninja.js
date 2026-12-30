function Kunoichi(T,silk){
 const root=new T.Group(),body=new T.Group(),head=new T.Group(),tail=new T.Group(),tools=[],arms=[],legs=[]
 root.add(body);body.add(head);head.add(tail)
 const pink=0xf39ab3,trim=0xa72953,light=0xffc2cf,ink=0x22213d,edge=0x453859,hair=0x281c35,skin=0xffc8aa,black=0x201927,gold=0xd1a65c,steel=0xbac1d5
 const mats=new Map(),V=(x,y,z)=>new T.Vector3(x,1000-y,z)
 let parent=body
 function mesh(g,c){
 if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,side:T.DoubleSide,roughness:[steel,gold].includes(c)?.32:.78,metalness:[steel,gold].includes(c)?.48:0}))
 const m=new T.Mesh(g,mats.get(c));parent.add(m);return m}
 function ball(c,x,y,z,w,h,d,a=0){
 let m=mesh(new T.SphereGeometry(1,w>12?16:10,w>12?11:7),c);m.scale.set(w,h,d);m.position.copy(V(x,y,z));m.rotation.z=a;return m}
 function line(c,r,...p){
 return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(v=>V(...v))),Math.max(4,p.length*2),r,6,false),c)}
 function surface(c,n,k,point,loop=false){
 let a=[],b=[]
 for(let i=0;i<k;i++)for(let j=0;j<n;j++){
 a.push(...V(...point(i,j)).toArray())
 if(i&& (j||loop)){let q=i*n+j,p=j?q-1:q+n-1;b.push(p-n,p,q,q,q-n,p-n)}}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setIndex(b);g.computeVertexNormals();return mesh(g,c)}
 function ring([y,w,d,x=0,z=0],a){return [x+w*Math.sin(a),y,z+d*Math.cos(a)]}
 const torso=[]
 function loft(c,...rows){
 const dressCut=c===pink&&rows[0][0]===152
 const radius=Math.max(...rows.map(r=>r[1]))
 const n=dressCut||radius>=45?32:radius>19?20:radius>8?14:10

 if(rows.length>=4 && rows.every((r,i)=>!i||r[0]>rows[i-1][0])){
 const original=rows
 rows=[]
 for(let i=0;i<original.length-1;i++){
  const a=original[i],b=original[i+1],prev=original[i-1]||a,next=original[i+2]||b
  for(let t of (radius<10?[0]:[0,.5]))rows.push(Array.from({length:5},(_,j)=>{
   let v=a[j]||0,w=b[j]||0
   if(!j)return v+t*(w-v)
   return (1-t)*v+t*w+t*(1-t)*.44*((1-t)*(2*v-(prev[j]||0)-w)+t*(2*w-v-(next[j]||0)))
  }))
 }
 rows.push(original.at(-1))
 }
 let cap=r=>[r[0],0,0,r[3],r[4]]
 if(dressCut){
 // Leave a real neckline. The garment starts and ends at the two lapels.
 const point=(i,j)=>{
 const row=rows[i],y=row[0]
 const half=y<=160?row[1]*.84:Math.max(0,38*(219-y)/59)
 const a=Math.asin(Math.min(.93,half/Math.max(1,row[1])))
 return ring(row,a+(Math.PI*2-2*a)*j/n)
 }
 const stop=rows.findIndex(r=>r[0]>=219)
 for(let i=0;i<=stop;i++)torso.push({row:rows[i],edge:point(i,0)})
 rows.push(cap(rows.at(-1)))
 const garment=surface(c,n+1,rows.length,point)
 garment.name='Kasumi.Kimono'
 garment.userData.stride=n+1
 return garment
 }
 rows=[cap(rows[0]),...rows,cap(rows.at(-1))]
 const part=surface(c,n,rows.length,(i,j)=>ring(rows[i],j*2*Math.PI/n),true)
 part.userData.stride=n
 return part}

 function group(name){let g=new T.Group();g.name=name;parent.add(g);return g}
 loft(skin,[124,24,23],[150,24,23],[157,26,23],[165,38,23],[174,58,32,0,-2],[195,71,43],[218,74,55,0,6],[236,67,54,0,6])
 const dress=loft(pink,[152,27,16,0,-4],[160,46,25,0,-4],[174,74,39,0,-3],[195,86,47],[223,91,62,0,9],[246,91,67,0,13],[265,83,60,0,10],[293,72,48],[320,69,44],[352,73,48],[387,91,64],[420,101,73],[465,110,78],[475,111,79])
 // Cylindrical UV, split only the seam at the back. One continuous hem.
 function textile(m,sleeve=false,net=null){
 const g=m.geometry,attr=g.attributes.position,uv=[]
 for(let i=0;i<attr.count;i++){
 const y=1000-attr.getY(i)
 const stride=m.userData.stride
 const u=(i%stride)/(m.name==='Kasumi.Kimono'?stride-1:stride)
 uv.push(u+.5,1-Math.max(.001,Math.min(.999,net?(y-631)/250:(y-(sleeve?170:152))/(sleeve?270:323))))
 }
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const geo=g.toNonIndexed(),u=geo.attributes.uv
 for(let i=0;i<u.count;i+=3){
 const left=Math.min(u.getX(i),u.getX(i+1),u.getX(i+2))
 if(Math.max(u.getX(i),u.getX(i+1),u.getX(i+2))-left>.5){
 for(let j=i;j<i+3;j++)if(u.getX(j)<1)u.setX(j,u.getX(j)+1)
 }
 const offset=Math.floor(Math.min(u.getX(i),u.getX(i+1),u.getX(i+2)))
 for(let j=i;j<i+3;j++)u.setX(j,u.getX(j)-offset)
 }
 m.geometry=geo;g.dispose()
 m.material=m.material.clone();m.material.roughness=.47
 if(net||silk){m.material.map=net||silk;m.material.color.set(0xffffff)}
 }
 textile(dress)
 // Lapel piping follows the cut edges without a second skin surface.
 const netSize=512,bytes=new Uint8Array(netSize*netSize*4)
 for(let y=0;y<netSize;y++)for(let x=0;x<netSize;x++){
 const u=(x+.5)*10/netSize,v=(y+.5)*250*.031*5/(Math.PI*netSize)
 const dist=Math.min(Math.abs(u+v-Math.round(u+v)),Math.abs(u-v-Math.round(u-v)))
 const mix=Math.max(0,Math.min(1,(dist-.032)*53))
 bytes.set([64+169*mix,44+136*mix,55+102*mix,255],(y*netSize+x)*4)
 }
 const net=new T.DataTexture(bytes,netSize,netSize)
 net.flipY=true;net.colorSpace=T.SRGBColorSpace;net.generateMipmaps=true
 net.minFilter=T.LinearMipmapLinearFilter;net.magFilter=T.LinearFilter;net.anisotropy=4;net.needsUpdate=true
 loft(ink,[291,73,50],[304,72,49],[333,72,49],[353,77,52])
 loft(edge,[297,74,51],[302,73,50],[304,73,50])
 loft(0xd76089,[318,73,51],[327,74,52])
 ball(gold,0,323,52,10,10,7)
 for(let s of [-1,1]){
 const collar=torso.map(({edge:[x,y,z]})=>[s*x,y,z+2])
 collar[0]=[s*25,154,-6]
 if(s===1)collar.push([-22,243,79],[-55,289,38])
 line(trim,8,...collar)
 const piping=collar.slice(2).map(([x,y,z],i,pts)=>{
 const [a,b,d]=pts[Math.min(i+1,pts.length-1)], [e,f,h]=pts[Math.max(0,i-1)]
 const dx=a-e,dy=b-f,dz=d-h,L=Math.hypot(dx,dy,dz),r=Math.hypot(dx,dy)
 return [x-8*dx*dz/(r*L),y-8*dy*dz/(r*L),z+8*r/L]
 })
 line(gold,1.45,...piping)
 line(pink,5,[0,324,58],[s*27,313,55],[s*38,326,51],[s*25,334,55],[0,324,60],[s*10,368,63],[s*16,389,64])
 loft(pink,[384,5,5,16*s,65],[405,8,6,16*s,68])
 ball(gold,s*16,385,65,6,4,6)
 parent=group('arm'+s);arms.push(parent)
 let arm=(c,...a)=>loft(c,...a.map(([y,r,x,z=0])=>[y,r,r*1.1,s*x,z]))
 textile(arm(pink,[173,10,72],[182,25,81],[200,32,88],[245,30,107],[293,26,132],[342,28,151],[360,31,158],[371,22,161]),true)
 arm(trim,[363,30,159],[371,29,162])
 arm(ink,[367,23,162],[382,24,165],[428,18,181],[447,15,187])
 arm(edge,[371,25,162],[379,26,165])
 arm(gold,[431,20,183],[436,20,184])
 arm(pink,[435,20.5,184],[441,20,186])
 // Palm local Y points down, thumb medial and slightly forward.
 const hand=group('Glove'+s)
 parent=hand
 loft(ink,[440,14,14],[457,15,12],[475,20,11],[485,19,10],[491,17,9])
 loft(edge,[445,16,15],[451,16,14])
 for(let i=0;i<4;i++){
 const x=(i-1.5)*9.1*s,y=484+[0,-2,0,5][i],len=[41,46,42,33][i],r=[4.6,4.8,4.5,3.9][i]
 const f=x*.17
 const first=hand.children.length
 loft(ink,[y-6,r+1,8,x*.87],[y+6,r+.55,6,x,0],[y+13,r+.25,5,x+f*.3,-1])
 loft(skin,[y+11,r,r,x+f*.3,-1],[y+len*.58,r*.97,r,x+f*.68,-2],[y+len-5,r*.86,r*.9,x+f,-5],[y+len-1,r*.64,r*.62,x+f,-7],[y+len,.8,.9,x+f,-7])
 for(const mesh of hand.children.slice(first))mesh.userData.digit={i,x,base:441-y,len,f}
 }
 loft(ink,[461,5,6,-12*s,-4],[473,8,8,-17*s,-5],[486,6,7,-24*s,-6])
 loft(skin,[483,5.4,6,-23*s,-6],[493,5,5.4,-27*s,-8],[504,4,4,-28*s,-12],[507,1,1,-27*s,-13])
 pivot(hand,0,441,0);hand.position.x=s*185;hand.rotation.z=s*.34;hand.rotation.y=s*.52
 parent=body
 parent=group('leg'+s);legs.push(parent)
 let leg=(c,...a)=>loft(c,...a.map(([y,r,d,x,z=0])=>[y,r,d,x*s,z]))
 leg(black,[417,41,45,44],[469,49,55,48],[494,50,61,52])
 leg(skin,[487,47,57,52],[520,46,55,57],[573,37,41,67],[621,29,33,73],[645,28,31,75,2])
 let calf=[[631,29,32,74,2],[665,27,30,77,4],[692,26,28,79,2],[738,31,35,87,-7],[766,30,34,92,-9],[814,22,24,98,-8],[881,16,19,106,-3]]
 textile(leg(0xe9b49d,...calf),false,net)
 leg(black,[629,30,34,74,2],[638,30,33,75,2])
 leg(ink,[852,23,25,103],[867,24,26,104],[913,20,22,108],[950,27,39,111,10],[978,32,62,114,30],[991,31,61,114,30])
 leg(black,[983,33,63,114,30],[996,33,63,114,30])
 leg(pink,[899,23,24,107],[906,23,24,107])
 parent=body}
 for(let s of [-1,1]){
 parent=arms[s>0?1:0];line(trim,2,[s*174,382,24],[s*185,413,20],[s*191,432,17])
 parent=body;line(edge,1.6,[s*79,378,27],[s*88,414,33],[s*102,467,32])
 }
 parent=head
 loft(skin,[30,24,26],[49,47,45],[72,54,52],[99,52,51,0,2],[115,47,48,0,4],[136,32,37,0,9],[151,9,12,0,24])
 const rose=0xb91150
 loft(rose,[111,51,54,0,3],[119,54,56,0,3],[132,52,53,0,3],[147,50,48],[159,55,47],[174,64,47],[180,57,45])
 loft(0xd42160,[130,52,55,0,4],[140,54,55,0,4],[150,52,49],[157,54,48])
 line(0xf46891,2,[-48,128,26],[-32,133,47],[2,136,59],[33,139,47],[51,144,17])
 line(0x941242,3,[-51,146,12],[-38,150,40],[-9,158,49],[28,165,43],[55,168,17])
 for(let s of [-1,1])ball(hair,41*s,67,9,16,28,30)
 ball(rose,-43,155,-36,25,21,24)
 const ribbons=[]
 for(const side of [-1,1]){
 const grid=[[-1,-.91,rose],[-.91,-.85,gold],[-.85,.85,side<0?0xc11051:0xe32c68],[.85,.91,gold],[.91,1,rose]]
 for(const [l,r,color] of grid){
 const n=l===-.85?13:2
 const band=surface(color,n,25,()=>[0,0,0])
 band.frustumCulled=false
 ribbons.push({side,n,band,l,r})
 }}
 function flutter(t,wind,turn=0){
 for(const {side,n,band,l,r} of ribbons){
 const geo=band.geometry,pos=geo.attributes.position
 for(let i=0;i<=24;i++)for(let j=0;j<n;j++){
 const u=i/24,w=l+(r-l)*j/(n-1)
 const len=(side<0?232:205)*u-34*(1-Math.abs(w))*Math.pow(u,7)
 const phase=t*7-6*u+side*.6
 const tilt=.18+wind*1.17+.09*Math.sin(phase)
 const width=19+9*u-6*wind
 const x=-43+(side<0?-79:-25)*u+w*width+u*(12+22*wind)*Math.sin(phase)+turn*60*u*u
 const y=845-len*Math.cos(tilt)+w*(8*Math.sin(phase)*u+wind*20*Math.sin(phase*.52+u))
 const z=-40-len*Math.sin(tilt)-38*Math.sin(u*1.7)+w*8*Math.cos(phase)+u*6*Math.cos(w*3)
 pos.setXYZ(i*n+j,x,y,z)
 }
 pos.needsUpdate=true;geo.computeVertexNormals()
 }}
 flutter(0,0)
 loft(hair,[12,10,10,0,-10],[21,37,37,0,-10],[40,51,49,0,-12],[57,60,54,0,-14],[83,60,45,0,-22],[118,49,30,0,-30],[142,24,16,0,-29])
 for(let s of [-1,1]){
 ball(skin,52*s,103,0,9,14,7)
 let eye=group('eye'+s);parent=eye
 eye.position.copy(V(23*s,96,48));eye.rotation.y=s*.44
 ball(0xfff4ec,0,1000,0,14,7.2,2.5)
 ball(0x532132,0,1000,2,6.7,7,1.3)
 ball(0xc77926,0,1001,3,5.6,5.8,1)
 ball(black,0,999,4,3.7,4.9,.6)
 ball(0xffffff,-2,997,4.8,1.65,1.7,.7)
 line(black,1.6,[-12*s,1000,1],[-6*s,994,2],[5*s,993,2],[13*s,995,1],[16*s,993,0])
 line(hair,1.6,[-12*s,984,0],[1*s,979,1],[13*s,982,-1])
 eye.updateMatrix()
 for(const part of eye.children){
  part.updateMatrix()
  const g=part.geometry
  g.applyMatrix4(part.matrix);g.applyMatrix4(eye.matrix)
  const a=g.attributes.position
  for(let i=0;i<a.count;i++){
   const x=a.getX(i),y=1000-a.getY(i)
   const w=52+(99-y)*.074
   const front=2+(y-99)*.074+(51+(99-y)*.037)*Math.sqrt(1-(x/w)**2)
   let depth=(a.getZ(i)-48+Math.tan(.44)*(s*x-23))*.52
   a.setZ(i,front+1+depth)
  }
  g.computeVertexNormals();part.position.set(0,0,0);part.rotation.set(0,0,0);part.scale.setScalar(1)
 }
 eye.position.set(0,0,0);eye.rotation.y=0
 parent=head
 loft(hair,[30,8,17,11*s,28],[44,18,19,21*s,39],[59,15,16,33*s,39],[80,12,13,44*s,34],[96,8,9,56*s,23],[108,2,3,65*s,11])
 loft(hair,[66,4,4,48*s,24],[85,8,9,48*s,20],[110,5,7,49*s,17],[135,3,4,46*s,22],[157,.3,.4,49*s,26])
 line(edge,1,[s*10,34,47],[s*29,45,57],[s*42,72,50],[s*54,86,39])
 }
 parent=tail
 ball(trim,0,38,-57,22,20,22)
 for(let s of [-1,1])line(pink,4,[0,35,-66],[34*s,6,-70],[42*s,28,-73],[0,34,-71],[s*48,96,-83],[s*49,125,-84])
 for(let s of [-1,1])loft(pink,[117,3,3,s*49,-84],[139,5,5,s*50,-85])
 for(let i=-2;i<=2;i++){
 let f=Math.abs(i)
 loft(i%2?hair:0x382640,[7+f*6,5,5,8*i,-87],[14+f*6,15,17,8*i,-90],[33+f*5,22,28,11*i,-108],[77,23,32,15*i,-117],[128,22,29,15*i+9,-137],[205,20,25,15*i+16,-148],[274-f*18,15,18,18*i+7,-160],[334-f*29,1,1,22*i-11,-150])}
 parent=body
 parent=legs[0]
 loft(black,[536,45,54,-60],[555,43,52,-64])
 const rack=group("Kunai rack");parent=rack
 loft(black,[523,9,7,-82,49],[540,10,8,-83,48],[594,3,4,-88,34])
 loft(black,[524,10,7,-59,54],[544,10,8,-57,54],[600,3,4,-62,39])
 line(black,8,[-101,538,27],[-77,542,58],[-56,543,60],[-34,544,42])
 for(let x of [-81,-58])ball(gold,x,543,66,3,3,2)
 pivot(rack,-63,546,0)
 rack.rotation.y=-Math.PI/3
 rack.scale.z=.9
 function tool(name,x,y,z,a){
 parent=root;let g=group(name);tools.push(g);parent=g;g.position.copy(V(x,y,z));g.rotation.z=a;return g}
 for(let s of [-1,1]){
 tool('Kunai'+s,-69+s*12,548,57,-.06)
 let loop=mesh(new T.TorusGeometry(7,2.6,8,24),ink);loop.position.y=34
 loft(ink,[972,4,4],[1006,4,4])
 for(let side of [-1,1])for(let face of [-1,1]){
 const points=[[0,1002,2*face],[side*4,1002,0],[0,1028,5*face],[side*10,1028,0],[0,1071,0],[0,1071,0]]
 surface(side*face>0?0x353349:0x635e72,2,3,(i,j)=>points[i*2+j])
 }
 for(let j=0;j<3;j++)ball(gold,0,990+j*6,0,4.4,1,4.4)
 }
 tool('Kodachi',87,367,39,.33)
 loft(ink,[938,8,7],[1000,8,7])
 for(let i=0;i<6;i++)ball(edge,0,946+9*i,0,9,3,8,.28)
 ball(gold,0,937,0,9,4,8);ball(gold,0,1000,0,18,3,13)
 for(let side of [-1,1])for(let face of [-1,1]){
 const rows=[[1002,9,0],[1075,8,3],[1125,6,9],[1140,0,17]]
 surface(side<0?0xe3e6ee:steel,2,4,(i,j)=>{
 const [y,r,x]=rows[i]
 return [x+(j?side*r:-r*.46),y,j?0:face*r*.33]})
 }
 let sheath=tool('Saya',87,367,39,.33)
 loft(ink,[1003,13,7],[1075,11,6,3],[1142,11,6,12])
 loft(gold,[1003,14,8],[1008,13,7]);ball(gold,12,1141,0,11,5,6)
 loft(trim,[1014,14,9],[1023,14,9])
 ball(pink,1,1019,9,6,5,5)
 line(pink,2,[-12,1018,5],[0,1019,11],[14,1024,6],[19,1045,5],[14,1060,5],[10,1046,6],[3,1020,10])
 for(const g of tools.slice(0,2)){
 g.position.sub(rack.position).multiply(rack.scale).applyQuaternion(rack.quaternion).add(rack.position)
 g.quaternion.premultiply(rack.quaternion)
 }
 function pivot(g,x,y,z){
 let p=V(x,y,z);g.position.copy(p);for(let c of g.children)c.position.sub(p)}
 pivot(tail,0,38,-57);pivot(head,0,154,0)
 arms.forEach((g,i)=>pivot(g,i?83:-83,195,0))
 legs.forEach((g,i)=>pivot(g,i?46:-46,423,0))
 // A delayed wave travels down each lock while its root stays pinned.
 const locks=tail.children.slice(-5).map(g=>[g.geometry.attributes.position,g.geometry.attributes.position.array.slice()])
 function sway(t,amount){
 for(const [p,base] of locks){
 for(let j=0;j<base.length;j+=3){
 const u=Math.max(0,-base[j+1]/300)
 p.array[j]=base[j]+amount*u*u*31*Math.sin(t*2.8-u*2.4)
 p.array[j+2]=base[j+2]+amount*u*u*14*Math.sin(t*3.6-u*2.8)
 }
 p.needsUpdate=true
 }}
 return {flutter,sway,root,body,head,tail,tools,arms,legs}
}
if(typeof module!=='undefined')module.exports=Kunoichi
