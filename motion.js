// Character-space poses in drawing units. +Z forward, +X character left.
function ChidoriMotion(T,sui=false){
const {PI,cos,sin,abs,max,min,sqrt}=Math,D=PI/180,TAU=2*PI,S=.00168
const v=(...a)=>new T.Vector3(...a),q=()=>new T.Quaternion(),rot=(x=0,y=0,z=0)=>q().setFromEuler(new T.Euler(x*D,y*D,z*D,'YXZ')),cl=x=>min(1,max(0,x)),ease=x=>cl(x)**2*(3-2*cl(x)),step=(x,a,b)=>ease((x-a)/(b-a)),unit=(a,b)=>q().setFromUnitVectors(a.clone().normalize(),b.clone().normalize())
const rest={},parents={},bone=(name,p,parent)=>{rest[name]=v(...p);parents[name]=parent}
bone('Root',[0,0,0]);bone('Hips',[0,500,0],'Root');bone('Spine',[0,640,0],'Hips');bone('Chest',[0,712,0],'Spine');bone('Neck',[0,801,0],'Chest');bone('Head',[0,831,0],'Neck')
for(let s of [-1,1]){
 const a=s<0?'.R':'.L'
 bone('Shoulder'+a,[s*8,772,0],'Chest')
 bone('UpperArm'+a,[s*77,756,0],'Shoulder'+a)
 bone('Forearm'+a,[s*119,656,0],'UpperArm'+a)
 bone('Hand'+a,[s*178,541,9],'Forearm'+a)
 bone('Sleeve'+a,[s*174,550,7],'Forearm'+a)
 bone('SleeveEnd'+a,[s*167,425,-14],'Sleeve'+a)
 bone('Thigh'+a,[s*39,500,0],'Hips')
 bone('Shin'+a,[s*48,255,3],'Thigh'+a)
 bone('Foot'+a,[s*48,51,0],'Shin'+a)
 bone('Cord'+a,[s*4,676,-73],'Spine')
 bone('Tassel'+a,[s*8,586,-80],'Cord'+a)
}
for(let i=0;i<8;i++)bone('Pleat'+i,[50*sin(i*PI/4),634,44*cos(i*PI/4)],'Hips')
bone('Pony',[0,935,-78],'Head')
function weights(name,x,y,z){
 let a=name.slice(-2),b=(l,r,h,w)=>{let t=cl((y-h)/w+.5);return {[l]:1-t,[r]:t}}
 if(name==='Ponytail')return b('Pony','Head',904,106)
 if(name.startsWith('Skin.Leg'))return y>440?b('Thigh'+a,'Hips',493,50):b('Shin'+a,'Thigh'+a,256,69)
 if(name.startsWith('Tabi'))return b('Foot'+a,'Shin'+a,55,50)
 if(name.startsWith('Zori'))return {['Foot'+a]:1}
 if(name.startsWith('Cuff'))return {['Forearm'+a]:1}
 if(name.startsWith('Furisode')||name.startsWith('Skin.Hand')){
  if(name.startsWith('Furisode')&&y<565)return y<463?b('SleeveEnd'+a,'Sleeve'+a,419,86):b('Sleeve'+a,'Forearm'+a,516,93)
  if(y<590)return b('Hand'+a,'Forearm'+a,538,35)
  if(y>710)return b('UpperArm'+a,'Shoulder'+a,754,70)
  return b('Forearm'+a,'UpperArm'+a,655,64)
 }
 if(name==='Kosode')return b('Spine','Chest',711,75)
 if(name==='Hakama'){
 let f=(Math.atan2(x/1.2,z)*4/PI+8)%8,i=Math.floor(f),k=ease((636-y)/173)
 return {Hips:1-k,['Pleat'+i]:k*(1-f+i),['Pleat'+((i+1)%8)]:k*(f-i)}
 }
 if(name==='Bunko'&&z<-70&&y<665&&abs(x)<24){
 a=x<0?'.R':'.L';return y>622?b('Cord'+a,'Spine',646,36):b('Tassel'+a,'Cord'+a,586,56)}
 if(name==='Bunko'||name==='Obi'||name==='Saya')return {Spine:1}
 if(name==='Skin.Neck')return b('Neck','Head',826,36)
 if(name==='Katana')return {'Hand.R':1}
 return {Head:1}
}
const clips=[
 ['Run','走り',1],['Step_F','前回避',.35],['Step_L','左回避',.35],['Step_R','右回避',.35],['Step_B','後方回避',.35],
 ['Slash_1','通常攻撃 1',29/60],['Slash_2','通常攻撃 2',25/60],['Slash_3','通常攻撃 3',45/60],sui?['Tempest','風巻',1.18]:['Chidori','連撃・飛千鳥',2.4],['Combo','通常三連',99/60],['Idle','待機',4],['NinjaRun','ナルト走り',1],['Ready','臨戦',sui?5:4]
]
// chest yaw, pitch, roll, compression, wrist in yaw space, blade azimuth & elevation, free hand
const guard=[-9,4,0,15,-138,-204,69,-37,-44,126,-211,33]
const slam=[24,31,-3,87,-2,-175,202,9,-39,202,-99,-66]
// Cross-body cut, return cut and level sweep. Wide keys carry the sword between strikes.
const seq=[
 [0,...guard],[.115,17,7,2,30,-13,-81,184,11,14,155,-183,45],
 [.24,46,5,4,40,109,12,152,60,30,167,-168,5],
 [.35,6,11,0,45,-29,-53,217,0,0,140,-168,50],
 [.47,-40,14,-4,62,-181,-134,139,-66,-30,106,-170,111],
 [.565,-45,12,-3,57,-195,-118,109,-79,-34,102,-175,103],
 [.7,-36,4,-4,32,-169,13,144,-65,31,118,-169,110],
 [.825,4,13,1,51,-26,-55,218,0,0,144,-171,58],
 [.95,43,15,4,65,93,-147,153,68,-31,169,-165,-17],
 [1.06,46,13,5,59,99,-157,119,80,-39,181,-164,-25],
 [1.22,54,12,4,75,116,-94,126,89,-11,169,-172,-57],
 [1.32,52,10,2,69,120,-72,137,78,2,161,-175,-42],
 [1.48,0,10,0,51,-36,-82,218,0,0,134,-169,67],
 [1.64,-47,9,-4,46,-209,-83,122,-74,2,104,-171,100],
 [1.74,-49,8,-4,47,-219,-108,76,-83,-8,115,-179,92],
 [2,...guard]]
// These are the camera-independent clock lines as seen from behind (+X is the wielder's left).
const cuts=[[.25,.45,1,Math.sqrt(.75),.5,650],[.70,.95,-1,Math.sqrt(.75),.5,641],[1.3333333333,1.6333333333,1,1,0,615]]
// Frame-to-pose mapping. Flat spans arrest the body and sword while cloth keeps moving.
const beats=[[0,0],[10,.25],[18,.45],[23,.55],[29,.55],
 [35,.70],[45,.95],[49,1.045],[54,1.045],
 [64,4/3],[76,4.9/3],[80,1.72],[89,1.72],[99,2]]
function attackTime(id,t){
 const f=t*60+(id===6?29:id===7?54:0)
 for(let i=1;i<beats.length;i++){
  const [x,a]=beats[i-1],[y,b]=beats[i]
  if(f<=y)return a+(b-a)*cl((f-x)/(y-x))
 }
 return 2
}
const restGrip=q().setFromEuler(new T.Euler(-.24,1.29,-.52,'ZXY'))
const tipOffset=v(-193,514,23).add(v(0,-357,14).applyQuaternion(restGrip)).sub(rest['Hand.R'])
const reach=tipOffset.length()
// One stride = 30 ticks at 60 Hz. The planted sole travels back at constant
// speed, then pivots over the toe before the lower leg folds in recovery.
function periodic(keys,length){
 return [[keys.at(-1)[0]-length,...keys.at(-1).slice(1)],...keys,
 ...keys.slice(0,2).map(([t,...k])=>[t+length,...k])]
}
// Contact, compression, push-off and flight. Opposite side follows 15 ticks later.
const legKeys=periodic([
 [0,209,0,-14,26],[2,109,0,-3,24],[4,9,0,0,22],
 [6,-91,0,9,23],[8,-191,0,37,27],[9,-241,19,44,29],
 [11.25,-326,94,41,33],[13,-358,136,42,35],
 [15,-326,157,54,36],[17,-252,198,63,36],[19,-179,214,68,35],
 [21,-115,183,65,32],[23,-47,125,53,28],[24.5,62,111,32,26],
 [26.25,185,129,6,25],[27.5,247,94,-12,25],[28.6,264,47,-18,26],
 [29.5,234,12,-16,26]
],30)
const bodyKeys=periodic([[0,439,8],[2,423,10],[4,412,11],[6,420,10],
 [8,443,9],[10,470,7],[11.5,480,6],[13,469,7]],15)
const armKeys=periodic([[0,32,49],[4,8,7],[7.5,-25,-15],[11.25,-61,-52],
 [13,-66,-64],[15,-54,-50],[19,-19,-15],[22.5,5,12],[26.25,32,57],[28,36,59]],30)
function running(t){
 const k=t*60%30,phase=TAU*k/30,drive=cos(phase+.33)
 const [height,lean]=spline(bodyKeys,k%15),support=cos(phase-.54)
 const feet=[-1,1].map(s=>{
  const [z,lift,p,x]=spline(legKeys,(k+(s<0?15:0))%30)
  const sole=51*cos(p*D)+(p>0?72:-24)*sin(p*D)
  return [s*x,sole+max(0,lift),z,p]
 })
 return {feet,root:v(),spin:0,yaw:-9*drive,shift:v(8*support,0,0),
  a:[12*drive,lean,-3.6*support,500-height,0,0,0,0,0],
  k,bank:4*support}
}
const skill=[
 [0,...guard],[.22,55,26,-12,106,57,-140,131,128,-17,136,-142,94],
 [.32,50,23,-10,99,63,-114,170,109,-9,145,-135,137],
 [.42,-4,17,5,63,-50,-41,238,-4,5,114,-119,108],
 [.51,-58,10,11,48,-201,31,104,-99,24,136,-85,147],
 [.65,-60,0,8,38,-173,100,116,-78,78,84,-60,180],
 [.77,19,18,-4,61,-65,-4,233,12,1,186,-96,40],
 [.88,57,22,-7,79,90,-147,147,108,-41,168,-124,-83],
 [1.0,24,20,4,95,24,-116,208,55,-33,189,-128,5],
 [1.14,-37,2,8,51,-175,26,173,-60,27,113,-65,181],
 [1.26,-29,4,4,38,-225,-31,39,-97,4,216,-32,-14],
 [1.52,16,7,-6,27,-168,1,198,-53,3,198,-65,34],
 [1.65,38,11,-8,50,45,-25,202,76,-13,202,-79,-35],
 [1.81,-15,-9,3,22,-49,161,83,-6,133,79,82,138],
 [1.93,-11,-6,0,32,-52,144,125,-1,117,88,90,140],
 [2.025,3,15,-1,58,-43,8,240,1,15,181,-21,107],
 [2.105,...slam],[2.225,...slam],[2.4,...guard]]
function spline(keys,t){
 let i=1;while(i<keys.length-1&&t>keys[i][0])i++
 let a=keys[i-1],b=keys[i],l=keys[max(0,i-2)],r=keys[min(keys.length-1,i+1)],h=b[0]-a[0],u=cl((t-a[0])/h)
 return a.slice(1).map((x,j)=>{let k=j+1,y=b[k],m=(y-l[k])*h/(b[0]-l[0]),n=(r[k]-x)*h/(r[0]-a[0])
 return x+(y-x)*ease(u)+u*(1-u)*((1-u)*m-u*n)})
}
// Coil over the back leg, plant the left foot, then carve an ascending arc.
const tempest=[
 [0,...guard],
 [.18,-42,18,-8,64,-198,-169,-75,-124,-18,125,-115,168],
 [.36,-60,26,-11,103,-221,-184,-86,-111,-29,84,-72,195],
 [.46,-32,30,-8,94,-209,-175,94,-63,-36,121,-128,140],
 [.55,19,21,2,54,-65,-95,230,-10,-5,158,-163,-35],
 [.64,52,3,8,34,94,91,167,32,52,214,-105,-95],
 [.73,61,-7,11,38,138,134,123,79,71,186,-136,-105],
 [.89,45,-2,6,34,124,97,151,56,67,167,-160,-47],
 [1.06,8,6,2,22,-46,-90,190,-8,32,144,-195,15],
 [1.18,...guard]]
function choreo(id,t){
 let dur=clips[id][2],u=cl(t/dur),root=v(),yaw=0,tilt=0,spin=0,shift=v(),a=guard.slice(),feet=[],left=0
 if(id===8&&sui){
  const out=step(t,.2,.49),gather=step(t,.84,1.18)
  a=spline(tempest,t);yaw=a[0]*.46
  root.z=124*out+35*gather
  shift.z=-43*step(t,0,.31)+75*step(t,.35,.56)-32*gather
  feet.push([-83,51+26*sin(gather*PI),34+155*gather,0],[79+39*(out-gather),51+28*sin(out*PI),-34+245*out-82*gather,0])
 }else if(id===12){
 // Keep the soles fixed while the chest and wrists follow the breath.
 const f=TAU*u,b=sin(2*f),w=sin(f),lag=sin(2*f-.5)
 if(sui){
  yaw=-23;shift.set(7+7*w,0,6+5*cos(f))
  feet.push([-98,51,-112,0],[95,51,125,0])
  a=[-44+3*w,7-1.7*b,-2+w,44-6*b,-219,-132+7*lag,-21+8*w,-76+4*w,-21+3*lag,118+8*w,-41+11*lag,247+4*w]
 }else{
  yaw=15;shift.set(-6+5*w,0,13+4*cos(f))
  feet.push([-91,51,141,0],[90,51,-123,0])
  a=[26+2*w,12-1.4*b,1+w,57-5*b,-66+4*w,-104+6*lag,206,22+2*w,22+2.5*lag,143,-154+5*b,59-5*w]
 }
 }else if(id===10){
 let f=TAU*u,breath=sin(f*2),sway=sin(f)
 shift.x=9*sway;shift.z=2*sin(f+.55)
 a=[-9+2*sway,3-1.35*breath,1.4*sway,13-2.8*breath,-137+3*sway,-207+3*sin(f*2-.6),63+7*sin(f*2-.3),-34+3*sway,-47+3*sin(f*2-.7),129+4*sway,-216+2*breath,31+5*sin(f*2-.45)]
 yaw=-4+2*cos(f)
 for(let d of [-1,1])feet.push([d*71,51,-d*35,0])
 }else if((id===0||id===11)){
 const run=running(t)
 if(id===11){
  // Lead with the chest and hold the gaze forward through foot contact.
  run.a[0]*=.39
  run.shift.z=23
  run.a[1]=46+(run.a[1]-9)*.45
  run.a[2]*=.56
  run.a[3]+=16
  run.yaw*=.75
  run.bank*=.7
 }
 return run
 }else{
 let special=id===8,t0=special?t:attackTime(id,t)
 a=spline(special?skill:seq,t0)
 if(!special){
 // Anatomical left is +X. Finish each low step just before the blade crosses centre.
 const first=step(t0,.075,.33),second=step(t0,.60,.815),third=step(t0,1.15,1.45)
 // Advance each foot beyond the planted one. Keep the lateral stance independent.
 const landing1=34+235,landing2=landing1+250,landing3=landing2+270
 const leftZ=-34+(landing1+34)*first+(landing3-landing1)*third
 const rightZ=34+(landing2-34)*second
 root.z=(leftZ+rightZ)*.5
 function plant(x,z,u){
  const lift=4*u*(1-u)
  feet.push([x,51+13*lift,z,3*lift])
 }
 plant(-76-36*second,rightZ,second)
 plant(76+36*first+5*third,leftZ,first-third)
 // Drive the pelvis into each cut, then release the weight before the next wind-up.
 let drive=0
 for(let [start,end] of cuts){
  const hit=(start+end)*.5
  drive+=step(t0,start-.125,hit)*(1-step(t0,hit+.08,end+.22))
 }
 shift.z=53*drive
 a[1]+=23*drive
 a[3]+=13*drive
 a[5]+=24*drive
 a[6]+=12*drive
 a[11]-=50*drive
 // Carry the shoulder and wrist out after the blade has crossed its clock line.
 const firstOut=step(t0,.425,.55)*(1-step(t0,.55,.705))
 const lastOut=step(t0,1.575,1.72)*(1-step(t0,1.72,1.98))
 a[0]-=10*firstOut+14*lastOut
 a[4]-=64*firstOut+74*lastOut
 a[5]+=14*firstOut+36*lastOut
 a[6]-=86*firstOut+104*lastOut
 a[7]-=15*firstOut+22*lastOut
 a[8]+=5*firstOut+6*lastOut
 a[11]-=36*firstOut+54*lastOut
 }else{
 // Step into alternating wide stances, gather slightly in mid-turn, then land wide.
 const r1=step(t,.16,.405),l1=step(t,.50,.759)
 const r2=step(t,.84,1.10),l2=step(t,1.20,1.555)
 const r3=step(t,1.69,2.005),l3=step(t,2.135,2.4)
 const right=34+157*r1+402*r2+433*r3
 const left=-34+422*l1+407*l2+163*l3
 root.z=(left+right)*.5
 const turn=step(t,1.14,1.65),air=sin(turn*PI)**2
 spin=360*turn
 for(let d of [-1,1]){
  const rightSide=d<0,k=rightSide?r1+r2+r3:l1+l2+l3
  const width=rightSide?76+49*r1+9*r2+9*r3:76+54*l1+9*l2-43*l3
  const lift=sin(k*PI)**2
  const foot=v(d*(width-26*air),51+29*lift+air*(rightSide?63:40),(rightSide?right:left)-root.z)
  foot.applyQuaternion(rot(0,spin));foot.z+=root.z
  feet.push([...foot.toArray(),lift*7])
 }
 }
 yaw=a[0]*.45
 }
 return {root,a,feet,spin,yaw,shift}
}

function solve(id,t,cloth,dt){
 if(id>=1&&id<=4){
  // One half-stride, with a burst through toe-off and a controlled landing.
  const u=cl(t/.35),phase=u*(2-u)
  const p=solve(11,phase*.25,cloth,dt)
  const turn=rot(0,[0,0,90,-90,180][id],0)
  const travel=v(0,0,1400*phase).applyQuaternion(turn)
  for(const n in p){
   const b=p[n]
   if(n!=='Root')b.r.premultiply(turn)
   b.p.applyQuaternion(turn).add(travel)
   b.o.copy(b.p).sub(rest[n].clone().applyQuaternion(b.r))
  }
  return p
 }
 const {root,a,feet,spin,yaw,shift,k:tick,bank}=choreo(id,t)
 let [tw,pitch,roll,down,rx,ry,rz,az,el,lx,ly,lz]=a
 let pose={}
 function put(n,p,r){
 let o=p.clone().sub(rest[n].clone().applyQuaternion(r))
 pose[n]={p,r,o,point:w=>w.clone().applyQuaternion(r).add(o)}
 }
 function place(n,r){put(n,pose[parents[n]].point(rest[n]),r)}
 put('Root',root,q())
 let hip=root.clone().add(shift);hip.y+=500-down
 const H=rot(pitch*(id===11?.42:.18),spin+yaw,bank??roll*.23),spinQ=rot(0,spin)
 // Lower pelvis so both ankles are reachable without stretching either leg.
 for(let i=0;i<2;i++){
 let off=v(i?39:-39,0,0).applyQuaternion(H),[x,y,z]=feet[i]
 hip.y=min(hip.y,y-off.y+sqrt(max(1,447**2-(x-hip.x-off.x)**2-(z-hip.z-off.z)**2)))
 }
 put('Hips',hip,H)
 place('Spine',rot(pitch*(id===11?.89:.7),spin+tw*.66,roll*.72))
 place('Chest',rot(pitch,spin+tw,roll))
 place('Neck',rot(pitch*.51,spin+tw*.66,roll*.65))
 place('Head',rot(pitch*(id===11?.15:.24)-2+(id===10?1.3*sin(PI*t-.85):0),spin+tw*.24+(id===10?3*sin(t*PI/2-.6):0),roll*.48))
 function ik(n,m,k,end,pole,frame,kneeX){
 const start=pose[parents[n]].point(rest[n]),diff=end.clone().sub(start)
 let a=rest[m].clone().sub(rest[n]),b=rest[k].clone().sub(rest[m]),A=a.length(),B=b.length(),L=min(A+B-.08,max(abs(A-B)+1,diff.length()))
 let d=diff.normalize(),side=pole.addScaledVector(d,-pole.dot(d)).normalize()
 const x=(L*L+A*A-B*B)/(2*L),radius=sqrt(max(0,A*A-x*x))
 if(kneeX!==undefined){
  // Steer the bend on the IK circle, leaving the ankle and both bone lengths fixed.
  const lateral=v(1,0,0).addScaledVector(d,-d.x)
  const forward=v(0,d.z,-d.y).normalize()
  const u=max(-.38,min(.38,(kneeX-start.x-d.x*x)/max(.001,radius*lateral.length())))
  side=forward.multiplyScalar(sqrt(1-u*u)).addScaledVector(lateral.normalize(),u)
 }
 let first=d.clone().multiplyScalar(x).addScaledVector(side,radius),second=d.multiplyScalar(L).sub(first)
 let orient=(r,d)=>unit(r.applyQuaternion(frame),d).multiply(frame)
 put(n,start,orient(a,first));put(m,start.clone().add(first),orient(b,second))
 }
 for(let i=0;i<2;i++){
 let l=i?'.L':'.R',s=i?1:-1,[x,y,z,p]=feet[i]
 const slash=id===9||id>=5&&id<=7
 const kneeX=id===11?x*.65+s*8+shift.x*.36:slash?x*.56+s*(15-3*step(down,30,78))+yaw*.13:undefined
 ik('Thigh'+l,'Shin'+l,'Foot'+l,v(x,y,z),v((id===8?.015:.13)*s,0,1).applyQuaternion(spinQ),spinQ,kneeX)
 place('Foot'+l,rot(p,spin+s*(id===11?0:slash?1.5:id===0?2:7),0))
 place('Shoulder'+l,pose.Chest.r)
 // Keep the elbow near the ribs. Offset the pole behind the humerus as the hand passes the hip.
 let xyz=(id===0||id===11)?[0,0,0]:i?[lx,ly,lz]:[rx,ry,rz]
 if(id===8&&!sui&&i)xyz=[lx*.88,Math.min(ly-20,-128),lz*.83]
 let wrist=v(...xyz).applyQuaternion(spinQ).add(pose.Chest.point(v(0,756,0)))
 let behind=step(-xyz[2],-48,55)
 let pole=v(s*(.24+.22*behind),-1+behind*.6,-.64-.92*behind)
 if(id===8&&!i)pole.set(-.86,-1,-.37)
 if(id===11){
  const wave=sin(TAU*tick/15-.85),sway=s*cos(TAU*tick/30)
  const angle=(40+1.4*wave+1.1*sway)*D
  const reach=v(s*(55+3*wave),-225*cos(angle),-225*sin(angle)).setLength(236)
  wrist=pose['Shoulder'+l].point(rest['UpperArm'+l]).add(reach)
  pole=v(s*.52,.94,-.08)
 }else if(id===0){
  const [swing,lift]=spline(armKeys,(tick+(i?15:0))%30)
  const a=swing*D,b=lift*D
  const upper=v(s*.39,-cos(a),sin(a)).setLength(rest['Forearm'+l].distanceTo(rest['UpperArm'+l]))
  const lower=v(-s*.035,sin(b),cos(b)).setLength(rest['Hand'+l].distanceTo(rest['Forearm'+l]))
  wrist=pose['Shoulder'+l].point(rest['UpperArm'+l]).add(upper).add(lower)
  pole=upper
 }
 ik('UpperArm'+l,'Forearm'+l,'Hand'+l,wrist,pole.applyQuaternion(spinQ),spinQ)
 if((id===0||id===11))place("Hand"+l,pose["Forearm"+l].r)
 else if(!i){
 let dir=v(sin(az*D)*cos(el*D),sin(el*D),cos(az*D)*cos(el*D)).applyQuaternion(spinQ)
 let f=pose['Forearm.R'].r,base=v(0,-1,0).applyQuaternion(restGrip).applyQuaternion(f)
 let hand=unit(base,dir).multiply(f)
 if(id===9||id>=5&&id<=7){
 let tm=attackTime(id,t)
 for(let [a,b,sign,dx,dy,cy] of cuts){
 let mix=step(tm,a-.08,a)*(1-step(tm,b,b+.08))
 if(!mix)continue
 let pos=pose['Forearm.R'].point(rest['Hand.R'])
 let k=476*Math.cos(PI*cl((tm-a)/(b-a)))
 let X=sign*dx*k-pos.x,Y=cy+dy*k-pos.y
 let arc=v(X,Y,sqrt(max(1,reach*reach-X*X-Y*Y))).normalize()
 let aligned=unit(tipOffset.clone().applyQuaternion(hand),arc).multiply(hand)
 hand.slerp(aligned,mix)
 }
 }
 place('Hand.R',hand)
 }else place('Hand.L',pose['Forearm.L'].r)
 }
 drape('Pony',v(0,-330,-59),v(0,id===11?-291:-330,id===11?-170:-75).applyQuaternion(pose.Chest.r),16,67)
 function drape(name,base,direction,osc,cap,axis){
 let anchor=pose[parents[name]].point(rest[name]),r=cloth[name],target=direction.clone()
 // Damped point spring driven by the moving attachment. Constrain length and cone angle.
 if(!r)r=cloth[name]={p:anchor.clone().add(target),vel:v()}
 if(dt>0){
 let f=anchor.clone().add(target).sub(r.p)
 r.vel.addScaledVector(f,osc*osc*dt).multiplyScalar(Math.exp(-1.39*osc*dt))
 r.p.addScaledVector(r.vel,dt)
 }
 let rel=r.p.clone().sub(anchor),len=target.length(),deflect=rel.sub(target).clampLength(0,cap)
 rel=target.clone().add(deflect).setLength(len)
 if(axis)axis(rel,anchor)
 r.p.copy(anchor).add(rel)
 let frame=spinQ
 put(name,anchor,unit(base.clone().applyQuaternion(frame),rel).multiply(frame))
 }
 for(let i=0;i<2;i++){
 let s=i?1:-1,l=s>0?'.L':'.R',arm=pose['Forearm'+l]
 let hang=v(s*8,-124,-27).applyQuaternion(spinQ).lerp(v(-s*7,-125,-21).applyQuaternion(arm.r),.23).setLength(127)
 if(id===11)hang=v(s*14,-68,-107)
 drape('Sleeve'+l,v(-7*s,-125,-21),hang,24,67)
 drape('SleeveEnd'+l,v(26*s,-114,-8),(id===11?v(s*12,-42,-109):v(s*23,-112,-24)).applyQuaternion(spinQ),19,79)
 drape('Cord'+l,v(s*4,-90,-7),v(s*5,-89,-16).applyQuaternion(pose.Spine.r),32,36)
 drape('Tassel'+l,v(s*4,-90,-4),v(s*5,-89,-12).applyQuaternion(pose.Spine.r),23,51)
 }
 for(let i=0;i<8;i++){
 let h=i*PI/4,base=v(80*sin(h),-364+72*cos(h),66*cos(h)),out=v(sin(h),0,cos(h)).applyQuaternion(H),goal=base.clone().applyQuaternion(H)
 let name='Pleat'+i,anchor=pose.Hips.point(rest[name])
 let push=0
 for(let l of ['.L','.R']){
 let knee=pose['Shin'+l].p.clone().sub(anchor),foot=pose['Foot'+l].p.clone().sub(anchor)
 let sweep=knee.clone().lerp(foot,cl((-goal.y+knee.y)/205))
 push=max(push,(knee.dot(out)+58)*(-goal.y)/max(155,-knee.y)-goal.dot(out),sweep.dot(out)+50-goal.dot(out))
 }
 if((id===0||id===11)&&cos(h)>.5)push+=max(0,pose["Shin.R"].p.y-255,pose["Shin.L"].p.y-255)*1.45
 if(id===11&&cos(h)>.5)push+=25+max(0,pose['Shin.R'].p.y-260,pose['Shin.L'].p.y-260)*1.55
 goal.addScaledVector(out,push*1.12).setLength(base.length())
 if(id===11&&cos(h)>.5)goal.applyAxisAngle(v(-cos(h),0,sin(h)),.21*step(max(pose["Shin.R"].p.y,pose["Shin.L"].p.y),190,325))
 drape(name,base,goal,23,86,r=>{let k=goal.dot(out)-r.dot(out)-5;if(k>0)r.addScaledVector(out,k)})
 }
 return pose
}
function sample(id,rate=60){
 let n=Math.round(clips[id][2]*rate),cloth={},frames=[]
 // warm up continuous cycles; use a common pre-roll for adjacent strikes
 let cycle=(id===0||id===11)||id===10||id===12;let pre=cycle?-n:id==6?-Math.round(29/60*rate):id==7?-Math.round(54/60*rate):0
 for(let i=pre;i<=n;i++){
 let p
 for(let j=0;j<2;j++){
 let t=(i+j/2)/rate
 p=solve(i<0&&!cycle&&id>=6?9:id,i<0?cycle?t+n/rate:t-pre/rate:min(t,n/rate),cloth,.5/rate)
 if(j===0&&i>=0)frames.push(p)
 }
 }
 if(cycle)frames[n]=frames[0]
 return frames
}
function deform(name,src){
 let influences=[]
 for(let i=0;i<src.length;i+=3){
 let w=weights(name,src[i]/S,src[i+1]/S,src[i+2]/S)
 influences.push(Object.entries(w).filter(e=>e[1]>0))
 }
 return (mat,out)=>{
 for(let k=0;k<influences.length;k++){
 let j=k*3,x=src[j],y=src[j+1],z=src[j+2],a=0,b=0,c=0
 for(let h of influences[k]){
 let m=mat[h[0]],w=h[1]
 a+=(m[0]*x+m[4]*y+m[8]*z+m[12])*w
 b+=(m[1]*x+m[5]*y+m[9]*z+m[13])*w
 c+=(m[2]*x+m[6]*y+m[10]*z+m[14])*w
 }
 out[j]=a;out[j+1]=b;out[j+2]=c
 }
 }
}
function matrices(p){
 let m={}
 for(let [k,b] of Object.entries(p))m[k]=new T.Matrix4().makeRotationFromQuaternion(b.r).setPosition(b.o.clone().multiplyScalar(S)).elements
 return m
}
return {S,rest,parents,clips,weights,solve,sample,deform,matrices}
}
if(typeof module!='undefined')module.exports=ChidoriMotion

