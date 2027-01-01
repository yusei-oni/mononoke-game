const seatFields=['fx','life','hurt','swing','hit','damage','dodge','skill','cool','just','perfect','count','souls','spent','guard','px','pz','yaw','bearing','clip','progress','time','stage']
const eventFields=new Set(['hurt','swing','hit','dodge','skill','just'])
function readSeat(s,i){
 const row={tick:s.tick}
 for(const field of seatFields)row[field]=s[field][i]
 return row
}
function partySync(owner,bossHP,life,boss='oni',self=owner?0:1){
 const timeline=boss!=='oni'
 const others=life.map((_,i)=>i).filter(i=>i!==self)
 const s={won:false,fx:[null,null],done:false,plan:null,tick:0,x:1.05,z:-7.4,y:0,angle:0,hp:bossHP,life,phase:'wait',kind:'sweep',
  left:0,span:1,tx:0,tz:0,flash:-100,hurt:[-100,-100],swing:[-100,-100],hit:[-100,-100],damage:[0,0],
  dodge:[-100,-100],skill:[-200,-200],cool:[0,0],just:[-100,-100],perfect:[0,0],
  count:[0,0],souls:[0,0],spent:[0,0],guard:[0,0],px:[-1.25,1.25],pz:[0,0],
  bearing:[0,0],yaw:[Math.PI,Math.PI],clip:[10,10],progress:[0,0],time:[0,0],stage:[0,0]}
 for(const k of seatFields)while(s[k].length<life.length)s[k].push(s[k][0])
 if(life.length===3)s.px=[0,-1.85,1.85]
 if(life.length===4)s.px=[-.85,.85,-2.55,2.55]
 const seen=life.map(()=>({last:-1,damage:0}))
 let duel
 function sample(p,i){
  s.fx[i]=duel.partyVisuals()
  const clip=p.clip
  if(p.hp<s.life[i])s.hurt[i]=s.tick
  if(p.fight.damage>s.damage[i])s.flash=s.hit[i]=s.tick
  if(clip===9&&(s.clip[i]!==9||p.stage!==s.stage[i]))s.swing[i]=s.tick
  if(clip===8&&s.clip[i]!==8){s.skill[i]=s.tick;s.spent[i]=s.souls[i]}
  if(clip===1&&s.clip[i]!==1||p.guarding&&!s.guard[i])s.dodge[i]=s.tick
  if(p.parrying&&!seen[i].parry)seen[i].parries=(seen[i].parries??0)+1
  const count=p.fight.just+(seen[i].parries??0)
  if(count>s.count[i]){
   s.just[i]=s.tick;s.perfect[i]=+p.perfect
  }
  seen[i].parry=p.parrying
  s.life[i]=p.hp;s.damage[i]=p.fight.damage;s.count[i]=count
  s.guard[i]=+(p.guarding&&p.hp>0);s.souls[i]=p.layers;s.cool[i]=Math.ceil(p.ct*60)
  s.px[i]=p.x;s.pz[i]=p.z;s.bearing[i]=p.yaw;s.yaw[i]=p.facing;s.time[i]=p.time
  s.clip[i]=clip;s.progress[i]=p.progress;s.stage[i]=p.stage
 }
 function remote(row,other){
  const prev=seen[other]
  if(row.tick<=prev.last)return
  prev.last=row.tick
  if(!s.life[other])return
  const delta=Math.max(0,row.damage-prev.damage)
  prev.damage=Math.max(prev.damage,row.damage)
  if(delta){
   const credit=owner?duel.sharedHit(delta):delta
   s.damage[other]+=credit;s.flash=s.tick
  }
  for(const k of seatFields){
   if(k==='damage')continue
   const v=row[k]
   s[k][other]=eventFields.has(k)&&v>=0?Math.max(-200,s.tick-(row.tick-v)):v
  }
  Object.assign(duel.targets[other],{x:row.px,z:row.pz,hp:row.life,yaw:row.bearing})
 }
 function follow(host){
  if(host.done){
   Object.assign(s,host)
   duel.enemy.hp=host.hp
   return
  }
  const e=duel.enemy
  for(const i of others)remote(readSeat(host,i),i)
  if(timeline)return
  e.hp=host.hp
  // Start each telegraph once. Contact follows the displayed warning on
  // this device even if later snapshots arrive in a burst.
  if(host.plan&&host.plan.turn>e.turn){
   // Account for batching on the sender, never shorten a warning by
   // more than a single 20 Hz snapshot interval.
   const remaining=(host.plan.at-host.tick)/60
   duel.replay(host.plan,Math.max(host.plan.span-.05,Math.min(host.plan.span,remaining)))
   s.plan=host.plan
  }else if(e.phase==='pursue'&&host.phase==='pursue'){
   e.x=host.x;e.z=host.z;e.angle=host.angle
  }
 }
 function before(inputs){
  if(s.done||inputs.some(p=>!p.ready))return false
  const host=inputs[0].fight
  if(!owner&&(!host||host.phase==='wait'))return
  if(!duel){
   throw Error('Missing battle')
  }
  if(s.phase==='wait'){
   s.phase='start';s.left=s.span=150
  }
  if(s.phase==='start'&&!owner){
   s.tick=timeline&&host.phase!=='start'?150:host.tick;s.left=host.left
   if(host.phase==='start')return
   duel.start()
  }else{
   s.tick++
   if(s.phase==='start'){
    if(--s.left>0)return
    duel.start()
   }
  }
  if(owner){
   for(const i of others)if(inputs[i].report)remote(inputs[i].report,i)
   duel.settle()
  }else follow(host)
  return !s.done
 }
 function after(){
  const p=duel.players[0],e=duel.enemy
  if(owner)duel.settle()
  if(owner&&!timeline&&e.phase==='wind'&&e.turn!==(s.plan?.turn??0)){
   const {turn,kind,sx,sz,sn,cs,tx,tz,angle,length,span,recovery}=e
   s.plan={turn,kind,sx,sz,sn,cs,tx,tz,angle,length,span,recovery,at:s.tick+span*60}
  }
  if(timeline){
   s.left=Number.isFinite(e.timer)?Math.max(0,e.timer*60):0
   s.span=Math.max(1,s.left)
  }else{
   if(s.phase!==e.phase)s.span=Math.max(1,e.phase==='wind'?e.span*60:e.timer*60)
   s.left=Math.max(0,e.timer*60);s.span=Math.max(s.span,s.left)
  }
  for(const key of ['x','z','y','angle','hp','kind','phase'])s[key]=e[key]
  s.tx=timeline?0:e.kind==='rush'?e.sx+e.sn*e.length:e.tx??0
  s.tz=timeline?0:e.kind==='rush'?e.sz+e.cs*e.length:e.tz??0
  sample(p,self)
  s.done=owner&&!!duel.result
  s.won=s.done&&duel.result==='勝利'
 }
 return {s,before,after,attach(match){duel=match},report:()=>readSeat(s,self)}
}
function validVisuals(f){
 if(f===null)return true
 if(!f||typeof f!=='object')return false
 const finite=n=>Number.isFinite(n)&&Math.abs(n)<1e6
 const tuple=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(finite)
 const list=(a,n,test)=>Array.isArray(a)&&a.length<=n&&a.every(test)
 const sounds=['swish','fire','slam','slice','just','bloom','wound','warpOut','warpIn','critical','door','whistle','roar','glass','fracture','umbra','paneBreak','hiss','scaleRush','meisaCurse','meisaRise','meisaFall']
 return list(f.audio,5,a=>Array.isArray(a)&&a.length===4&&Number.isSafeInteger(a[0])&&
  sounds.includes(a[1])&&finite(a[2])&&a[2]>=0&&a[2]<=2&&finite(a[3])&&a[3]>0&&a[3]<4)&&
  list(f.shots,4,a=>tuple(a,6)&&[0,1,2,3,4].includes(a[5]))&&
  list(f.wind,2,a=>Array.isArray(a)&&a.length===5&&a.every((n,i)=>finite(n)||i===3&&n===null))&&
  (!f.lance||tuple(f.lance,5))&&(!f.shadow||tuple(f.shadow,10))&&
  (!f.shield||Array.isArray(f.shield)&&['','guard','just','perfect','braceWalk'].includes(f.shield[0])&&tuple(f.shield.slice(1),5))
}
function coopSeat(row){
 if(!row||!Number.isSafeInteger(row.tick)||row.tick<0||row.tick>1e8)return false
 const integer=(key,max)=>Number.isSafeInteger(row[key])&&row[key]>=0&&row[key]<=max
 return validVisuals(row.fx)&&integer('life',1000000)&&integer('damage',10000000)&&integer('cool',1000)&&integer('count',100000)&&
  integer('souls',3)&&integer('spent',3)&&integer('guard',1)&&integer('perfect',1)&&integer('stage',5)&&
  [1,8,9,10,11].includes(row.clip)&&Number.isFinite(row.progress)&&row.progress>=0&&row.progress<=1&&
  ['px','pz','yaw','bearing','time'].every(k=>Number.isFinite(row[k])&&Math.abs(row[k])<=100)&&Math.hypot(row.px,row.pz)<=14.01&&
  [...eventFields].every(k=>Number.isSafeInteger(row[k])&&row[k]>=-200&&row[k]<=row.tick)
}
function coopPlan(p){
 return p===null||!!p&&Number.isSafeInteger(p.turn)&&p.turn>0&&Number.isFinite(p.at)&&
  ['sweep','jump','rush'].includes(p.kind)&&p.span>0&&p.span<=2&&p.length>=0&&p.length<=30&&
  ['sx','sz','sn','cs','tx','tz','angle','length','span','recovery'].every(k=>Number.isFinite(p[k])&&Math.abs(p[k])<=32)
}
function validTimeline(p,host,count=2){
 const end=count*4+1
 const ops=(a,max)=>Array.isArray(a)&&a.length<=max&&a.every(op=>Array.isArray(op)&&
  op.every(n=>Number.isFinite(n)&&Math.abs(n)<=1e6)&&Number.isInteger(op[1])&&
  (op[0]===0&&op.length===6&&op[2]>0||op[0]===1&&op.length===3&&op[2]>=0||
   op[0]===2&&op.length===4&&op[1]>=0&&op[1]<count&&Math.abs(op[2])<20&&Math.abs(op[3])<20))
 return ops(p.events,host?64:0)&&Array.isArray(p.frames)&&p.frames.length<=(host?0:60)&&
  p.frames.every(row=>Array.isArray(row)&&row.length===end+2&&row.slice(0,end+1).every(Number.isSafeInteger)&&
   row[0]>=0&&row[0]<=1e7&&row.slice(1,end).every(n=>Math.abs(n)<=100000)&&ops(row[end+1],64))
}
function coopSnapshot(s,boss='oni',count=2){
 if(!s||!['wait','start','pursue','wind','rush','recover','landing','gather'].includes(s.phase)||typeof s.kind!=='string'||s.kind.length>24)return false
 if(boss==='oni'&&!['sweep','rush','jump'].includes(s.kind))return false
 if(boss!=='oni'&&s.plan!==null)return false
 if(!['tick','x','z','y','angle','hp','left','span','tx','tz','flash'].every(k=>Number.isFinite(s[k])&&Math.abs(s[k])<1e8))return false
 return typeof s.done==='boolean'&&typeof s.won==='boolean'&&s.done===(s.won||Array.isArray(s.life)&&s.life.every(v=>v===0))&&(!s.won||!s.hp)&&(s.hp>0||s.done||boss==='medusa')&&
  coopPlan(s.plan)&&s.span>=1&&s.left>=0&&s.left<=s.span&&Number.isInteger(s.hp)&&s.hp>=0&&s.hp<=10000000&&
  seatFields.every(k=>Array.isArray(s[k])&&s[k].length===count)&&s.life.every((_,i)=>coopSeat(readSeat(s,i)))
}
