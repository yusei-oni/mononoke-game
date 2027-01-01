// Both screens supply DOM nodes and consume the same axes and actions.
const battleKeys={KeyJ:'hit',Space:'hit',ShiftLeft:'evade',ShiftRight:'evade',KeyE:'tech'}
function bindBattleControls({surface,pad,knob,buttons,move,press,cancel,intro,floating=false}){
 const keys=new Set(),sources=new Map(),cleanup=[]
 let pointer=null,cx,cy,width,dx=0,dz=0
 function axes(){
  const held=(a,b)=>Number(keys.has(a)||keys.has(b))
  const x=dx+held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')
  const z=dz+held('KeyS','ArrowDown')-held('KeyW','ArrowUp')
  const scale=Math.max(1,Math.hypot(x,z))
  move(x/scale,z/scale)
 }
 function action(id,source,on){
  const was=sources.has(id)
  if(on){
   if(!was)sources.set(id,new Set())
   sources.get(id).add(source)
  }else{
   if(!sources.get(id)?.delete(source))return
   if(!sources.get(id).size)sources.delete(id)
  }
  if(was!==sources.has(id))press(id,on)
 }
 function bind(node,event,fn){
  const prop='on'+event
  node[prop]=fn
  cleanup.push(()=>{if(node[prop]===fn)node[prop]=null})
 }
 function listen(node,event,fn,opts){
  node.addEventListener(event,fn,opts)
  cleanup.push(()=>node.removeEventListener(event,fn,opts))
 }
 for(const node of new Set([surface,pad,...Object.values(buttons)])){
  listen(node,'touchend',e=>{if(e.cancelable&&!(floating&&node===surface&&e.target.closest('a,button')))e.preventDefault()},{passive:false})
 }
 for(const [id,button] of Object.entries(buttons)){
  bind(button,'pointerdown',e=>{
   e.preventDefault();button.setPointerCapture(e.pointerId);action(id,e.pointerId,true)
  })
  for(const event of ['pointerup','pointercancel','lostpointercapture'])
   bind(button,event,e=>action(id,e.pointerId,false))
  bind(button,'contextmenu',e=>e.preventDefault())
 }
 bind(window,'keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey)return
  if(intro?.()){e.preventDefault();return}
  const id=battleKeys[e.code]
  if(id||e.code.startsWith('Arrow'))e.preventDefault()
  if(e.repeat)return
  keys.add(e.code);axes()
  if(id)action(id,e.code,true)
 })
 bind(window,'keyup',e=>{
  keys.delete(e.code);axes()
  if(battleKeys[e.code])action(battleKeys[e.code],e.code,false)
 })
 const target=floating?surface:pad
 function drag(e){
  if(pointer!==e.pointerId)return
  const x=e.clientX-cx,z=e.clientY-cy,k=Math.max(width*.39,Math.hypot(x,z),1)
  dx=x/k;dz=z/k
  knob.style.transform='translate('+dx*width*.33+'px,'+dz*width*.33+'px)'
  axes()
 }
 function release(){
  pointer=null;dx=dz=0;knob.style.transform=''
  if(floating)pad.hidden=true
  axes()
 }
 bind(target,'pointerdown',e=>{
  if(pointer!==null||e.target.closest('a,button'))return
  e.preventDefault();pointer=e.pointerId;target.setPointerCapture(pointer)
  if(floating){
   pad.style.left=e.clientX+'px';pad.style.top=e.clientY+'px';pad.hidden=false
  }
  const r=pad.getBoundingClientRect()
  width=r.width;cx=r.left+width/2;cy=r.top+r.height/2
  drag(e)
 })
 bind(target,'pointermove',drag)
 for(const event of ['pointerup','pointercancel','lostpointercapture'])
  bind(target,event,e=>{if(e.pointerId===pointer)release()})
 function reset(){
  keys.clear();sources.clear();release()
 }
 function blur(){reset();cancel()}
 listen(window,'blur',blur)
 listen(document,'visibilitychange',blur)
 return {reset,dispose(){blur();for(const fn of cleanup)fn()}}
}
const oniReach=Object.freeze({sweep:2.65,halfAngle:Math.acos(.16),jump:3.9,width:1.06})
let dojo
const dojoReady=typeof inDojo==='undefined'||typeof Levels==='undefined'?null:Levels.ready.then(()=>{if(inDojo){
 const requested=selectedHero()
 if(!Forge.read().heroes.includes(requested)){location.replace('./');return}
 const room=window.frameElement?.duelRoom
 if(room){
  dojo=createDuel({party:room.members.map(p=>p.id),seat:room.seat,room})
  return
 }
 dojo=createDuel()
}})
if(typeof inDojo!=='undefined'&&inDojo&&!dojoReady)dojo=createDuel()
function selectedHero(){
 return typeof isKongo!=='undefined'&&isKongo?'kongo':typeof isHigan!=='undefined'&&isHigan?'higan':typeof isKasumi!=='undefined'&&isKasumi?'kasumi':isPirate?'pirate':typeof isAka!=='undefined'&&isAka?'aka':typeof isSui!=='undefined'&&isSui?'sui':'chidori'
}
function createDuel({companions=[],multiplayer=false,party=null,seat=0,encounter=null,room=null}={}){
 // One authority for the arena, timers, admission and outcome. Only the
 // active screen owns keyboard listeners, camera, HUD and the solo renderer.
 const players=[],solo=!party&&!multiplayer&&!companions.length
 // Remote seats are targeting data only. Never simulate their inputs or contacts.
 const spawn=i=>party.length===2?(i?1.25:-1.25):party.length===3?[0,-1.85,1.85][i]:[-.85,.85,-2.55,2.55][i]
 const targets=party?party.map((_,i)=>({x:spawn(i),z:0,hp:encounter?.players[i].hp??1})):players
 let clock=0,enemy,sn,mirrorState,embers=[],admitted,result='',finale=null
 function drawLocalPose(id,seconds){
  clip=id;time=seconds
  animate(0)
 }
 function createPlayer({hero,stats,local=false,motion=null,primary=local}){

// Constructors stay lazy: the selected stage is mounted only after admission.
// The same view renders the entrance, combat and defeat sequences.
const stageCatalog={
 oni:{
  index:0,name:'大鬼・朱嶽',place:'月影の森',spawn:[1.05,-7.4],
  mount:()=>({...nightGarden(T,scene,false),actor:mountainOni(T,scene)}),
  overlay(){ambient();warning()},
  intro:{beat:1.54,end:3.93,cues:[[1.23,'swish',.55,.66],[1.54,'slam',.9,.68]],shot:ogreShot}
 },
 dragon:{
  index:1,name:'炎龍・焔牙',place:'紅蓮の火口',spawn:[1.7,-8.35],
  mount:()=>({...nightGarden(T,scene,true),actor:flameDragon(T,scene)}),
  ground:drawScorch,overlay(){ambient();warning()},
  intro:{beat:1.64,end:4.6,impactLead:.32,cues:[[1.33,'roar',.91,1]],shot:dragonShot,color:'#ff8144',decay:2.1}
 },
 train:{
  index:2,name:'深夜の車掌',place:'深夜急行',spawn:[0,-.85],playerZ:6.65,yaw:0,
  mount(){
   const drawTrain=midnightExpress(T,scene)
   return {draw:(x,z,e,yaw,t)=>drawTrain(e,x,z,t)}
  },
  overlay:railWarning,
  intro:{beat:1.88,end:4.27,cues:[[1.57,'whistle',.55,.84],[1.88,'door',.9,.74]],shot:trainShot,color:'#ffdb78',shake:.052}
 },
 wolf:{
  index:3,name:'氷狼・白夜',place:'月下の氷鏡湖',spawn:[1.05,-7.4],
  mount:()=>iceLake(T,scene,r.isWebGLRenderer),
  prepare(){enemy.frozen=clamp(Math.min((thaw-clock)/.19,(clock-thaw+1.5)/.13),0,1)},
  overlay:iceFX,
  intro:{beat:1.54,end:3.93,cues:[[1.23,'roar',.55,.66],[1.54,'slam',.9,.68]],shot:wolfShot,finish(){enemy.y=0}}
 },
 kagerou:{
  index:5,name:'鏡妖・影朧',place:'八鏡殿',spawn:[0,-5],playerZ:2,yaw:0,
  mount:()=>mirrorHall(T,scene,model,mirrorState,r),overlay:mirrorFX,
  intro:{beat:1.8,end:4.35,cues:[[.18,'umbra',.9,.8],[1.8,'glass',1,1]],shot:mirrorShot,color:'#e5ceff'}
 },
 medusa:{
  index:4,name:'蛇姫・冥沙',place:'忘却の石庭',spawn:[1.05,-7.4],
  mount:()=>stoneCourt(T,scene),
  prepare(view){view.petrify(model,clock<sn.stone);return clock<sn.stone},
  overlay:serpentFX,
  intro:{title:'石庭の三蛇',beat:3.72,end:6.35,shot:serpentShot,shake:.063,color:'#ffa667',
   cues:[[.42,'hiss',.57,1.23],[1.39,'hiss',.62,.9],[2.48,'scaleRush',.38,.72],[3.42,'hiss',1,.7]]}
 }
}
let stageView
// Stage roots translate by (-x,0,-z). Foot positions already include model yaw,
// unit conversion and animation offsets, so only restore the arena translation.
const rightAnkle=new T.Vector3(),leftAnkle=new T.Vector3()
function alignPlayerShadow(mesh){
 mesh.visible=!(mirror&&mirrorState.adds.some(p=>p.stolen))&&model.visible&&!enemy.fall&&!!model.userData.readFeet?.(rightAnkle,leftAnkle)
 if(!mesh.visible)return
 const dx=leftAnkle.x-rightAnkle.x,dz=leftAnkle.z-rightAnkle.z
 const span=Math.hypot(dx,dz)
 mesh.position.x=x+(leftAnkle.x+rightAnkle.x)*.5
 mesh.position.z=z+(leftAnkle.z+rightAnkle.z)*.5
 // A Three.js positive Y rotation maps +X towards -Z.
 if(span>.035)mesh.rotation.y=Math.atan2(-dz,dx)
 mesh.scale.x=clamp(span*.5+.17,.28,.68)
 mesh.scale.z=.26
}
function drawStage(angle,t,walking=false){
 const playerShadow=stageView.draw(x,z,enemy,angle,t,camera)
 alignPlayerShadow(playerShadow)
 return stageView.actor?.(enemy,x,z,t,walking)
}
const pi=Math.PI,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),stick=local&&$('stick'),knob=local&&$('knob')
let facing=pi,x=0,z=0,heading=pi,dx=0,dz=0,controls=null,holding=false,request='',stageNo=0,ready=false,stop=0,hits=0,damage=0,expires=0,particles=[],W,H,F,D
const requestedStage=encounter?.id??new URLSearchParams(location.search).get('boss')
const bossId=Object.prototype.hasOwnProperty.call(stageCatalog,requestedStage)?requestedStage:'dragon'
const arenaSpec=stageCatalog[bossId],bossIndex=arenaSpec.index
const mirror=bossId==='kagerou',train=bossId==='train',wolf=bossId==='wolf',medusa=bossId==='medusa',dragon=bossId==='dragon'
const ranged=hero==='sui',heavyHero=hero==='aka',kongo=hero==='kongo',higan=hero==='higan',kasumi=hero==='kasumi',pirate=hero==='pirate'
const waves=[]
let clip=10,time=0
// The screen's renderer is loaded asynchronously. Other players sample
// their own motion data without selecting clips on the local model.
const samples=[]
function playerMotion(){return local?M:(motion??=ChidoriMotion(T,ranged))}
function rootAt(t){
 if(local)return frameAt(t).Root.p
 return katanaFrame(playerMotion(),samples,clip,t).Root.p
}
function startSlow(duration){if(solo)slow=duration}
let riposte=false
// A released tap still authorizes one follow-up. Allow a late tap during recovery.
let nextHit=false,resumeStage=0,resumeUntil=0
function attackPattern(id){
 const kongo=id==='kongo',higan=id==='higan',kasumi=id==='kasumi',pirate=id==='pirate',heavyHero=id==='aka'
 const cuts=kongo?kongoHits:higan?higanTiming.cuts:kasumi?[.21,.43,.65,.87,1.13]:pirate?[.44,1.055,1.76,2.14]:heavyHero?[.872,1.696,2.91]:[14/60,40/60,70/60]
 return {cuts,kongo,pirate,ranged:id==='sui'}
}
const {cuts}=attackPattern(hero)
const chainEnd=kongo?kongoEdges.slice(1,-1):higan?higanTiming.chain:kasumi?[.32,.54,.76,.99]:pirate?[.59,1.26,1.96]:heavyHero?[1.22,2.1]:[29/60,54/60]
const skillHits=kongo?[kongoTempo.impact]:higan?[higanTiming.skills[0].hit]:heavyHero?[.688,.856,1.016,1.175,1.345,1.53,1.73]:[.416,.766,1.09,1.56,2.02]
const balanced=typeof Levels!=='undefined'
const mode=encounter?.mode??(balanced?Math.max(0,['normal','hard','very-hard'].indexOf(new URLSearchParams(window.location.search).get('mode'))):0)
const modeName=['NORMAL','HARD','VERY HARD'][mode]
const unlockHint=local&&balanced?Forge.unlockHint(Forge.read(),bossIndex,mode):''
if(local)admitted=!unlockHint&&(mode!==2||room?.local&&seat>0)
let gateShown=false
const baseBoss=encounter?.boss??(balanced?Levels.get(bossId,mode+1):{hp:train||dragon?960:780,speed:train?5:2.55})
// Apply once to the complete encounter, before the serpent phase split.
const boss=room?{...baseBoss,hp:Math.round(baseBoss.hp*(party.length+1)/2)}:baseBoss
const loadout={...(stats??(balanced?Levels.combat(hero):typeof Forge==='undefined'?{hp:100,atk:0,ct:15}:Forge.stats(hero)))}
const maxHP=medusa?Math.floor(boss.hp/2):boss.hp
const queenHP=boss.hp-maxHP
const newFight=()=>({guard:kongo,damage:0,peak:0,just:0,hurt:false,seconds:0})
let fight=newFight()
let wound=null
if(local&&balanced){
 $('heroName').textContent=Levels.names[hero]+' Lv.'+loadout.level
 $('titleName').textContent=Levels.names[hero]
 $('titleRoman').textContent=Levels.roman[hero]
}
function hurt(scale,label){
 const hit=balanced?Levels.damage(boss,loadout,scale):{value:Math.round(20*scale)}
 if(!hp||hit.value<=0)return
 fight.hurt=true
 wound={t:clock,value:Math.min(hp,hit.value)}
 sound('wound',.87,1)
 hp=Math.max(0,hp-hit.value)
 if(scale===1||clock>=noticeEnd)notice((hit.critical?'会心！':label)+'　−'+hit.value,.5)
 if(!party&&!hp&&(solo||players.every(p=>!p.hp)))finish('敗北')
}
const RAIL_HOME=stageCatalog.train.spawn[1],RAIL_START=stageCatalog.train.playerZ
const [spawnX,spawnZ]=arenaSpec.spawn
if(local){
$('bossDifficulty').textContent=modeName
$('foename').textContent=arenaSpec.name;$('place').textContent=arenaSpec.place
if(mode===2)$('restart').style.display='none'
}
if(primary){
 enemy={targetId:0,rail:null,x:spawnX,z:spawnZ,angle:-.4,hp:maxHP,phase:'wait',timer:0,flash:0,turn:0,plan:null,walking:false,y:0,kind:'sweep'}
}
let buffered=false,hp=loadout.hp,ct=0,noticeEnd=0,bonusEnd=0
let yawSpeed=0,zoom=0,glint=1,gold=false,camYaw=arenaSpec.yaw??.28,foeTrail=[],slow=0
const SLOW_DURATION=.5,SLOW_RATE=.20,SPARK_TIME=.79
const JUST=.2,PERFECT=.07,RANGE=oniReach.sweep,TARGET=5.4,WIDTH=oniReach.width,LAND=oniReach.jump,SPEED=10*boss.speed/2.55,RADIUS=14
if(party)x=spawn(seat)
z=arenaSpec.playerZ??0
let counter=false,lock=false
const TAIL=4.45,BLAST=2.48,INTERVAL=.29,PREVIEW=1.45,BURN=10
let nextBurn=0
const names={tail:"旋尾斬",sky:"天火の列",fire:"灼熱の息",bite:"噛みつき",sweep:"横薙ぎ",rush:"突進",jump:"踏みつけ"}
const playCue=window.duelSound||(()=>{})
const cues=[]
let cueId=0
function sound(name,gain,rate){
 playCue(name,gain,rate)
 if(party){
  cues.push([++cueId,name,gain,rate,clock])
  if(cues.length>5)cues.shift()
 }
}
function notice(text,duration=1){
 if(!local)return
 $('notice').textContent=text;noticeEnd=clock+duration
}
// Temporary effects use the same game clock as attacks. The loadout stays immutable.
const hasTrait=balanced&&loadout.level>=Levels.traitLevel
if(local&&hasTrait){
 const classes=$('traitBuff').classList
 classes.toggle('absorb',higan)
 classes.toggle('haste',ranged)
 classes.toggle('critical',pirate||kasumi)
}
let traitUntil=0,traitBonus=0
// Carry fractional HP in hundredths across different absorption rates. Never bank healing at full health.
let soulRemainder=0
function absorbSoul(dealt,source){
 if(!higan||!hasTrait||hp<=0||hp>=loadout.hp||dealt<=0)return
 const total=soulRemainder+dealt*(source==='scythe'?higanCast.absorb:higanTiming.skills[higanLayers].absorb)
 const restored=Math.min(loadout.hp-hp,Math.floor(total/100))
 hp+=restored
 soulRemainder=hp===loadout.hp?0:total%100
 if(restored){
  traitBonus=restored
  traitUntil=clock+1.15
 }
}
function evadeTrait(perfect){
 if(!hasTrait||hero!=='chidori')return
 traitBonus=perfect?50:25
 traitUntil=clock+5
}
function windTrait(){
 if(!hasTrait||hero!=='sui')return
 traitBonus=Math.min(25,(clock<traitUntil?traitBonus:0)+5)
 traitUntil=clock+5
}
function runSpeed(){
 return (loadout.speed??5.04)*(hero==='kongo'&&guardState.held?.3:1)*(hero==='sui'&&clock<traitUntil?1+traitBonus/100:1)
}
function behindBoss(target=enemy){
 const a=train?0:target.angle
 return (x-target.x)*Math.sin(a)+(z-target.z)*Math.cos(a)<-1e-6
}
function attackStats(source,target=enemy){
 if(!hasTrait)return loadout
 if(hero==='kongo')return {...loadout,power:loadout.power+loadout.defense}
 if(heavyHero)return {...loadout,power:loadout.power*(2-hp/loadout.hp)}
 if(hero==='chidori'&&clock<traitUntil)return {...loadout,power:loadout.power*(1+traitBonus/100)}
 if(pirate&&source==='riposte')return {...loadout,crit:100}
 if(kasumi&&behindBoss(target))return {...loadout,crit:Math.min(100,loadout.crit+40)}
 return loadout
}
function displayTrait(){
 if(!hasTrait)return
 const badge=$('traitBuff')
 let label=''
 if(hero==='kongo')label='難攻不落　攻撃＋'+loadout.defense
 else if(higan&&clock<traitUntil)label='魂喰い　HP＋'+traitBonus
 else if(heavyHero&&hp<loadout.hp)label='攻撃＋'+Math.round(100*(1-hp/loadout.hp))+'%'
 else if(kasumi&&behindBoss()&&!enemy.hidden)label='会心確率＋40%'
 else if(pirate&&(riposte&&gold||waves.some(w=>w.riposte)))label='確定会心'
 else if(clock<traitUntil){
  label=(ranged?'速度＋'+traitBonus+'% ×'+traitBonus/5:'攻撃＋'+traitBonus+'%')+' '+Math.ceil(traitUntil-clock)+'秒'
 }
 if(badge.hidden!==!label)badge.hidden=!label
 if(label&&$('traitValue').textContent!==label)$('traitValue').textContent=label
}
// Intersect the player's linear step with the rotating finite ray. Split at
// closest approach and where player angular speed equals the sweep speed.
// On each resulting short interval the relative angle is monotone and
// changes by less than pi, so even two crossings in one step are detected.
function rayContact(from,to,a,b,endX,endZ,lo,hi,angle,w,radius){
 const vx=(endX-a)/(to-from),vz=(endZ-b)/(to-from)
 const speed2=vx*vx+vz*vz,cross=b*vx-a*vz
 const near=!speed2?lo:from-(a*vx+b*vz)/speed2
 const span=!speed2||!w?0:Math.sqrt(Math.max(0,(cross/w-cross*cross/speed2)/speed2))
 const side=t=>(a+vx*(t-from))*Math.cos(angle(t))-(b+vz*(t-from))*Math.sin(angle(t))
 const valid=t=>{
  const r=(a+vx*(t-from))*Math.sin(angle(t))+(b+vz*(t-from))*Math.cos(angle(t))
  return r>=-1e-9&&r<=radius+1e-9
 }
 let left=lo
 if(Math.abs(side(lo))<1e-9&&valid(lo))return lo
 for(const right of [near-span,near,near+span,hi]){
  if(right<=left||right>hi)continue
  const f=side(left),g=side(right)
  if(f*g<0){
   let l=left,h=right
   for(let i=0;i<32;i++){
    const mid=(l+h)/2
    if(f*side(mid)>0)l=mid
    else h=mid
   }
   if(valid(h))return h
  }
  if(Math.abs(g)<1e-9&&valid(right))return right
  left=right
 }
 return Infinity
}
// One judge per player. Capture the dodge origin before movement and consume it once.
class EnemyAttackJudge {
 constructor(){this.reset()}
 reset(){this.stepAt=Infinity;this.inputAt=-Infinity;this.cancel()}
 // Coordinates are simulation samples, never interpolated render transforms.
 track(at,u,v){this.stepAt=at;this.x0=u;this.z0=v}
 position(at=clock){
  if(!(this.stepAt<clock)||at>=clock)return [x,z]
  const t=clamp((at-this.stepAt)/(clock-this.stepAt),0,1)
  return [this.x0+(x-this.x0)*t,this.z0+(z-this.z0)*t]
 }
 // Clip the step to the disk first, then test both rotating sector edges.
 sector(from,to,cx,cz,yaw,turn,half,radius){
  if(to<from)return Infinity
  const [u,v]=this.position(from),[p,q]=this.position(to)
  const a=u-cx,b=v-cz,dx=p-u,dz=q-v,s=dx*dx+dz*dz
  let lo=from,hi=to
  if(s){
   const near=-(a*dx+b*dz)/s
   const delta=(radius*radius-(a*dz-b*dx)**2/s)/s
   if(delta<0)return Infinity
   lo=from+Math.max(0,near-Math.sqrt(delta))*(to-from)
   hi=from+Math.min(1,near+Math.sqrt(delta))*(to-from)
   if(lo>hi)return Infinity
  }else if(Math.hypot(a,b)>radius)return Infinity
  const w=turn/(to-from||1),angle=t=>yaw+w*(t-from)
  const [i,j]=this.position(lo),r=i-cx,h=j-cz
  if(r*Math.sin(angle(lo))+h*Math.cos(angle(lo))>=Math.hypot(r,h)*Math.cos(half)-1e-9)return lo
  if(hi<=lo)return Infinity
  const edge=d=>rayContact(from,to,a,b,p-cx,q-cz,lo,hi,t=>angle(t)+d,w,radius)
  return Math.min(edge(-half),edge(half))
 }
 // Intersect the relative segment with the longitudinal and lateral slabs.
 charge(e,from,to,prev,next,back,front,width){
  const local=(u,v,p)=>[(u-e.sx)*e.sn+(v-e.sz)*e.cs-p,(u-e.sx)*e.cs-(v-e.sz)*e.sn]
  const first=local(...this.position(from),prev),last=local(...this.position(to),next)
  let low=0,high=1
  function clipAxis(i,min,max){
   const d=last[i]-first[i]
   if(!d)return first[i]>=min&&first[i]<=max
   const a=(min-first[i])/d,b=(max-first[i])/d
   low=Math.max(low,Math.min(a,b));high=Math.min(high,Math.max(a,b))
   return low<=high
  }
  const hit=clipAxis(0,-back,front)&&clipAxis(1,-width,width)
  if(this.origin){
   const [f,l]=local(...this.origin,prev)
   if(f>=-back&&f<=next-prev+front&&Math.abs(l)<=width)
    return {hit,at:from+(to-from)*Math.max(0,f-front)/(next-prev||1)}
   // Keep the reserved dodge until the attack reaches the input position.
   if(f>next-prev+front&&this.inWindow(to-this.inputAt))return null
  }
  return hit?{hit,at:from+(to-from)*low}:null
 }
 cancel(){this.origin=null}
 inWindow(seconds){return seconds>=-1e-6&&seconds<=JUST+1e-6}
 begin(at,u,v,delay){
  this.inputAt=at
  this.origin=this.inWindow(delay)?[u,v]:null
 }
 input(){
  const warned=mirror||medusa||enemy.phase==='wind'||enemy.phase==='rush'&&!personal(enemy).resolved
  const direct=!pirate&&warned&&!(train&&enemy.kind==='doors')
  this.begin(clock,x,z,direct&&danger()?eta(x,z):Infinity)
 }
 invulnerable(at=clock){return at-this.inputAt<=(train?.37:.32)}
 // Closing doors test actual contact first, then require escape before reopening.
 doorContact(at=clock){if(pirate||!this.invulnerable(at))return false;this.origin=this.position(at);return true}
 // A different pulse crossing the player mid-dodge must not consume the
 // pending dodge. A miss at the current position can still be a JUST.
 resolve({at=clock,hit=danger(...this.position(at)),power=1,source=enemy,contains,started=-Infinity}={}){
  const elapsed=at-this.inputAt
  const candidate=this.origin&&this.inWindow(elapsed)
  if(candidate&&(started>this.inputAt||contains&&!contains(...this.origin)))return null
  if(!hit&&!candidate)return null
  this.cancel()
  if(kongo)return guardImpact(at,power,source)
  if(kasumi&&shadow.cross&&time<1.26)return 'immune'
  if(pirate){
   if(clip===1&&!riposte&&this.inWindow(elapsed)){
    parrySuccess(elapsed<=PERFECT+1e-6)
    return 'parry'
   }
  }else{
   if(candidate){
    dodgeSuccess(elapsed<=PERFECT+1e-6)
    return 'just'
   }
   if(this.invulnerable(at))return 'immune'
  }
  hurt(power,'被弾')
  return 'damage'
 }
}
const attacks=new EnemyAttackJudge()
// Target selection only steers the AI. Telegraph coordinates stay on the
// attack itself; every living player gets an independent collision check.
function bossTarget(rotate=false){
 const pool=activeTargets??targets
 const id=enemy.targetId??0
 for(let n=0;n<pool.length;n++){
  const i=(id+n+Number(rotate))%pool.length
  if(pool[i].hp>0){
   enemy.targetId=i
   return pool[i]
  }
 }
 return pool[id]??pool[0]
}
function forLiving(fn){
 for(const p of players)if(p.hp>0&&!result)fn(p)
}
function cancelDodges(){
 for(const p of players)p.incoming.cancel()
}
// The local player's existing fields also drive solo HUD and telegraphs.
// Extra participants keep their own flags for the lifetime of each event.
let contacts=new WeakMap()
function personal(event){
 if(local)return event
 let state=contacts.get(event)
 if(!state){state={};contacts.set(event,state)}
 return state
}
function resolveImpact(at){
 const outcome=attacks.resolve({at})
 if(enemy.kind==='fire')personal(enemy).resolved=['just','parry','damage'].includes(outcome)
}
function breathContact(dt){
 const e=enemy,state=personal(e)
 if(state.resolved)return
 const from=Math.max(clock-dt,pirate?-Infinity:attacks.inputAt+.32+1e-9)
 const at=attacks.sector(from,Math.min(clock,e.cut+BREATH),e.x,e.z,Math.atan2(e.sn,e.cs),0,cone('fire'),reach('fire'))
 if(at<Infinity){attacks.resolve({hit:true,at});state.resolved=true}
}
function rushContact(end,prev,next){
 const e=enemy,state=personal(e)
 if(state.resolved)return
 const contact=attacks.charge(e,end-(next-prev)/SPEED,end,prev,next,.15,1.31,WIDTH)
 if(contact&&attacks.resolve(contact))state.resolved=true
}
function settleLanding(){
 move(0,0)
 const e=enemy,gap=Math.hypot(x-e.x,z-e.z)
 if(!timeline&&gap<1.309){
  const r=Math.hypot(x,z)||1
  e.x=x-1.31*x/r;e.z=z-1.31*z/r
 }
}
// The host supplies the inputs to the shared boss AI on the ordered channel.
// Do not replay either player's controls, HP loss or dodge outcome.
const timeline=!!room&&bossId!=='oni'
let activeTargets=null,currentFrame,rollState,applyingGlass=false
const glassOps=[],paths=party?.map(()=>({}))
function bossRoll(){
 if(!timeline)return Math.random()
 rollState=(Math.imul(rollState,1664525)+1013904223)>>>0
 return rollState/4294967296
}
function glassEvent(op){
 if(seat){room.me.events.push(op);return}
 glassOps.push(op)
}
function applyGlassEvent(op){
 if(!mirror)return
 const g=mirrorState,[type,id,value,u,v,turn]=op
 applyingGlass=true
 try{
  if(type===0){
   const pane=g.targets.find(p=>p.wall===id)
   if(!pane||turn!==g.turn)return
   strikeMirror(pane,value,u,v)
  }else if(type===1){
   const copy=g.adds.find(p=>p.id===id)
   if(!copy)return
   copy.hp-=value;copy.flash=clock+.14
   if(copy.hp<=0)breakDouble(copy)
  }else{
   if(g.adds.some(p=>p.stolen)||g.flip>clock)return
   doubleAt({x:value,z:u},true)
   g.adds.at(-1).style=attackPattern(party[id])
  }
 }finally{applyingGlass=false}
}
function prepareBossStep(){
 if(!seat){
  const pose=p=>[Math.round(p.x*1000),Math.round(p.z*1000),Math.round((p.yaw??0)*1000),+!!p.hp]
  currentFrame=[enemy.hp,...targets.flatMap(pose),Math.floor(Math.random()*4294967296),glassOps.splice(0)]
  room.me.frames.push(currentFrame)
 }else{
  enemy.hp=currentFrame[0]
 }
 for(const op of currentFrame.at(-1))applyGlassEvent(op)
 rollState=currentFrame.at(-2)
 activeTargets=paths.map((state,i)=>{
  const j=1+4*i
  return {x:currentFrame[j]/1000,z:currentFrame[j+1]/1000,yaw:currentFrame[j+2]/1000,hp:currentFrame[j+3],incoming:{state:()=>state}}
 })
}
function finishBossStep(){
 activeTargets=null
}
// Floor hazards retry until contact. Eclipse pulses advance even in safety.
// A guardable effect may supply its direction via guardSource (x,z).
const periodicEffects={
 fire:{label:'残り火',floor:true,power:.25,interval:1,delay:1,
  immune:()=>slow>0||(!pirate&&attacks.invulnerable())},
 poison:{label:'毒',floor:true,power:.21,interval:.7,
  immune:()=>clock<personal(sn).safe||clock-attacks.inputAt<=.35||(kasumi&&shadow.cross)},
 moon:{label:'月蝕',power:.27,interval:.61,delay:1.5,pulse:true},
 sun:{label:'日蝕',power:.27,interval:.61,delay:1.5,pulse:true}
}
function periodicDamage(effect,next,exposed){
 if(clock<next||effect.floor&&higan)return next
 if(effect.immune?.()||!exposed())return effect.pulse?clock+effect.interval:next
 if(effect.guardSource&&kongo)guardImpact(clock,effect.power,effect.guardSource())
 else hurt(effect.power,effect.label)
 return clock+effect.interval
}
// Movement and teleportation share the stage projection. A rear position
// is valid only when the field admits the entire player centre.
function fieldPoint(u,v){
 if(mirror){
  const scale=Math.max(1,Math.abs(u)/9.65,Math.abs(v)/9.65,(Math.abs(u)+Math.abs(v))/(9.65*Math.SQRT2))
  return [u/scale,v/scale]
 }
 if(train)return [clamp(u,-3.94,3.94),clamp(v,.5,8)]
 const r=Math.hypot(u,v)
 return r>RADIUS?[u*RADIUS/r,v*RADIUS/r]:[u,v]
}
function warpPoint(e,behind){
 const a=behind?(train?0:e.angle)+pi:Math.atan2(x-e.x,z-e.z)
 const spot=d=>[e.x+1.5*Math.sin(d),e.z+1.5*Math.cos(d)]
 const desired=spot(a)
 function legal([u,v]){
  const [p,q]=fieldPoint(u,v)
  return (!medusa||sn.pillars.every(c=>Math.hypot(u-c.x,v-c.z)>1.15))&&Math.hypot(u-p,v-q)<1e-6&&(!wolf||!e.ice.some(w=>w.radius&&w.size>.01&&Math.hypot(u-w.x,v-w.z)<iceContactRadius(w)))
 }
 if(legal(desired))return desired
 const nearest=fieldPoint(e.x,e.z)
 if(legal(nearest)&&(train||Math.hypot(nearest[0]-e.x,nearest[1]-e.z)>=1.31))return nearest
 // Inside an arena the boss and solid pillars are also exclusion circles.
 // Minima are radial projections or intersections of two boundaries.
 const circles=[[e.x,e.z,1.31],[0,0,RADIUS]]
 if(wolf)for(const w of e.ice)if(w.radius&&w.size>.01)circles.push([w.x,w.z,iceContactRadius(w)+.0001])
 let best=null,distance=Infinity
 function consider(u,v){
  const d=Math.hypot(u-e.x,v-e.z)
  if(d>=1.31-1e-6&&d<distance&&legal([u,v])){best=[u,v];distance=d}
 }
 for(const [i,[cx,cz,r]] of circles.entries()){
  const dir=i?Math.atan2(e.x-cx,e.z-cz):Math.atan2(-e.x,-e.z)
  consider(cx+r*Math.sin(dir),cz+r*Math.cos(dir))
  for(const [bx,bz,s] of circles.slice(i+1)){
   const dx=bx-cx,dz=bz-cz,l=Math.hypot(dx,dz)
   if(!l||l>r+s||l<Math.abs(r-s))continue
   const t=(r*r-s*s+l*l)/(2*l),h=Math.sqrt(Math.max(0,r*r-t*t))
   for(const sign of [-1,1])consider(cx+(dx*t-sign*dz*h)/l,cz+(dz*t+sign*dx*h)/l)
  }
 }
 return best||[x,z]
}
const shadow={cross:false,back:false,landed:false,shot:null,destination:null,origin:null,impact:null}
function resetShadow(){Object.assign(shadow,{cross:false,back:false,landed:false,shot:null,destination:null,origin:null,impact:null})}
function beginCross(back){
 shadow.origin={x,z}
 shadow.impact=back?null:shadow.shot
 shadow.cross=true;shadow.back=back;shadow.shot=null;shadow.landed=false
 counter=buffered=nextHit=false;attacks.cancel();stop=0
 if(back)switchTo(8,false)
 // Previously the projectile and the cross each finished on a 30 Hz boundary.
 else releaseAt=legacyDuration(actionAge)+legacyDuration((.78-.68)/.4+(1.58-.78)/1.5)
 time=.68
 sound('warpOut',.86,1)
}
// The cross animation starts at .68. Hold the departure through .78,
 // accounting for the existing 5x JUST slowdown, then accelerate both hits.
function kasumiTime(t,dt){
 if(clip===9)return t+dt*1.2
 if(!shadow.cross)return t+dt
 const rate=shadow.back?1:.4
 const hold=Math.min(dt,Math.max(0,.78-t)/rate)
 return t+hold*rate+(dt-hold)*1.5
}
function updateKasumi(old,dt){
 const enemy=aimTarget()
 if(mirror&&(personal(mirrorState).bound??0)>clock&&shadow.cross&&!shadow.landed){shadow.landed=true;shadow.destination={x,z};shadow.ex=enemy.x;shadow.ez=enemy.z}
 if(clip===9){
  const gap=Math.hypot(enemy.x-x,enemy.z-z),end=cuts[stageNo-1]
  if(gap<=TARGET&&old<end){
   heading=Math.atan2(enemy.x-x,enemy.z-z)
   return Math.min(dt*14.4,Math.max(0,gap-1.52))
  }
 }
 if(clip!==8)return 0
 if(!shadow.cross&&old<.33&&time>=.33){
  shadow.shot={x,z,dx:Math.sin(heading),dz:Math.cos(heading),ex:enemy.x,ez:enemy.z}
  sound('swish',.8,1.48)
 }
 const k=shadow.shot
 if(k){
  const distance=44*(time-Math.max(.33,old))
  const u=k.x-k.ex,v=k.z-k.ez
  k.x+=distance*k.dx;k.z+=distance*k.dz
  const du=k.x-enemy.x-u,dv=k.z-enemy.z-v
  const f=clamp(-(u*du+v*dv)/(du*du+dv*dv||1),0,1)
  k.ex=enemy.x;k.ez=enemy.z
  const pane=mirror&&mirrorState.targets.length&&paneAt(k.x,k.z,1.12)
  if(pane){
   strikeMirror(pane,24*attackScale,k.x,k.z);beginCross(false)
  }else if(enemy.wall==null&&Math.hypot(u+du*f,v+dv*f)<1.12&&!enemy.hidden&&enemy.y<=1.15&&!(enemy.kind==='sky'&&enemy.phase==='wind')){
   k.x-=distance*k.dx*(1-f);k.z-=distance*k.dz*(1-f)
   impact(24,Infinity,true);beginCross(false)
  }else if(time>=.73)shadow.shot=null
 }
 if(shadow.cross){
  if(!shadow.landed&&time>=.78-1e-8){
   ;[x,z]=warpPoint(enemy,shadow.back)
   slipX=slipZ=0;shadow.landed=true;shadow.destination={x,z};shadow.ex=enemy.x;shadow.ez=enemy.z
   facing=heading=Math.atan2(enemy.x-x,enemy.z-z)
   sound('warpIn',.84,1)
  }
  // Keep pace with a charging boss through the second cut, then release.
  if(shadow.landed&&(!mirror||(personal(mirrorState).bound??0)<=clock)&&old<1.23&&(enemy.x!==shadow.ex||enemy.z!==shadow.ez)){
   if(shadow.back){[x,z]=warpPoint(enemy,true)}
   else{[x,z]=fieldPoint(x+enemy.x-shadow.ex,z+enemy.z-shadow.ez)}
   shadow.ex=enemy.x;shadow.ez=enemy.z
  }
  if(shadow.landed)heading=Math.atan2(enemy.x-x,enemy.z-z)
  for(const t of [1.12,1.23])if(old<t&&time>=t)impact(75,3.05,true)
 }
 return 0
}
let butterflyAt=-Infinity,higanLayers=0,higanCast=higan?higanTiming.skills[0]:null
function beginHiganSkill(){
 higanCast=higanTiming.skills[higanLayers]
 higanLayers=0
 skillHits[0]=higanCast.hit
}
function updateHigan(old){
 const enemy=aimTarget()
 if(clip===1){
  const distance=t=>2.65*(1-(1-Math.min(1,t/.39))**2)
  return distance(time)-distance(old)
 }
 const dx=enemy.x-x,dz=enemy.z-z,gap=Math.hypot(dx,dz)
 if(clip===8){
  for(const [i,[at]] of higanCast.growth.entries()){
   if(old<at&&time>=at)sound('bloom',.86+.06*i,.82+.105*i)
  }
  if(old<higanCast.release&&lock&&gap>.01)heading=Math.atan2(dx,dz)
  return 0
 }
 const end=cuts[stageNo-1]
 if(old>=end||!lock||gap>TARGET+.5||gap<.01)return 0
 heading=Math.atan2(dx,dz)
 // The third sweep pivots on the planted right foot.
 if(stageNo===3)return 0
 const step=Math.min(time,end)-old
 return Math.min(step*8,Math.max(0,gap-1.84)*step/(end-old))
}
// Guard timing is measured at actual contact; never grant dodge i-frames.
const guardState={held:false,start:-Infinity,contact:-Infinity,kind:'guard',spent:false,moving:false}
const lanceRelease=kongo?kongoTempo.release:0
let lancePoint=null,shockRadius=0,shockAt=-Infinity,guardFlashAt=-Infinity
function releaseGuard(){
 guardState.held=false
 if(request==='evade')request=''
}
function guardButton(on){
 if(!on){releaseGuard();return}
 if(guardState.held||result||!admitted||mirror&&mirrorState.flip>clock||
    wolf&&clock<thaw||medusa&&(clock<personal(sn).stone||sn.transition))return
 Object.assign(guardState,{held:true,start:clock,spent:false,moving:false,kind:'guard',contact:-Infinity})
 request='evade'
}
function guardImpact(at,power,source){
 const [u,v]=attacks.position(at)
 const forward=(source.x-u)*Math.sin(facing)+(source.z-v)*Math.cos(facing)>=-1e-6
 const age=at-guardState.start
 if(!guardState.held||age< -1e-6||!forward){
  hurt(power*(forward&&clip===9?.8:1),'被弾')
  return 'damage'
 }
 const just=!guardState.spent&&attacks.inWindow(age)
 const perfect=just&&age<=PERFECT+1e-6
 guardState.spent=true
 guardState.contact=clock;guardState.kind=perfect?'perfect':just?'just':'guard'
 if(!just){
  hurt(power*.1,'防御')
  sound('slam',.44,1.24)
  return 'damage'
 }
 guardFlashAt=clock
 fight.just++
 glint=0;gold=perfect;startSlow(perfect?.32:.18)
 sound('just',1,perfect?1.22:1)
 notice(perfect?'極・ジャストガード':'ジャストガード')
 sound('slam',perfect?.85:.65,perfect?.8:1)
 shockAt=clock
 shockRadius=kongoCounter.radius*(perfect?kongoCounter.perfectScale:1)
 impact(kongoCounter.power*(perfect?2:1),shockRadius,true,.055,'shock')
 return 'just'
}
function kongoTravel(old){
 const p=aimTarget(),a=p.x-x,b=p.z-z,d=Math.hypot(a,b)
 if(clip===8){
  if(old<lanceRelease&&d>.01&&d<=12)heading=Math.atan2(a,b)
  if(old<lanceRelease&&time>=lanceRelease){
   const range=clamp(d,1.35,10)
   lancePoint={start:clock-(time-lanceRelease),ox:x,oz:z,heading,range,hit:false,
    x:x+range*Math.sin(heading),z:z+range*Math.cos(heading)}
   sound('swish',.95,.62)
  }
  if(old<.36&&time>=.36)sound('slam',.74,.68)
  if(old<.92&&time>=.92)sound('bloom',.72,.9)
  return 0
 }
 const end=cuts[stageNo-1]
 if(old>=end||!lock||d>TARGET+.55)return 0
 heading=Math.atan2(a,b)
 const step=Math.min(time,end)-old
 return Math.min(step*(stageNo===5?10:7),Math.max(0,d-(stageNo===3?1.48:1.9))*step/(end-old))
}
// The fired lance owns its target and timeline, even during a guard or counter.
function updateLance(){
 const p=lancePoint
 if(!p)return
 const age=clock-p.start
 if(!p.hit&&age>=skillHits[0]-lanceRelease-1e-8){
  p.hit=true
  sound('slam',.95,.74)
  impact(215,3.22,true,.14,'lance',p)
 }
 if(age>=skillHits[0]-lanceRelease+1)lancePoint=null
}
function drawKongoState(state=akaActor){
 const g=guardState,since=clock-g.contact
 state.guardFlashAge=clock-guardFlashAt
 state.guardAge=clock-g.start
 state.counterAge=clock-shockAt
 state.counterRadius=shockRadius
 state.guard=null
 if(g.held){
  const age=Math.max(0,clock-g.start)
  state.guard=since<.41?{id:g.kind,t:.84+since}:g.moving&&age>kongoTempo.plant?
    {id:'braceWalk',t:(age-kongoTempo.plant)*kongoTempo.walk}:{id:'guard',t:Math.min(age,.65)}
 }
 const p=lancePoint
 state.lance=p?{t:lanceRelease+clock-p.start,dx:p.ox-x,dz:p.oz-z,yaw:p.heading,range:p.range}:null
}
// Hall coordinates are relative to its centre. Walls face outward at multiples of 45 degrees.
const walls=Array.from({length:8},(_,wall)=>{
 const a=wall*pi/4,n=Math.sin(a),m=Math.cos(a)
 return {wall,n,m,x:9.45*n,z:9.45*m,angle:a+pi,y:0}
})
function newGlass(){
 return {broken:new Set(),repair:null,restoredAt:-Infinity,targets:[],adds:[],events:[],flashes:[],history:[],bound:0,next:0,
  label:'',until:0,turn:0,inverted:false,flip:0,downStart:-Infinity,down:0,cast:-5,spell:'',release:-5,chain:0,serial:0,shards:[],solar:null,eclipse:0}
}
if(local)mirrorState=newGlass()
// The normal points outward. Clamp the tangential coordinate to the pane,
// keeping the gold pillars out of reach even at the corners.
function paneSide(p,u=x,v=z){return clamp(u*p.m-v*p.n,-4,4)}
function panePoint(p,u,v){
 const side=paneSide(p,u,v)
 return {x:10*p.n+side*p.m,z:10*p.m-side*p.n}
}
function paneAt(u,v,r){
 let best=null,d=r
 for(const p of mirrorState.targets){
  const a=panePoint(p,u,v),gap=Math.hypot(a.x-u,a.z-v)
  if(gap<=d){best=p;d=gap}
 }
 return best
}
function aimTarget(){
 if(!mirror)return enemy
 const pool=mirrorState.targets.length?mirrorState.targets:mirrorState.adds
 let best=enemy,d=mirrorState.targets.length||enemy.hidden?Infinity:Math.hypot(enemy.x-x,enemy.z-z)
 for(const p of pool){
  const gap=Math.hypot(p.x-x,p.z-z)
  if(gap<d){d=gap;best=p}
 }
 return best
}
function glassHint(){
 const g=mirrorState
 if(g.flip>clock)return '鏡界反転'
 if(g.targets.length)return '八鏡分身　残り'+g.targets.length+'枚'
 if(g.bound>clock)return '影縫い　移動不能'
 if(g.eclipse>clock)return g.solar?'日蝕　光から逃げろ':'月蝕　月光の中へ'
 if(g.down>clock)return '影朧ダウン'
 return g.label||(g.adds.some(p=>p.stolen)?'影を倒して取り戻せ':'')
}
function shatter(p){
 mirrorState.shards.push({...p,start:clock})
 sound('fracture',.93,1)
}
function strikeMirror(p,value,u=x,v=z,pause=.04){
 if(timeline&&!applyingGlass){
  stop=legacyDuration(pause)
  glassEvent([0,p.wall,value,u,v,mirrorState.turn])
  return
 }
 p.hitSide=paneSide(p,u,v)
 p.hp-=value;p.flash=clock+.12;if(!applyingGlass)stop=legacyDuration(pause)
 if(p.hp>0){sound('glass',.7,1.4);return}
 mirrorState.shards.push({...p,start:clock})
 sound('paneBreak',.88,1)
 mirrorState.broken.add(p.wall)
 mirrorState.targets=mirrorState.targets.filter(q=>q!==p)
 if(!mirrorState.targets.length){
  for(const copy of [...mirrorState.adds])breakDouble(copy)
  enemy.y=0;mirrorState.downStart=clock;mirrorState.down=mirrorState.next=clock+5;mirrorState.label=''
  notice('全鏡破壊！',1.6)
 }
}
function breakDouble(p){
 mirrorState.adds=mirrorState.adds.filter(q=>q!==p)
 mirrorState.events=mirrorState.events.filter(q=>q.owner!==p)
 shatter(p)
 if(p.stolen)notice('影を取り戻した')
}
function doubleAt(p,stolen=false){
 const hp=Math.ceil(maxHP*(stolen?.065:.1))
 mirrorState.adds.push({x:p.x,z:p.z,hp,max:hp,angle:0,y:0,stolen,next:clock+1+mirrorState.adds.length*.32,id:++mirrorState.serial})
}
function ritualCapacity(){
 const g=mirrorState
 return Math.min(2+mode,walls.length-g.broken.size,4-g.adds.filter(p=>!p.stolen).length)
}
function ritual(){
 const g=mirrorState,n=ritualCapacity()
 if(!n)return
 g.events=[];cancelDodges()
 g.label='八鏡分身';g.ritualDuration=12;g.until=g.next=clock+g.ritualDuration
 enemy.x=enemy.z=0;enemy.y=2.4
 const pool=walls.filter(w=>!g.broken.has(w.wall))
 while(g.targets.length<n){
  const [w]=pool.splice(Math.floor(bossRoll()*pool.length),1)
  g.targets.push({...w,hp:118,max:118,
   get x(){return 10*w.n+paneSide(w)*w.m},
   get z(){return 10*w.m-paneSide(w)*w.n}
  })
 }
 notice('金枠の壁鏡を破壊せよ！',2)
}
function inGlass(q,u,v){
 const a=u-q.x,b=v-q.z
 if(q.half)return a*Math.sin(q.angle)+b*Math.cos(q.angle)>=0
 // Shadow strikes use the same flat ends as the telegraph, including ranged shots.
 if(q.kind==='影撃'){
  const [x0,z0,x1,z1]=q.lines[0],dx=x1-x0,dz=z1-z0
  const along=a*dx+b*dz
  return along>=0&&along<=dx*dx+dz*dz&&Math.abs(a*dz-b*dx)<=q.r*Math.hypot(dx,dz)
 }
 if(!q.lines)return Math.hypot(a,b)<=q.r
 return q.lines.some(([x0,z0,x1,z1])=>{
  const dx=x1-x0,dz=z1-z0,t=clamp(((u-x0)*dx+(v-z0)*dz)/(dx*dx+dz*dz||1),0,1)
  return Math.hypot(u-x0-t*dx,v-z0-t*dz)<=q.r
 })
}
function glassETA(u,v){
 let t=Infinity
 for(const q of mirrorState.events){
  if(q.legs){
   if(!personal(q).struck)t=Math.min(t,diskContact(q,clock,q.endAt,u,v,u,v)-clock)
  }else if(inGlass(q,u,v))t=Math.min(t,q.at-clock)
 }
 return t
}
function beamPath(a,b,angle){
 const lines=[]
 let u=Math.sin(angle),v=Math.cos(angle)
 for(let j=0;j<4+mode;j++){
  let wall,len=Infinity
  for(const w of walls){
   const d=u*w.n+v*w.m
   if(d<1e-6)continue
   const k=(10-w.n*a-w.m*b)/d
   if(k>1e-5&&k<len){len=k;wall=w}
  }
  if(!wall)break
  lines.push([a,b,a+=len*u,b+=len*v])
  if(mirrorState.broken.has(wall.wall))break
  const dot=u*wall.n+v*wall.m
  u-=2*dot*wall.n;v-=2*dot*wall.m
 }
 return lines
}
// One flight clock for the warning, moving hit disk and reflected light.
function launchPath(q){
 q.radius=q.r
 q.keys=[{at:0,x:q.lines[0][0],z:q.lines[0][1]}]
 q.legs=[]
 let age=0
 for(const [a,b,c,d] of q.lines){
  const start=age
  age+=Math.hypot(c-a,d-b)/27
  q.legs.push({start,end:age})
  q.keys.push({at:age,x:c,z:d})
 }
 q.endAt=q.at+age
 mirrorState.next=q.endAt+.78
}
function beamStep(q,dt){
 const from=clock-dt
 if(!q.fired){q.fired=true;sound('glass',.87,1.68)}
 for(const [i,leg] of q.legs.entries())if(!leg.rang&&clock>=q.at+leg.end){
  leg.rang=true;sound('glass',.46,1.03+i*.105)
 }
 forLiving(p=>p.incoming.beamContact(q,from))
}
function beamContact(q,from){
 if(personal(q).struck)return
 const [u,v]=attacks.position(from)
 const hit=diskContact(q,from,clock,u,v,x,z)
 const predicted=attacks.origin?diskContact(q,Math.max(from,attacks.inputAt),clock,...attacks.origin):Infinity
 const at=predicted<Infinity?predicted:hit
 if(at===Infinity)return
 const leg=q.legs.findIndex(l=>at<=q.at+l.end+1e-6)
 const [sx,sz]=q.lines[leg<0?q.lines.length-1:leg]
 if(attacks.resolve({at,source:{x:sx,z:sz},started:q.start,hit:hit<Infinity,power:q.power,contains:()=>predicted<Infinity}))personal(q).struck=true
}
function glassWarn(kind,delay,power,shape){
 const q={kind,start:clock,at:clock+delay,power,...shape}
 mirrorState.events.push(q)
 return q
}
function shadowSpot(u=x,v=z){
 const a=clock*.94
 return {x:u+.92*Math.sin(a),z:v+.92*Math.cos(a)}
}
function crossing(previous){
 const {x,z}=bossTarget()
 const intact=walls.filter(w=>!mirrorState.broken.has(w.wall))
 const choices=intact.filter(w=>w.wall!==previous)
 if(!intact.length)return
 const w=choices[Math.floor(bossRoll()*choices.length)]||intact[0]
 const a=Math.atan2(x-w.x,z-w.z),[u,v]=fieldPoint(x+2.5*Math.sin(a),z+2.5*Math.cos(a))
 enemy.hidden=true
 glassWarn('渡',.91-mode*.075,.93,{...w,from:[enemy.x,enemy.z],enter:previous==null?.29:.34,r:1.27,lines:[[w.x,w.z,u,v]],end:[u,v]})
}
function unavailableGlassCast(name){
 return (name==='八鏡分身'&&!ritualCapacity())||
  (name==='鏡渡り'&&mirrorState.broken.size===walls.length)
}
function glassCast(name){
 const {x,z}=bossTarget()
 const g=mirrorState,e=enemy,delay=1.14-mode*.105
 if(unavailableGlassCast(name))name='反射光線'
 g.label=g.spell=name;g.cast=clock;g.release=clock+delay;g.next=clock+delay+1.22-mode*.1
 e.angle=Math.atan2(x-e.x,z-e.z)
 sound('glass',.83,g.inverted?.83:1)
 switch(name){
 case '八鏡分身':ritual();break
 case '影縫い':glassWarn('針',delay,.57,{...shadowSpot(x,z),r:1.64});break
 case '影喰らい':glassWarn('奪',delay,.46,{x,z,r:2.45});break
 case '反射光線':{
  const lines=beamPath(e.x,e.z,e.angle)
  if(lines.length)launchPath(glassWarn('光',delay+.32,1.12,{r:.68,lines}))
  break
 }
 case '陰陽転換':{
  const light=g.inverted // Colour of the damaging half
  const angle=Math.atan2(x,z)+(mode?1.05:0)
  glassWarn('陰陽',1.83,1.13,{half:true,x:0,z:0,angle,light})
  g.label+=light?'　黒い側へ':'　白い側へ'
  break
 }
 case '鏡渡り':g.chain=mode;crossing();g.next=clock+2+mode*.98;break
 case '残影':{
  const points=(bossTarget().incoming.state(g).history??[]).filter((p,i)=>i%2===0)
  points.forEach((p,i)=>glassWarn('刃',.65+i*.14,.48,{x:p.x,z:p.z,r:1.19}))
  g.next=clock+3.35;break
 }
 case '影の逆襲':
  glassWarn('掌',delay+.2,1.2,{x,z,r:3.65})
  for(const s of [-1,1])glassWarn('掌',delay+1.1,.82,{x:x+3.4*s,z,r:2.85})
  g.next+=1.32;break
 case '日蝕':
 case '月蝕':
  g.solar=name==='日蝕'?{x,z,r:3.3,moveAt:clock+1.5}:null
  g.eclipse=clock+7;g.dot=clock+(g.solar?periodicEffects.sun:periodicEffects.moon).delay;g.moonAngle=Math.atan2(x,z)
  forLiving(p=>{p.incoming.state(g).dot=g.dot})
  g.next=clock+1.6;break
 }
 g.release=g.events.find(q=>!q.owner&&q.start===clock)?.at??g.release
}
function moonSpot(){
 if(mirrorState.solar)return mirrorState.solar
 const a=mirrorState.moonAngle+(clock-mirrorState.eclipse+7)*.43
 return {x:4.3*Math.sin(a),z:4.3*Math.cos(a),r:3.3}
}
function glassContact(q){
 const g=mirrorState
 if(q.kind==='渡'){
  ;[enemy.x,enemy.z]=q.end
  enemy.hidden=false
  if(g.chain-->0)crossing(q.wall)
 }
 forLiving(p=>p.incoming.glassImpact(q))
 g.flashes.push(q)
 const tone={針:1.75,刃:1.42,渡:1.16,掌:.61,奪:.78,陰陽:.87}[q.kind]||1
 sound(['針','刃','渡','写'].includes(q.kind)?'glass':'umbra',q.kind==='刃'?.3:.65,tone)
 if(q.kind==='掌'||q.kind==='陰陽')sound('fracture',.4,.68)
}
function glassImpact(q){
 const g=mirrorState
 const outcome=attacks.resolve({at:q.at,source:q.owner??(q.kind==='渡'?q:enemy),started:q.start,power:q.power,hit:inGlass(q,...attacks.position(q.at)),contains:(u,v)=>inGlass(q,u,v)})
 if(outcome==='damage'){
  if(q.kind==='針')personal(g).bound=clock+1.5
  if(q.kind==='奪'&&!g.adds.some(p=>p.stolen)){
   const spot=shadowSpot()
   if(timeline)glassEvent([2,seat,spot.x,spot.z])
   else doubleAt(spot,true)
  }
 }
 if(solo&&(outcome==='just'||outcome==='parry'))g.next=Math.max(g.next,clock+1.2)
}
function glassReset(){
 waves.length=storms.length=0;attacks.reset();clear();personal(mirrorState).bound=0
}
function glassPulse(){
 const g=mirrorState
  personal(g).dot=periodicDamage(g.solar?periodicEffects.sun:periodicEffects.moon,personal(g).dot,()=>{
   const p=moonSpot()
   const inside=Math.hypot(p.x-x,p.z-z)<=p.r
   return g.solar?inside:!inside
  })
}
function glassAI(dt){
 const {x,z}=bossTarget()
 const e=enemy,g=mirrorState
 if(e.phase==='wait'||result)return
 // 残影 follows one player's path even across target changes.
 ;(activeTargets??players).filter(p=>p.hp>0).forEach(p=>{
  const history=p.incoming.state(g).history??=[]
  if(!history.length||clock-history.at(-1).t>=.12)history.push({t:clock,x:p.x,z:p.z})
  while(history.length&&clock-history[0].t>3)history.shift()
 })
 g.flashes=g.flashes.filter(q=>clock-(q.endAt??q.at)<.48)
 g.shards=g.shards.filter(p=>clock-p.start<(p.wall==null?.74:1.45))
 if(!g.inverted&&e.hp<=maxHP/2&&!g.targets.length){
  forLiving(p=>p.incoming.glassReset());g.flashes=[];g.label=g.spell=''
  g.eclipse=0;g.solar=null;g.repair=null;g.inverted=true;g.flip=g.next=clock+2.15;g.events=[];g.turn=0;g.bound=0
  // Do not spend the stagger reward during the invulnerable transition.
  if(g.down>clock){g.down+=2.15;g.next=g.down}
  e.hidden=false;e.phase='wind';cancelDodges();sound('fracture',1,.72);notice('鏡界反転',2)
 }
 if(g.flip>clock)return
 if(g.targets.length&&clock>=g.until){
  for(const p of g.targets){
   doubleAt({x:10*p.n,z:10*p.m})
   Object.assign(g.adds.at(-1),{emerged:clock,entry:p.wall,originPane:p})
  }
  g.targets=[];e.y=0;g.label='';g.next=clock+1.2;sound('umbra',1,.68)
 }
 if(g.solar&&g.eclipse>clock&&clock>g.solar.moveAt){
  const p=g.solar,dx=x-p.x,dz=z-p.z
  const step=Math.min(1,2.6*Math.min(dt,clock-p.moveAt)/(Math.hypot(dx,dz)||1))
  p.x+=dx*step;p.z+=dz*step
 }
 if(g.eclipse>clock){
  forLiving(p=>p.incoming.glassPulse())
 }
 if(result)return
 for(const p of g.adds){
  if(p.entry!=null&&clock-p.emerged<.28){
   const w=walls[p.entry],depth=10-1.18*Math.sin((clock-p.emerged)*pi/.56)
   p.x=w.n*depth;p.z=w.m*depth;p.angle=w.angle
   continue
  }
  const a=x-p.x,b=z-p.z,d=Math.hypot(a,b)||1
  const attacking=p.stolen&&clock-p.attack<p.duration
  if(!attacking)p.angle=Math.atan2(a,b)
  if(d>1.7&&!attacking){p.x+=a/d*dt*boss.speed*.75;p.z+=b/d*dt*boss.speed*.75}
  if(clock>=p.next&&g.down<=clock&&!g.targets.length){
   p.next=clock+3.3;p.attack=clock
   if(p.stolen){
    const {cuts:pattern,kongo:shield,ranged:wind,pirate:gun}=p.style??{cuts,kongo,ranged,pirate}
    const rate=shield?kongoTempo.combo:1
    p.wind=.45;p.duration=pattern.at(-1)/rate+.84;p.next=clock+p.duration+1
    for(let i=0;i<pattern.length;i++){
     // Every hero defaults to a forward strike. Only projectile reach differs.
     const shot=wind||gun&&i>1,reach=shot?12:2.42
     const endX=p.x+Math.sin(p.angle)*reach,endZ=p.z+Math.cos(p.angle)*reach
     glassWarn('影撃',p.wind+pattern[i]/rate,.32,{owner:p,x:p.x,z:p.z,r:shot?.66:1.22,lines:[[p.x,p.z,endX,endZ]]})
    }
   }else glassWarn('写',1.23,.4,{owner:p,r:.71,lines:[[p.x,p.z,x,z]]})
  }
 }
 for(const q of g.events.filter(q=>q.at<=clock).sort((a,b)=>a.at-b.at)){
  if(q.legs){
   beamStep(q,dt)
   if(clock<q.endAt)continue
   g.events.splice(g.events.indexOf(q),1);g.flashes.push(q)
  }else{g.events.splice(g.events.indexOf(q),1);glassContact(q)}
  if(result)return
 }
 if(g.targets.length||g.down>clock)return
 if(g.broken.size===walls.length){
  if(!g.repair){
   cancelDodges()
   g.label=g.spell='返照・八鏡再生'
   g.cast=clock;g.release=clock+3.2
   g.repair={start:clock,end:g.release,walls,ring:false}
   g.next=g.release+1
   e.phase='wind';e.kind='mirror'
   notice(g.label,1.5);sound('umbra',.7,.82)
  }
  e.timer=g.release-clock
  if(e.timer>0){
   if(e.timer<1.2&&!g.repair.ring){g.repair.ring=true;sound('glass',.6,1.25)}
   return
  }
  g.broken.clear();g.repair=null;g.restoredAt=clock;g.next=clock+1;g.label=''
  e.phase='recover';e.timer=1
  sound('glass',.95,1.68);notice('八面の鏡が復活！',1.2)
  return
 }
 if(clock<g.restoredAt+1){e.timer=g.next-clock;return}
 if(clock>=g.next){
  const list=g.inverted?['影の逆襲','日蝕','反射光線','残影','八鏡分身','鏡渡り','陰陽転換','影喰らい','影縫い']:['影縫い','月蝕','反射光線','影喰らい','八鏡分身','鏡渡り','陰陽転換','残影']
  let name
  do{name=list[g.turn++%list.length]}
  while(unavailableGlassCast(name))
  if(g.adds.some(p=>p.stolen)&&['影縫い','影喰らい'].includes(name))name='反射光線'
  if(g.turn>1)bossTarget(true)
  glassCast(name)
 }else if(!g.events.length&&!e.hidden&&g.next!==Infinity){
  g.label=''
  const d=Math.hypot(x-e.x,z-e.z)
  e.angle=Math.atan2(x-e.x,z-e.z)
  if(d>2.3){e.x+=dt*boss.speed*Math.sin(e.angle);e.z+=dt*boss.speed*Math.cos(e.angle)}
 }
 e.phase=g.events.length?'wind':'recover'
 e.kind='mirror';e.timer=g.next-clock
}
function mirrorFX(){
 const g=mirrorState
 const circle=(a,b,r)=>Array.from({length:48},(_,i)=>projectFloor(a+r*Math.sin(pi*i/24),b+r*Math.cos(pi*i/24)))
 ctx.save()
 if(g.flip>clock){
  ctx.fillStyle='rgba(250,226,252,'+(.76*Math.sin((g.flip-clock)*pi/2.15))+')'
  ctx.fillRect(0,0,W,H)
 }
 if(g.eclipse>clock){
  const p=moonSpot()
  ctx.fillStyle='#03021aad';ctx.fillRect(0,0,W,H)
  paint([circle(p.x,p.z,p.r)],'#fff4b960','#fff2b5',3)
  if(g.solar)paint([circle(p.x,p.z,p.r)],'rgba(241,43,57,.27)','#ff664d',3)
  const [u,v,k,d]=screen(p.x,p.z)
  if(d>1){
   const light=ctx.createLinearGradient(0,0,0,v)
   light.addColorStop(0,'#fff7da08');light.addColorStop(1,'#ffffce40')
   path(ctx,[[u-k*2,0],[u+k*2,0],[u+k*p.r,v],[u-k*p.r,v]],light)
  }
 }
 if(!g.adds.some(p=>p.stolen)){
  const p=shadowSpot()
  const dx=p.x-x,dz=p.z-z
  // Cast a changing humanoid silhouette from the player's feet toward the pin.
  const points=[[0,0],[-.19,.08],[-.13,.72],[-.2,1.23],[-.36,.97],[-.4,1.08],[-.21,1.51],[-.1,1.55],[-.16,1.8],[0,2],[.16,1.8],[.1,1.55],[.21,1.51],[.41,1.06],[.36,.97],[.2,1.23],[.13,.72],[.19,.08]]
   .map(([a,b])=>projectFloor(x+b*dx-a*dz,z+b*dz+a*dx))
  paint([points],'#080318c7')
  if(g.bound>clock)paint([circle(x,z,.59)],'#be79ff44','#f3d3ff',3)
 }
 for(const q of [...g.events,...g.flashes]){
  if(clock>(q.endAt??q.at)+.24)continue
  if(q.legs){
   for(const [i,[a,b,c,d]] of q.lines.entries()){
    const leg=q.legs[i],f=clamp((clock-q.at-leg.start)/(leg.end-leg.start),0,1)
    const u=a+(c-a)*f,v=b+(d-b)*f
    if(f<1&&!personal(q).struck){
     const scale=q.r/(Math.hypot(c-a,d-b)||1),dx=(b-d)*scale,dz=(c-a)*scale
     paint([[[u+dx,v+dz],[c+dx,d+dz],[c-dx,d-dz],[u-dx,v-dz]].map(([x,z])=>projectFloor(x,z))],'#e332424b','#ff7660')
    }
    if(clock>=q.at+leg.start&&clock<q.at+leg.end){
     paint([circle(u,v,q.r)],'#b3efff80','#fffbea',3)
     const [sx,sy,k,depth]=screen(u,v,1.34)
     if(depth>.6)oval(ctx,sx,sy,k*.18,k*.18,'#ffffef')
    }
   }
   continue
  }
  const hit=clock>=q.at,progress=clamp((clock-q.start)/(q.at-q.start),0,1)
  const color=hit?'#fff3db':q.owner?'#ff93df':'#ff664d'
  const fill=hit?'#ffdb9d99':'rgba(241,43,57,'+(.14+.27*progress)+')'
  if(q.lines){
   for(const [a,b,c,d] of q.lines){
    const f=q.r/(Math.hypot(c-a,d-b)||1),u=(b-d)*f,v=(c-a)*f
    const strip=s=>[[a+u*s,b+v*s],[c+u*s,d+v*s],[c-u*s,d-v*s],[a-u*s,b-v*s]].map(([x,z])=>projectFloor(x,z))
    paint([strip(1)],fill,color)
    // The bright fill touches both edges exactly on contact.
    if(!hit&&(q.kind==='渡'||q.kind==='影撃')){
     paint([strip(progress)],'rgba(255,159,65,.42)',q.at-clock<=JUST?'#fffad1':'#ffc574',2)
    }
    paint([strip(hit?.83:.035)],hit?'#fffadc':'#ffcedd')
    if(hit){
     const start=screen(a,b,1),end=screen(c,d,1)
     if(start[3]>0&&end[3]>0)path(ctx,[start,end],'#fff8c5',Math.min(28,.18*start[2]))
    }
   }
  }else if(q.half){
   const nx=Math.sin(q.angle),nz=Math.cos(q.angle)
   for(const s of [-1,1]){
    const points=[[0,-16],[16*s,-16],[16*s,16],[0,16]].map(([a,b])=>projectFloor(a*nx+b*nz,a*nz-b*nx))
    paint([points],(s===1)===q.light?'#fff6bc73':'#170332a3',s===1?color:'#9cfcd3',3)
    if(s===1)paint([points],fill,'#ff784b')
   }
  }else{
   paint([circle(q.x,q.z,q.r)],fill,color)
   if(!hit)paint([circle(q.x,q.z,q.r*progress)],'#ff9c6228','#ffcd98')
   if(!stageView?.spells&&(q.kind==='針'||q.kind==='刃')){
    const [a,b,k,d]=screen(q.x,q.z)
    if(d>.6){
     const y=b-(q.kind==='針'?1-progress:0)*k*2
     path(ctx,[[a,y],[a-k*.14,y-k],[a,y-2*k],[a+k*.14,y-k]],'#231434')
     path(ctx,[[a,y],[a+k*.14,y-k],[a,y-2*k]],'#c9a4ee')
    }
   }
   if(!stageView?.spells&&q.kind==='掌'){
    const [a,b,k,d]=screen(q.x,q.z,hit?0:(1-progress)*3+.4)
    if(d>.5){
     oval(ctx,a,b,k*.92,k*.56,'#180927df')
     for(let i=-2;i<=2;i++)path(ctx,[[a+i*.33*k,b],[a+i*.54*k,b-(1.85-.19*i*i)*k]],'#211039',k*.28)
    }
   }
  }
 }
 for(const p of [...g.adds,...g.targets]){
  const [u,v,k,d]=screen(p.x,p.z,p.wall==null?2.6:3.65)
  if(d<.3)continue
  const width=clamp(k*1.55,42,96)
  ctx.fillStyle='#1a1129';ctx.fillRect(u-width/2-2,v-2,width+4,9)
  ctx.fillStyle=p.wall!=null?'#ffcf71':'#efa4ff';ctx.fillRect(u-width/2,v,width*p.hp/p.max,5)
 }
 // One arena-centred scale for the octagon and every marker.
 {
  const size=Math.min(W,H)*.09,cx=W*.13,cy=H*.36
  const sn=Math.sin(camYaw),cs=Math.cos(camYaw),scale=size/11.6
  const point=(a,b)=>[cx+(a*cs-b*sn)*scale,cy+(a*sn+b*cs)*scale]
  const corners=walls.map(w=>point(10*w.n-4.142*w.m,10*w.m+4.142*w.n))
  path(ctx,corners,'#0e0929b8')
  for(const w of walls){
   const marked=g.targets.some(p=>p.wall===w.wall)
   const gate=g.events.some(p=>p.wall===w.wall)
   path(ctx,[corners[w.wall],corners[(w.wall+1)%8]],
    marked||g.repair?'#ffcd63':gate?'#ff7857':g.broken.has(w.wall)?'#625970':'#c6d7ff',marked||gate||g.repair?3:1.5)
  }
  const dot=(p,c,w)=>oval(ctx,...point(p.wall==null?p.x:10*p.n,p.wall==null?p.z:10*p.m),w,w,c)
  for(const p of g.targets)dot(p,'#ffcd63',5)
  for(const p of g.adds)dot(p,'#f096fc',4)
  if(g.eclipse>clock)dot(moonSpot(),'#fff288',6)
  if(!enemy.hidden)dot(enemy,'#ff5e55',4)
  dot({x,z},'#fff',3)
 }
 ctx.restore()
}
// World-space events. The same footprints feed telegraphs, dodges and damage.
// Attack timelines use authored seconds. Recovery and dodge windows use game seconds.
const queenTempo={rate:1.25,recovery:.70,enragedRecovery:.38}
function snakeReset(){
 sn=enemy.serpent={active:0,next:15,lanes:[-1,0,1],turn:0,events:[],pools:[],pillars:[],stone:0,flash:-1,angry:false}
 enemy.kind='snake';enemy.hidden=false
}
if(local&&medusa)snakeReset()
function pushStone(){
 if(kasumi&&shadow.cross&&!shadow.landed)return
 for(const c of sn.pillars){
  const d=Math.hypot(x-c.x,z-c.z)
  if(d<1.14){
   const a=Math.atan2(x-c.x,z-c.z)
   ;[x,z]=fieldPoint(c.x+1.14*Math.sin(a),c.z+1.14*Math.cos(a))
  }
 }
}
function breakColumns(){
 if(!sn.queen||!sn.pillars.length)return
 const e=enemy
 sn.pillars=sn.pillars.filter(c=>{
  const dx=c.x-e.x,dz=c.z-e.z
  if(c.breakAt>clock&&Math.hypot(dx,dz)>stoneRadius+1.4){
   // Pose samples are in the local frame of the queen.
   const u=dx*Math.cos(e.angle)-dz*Math.sin(e.angle),v=dx*Math.sin(e.angle)+dz*Math.cos(e.angle)
   if(!sn.coils?.some(p=>Math.hypot(p.x-u,p.z-v)<stoneRadius+p.r))return true
  }
  sn.broken={...c,t:clock};sound('slam',.62,1.22);return false
 })
}
// A ring at the centre becomes an inward arc near the rim. Leave room to hide.
function stoneSpears(h,k,aim,ritual){
 sn.pillars=[]
 if(ritual){
  // Opposing pairs share the normal warning, collision, and rising animation.
  sn.pools=[]
  for(let j=0;j<8;j++){
   const b=j*pi/4
   snakeEvent('pillar',5*Math.sin(b),5*Math.cos(b),1.65,1+(j%4)*.26,1,{slot:j})
  }
  return
 }
 const distance=5.6,limit=RADIUS-2.25,d=Math.hypot(h,k)
 const half=d+distance<=limit?pi:Math.acos(clamp((d*d+distance**2-limit**2)/(2*d*distance),-1,1))
 const centre=half===pi?aim:Math.atan2(-h,-k)
 const step=Math.min(2*pi/5,half/2)
 for(let i=0;i<5;i++){
  const b=centre+(i-2)*step
  snakeEvent('pillar',h+distance*Math.sin(b),k+distance*Math.cos(b),1.65,1+i*.21,1)
 }
}
function shelter(u,v){
 const a=u-enemy.x,b=v-enemy.z,l=Math.hypot(a,b)||1
 return sn.pillars.find(c=>{
  const h=c.x-enemy.x,k=c.z-enemy.z,t=(a*h+b*k)/l
  return t>0&&t<l&&Math.abs(a*k-b*h)<stoneRadius*l
 })
}
function footprint(q,u,v){
 const a=u-q.x,b=v-q.z,d=Math.hypot(a,b)
 if(q.kind==='flash')return !shelter(u,v)
 if(q.kind==='gaze')return !shelter(u,v)&&a*Math.sin(facing)+b*Math.cos(facing)<0
 if(q.len){
  const t=a*q.sn+b*q.cs
  return t>=0&&t<=q.len&&Math.abs(a*q.cs-b*q.sn)<=q.r
 }
 return d<q.r
}
// Gaze and flash are resolved by facing and cover, not the dodge window.
function snakeDodgeable(q){
 return q.kind!=='gaze'&&q.kind!=='flash'
}
// A stationary target (including the dodge origin) has an exact arrival time.
function tailArrival(m,u,v,from){
 const a=u-m.x,b=v-m.z,r=Math.hypot(a,b),start=m.at+m.start
 if(r>m.reach+1e-9)return Infinity
 if(r<1e-9)return Math.max(from,start)<=start+m.arc?Math.max(from,start):Infinity
 const d=Math.atan2(a,b)-m.a
 const phase=(Math.atan2(Math.sin(d),Math.cos(d))+2.26)/4.52
 const at=start+clamp(phase,0,1)*m.arc
 return phase>=-1e-9&&phase<=1+1e-9&&at>=from-1e-9?at:Infinity
}
function tailContact(m,from,to,x0,z0,x1,z1){
 const start=m.at+m.start,lo=Math.max(from,start),hi=Math.min(to,start+m.arc)
 if(hi<lo)return Infinity
 if(to===from||x0===x1&&z0===z1){
  const at=tailArrival(m,x1,z1,lo)
  return at<=hi+1e-9?at:Infinity
 }
 const w=4.52/m.arc
 return rayContact(from,to,x0-m.x,z0-m.z,x1-m.x,z1-m.z,lo,hi,t=>m.a-2.26+w*(t-start),w,m.reach)
}
function tailStrike(m,dt){
 const start=m.at+m.start
 if(clock<start||clock-dt>start+m.arc)return
 if(!(clock<sn.soundAt)){sound('swish',.54,.86);sn.soundAt=clock+.24}
 if(personal(m).struck||result||clock<personal(sn).safe)return
 const from=Math.max(clock-dt,personal(sn).safe||0)
 const hit=tailContact(m,from,clock,...attacks.position(from),x,z)
 const predicted=attacks.origin?tailArrival(m,...attacks.origin,Math.max(from,attacks.inputAt)):Infinity
 const pending=predicted<=clock+1e-9
 if(!pending&&hit===Infinity)return
 const at=pending?predicted:hit
 if(attacks.resolve({at,hit:hit<Infinity,power:1.2,started:m.at,contains:()=>pending})){
  personal(m).struck=true
  personal(sn).safe=at+.38
 }
}
// Sweep a moving disk against the player's relative line segment.
// Use the same first contact time for input prediction and live collision.
function serpentContact(m,from,to,x0,z0,x1=x0,z1=z0){
 let at=diskContact(m,from,to,x0,z0,x1,z1)
 for(const part of m.parts||[])at=Math.min(at,diskContact(part,from,to,x0,z0,x1,z1))
 return at
}
function routeStrike(m,dt){
 const first=m.at+m.keys[0].at,last=m.at+m.keys.at(-1).at
 if(clock<first||clock-dt>last||personal(m).struck)return
 if(!m.rustled){
  m.rustled=true
  sound('scaleRush',m.id==='波蛇行'?.22:.17,m.id==='波蛇行'?1:.82)
 }
 const from=Math.max(clock-dt,personal(sn).safe||0)
 if(from>clock)return
 const [px,pz]=attacks.position(from)
 const hit=serpentContact(m,from,clock,px,pz,x,z)
 const origin=attacks.origin
 const predicted=origin?serpentContact(m,Math.max(from,attacks.inputAt),clock,...origin):Infinity
 const at=predicted<Infinity?predicted:hit
 if(at===Infinity)return
 const outcome=attacks.resolve({at,hit:hit<Infinity,power:m.power,started:m.at,contains:()=>predicted<Infinity})
 if(!outcome)return
 if(m.id==='波蛇行')personal(m).struck=true
 personal(sn).safe=at+.38
}
function snakeETA(u,v){
 const m=sn.motion
 let best=sn.label&&m?.radius&&!personal(m).struck?serpentContact(m,Math.max(clock,personal(sn).safe||0),m.at+m.keys.at(-1).at,u,v)-clock:Infinity
 if(sn.label==='蛇尾薙ぎ'&&!personal(m).struck)best=tailArrival(m,u,v,Math.max(clock,personal(sn).safe||0))-clock
 for(const q of sn.events)if(!q.done&&snakeDodgeable(q)&&clock>=q.start&&footprint(q,u,v)){
  if(q.at>=clock-.04)best=Math.min(best,q.at-clock)
 }
 return best
}
function snakeEvent(kind,a,b,r,delay,power,extra={}){
 const at=clock+delay
 const q={kind,x:a,z:b,r,at,start:Math.max(clock,at-1),power,...extra}
 sn.events.push(q);return q
}
function snakeLane(kind,a,b,angle,len,width,delay,power){
 return snakeEvent(kind,a,b,width,delay,power,{len,sn:Math.sin(angle),cs:Math.cos(angle),sx:a,sz:b})
}
// Pose keys are in actor space (lateral, forward, contact time).
// Build world-space telegraphs from those same keys once at windup.
function coilAttack(id,ritual=false){
 const {x,z}=bossTarget()
 const e=enemy,a=e.angle,h=e.x,k=e.z,dx=Math.sin(a),dz=Math.cos(a)
 const circle=(r,t,p)=>snakeEvent('cut',h,k,r,t,p)
 const m=sn.motion={id,at:clock,a,keys:[],rate:sn.queen?queenTempo.rate:1}
 const firstEvent=sn.events.length
 function contact(kind,side,front,at,r,power,actor=sn.active){
  const key={kind,side,front,at,actor}
  m.keys.push(key)
  if(id==='双牙乱舞'){
   const len=Math.hypot(side,front)+r*.68
   return snakeLane(kind,h,k,a+Math.atan2(side,front),len,r*.8,at,power)
  }
  return snakeEvent(kind,h+dx*front+dz*side,k+dz*front-dx*side,r,at,power)
 }
 sn.label=id;let duration=1.5
 switch(id){
 case '双牙乱舞':
  contact('bite',-1.06,2.42,.86,1.53,.72)
  contact('bite',1.14,2.54,1.57,1.59,.72)
  contact('bite',0,3.14,2.63,1.96,1.3)
  duration=3.26;break
 case '蛇尾薙ぎ':{
  const {start,arc,reach,recovery}=redSweep
  Object.assign(m,{start,arc,reach,recovery,x:h,z:k})
  duration=start+arc+recovery;break
 }
 case '地穿ち':{
  m.rise=2.68;m.contact=2.81;m.land=4.44
  const dir=Math.hypot(x,z)>5?Math.atan2(-x,-z):a
  sn.dive={x,z,at:clock+m.rise}
  m.exitX=x;m.exitZ=z;m.dir=dir
  snakeEvent('burrow',x,z,3.65,m.contact,1.5)
  snakeEvent('landing',x+8*Math.sin(dir),z+8*Math.cos(dir),3.2,m.land,1.1)
  duration=5.56;break
 }
 case '蛇牢':
  m.x=x;m.z=z;m.rot=a+pi;m.radius=.94;m.power=.9
  for(let j=0;j<=48;j++){
   const u=j/48,arc=m.rot+u*3.8*pi,r=4.45-4.02*u
   const at=1.06+u*3.56
   m.keys.push({at,x:x+r*Math.sin(arc),z:z+r*Math.cos(arc)})
  }
  duration=5.44;break
 case '波蛇行':{
  m.radius=1.15;m.power=.73
  let yaw=a,best=Infinity
  for(let j=-32;j<=32;j++){
   const theta=a+j*pi/32,u=x-6.4*Math.sin(theta),v=z-6.4*Math.cos(theta)
   const cost=Math.hypot(h-u,k-v)
   if(Math.hypot(u,v)<=RADIUS-.5&&cost<best){yaw=theta;best=cost}
  }
  m.a=yaw
  const sin=Math.sin(yaw),cos=Math.cos(yaw)
  for(let j=0;j<=24;j++){
   const u=j/24,b=2.05*Math.sin(2*pi*u)*Math.sin(pi*u),d=12.8*(u-.5)
   const [px,pz]=fieldPoint(x+sin*d+cos*b,z+cos*d-sin*b)
   m.keys.push({at:.96+2.06*u,x:px,z:pz})
  }
  sn.slither=m;duration=3.48;break
 }
 case '大蛇落とし':
  m.contact=1.76;m.release=1.17;m.reach=11.4
  m.lane=snakeLane('crush',h,k,a,m.reach,1.27,m.contact,1.45)
  m.lane.start=clock;duration=2.93;break
 case '毒雨':
 case '毒沼':{
  const rain=id==='毒雨'
  for(let i=0;i<(rain?17:1);i++){
   const b=a+i*2.4,d=1.45*Math.sqrt(i)
   const [u,v]=fieldPoint(x+d*Math.sin(b),z+d*Math.cos(b))
   const launch=(rain?.78:1.02)+i*.085,air=rain?1.65:.86
   const q=snakeEvent('pool',u,v,rain?.94:3.74,launch+air,rain?.44:.83)
   q.rain=rain;q.life=rain?3.4:15;q.launch=clock+launch;q.air=air;q.peak=rain?4.5:1.65
   m.keys.push({at:launch,kind:'spit',actor:2})
  }
  duration=rain?4.29:2.49;break
 }
 case '妖蛇砲':{
  m.contact=1.86
  m.lane=snakeLane('venom',h,k,a,18.7,1.48,m.contact,1.52)
  m.lane.start=clock;duration=2.99;break
 }
 case '三蛇連撃':{
  contact('bite',-.57,2.68,.96,1.74,.91,0)
  contact('bite',.74,2.33,1.76,1.96,1.12,1)
  const q=snakeEvent('pool',x,z,2.12,2.97,.87)
  q.launch=clock+2.35;q.air=.62;q.peak=1.48
  m.keys.push({at:2.35,kind:'spit',actor:2})
  duration=3.46;break
 }
 case '蛇姫の輪舞':circle(5.4,.83,1.08);circle(5.4,1.98,1.24);duration=2.3;break
 case '石槍葬':
  m.ritual=ritual;stoneSpears(h,k,a,ritual)
  duration=2.3;break
 case '石化の魔眼':
  snakeEvent('gaze',h,k,0,2.15,.5,{start:clock});duration=2.6;break
 case '呪縛の眼光':
  for(let j=0;j<=24;j++)snakeLane('beam',h,k,a-.96+.08*j,26,.68,1.2+j*.064,.82)
  duration=3;break
 case '千年の静寂':
  for(const c of sn.pillars)if(c.slot%2)c.breakAt=clock+(1.7+c.slot*.41)/m.rate
  snakeEvent('flash',0,0,0,6.7,2.55,{start:clock});duration=7.2;break
 }
 if(id==='波蛇行'||id==='蛇牢'){
  m.fromX=h;m.fromZ=k
  let yaw=m.a
  m.keys.forEach((p,j)=>{
   const before=m.keys[Math.max(0,j-1)],after=m.keys[Math.min(m.keys.length-1,j+1)]
   const dx=after.x-before.x,dz=after.z-before.z
   if(Math.hypot(dx,dz)>1e-6){
    const delta=Math.atan2(dx,dz)-yaw
    yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))
   }
   p.yaw=yaw
  })
  // Sweep the snout and neck in both the dodge prediction and live contact.
  m.parts=[[.61,.73],[-.56,.71]].map(([offset,radius])=>({
   at:m.at,radius,keys:m.keys.map(p=>({at:p.at,x:p.x+offset*Math.sin(p.yaw),z:p.z+offset*Math.cos(p.yaw)}))
  }))
  m.arrows=routeArrows(m)
 }
 // Retiming only this cast leaves earlier effects, petrification and hit immunity intact.
 if(m.rate!==1)for(let j=firstEvent;j<sn.events.length;j++){
  const q=sn.events[j]
  q.start=clock+(q.start-clock)/m.rate
  q.at=clock+(q.at-clock)/m.rate
  if(q.launch!=null){q.launch=clock+(q.launch-clock)/m.rate;q.air/=m.rate}
 }
 sn.begin=clock;sn.until=clock+duration/m.rate
 e.phase='wind'
}
function snakeResolve(q){
 const e=enemy
 q.done=true
 if(q.kind==='crush'){
  sound('slam',1.25,.53);sound('slam',.7,1.04);sn.soundAt=clock+.28
 }
 if(q.kind==='pool')sn.pools.push({...q,end:clock+(q.life||6)})
 if(q.kind==='pillar'){
  sn.pillars.push({x:q.x,z:q.z,born:clock,rate:sn.motion?.rate,slot:q.slot,breakAt:Infinity})
  forLiving(p=>p.incoming.pushStone())
 }
 if(q.kind==='flash'||q.kind==='gaze'){
  sn.flash=clock;sound('critical',.95,.7)
  if(q.kind==='flash')sn.angry=true
 }else if(q.kind==='landing'){
  sound('slam',.88,.76)
 }else if(!(clock<sn.soundAt)){
  sound(['pool','venom'].includes(q.kind)?'fire':q.len?'swish':'slam',.54,.86);sn.soundAt=clock+.24
 }
 const stone=['flash','gaze','beam'].includes(q.kind)
 if(q.kind==='beam'){
  const c=shelter(q.x+q.sn*27,q.z+q.cs*27)
  if(c){q.len=Math.hypot(c.x-q.x,c.z-q.z);c.breakAt=Math.min(c.breakAt,clock+.36)}
 }
 forLiving(p=>p.incoming.snakeContact(q,stone))
}
function snakeContact(q,stone){
 if(clock<personal(sn).safe||result)return
 const hit=footprint(q,...attacks.position(q.at)),before=hp
 if(!snakeDodgeable(q)){
  if(!hit||kasumi&&shadow.cross&&!shadow.landed)return
  hurt(q.power,'魔眼')
 }else{
  const outcome=attacks.resolve({hit,at:q.at,power:q.power,started:q.start,contains:(u,v)=>footprint(q,u,v)})
  if(!outcome)return
 }
 personal(sn).safe=clock+.38
 if(stone&&before>hp&&!result){
  personal(sn).stone=clock+(q.kind==='beam'?1.05:2.5)
  personal(sn).shards=personal(sn).stone
  sound('slam',.72,1.54)
 }
}
function beginExchange(e,forward){
 const {x,z,yaw:camYaw}=bossTarget()
 const i=sn.active,next=(i+1)%3,orbit=patrolPath(sn,next,clock)
 const vx=Math.sin(camYaw),vz=Math.cos(camYaw)
 const behind=(orbit.r*Math.sin(orbit.a)-x)*vx+(orbit.r*Math.cos(orbit.a)-z)*vz>0
 const delay=behind?1.15:.174,duration=behind?2.14:1.16
 let arc=0
 if(behind){
  const delta=camYaw+pi-patrolPath(sn,next,clock+delay+.16).a
  arc=Math.atan2(Math.sin(delta),Math.cos(delta))
 }
 let [tx,tz]=fieldPoint(x-3.4*vx,z-3.4*vz)
 if(Math.hypot(tx-x,tz-z)<2.6){
  const side=x*vz-z*vx>0?-1:1
  ;[tx,tz]=fieldPoint(x+3.4*side*vz,z-3.4*side*vx)
 }
 sn.swap=clock;sn.previous=i;sn.events=[];sn.lanes[i]=sn.lanes[next]
 sn.exchange={x:e.x,z:e.z,yaw:e.angle,forward:forward?3.8:0,tx,tz,delay,duration,arc}
 const lane=patrolPath(sn,i,clock)
 const az=Math.atan2(e.x+3*Math.sin(e.angle),e.z+3*Math.cos(e.angle))
 sn.offsets??=[0,0,0]
 sn.offsets[i]+=az-lane.a
 cancelDodges()
}
function snakeTransition(){
  waves.length=storms.length=0;slow=stop=0;counter=buffered=riposte=false
  switchTo(10);resetShadow()
}
function snakeHazards(){
 if(!sn.queen&&!(clock<personal(sn).patrolSafe)&&!(clock<personal(sn).safe)&&!(kasumi&&shadow.cross)){
  for(let i=0;i<3;i++)if(i!==sn.active&&patrolDistance(sn,i,clock,x,z)<.67){
   personal(sn).patrolSafe=clock+.92
   if(clock-attacks.inputAt>.36){hurt(.42,'蛇身')}
   break
  }
 }
 if(sn.pools.length)personal(sn).poison=periodicDamage(periodicEffects.poison,personal(sn).poison??0,()=>sn.pools.some(q=>footprint(q,x,z)))
}
function serpentAI(dt){
 const {x,z}=bossTarget()
 stageView?.sampleCoils?.(enemy,clock,dt)
 const e=enemy
 if(e.phase==='wait'){sn.next=clock+15;return}
 const d=Math.hypot(x-e.x,z-e.z),aim=Math.atan2(x-e.x,z-e.z)
 if(!sn.queen&&!e.hp&&!sn.transition){
  sn.transition=clock||.00001;sn.from={x:e.x,z:e.z,yaw:timeline?bossTarget().yaw:camYaw}
  sn.events=[];sn.pools=[];sn.slither=sn.dive=sn.motion=null;sn.label='';sn.swap=0
  forLiving(p=>p.incoming.snakeTransition());e.hidden=true;e.phase='gather'
  sound('roar',.7,.78)
 }
 if(sn.transition){
  const age=clock-sn.transition,u=clamp((age-.55)/2.1,0,1),remain=1-u*u*(3-2*u)
  e.x=sn.from.x*remain;e.z=sn.from.z*remain
  if(age>=2.65&&!sn.queen){
   sound('meisaRise',.74,1);sn.queen=true;e.angle=sn.from.yaw;window.battleAudio?.serpentPhase(true)
   sn.flash=clock;sn.broken={x:0,z:0,t:clock};sound('slam',1,.58)
  }
  if(age>=4.95){
   sn.transition=0;sn.turn=0;e.hp=queenHP;e.phase='pursue';e.timer=.85/queenTempo.rate;e.hidden=false;forLiving(p=>p.incoming.settle())
  }
  return
 }
 sn.pools=sn.pools.filter(c=>c.end>clock)
 forLiving(p=>p.incoming.snakeHazards())
 if(sn.swap){
  const age=clock-sn.swap,path=sn.exchange
  if(age>=.58&&sn.active===sn.previous){sn.active=(sn.previous+1)%3;sn.turn=0}
  e.hidden=age>.36&&age<path.duration
  const p=snakeExchange(sn,sn.active,clock)
  e.x=p.x;e.z=p.z
  e.angle=sn.active===sn.previous?path.yaw:Math.atan2(x-e.x,z-e.z)
  if(age>=path.duration){
   sn.lanes[sn.active]=-1;sn.swap=0;sn.exchange=null;e.hidden=false;e.timer=.4;sn.next=clock+15
  }
  return
 }
 breakColumns()
 const motion=sn.motion
 if(sn.label==='千年の静寂'&&!motion.cried&&(clock-sn.begin)*motion.rate>=5.63){
  motion.cried=true;sound('meisaCurse',.79,1)
 }
 if(sn.label==='大蛇落とし'&&clock-sn.begin<=motion.release){
  const delta=aim-motion.a
  motion.a+=clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-dt*5,dt*5)
  e.angle=motion.a
  motion.lane.sn=Math.sin(e.angle);motion.lane.cs=Math.cos(e.angle)
 }
 if(sn.dive&&clock>=sn.dive.at){
  e.x=sn.dive.x;e.z=sn.dive.z;e.angle=motion.dir;sn.dive=null
 }
 if(sn.label==='地穿ち'&&e.hidden&&clock-sn.begin>=motion.rise){
  const u=clamp((clock-sn.begin-motion.rise)/(motion.land-motion.rise),0,1)
  e.x=motion.exitX+8*u*Math.sin(motion.dir);e.z=motion.exitZ+8*u*Math.cos(motion.dir)
  if(u===1&&e.hidden){e.hidden=false;forLiving(p=>p.incoming.settle())}
 }
 if(sn.label&&motion?.radius){
  const age=clock-motion.at,first=motion.keys[0].at,last=motion.keys.at(-1).at
  const p=snakeRoutePoint(motion,age),u=clamp(age/first,0,1),w=u*u*(3-2*u)
  e.x=motion.fromX+(p.x-motion.fromX)*w;e.z=motion.fromZ+(p.z-motion.fromZ)*w
  e.angle=p.yaw
  if(age>=last)sn.slither=null
 }
 if(sn.label==='大蛇落とし'&&clock>=motion.at+motion.contact){
  const u=clamp((clock-motion.at-motion.contact-.12)/1.05,0,1)
  const advance=(motion.reach-.54)*u*u*(3-2*u)
  ;[e.x,e.z]=fieldPoint(motion.lane.x+advance*motion.lane.sn,motion.lane.z+advance*motion.lane.cs)
 }
 if(sn.label==='蛇尾薙ぎ')forLiving(p=>p.incoming.tailStrike(motion,dt))
 if(sn.label&&motion?.radius)forLiving(p=>p.incoming.routeStrike(motion,dt))
 for(const q of sn.events)if(!q.done&&clock>=q.at){
  snakeResolve(q)
 }
 sn.events=sn.events.filter(q=>q.at+.32>clock)
 if(result)return
 if(e.phase==='wind'){
  if(clock<sn.until)return
  if(sn.label==='石槍葬'){coilAttack(motion.ritual?'千年の静寂':'石化の魔眼');return}
  const leave=sn.label==='大蛇落とし'&&!sn.queen
  bossTarget(true);sn.label='';e.phase='pursue';e.timer=sn.queen?(sn.angry?queenTempo.enragedRecovery:queenTempo.recovery):.95
  if(leave){beginExchange(e,true);return}
 }
 if(sn.queen&&!sn.ultimate&&e.hp<=Math.ceil(queenHP/2)){
  const f=Math.max(0,1-dt*11/(Math.hypot(e.x,e.z)||.01))
  e.x*=f;e.z*=f;breakColumns()
  if(!f){sn.ultimate=true;coilAttack('石槍葬',true)}
  return
 }
 if(!sn.queen){
  if(clock>=sn.next){
   beginExchange(e,false);return
  }

 }
 e.angle=aim;e.timer-=dt
 const set=[['双牙乱舞','蛇尾薙ぎ','地穿ち'],['蛇牢','波蛇行','大蛇落とし'],['毒雨','妖蛇砲','毒沼'],['石槍葬','三蛇連撃','呪縛の眼光','蛇姫の輪舞']]
 const list=set[sn.queen?3:sn.active],id=list[sn.turn%list.length]
 if(d>2.8&&e.timer> -1.5){
  const step=Math.min(d-2.7,boss.speed*dt*(sn.angry?1.35:1))
  ;[e.x,e.z]=fieldPoint(e.x+step*Math.sin(aim),e.z+step*Math.cos(aim))
  breakColumns()
  if(d>4&&['双牙乱舞','蛇尾薙ぎ','蛇姫の輪舞'].includes(id))return
 }
 if(e.timer<=0){
  if(!sn.queen&&sn.next-clock<2.42)return
  sn.turn++;coilAttack(id);if(sn.dive)e.hidden=true
 }
}
// Sample by distance so a tightening spiral doesn't stack warning arrows.
function routeArrows(m){
 const pts=m.keys,dist=[0],out=[]
 for(let j=1;j<pts.length;j++)dist.push(dist[j-1]+Math.hypot(pts[j].x-pts[j-1].x,pts[j].z-pts[j-1].z))
 const total=dist.at(-1)
 function at(d){
  d=clamp(d,0,total)
  let j=1
  while(j<dist.length-1&&dist[j]<d)j++
  const a=pts[j-1],b=pts[j],u=(d-dist[j-1])/(dist[j]-dist[j-1]||1)
  return {x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u,at:a.at+(b.at-a.at)*u}
 }
 const spacing=total/Math.max(1,Math.round(total/1.53))
 for(let d=0;d<total+.001;d+=spacing){
  if(spacing<.001)break
  const a=at(d-.85),p=at(d),b=at(d+.85)
  const theta=Math.atan2(b.x-a.x,b.z-a.z)
  const turn=Math.abs(Math.atan2((p.x-a.x)*(b.z-p.z)-(p.z-a.z)*(b.x-p.x),(p.x-a.x)*(b.x-p.x)+(p.z-a.z)*(b.z-p.z)))
  const width=(m.id==='蛇牢'?.87:1.02)/(1+turn*.55)
  const points=[[-1,-.51],[0,.06],[1,-.51],[1,-.08],[0,.52],[-1,-.08]].map(([side,l])=>{
   const s=side*width,t=l*Math.min(1,spacing*.69)
   return [p.x+s*Math.cos(theta)+t*Math.sin(theta),p.z-s*Math.sin(theta)+t*Math.cos(theta)]
  })
  out.push({at:p.at,points})
 }
 return out
}
function serpentFX(){
 const e=enemy
 function disk(a,b,r,fill,edge){
  paint([Array.from({length:52},(_,j)=>projectFloor(a+r*Math.sin(j*pi/26),b+r*Math.cos(j*pi/26)))],fill,edge)
 }
 ctx.save()
 if(!sn.queen&&!sn.transition){
  for(let i=0;i<3;i++){
   if(i===sn.active||sn.swap&&(i===sn.previous||i===(sn.previous+1)%3))continue
   const {a,r,sign}=patrolPath(sn,i,clock)
   for(let j=0;j<6;j++){
    const b=a+sign*(1.65+j*1.49)/r
    const shape=[[-1,-.54],[0,.14],[1,-.54],[1,-.13],[0,.59],[-1,-.13]]
    paint([shape.map(([side,l])=>projectFloor((r+.65*side)*Math.sin(b+sign*l/r),(r+.65*side)*Math.cos(b+sign*l/r)))],'#ff392cba','#ffb397',1.3)
   }
  }
 }
 if(sn.label&&sn.motion?.arrows&&!sn.motion.struck)for(const arrow of sn.motion.arrows){
  const left=sn.begin+arrow.at-clock
  if(left>=0&&left<=1.06)paint([arrow.points.map(([a,b])=>projectFloor(a,b))],'#ff392cce','#ffb397',1.35)
 }
 // Draw one sector for the entire sweep and track the leading edge.
 const whip=sn.motion
 if(sn.label==='蛇尾薙ぎ'&&clock-sn.begin<whip.start+whip.arc){
  const age=clock-sn.begin,u=clamp((age-whip.start)/whip.arc,0,1)
  // Clip each ray to the field so long sweeps stay on the stone floor.
  const ray=a=>{
   const dot=e.x*Math.sin(a)+e.z*Math.cos(a)
   return Math.sqrt(Math.max(0,RADIUS*RADIUS-e.x*e.x-e.z*e.z+dot*dot))-dot
  }
  const arc=(r,l,h)=>Array.from({length:81},(_,j)=>{
   const a=whip.a-2.26+4.52*(l+(h-l)*j/80),len=Math.min(r,ray(a))
   return projectFloor(e.x+len*Math.sin(a),e.z+len*Math.cos(a))
  })
  const r=whip.reach,center=projectFloor(e.x,e.z)
  paint([[center,...arc(r,u,1)]],'#ed362957','#ff8265')
  if(!u)paint([[center,...arc(r*age/whip.start,0,1)]],'#ff562c58','#ffb35c',3)
  paint([[center,...arc(r,u,Math.min(1,u+.042))]],'#ffd971ad','#ffe293')
  for(let j=0;j<8;j++){
   const a=whip.a-2.26+4.52*(j+.5)/8
   if((j+.5)/8<u)continue
   const edge=Math.min(r,ray(a))
   if(edge<1.4)continue
   const p=(side,l)=>projectFloor(e.x+(edge-.58+side)*Math.sin(a)+l*Math.cos(a),e.z+(edge-.58+side)*Math.cos(a)-l*Math.sin(a))
   paint([[p(-.38,-.34),p(0,.27),p(.38,-.34),p(.38,0),p(0,.61),p(-.38,0)]],'#ffe49f',null)
  }
 }
 for(const q of sn.events){
  if(q.done&&['pool','venom'].includes(q.kind))continue
  if(q.start>clock||['gaze','flash'].includes(q.kind))continue
  const f=clamp((clock-q.start)/(q.at-q.start),0,1),impact=q.done
  ctx.globalAlpha=impact?clamp(1-(clock-q.at)/.32,0,1):1
  const color=impact?['pool','dart','venom'].includes(q.kind)?'#df74ffbb':'#ffcf62b5':'#ff302d48'
  if(q.len){
   if(q.kind==='beam'&&!impact&&sn.events.find(s=>s.kind==='beam'&&!s.done)!==q)continue
   const pt=(l,b)=>projectFloor(q.x+q.sn*l+q.cs*b,q.z+q.cs*l-q.sn*b)
   const box=u=>{
    const r=u*q.r,l=q.len*(1-u)/2
    return [pt(l,r),pt(q.len-l,r),pt(q.len-l,-r),pt(l,-r)]
   }
   paint([box(1)],color,'#ff8066')
   if(!impact)paint([box(f)],'#ff50366e','#ffb35c',3)
   if(impact&&q.kind==='beam')path(ctx,[screen(q.x,q.z,3),screen(q.x+q.sn*q.len,q.z+q.cs*q.len,.4)],'#ffea80',5)
  }else{
   disk(q.x,q.z,q.r,color,'#ff8962')
   if(!impact)disk(q.x,q.z,q.r*f,'#ff402e70','#ffb35c')
  }
  ctx.globalAlpha=1
 }
 const risk=sn.events.find(q=>!q.done&&['gaze','flash'].includes(q.kind))
 if(risk){
  const safe=!footprint(risk,x,z)
  ctx.fillStyle=safe?'#123e36dd':'#471922de';ctx.fillRect(W*.5-115,H*.26,230,32)
  ctx.textAlign='center';ctx.fillStyle=safe?'#9dffdf':'#ffe193';ctx.font='bold 15px sans-serif'
  ctx.fillText((safe?'安全':risk.kind==='flash'?'石柱の陰へ':'背を向けるか石柱の陰へ')+'  '+Math.max(0,risk.at-clock).toFixed(1),W*.5,H*.26+21)
 }
 if(sn.transition){
  const age=clock-sn.transition,bar=H*.069*clamp(Math.min(age/.5,(4.95-age)/.64),0,1)
  ctx.fillStyle='#060411';ctx.fillRect(0,0,W,bar);ctx.fillRect(0,H-bar,W,bar)
 }
 if(sn.angry){ctx.fillStyle="#afb2c61c";ctx.fillRect(0,0,W,H)}
 if(clock-sn.flash<.5){ctx.globalAlpha=.8*(1-(clock-sn.flash)*2);ctx.fillStyle='#fff0b4';ctx.fillRect(0,0,W,H)}
 ctx.restore()
}
let packView=0,packStart=null
const eclipseCore=5.4,eclipseOuter=12.6,iceGrace=2
const wolfRate=e=>e.enraged?1.45:1
const wolfRush=e=>20*wolfRate(e)
const roarStep=2.8,dashIce=1.42,spireIce=2.1,solidLife=8
const breathRange=12.6,breathDuration=4.35,breathPulse=1.45,turnRate=60*pi/180,jet=.284,iceLife=15
function aimError(u,v){
 const delta=Math.atan2(u-enemy.x,v-enemy.z)-enemy.angle
 return Math.atan2(Math.sin(delta),Math.cos(delta))
}
let frost=0,thaw=0,immune=0,slipX=0,slipZ=0
const iceNames={dash:'氷牙疾走',claw:'霜爪連撃',spires:'氷柱乱舞',ring:'絶零の咆哮',pack:'雪幻分身',mist:'氷結の吐息',eclipse:'月蝕・銀世界'}
function iceReset(){
 packStart=null;packView=0
 frost=thaw=immune=slipX=slipZ=0
 Object.assign(enemy,{ice:[],shards:[],landing:null,stormAt:0,zones:[],frozen:0,enraged:false,hidden:false,clone:null,sweep:0,motion:0,paw:0,kind:'',turn:0,stage:0})
}
if(local&&wolf)iceReset()
function icePlan(k,j=0){
 const {x,z}=bossTarget()
 const e=enemy,r=e.enraged,dx=x-e.x,dz=z-e.z
 e.kind=k;e.phase='wind';e.walking=false;e.stage=j;e.angle=Math.atan2(dx,dz);forLiving(p=>{p.incoming.state(e).hit=false})
 e.sx=e.x;e.sz=e.z;e.tx=x;e.tz=z;e.a=e.angle;e.y=0;e.sweep=0;e.motion=0;e.paw=0
 let wind={dash:.86,claw:j===2?1.04:.72,ring:j?.59:1.05,spires:.84,pack:.85,mist:1.08,eclipse:3.2}[k]
 if(k==='pack'){
  e.hidden=true
  if(j<(r?5:3)){
   if(j)wind=.43
   let a=e.angle+j*2.4
   e.sx=13*Math.sin(a);e.sz=13*Math.cos(a);e.a=Math.atan2(x-e.sx,z-e.sz)
   e.clone={x:e.sx,z:e.sz,a:e.a}
  }else{e.clone=null;wind=1.12}
 }
 e.sn=Math.sin(e.a);e.cs=Math.cos(e.a)
 if(k==='dash'||e.clone){
  let dot=e.sx*e.sn+e.sz*e.cs
  e.len=Math.min(Math.hypot(x-e.sx,z-e.sz)+5,Math.sqrt(Math.max(0,dot*dot+196-e.sx**2-e.sz**2))-dot)
 }
 if(k==='mist'){forLiving(p=>{p.incoming.state(e).lastMist=-Infinity});e.tracked=0;e.pivot=0}
 if(k==='claw')e.paw=j===2?0:j?1:-1
 if(k==='eclipse'){e.fromX=e.x;e.fromZ=e.z;e.sx=e.sz=0;e.ice=e.ice.filter(p=>p.radius);e.safe=Math.atan2(x,z)+.87;sound('roar',.87,1.38)}
 if(k==='ring'){
  e.radius=(j+1)*roarStep
  if(!j){e.ice=e.ice.filter(p=>p.radius);sound('roar',.78,1.34)}
 }
 e.span=e.timer=wind/wolfRate(e);e.travel=0;cancelDodges()
}
function onGlaze(p,u,v){
 const a=u-p.x,b=v-p.z,d=Math.hypot(a,b)
 const q=((Math.atan2(a,b)-p.angle-p.from)%(2*pi)+2*pi)%(2*pi)
 return d>=p.min&&d<=p.max&&q<=p.to-p.from
}
function iceRisk(u,v){
 const e=enemy,k=e.kind,dx=u-e.sx,dz=v-e.sz,d=Math.hypot(dx,dz),f=dx*e.sn+dz*e.cs
 if(k==='dash'||e.clone)return Math.abs(dx*e.cs-dz*e.sn)<1.32&&f>=e.travel-1&&f<e.len+1
 if(k==='ring')return Math.abs(d-e.radius)<=1.4
 if(k==='claw')return d<3.85&&f>=d*(e.stage===2?.68:.08)
 if(k==='mist')return d<breathRange&&iceEta(u,v)<=JUST+Math.max(0,e.timer)
 if(k==='eclipse')return dx*Math.sin(e.safe)+dz*Math.cos(e.safe)<.87*d||d<=eclipseCore||d>=eclipseOuter
 return Math.hypot(u-e.tx,v-e.tz)<(k==='pack'?3.6:spireIce)
}
function iceEta(u,v){
 const e=enemy,k=e.kind,dx=u-e.sx,dz=v-e.sz
 if(k==='mist'){
  if(personal(e).hit||Math.hypot(dx,dz)>=breathRange)return Infinity
  const delay=Math.max(0,Math.abs(aimError(u,v))-jet)/turnRate
  if(e.travel+delay*wolfRate(e)>breathDuration)return Infinity
  return Math.max(0,e.timer)+delay
 }
 const dist=k==='dash'||e.clone?dx*e.sn+dz*e.cs:0
 return Math.max(0,e.timer)+Math.max(0,dist-e.travel-1)/wolfRush(e)
}
function iceHit(hit,at=clock){
 const e=enemy
 if(personal(e).hit||clock<immune||result)return
 const before=hp,t=e.timer
 const outcome=attacks.resolve({hit,at,power:e.kind==='eclipse'?2:1})
 if(!outcome)return
 personal(e).hit=true;e.timer=t
 if(hp<before){
  frost+=38
  if(frost>=100&&!result){
   frost=0;thaw=clock+1.5;immune=thaw+.85;clear();riposte=false;switchTo(10);notice('凍結！',1.5)
  }
 }else if(outcome==='just'||outcome==='parry')frost=Math.max(0,frost-30)
}
function iceContactRadius(p){return (p.radius*p.size+.28)*.6}
// Only the actual wolf can break a solid pillar. The grace period starts
// at emergence, after any delayed warning along a charge.
function shatterIce(e){
 if(e.hidden||e.clone||e.y>2.6)return
 const sn=Math.sin(e.angle),cs=Math.cos(e.angle)
 let cracked=false
 for(let i=e.ice.length-1;i>=0;i--){
  const p=e.ice[i]
  if(!p.radius||clock-p.start<iceGrace)continue
  const dx=p.x-e.x,dz=p.z-e.z,along=clamp(dx*sn+dz*cs,-.91,1.06)
  if(Math.hypot(dx-sn*along,dz-cs*along)>iceContactRadius(p))continue
  e.ice.splice(i,1)
  e.shards.push({x:p.x,z:p.z,t:clock})
  cracked=true
 }
 if(cracked)sound('slice',.48,1.46)
}
function iceEnvironment(dt){frost=Math.max(0,frost-dt*2.4)}
function iceContact(impact){
 if(impact===undefined)resolveIce()
 else iceHit(iceRisk(...attacks.position(impact)),impact)
}
function iceTrap(p){
  const [u,v]=attacks.position(p.start)
  if(Math.hypot(p.x-u,p.z-v)<p.radius&&p.start>=immune&&!attacks.invulnerable(p.start)){
   hurt(.45,'氷棘')
  }
}
function iceCharge(from,l,prev){
 const e=enemy
 const contact=attacks.charge(e,from,from+(l-prev)/wolfRush(e),prev,l,1,1,1.32)
 if(contact)iceHit(contact.hit,contact.at)
}
function iceBreath(dt,step,turn){
 const e=enemy,state=personal(e)
  if(!state.hit&&clock-state.lastMist>.65){
   const end=clock-dt+step/wolfRate(e),from=Math.max(clock-dt,state.lastMist+.65)
   const swing=turn*(end-from)/(step/wolfRate(e)||1)
   const hit=attacks.sector(from,end,e.x,e.z,e.angle-swing,swing,jet,breathRange)
   let at=hit
   if(attacks.origin&&iceEta(...attacks.origin)<=0){
    const delta=aimError(...attacks.origin)+swing
    at=from+(end-from)*clamp((Math.abs(delta)-jet)/(Math.abs(swing)||1),0,1)
   }
   if(at<Infinity)iceHit(hit<Infinity,at)
   if(state.hit)state.lastMist=clock
  }
}
function iceAI(dt){
 const e=enemy,k=e.kind,r=e.enraged,j=e.stage
 forLiving(p=>p.incoming.iceEnvironment(dt))
 e.ice=e.ice.filter(p=>p.end>clock)
 for(const p of e.ice)p.size=clamp((clock-p.start)*6,0,1)*clamp((p.end-clock)*3,0,1)
 e.shards=e.shards.filter(p=>clock-p.t<.56)
 e.zones=e.zones.filter(p=>p.end>clock)
 if(e.phase==='wait')return
 shatterIce(e)
 forLiving(p=>p.incoming.iceContact())
 for(const p of e.ice)if(p.trap&&!p.fired&&clock>=p.start){
  p.fired=true
  forLiving(player=>player.incoming.iceTrap(p))
  if(result)return
 }
 const {x,z}=bossTarget()
 const d=Math.hypot(x-e.x,z-e.z)
 if(!r&&e.hp<=maxHP/2&&(e.phase==='recover'||e.phase==='pursue')){
  e.hidden=false;e.clone=null;e.y=0;icePlan('eclipse');return
 }
 e.timer-=dt
 if(e.phase==='recover'){
  e.motion=Math.max(0,e.motion-dt*3)
  if(e.timer<=0){bossTarget(true);e.phase='pursue';e.timer=r?.32:.53;e.kind=''}
  return
 }
 if(e.phase==='pursue'){
  e.angle=Math.atan2(x-e.x,z-e.z);e.walking=d>2.25
  if(e.walking){let l=Math.min(d-2.25,dt*boss.speed*wolfRate(e));e.x+=Math.sin(e.angle)*l;e.z+=Math.cos(e.angle)*l}
  if(e.timer<=0){
   const order=['dash','spires','ring','mist','pack','claw']
   let next=order[e.turn%6]
   if(next==='claw'&&d>3.25&&e.timer> -(r?1.3:2))return
   e.turn++;icePlan(next)
  }
  return
 }
 const count={dash:r?3:2,claw:3,spires:r?7:4,ring:4,pack:r?6:4,mist:1,eclipse:1}[k]
 function done(){
  if(j+1<count){icePlan(k,j+1);return}
  e.phase='recover';e.timer=(k==='dash'||k==='eclipse'?1.85:1.14)*(e.enraged?.65:1);e.sweep=0;e.walking=false;e.hidden=false;e.clone=null;e.y=0
 }
 function spike(a,b,delay=0,life=solidLife,radius=0){e.ice.push({radius,x:a,z:b,start:clock+delay,end:clock+delay+life,size:0,trap:delay>0})}
 if(e.phase==='wind'){
  e.motion=clamp(1-e.timer/e.span,0,1)
  if(k==='eclipse'){
   const leap=clamp((e.span-e.timer)/.65,0,1)
   e.x=e.fromX*(1-leap);e.z=e.fromZ*(1-leap);e.y=leap===1?0:3*Math.sin(pi*leap)
  }
  if(k==='pack'&&!e.clone){
   const fall=clamp(1-e.timer/.42,0,1)
   e.y=8*(1-fall*fall);e.x=e.tx;e.z=e.tz;e.hidden=e.timer>.42
  }
  if(e.timer>0)return
  const impact=clock+e.timer
  e.timer=0;sound(k==='mist'||k==='dash'?'swish':'slam',k==='pack'?.86:.63,k==='pack'?.76:k==='ring'?.67:1.25)
  if(k==='ring'){
   const N=10*(j+1)
   e.ice=e.ice.filter(p=>p.radius)
   for(let i=0;i<N;i++){
    const a=2*pi*i/N
    spike(e.sx+Math.sin(a)*e.radius,e.sz+Math.cos(a)*e.radius,0,.56)
   }
   sound('slice',.42,1+j*.14)
  }
  if(k==='dash'||e.clone||k==='mist'){e.phase='rush';e.walking=k==='dash';return}
  forLiving(p=>p.incoming.iceContact(impact))
  if(k==='spires')spike(e.tx,e.tz,0,solidLife,spireIce)
  if(k==='pack'){e.y=0;e.hidden=false;e.landing={x:e.x,z:e.z,t:clock}}
  if(k==='eclipse'){
   e.enraged=true;e.stormAt=clock
   for(let i=0;i<48;i++){
    const a=e.safe+(i<16?i*2*pi/16:i<32?.62+(i%16)*(2*pi-1.24)/15:(i%16)*2*pi/16),l=i<16?4.2:i<32?9:13.5
    spike(Math.sin(a)*l,Math.cos(a)*l,0,1.28)
   }
  }
  done();return
 }
 if(e.phase!=='rush')return
 const prev=e.travel
 if(k==='mist'){
  const step=Math.min(dt*wolfRate(e),breathDuration-prev)
  e.travel+=step
  if(e.travel<breathDuration&&Math.floor(prev/breathPulse)!==Math.floor(e.travel/breathPulse)){forLiving(p=>{p.incoming.state(e).hit=false});cancelDodges()}
  // Track along the shortest arc. Preserve the continuous angle across ±pi.
  const limit=step*turnRate/wolfRate(e)
  const turn=clamp(aimError(x,z),-limit,limit)
  e.tracked+=turn;e.angle=e.a+e.tracked
  e.pivot=turn/(limit||1)
  if(!prev)e.zones=[{x:e.sx,z:e.sz,angle:e.a,from:-jet,min:1.15,max:breathRange,to:jet}]
  const glaze=e.zones[0]
  glaze.from=Math.min(glaze.from,e.tracked-jet)
  glaze.to=Math.max(glaze.to,e.tracked+jet)
  glaze.end=clock+iceLife
  forLiving(p=>p.incoming.iceBreath(dt,step,turn))
  if(e.travel>=breathDuration)done()
  return
 }
 e.travel+=dt*wolfRush(e)
 const l=Math.min(e.len,e.travel),u=e.sx+l*e.sn,v=e.sz+l*e.cs
 if(e.clone){e.clone.x=u;e.clone.z=v}
 else{
  e.x=u;e.z=v
  if(Math.floor(prev/2)!==Math.floor(l/2))spike(u,v,.38,solidLife,dashIce)
  shatterIce(e)
 }
 const from=clock-dt
 forLiving(p=>p.incoming.iceCharge(from,l,prev))
 if(l>=e.len){e.clone=null;done()}
}
// Sample an analytic plume so the game clock, including JUST slow motion,
// controls travel. No particle objects survive a frame or accumulate on retry.
function iceParticles(e,attack,wind){
 const k=e.kind,breath=k==='mist',swarm=e.clone||e
 const crystal=(a,b,h,size,alpha,angle,mist=false)=>{
  const [u,v,l,depth]=screen(a,b,h)
  if(depth<1||u< -90||u>W+90||v< -90||v>H+90)return
  const q=Math.min(mist?76:12,l*size),c=Math.cos(angle)*q,s=Math.sin(angle)*q
  ctx.globalAlpha=clamp(alpha,0,1)
  if(mist){
   const g=ctx.createRadialGradient(u,v,0,u,v,q)
   g.addColorStop(0,'#daffff');g.addColorStop(.43,'#8feaff99');g.addColorStop(1,'#459fee00')
   oval(ctx,u,v,q,q,g);return
  }
  path(ctx,[[u-c,v-s],[u+s*.38,v-c*.38],[u+c,v+s],[u-s*.38,v+c*.38]],'#d9ffff')
  path(ctx,[[u-c,v-s],[u+s*.38,v-c*.38],[u+c,v+s]],'#52caff')
 }
 ctx.save();ctx.globalCompositeOperation='lighter'
 if(breath&&(wind||attack)){
  const a=e.angle
  const mx=e.x+Math.sin(e.angle)*.97+Math.sin(a),mz=e.z+Math.cos(e.angle)*.97+Math.cos(a)
  for(let i=0;i<(wind?32:158);i++){
   const t=(clock*(wind?1.7:2.35)+i*.618034)%1,angle=i*2.4+clock*3
   const spread=wind?(1-t)*1.14:(.1+t*2.55)*(.36+.64*((i*19)%37)/37)
   const side=Math.cos(angle)*spread,dist=wind?0:(breathRange-1.97)*t
   const px=mx+dist*Math.sin(a)+side*Math.cos(a),pz=mz+dist*Math.cos(a)-side*Math.sin(a)
   const fog=!wind&&i%4===0
   crystal(px,pz,Math.max(.09,(wind?1.6+.31*e.motion:1.33)-dist*.058+spread*.46*Math.sin(angle)),fog?.5+t*1.6:.026+.124*t,Math.sin(pi*t)*(fog?.47:.98),angle,fog)
  }
 }
 if(wind&&k==='dash'){
  for(let i=0;i<32;i++){
   const u=(clock*2.35+i*.618)%1,side=(i%2?1:-1)*(.52+u*.75)
   const dist=-1.25-u*(.4+(i%7)*.17)
   crystal(e.x+dist*e.sn+side*e.cs,e.z+dist*e.cs-side*e.sn,.09+.41*Math.sin(u*pi),.047+.03*u,e.motion*(1-u),i+u*4)
  }
 }
 if(attack&&(k==='dash'||e.clone)){
  for(let i=0;i<36;i++){
   const t=(clock*3.4+i*.618)%1,d=Math.min(e.travel,t*4),a=i*2.4
   crystal(swarm.x-d*e.sn+Math.sin(a)*t,swarm.z-d*e.cs+Math.cos(a)*t,.17+1.35*Math.sin(t*pi)*(i%7)/7,.082,1-t,a)
  }
 }
 if(e.landing&&clock>=e.landing.t&&clock-e.landing.t<.4){
  const age=(clock-e.landing.t)/.4
  for(let i=0;i<42;i++){
   const a=i*2.4,d=(.56+3.04*(1-(1-age)**2))*(.78+.22*Math.cos(i))
   crystal(e.landing.x+Math.sin(a)*d,e.landing.z+Math.cos(a)*d,.09+age*(1-age)*(2+i%6),.105*(1-age)+.032,1-age,a+age*6)
  }
 }
 for(const p of e.shards){
  if(clock<p.t)continue
  const age=(clock-p.t)/.56
  for(let i=0;i<18;i++){
   const a=i*2.4,d=(.23+age*2.3)*(.65+.35*Math.cos(4*i))
   crystal(p.x+Math.sin(a)*d,p.z+Math.cos(a)*d,Math.max(.04,.4+(i%6)*.32+age*2.5-4.5*age*age),.15*(1-age)+.025,1-age*age,a+age*8)
  }
 }
 for(let j=0;j<e.ice.length;j++){
  const p=e.ice[j],t=(clock-p.start)/.55
  if(t<0||t>=1)continue
  for(let i=0;i<(e.ice.length>10?4:15);i++){
   const a=i*2.4+j*1.33,d=(.24+t)*(.62+.37*Math.cos(i))
   crystal(p.x+Math.sin(a)*d,p.z+Math.cos(a)*d,.18+t*(5+i%5)-5*t*t,.045+.083*(1-t),1-t*t,a+t*4)
  }
 }
 ctx.restore()
}

 // Clip the fill against the near plane. Only stroke original boundary
 // segments, never the artificial edge introduced by clipping.
 function projectFloor(a,b){
  const p=new T.Vector3(a-x,.055,b-z).applyMatrix4(camera.matrixWorldInverse)
  return [p.x,p.y,-p.z]
 }
 function paint(loops,fill,edge,width=2){
  const near=.24
  const draw=(p,move)=>{const u=W*.5+p[0]*F/p[2],v=H*.5-p[1]*F/p[2];if(move)ctx.moveTo(u,v);else ctx.lineTo(u,v)}
  function cross(a,b){
   const f=(near-a[2])/(b[2]-a[2])
   return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,near]
  }
  ctx.beginPath()
  for(const points of loops){
   let prev=points.at(-1),first=true
   for(const p of points){
    if((prev[2]>=near)!==(p[2]>=near)){draw(cross(prev,p),first);first=false}
    if(p[2]>=near){draw(p,first);first=false}
    prev=p
   }
   ctx.closePath()
  }
  ctx.fillStyle=fill;ctx.fill('evenodd')
  if(!edge)return
  ctx.beginPath()
  for(const points of loops){
   let prev=points.at(-1),moving=true
   for(const p of points){
    if(prev[2]>=near){
     if(moving)draw(prev,true)
     draw(p[2]>=near?p:cross(prev,p),false)
    }else if(p[2]>=near){draw(cross(prev,p),true);draw(p,false)}
    moving=p[2]<near;prev=p
   }
  }
  ctx.lineJoin='round';ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke()
 }
function chevrons(e,length,width){
 const n=Math.max(2,Math.ceil(length/2.1)),step=length/n
 ctx.save()
 for(let i=0;i<n;i++){
  const points=[[-1,0],[0,.54],[1,0],[1,.32],[0,.86],[-1,.32]].map(([side,t])=>{
   const f=(i+t)*step,l=side*width
   return projectFloor(e.sx+e.sn*f+l*e.cs,e.sz+e.cs*f-l*e.sn)
  })
  paint([points],'#ff392cc9','#ffb397',1.6)
 }
 ctx.restore()
}
// Group flakes by depth so the storm costs only three fill calls.
function whiteout(t){
 const age=Math.max(0,t-enemy.stormAt),gust=.5+.5*Math.sin(age*3.3),burst=Math.exp(-age*3.8)
 ctx.save()
 const haze=ctx.createLinearGradient(0,0,W,H*.25)
 haze.addColorStop(0,'#dcfaff');haze.addColorStop(.52,'#779bc9');haze.addColorStop(1,'#e3ffff')
 ctx.globalAlpha=.17+.095*gust+.28*burst;ctx.fillStyle=haze;ctx.fillRect(0,0,W,H)
 const scale=Math.sqrt(W*H/1000000)
 ctx.fillStyle='#effbff'
 for(let layer=0;layer<3;layer++){
  const count=[230,132,64][layer],speed=.47+.42*layer,base=[9,20,40][layer]*scale
  ctx.globalAlpha=.56-.105*layer+.12*gust
  ctx.beginPath()
  for(let i=0;i<count;i++){
   const seed=i*2.399+layer*17
   const u=((i*.618034+age*speed*(1+.06*(i%5))+.033*Math.sin(age*3+seed)+1)%1)*(W+base*3)-base*1.5
   const v=((i*.41421+age*(.18+.06*layer)+.048*Math.sin(seed+age*4)+1)%1)*(H+base*2)-base
   const a=.24+.16*Math.sin(age*4+seed)
   const rx=base*(.9+.34*gust+.31*Math.sin(seed)),ry=rx*(.38+.09*Math.cos(seed*3))
   ctx.moveTo(u+rx*Math.cos(a),v+rx*Math.sin(a))
   ctx.ellipse(u,v,rx,ry,a,0,2*pi)
  }
  ctx.fill()
 }
 ctx.restore()
}
function iceFX(){
 const e=enemy,k=e.kind,wind=e.phase==='wind',attack=e.phase==='rush',n=e.enraged?0:54
 ctx.save()
 if(e.enraged)whiteout(clock)
 function mark(a,b,r,start=0,span=pi*2,fill='#e439335e',edge='#ff6755',inner=0,width=2){
  if(r<=inner+.001)return
  const full=span>=2*pi-1e-6,n=Math.max(4,Math.ceil(96*span/(2*pi)))
  const arc=radius=>Array.from({length:full?n:n+1},(_,i)=>{
   const q=start+span*i/n
   return projectFloor(a+radius*Math.sin(q),b+radius*Math.cos(q))
  })
  const loops=[arc(r)]
  if(full){if(inner)loops.push(arc(inner))}
  else loops[0].push(...(inner?arc(inner).reverse():[projectFloor(a,b)]))
  paint(loops,fill,edge,width)
 }
 for(const p of e.ice)if(p.trap&&!p.fired)mark(p.x,p.z,p.radius)
 if(wind||attack){
  let t=clamp(1-e.timer/e.span,0,1)
  if(k==='dash'||e.clone){
   chevrons(e,e.len,1.32)
  }else if(k==='mist'){
   if(wind){
    mark(e.x,e.z,breathRange,e.a-jet,2*jet)
    mark(e.x,e.z,breathRange*t,e.a-jet,2*jet,'#ff624644','#ff8156',0,3)
   }
  }else if(k==='ring'){
   const inner=e.radius-1.4
   mark(e.sx,e.sz,e.radius+1.4,0,pi*2,'#e439335e','#ff6755',inner)
   mark(e.sx,e.sz,inner+2.8*t,0,pi*2,'#ff58273a','#ffb35c',inner,3)
  }else if(k==='eclipse'){
   ctx.fillStyle='#07123455';ctx.fillRect(0,0,W,H)
   const safe=Math.acos(.87)
   mark(0,0,14,e.safe+safe,2*(pi-safe),'#ff46534a',null)
   mark(0,0,eclipseCore,e.safe-safe,2*safe,'#ff46534a',null)
   mark(0,0,14,e.safe-safe,2*safe,'#ff46534a',null,eclipseOuter)
   mark(0,0,eclipseOuter,e.safe-safe,2*safe,'#47ffce66','#aaffef',eclipseCore,3)
  }else{
   let [a,b,r,h]=k==='claw'?[e.x,e.z,3.85,e.stage===2?.823:1.49]:[e.tx,e.tz,k==='pack'?3.6:spireIce,pi]
   mark(a,b,r,e.a-h,2*h);mark(a,b,r*t,e.a-h,2*h,'#ff624644','#ff8156',0,3)
  }
 }
 iceParticles(e,attack,wind)
 for(let i=0;i<n;i++){
  const u=((i*.618+clock*.045)%1)*W,v=((i*.343+clock*(.12+i%7*.017))%1)*H
  path(ctx,[[u,v],[u+1,v+3]],'#deffffad',1+i%2)
 }
 ctx.restore()
}

// Keep each hit on its own timer so sustained attacks cannot pin the trail.
function healthMeter(fill,trail){
 const hits=[]
 let previous=1
 return (value,maximum,now)=>{
  const current=clamp(value/maximum,0,1)
  if(current>previous)hits.length=0
  if(current<previous)hits.push({at:now,loss:previous-current})
  if(current===previous&&!hits.length)return
  previous=current
  let remaining=current
  for(let i=hits.length-1;i>=0;i--){
   const hit=hits[i],t=clamp((now-hit.at-.32)/.55,0,1)
   if(t===1)hits.splice(i,1)
   else remaining+=hit.loss*(1-t)*(1-t)
  }
  fill.style.transform='scaleX('+current+')'
  trail.style.transform='scaleX('+Math.min(1,remaining)+')'
 }
}
const showLife=local&&healthMeter($('life'),$('lifeTrail'))
const showEnemyLife=local&&healthMeter($('enemyLife'),$('enemyTrail'))
function display(){
 if(!local)return
 displayTrait()
 showLife(hp,loadout.hp,clock)
 showEnemyLife(enemy.hp,medusa&&sn.queen?queenHP:maxHP,clock)
 $('lifeN').textContent=hp+' / '+loadout.hp
 $('notice').style.opacity=clock<noticeEnd?'1':'0'
 $('stat').style.opacity=clock<expires?'1':'0'
 if(higan)$('tech').style.setProperty('--layers','"魂蝶 ×'+higanLayers+'"')
 $('tech').classList.toggle('cool',ct>0)
 $('tech').classList.toggle('charged',bonusEnd>clock&&ct===0)
 $('ct').textContent=ct>0?(Math.ceil(ct*10)/10).toFixed(1):''
 $('tech').style.setProperty('--ready',(1-ct/loadout.ct)*360+'deg')
 const warning=enemy.phase==='wind'&&enemy.kind!=='rush'||wolf&&enemy.phase==='rush'&&!enemy.hit
 $('tell').textContent=warning?names[enemy.kind]:enemy.phase==='wait'?'移動か攻撃で開始':''
 if(wolf&&enemy.phase!=='wait')$('tell').textContent=clock<thaw?'凍結！':iceNames[enemy.kind]||''
 if(medusa){
  $('foename').textContent=sn.queen?'蛇姫・冥沙':'三蛇・'+['紅蛇','翠蛇','紫蛇'][sn.active]
  if(enemy.phase!=='wait')$('tell').textContent=clock<sn.stone?'石化！':sn.transition?'蛇姫・覚醒':sn.swap?'交代':sn.label||(!sn.queen&&sn.next-clock<3?'次は'+['紅蛇','翠蛇','紫蛇'][(sn.active+1)%3]:'')
 }
 if(train){
  const a=enemy.rail
  $('tell').textContent=enemy.phase==='wait'?'移動か攻撃で開始':!a||a.done?'':railName[a.kind]
 }
 if(mirror&&enemy.phase!=='wait')$('tell').textContent=glassHint()
 $('tell').classList.toggle('danger',warning)
}
function startFinale(){
 const angle=train?0:enemy.angle
 finale={start:performance.now(),t:0,angle,y:enemy.y,pos:camera.position.clone(),q:camera.quaternion.clone(),fov:camera.fov,parts:[],sparks:[]}
 enemy.frozen=0;enemy.phase='fallen';enemy.kind='';enemy.rail=null;enemy.flash=0
 if(model.userData.kongoEffects)model.userData.kongoEffects.visible=false
 model.visible=false;$('hud').style.display='none'
 if(medusa){
  sn.events=[];sn.label='';sn.motion=null
  sound('meisaFall',.82,1)
 }else if(mirror){
  enemy.hidden=false
  finale.panes=walls.filter(w=>!mirrorState.broken.has(w.wall)).map(w=>({
   ...w,hitSide:0,start:clock+1.32+.075*w.wall
  }))
  sound('umbra',1,.7)
 }
 else sound(dragon||wolf?'roar':train?'whistle':'slam',.7,.65)
}
function restoreFinale(){
 if(!finale)return
 for(const [mesh,scale] of finale.parts)mesh.scale.copy(scale)
 finale.root.visible=true
 finale=null;enemy.fall=null;model.visible=true;
 if(model.userData.kongoEffects)model.userData.kongoEffects.visible=true;
 $('hud').style.display=''
}
function finalFrame(){
 const f=finale,old=f.t,t=f.t=Math.min(3.7,(performance.now()-f.start)/1000)
 W=innerWidth;H=innerHeight
 const ease=u=>{u=clamp(u,0,1);return u*u*(3-2*u)}
 const beat=medusa?1.87:wolf?1.84:dragon?1.62:train?1.48:1.32
 const recoil=Math.sin(pi*ease(t/.86)),kneel=ease((t-.35)/.74)
 const fall=clamp((t-.77)/(beat-.77),0,1)**2
 const age=Math.max(0,t-beat),bounce=Math.sin(age*19)*Math.exp(-age*8)
 const fade=ease((age-.39)/1.19)
 enemy.fall={recoil,kneel,fall,bounce,fade}
 if(mirror){
  Object.assign(enemy.fall,{time:t,panes:f.panes})
  if(old<1.32&&t>=1.32&&t<1.75&&f.panes.length)sound('paneBreak',.76,.86)
  if(old<2.16&&t>=2.16&&t<2.6)sound('glass',.78,1.54)
 }
 if(medusa){
  enemy.fall.cry=ease(t/.46)*(1-ease((t-1.04)/.4))
  enemy.fall.kneel=ease((t-1.08)/.64)
  enemy.fall.fall=ease((t-1.23)/.64)
 }
 if(wolf){
  enemy.fall.howl=ease(t/.57)*(1-ease((t-.71)/.52))
  enemy.fall.kneel=ease((t-.84)/.69)
  enemy.fall.fall=ease((t-1.28)/.56)
 }
 enemy.y=f.y*(1-ease(t/.4))
 if(old<beat&&t>=beat&&t<beat+.5)sound(mirror?'fracture':'slam',.92,train?.89:.62)
 if(old<beat+.46&&t>=beat+.46&&t<beat+1)sound(mirror?'glass':'swish',.55,.64)
 const a=mirror?f.angle+.74-.96*ease(t/3.4):f.angle+(medusa?.34:train?.6:dragon?.89:1.06)+.44*ease(t/3.7)
 drawStage(a,clock+t)
 const root=f.root=enemy.fall.root
 const offset=mirror?0:(train?1.65:dragon?.27:wolf?-.2:.58)*enemy.fall.fall
 const cx=enemy.x-x+Math.sin(f.angle)*offset,cz=enemy.z-z+Math.cos(f.angle)*offset
 const height=mirror?1.53-.36*kneel+.46*fade:(medusa?2.3:train?1.95:dragon?1.64:1.45)+(enemy.fall.howl||0)*.52-enemy.fall.kneel*.29-enemy.fall.fall*(medusa?.83:train?1.04:dragon?.49:.4)+fade*.45
 const blend=ease(t/.71),radius=mirror?(5.3-1.52*ease(t/1.32)+3*ease(age/1.72))*Math.max(1,.68/camera.aspect):(medusa?6.65:dragon?7.5:train?6.1:5.45)*(1-.12*ease(t/3.7))*Math.max(1,(dragon?1.13:1)/camera.aspect)
 const shake=age>0?.105*Math.exp(-age*7)*Math.sin(age*61):0
 camera.position.set(cx+radius*Math.sin(a),height+radius*(mirror?.045+.41*ease(age/2):.16+.31*ease(t/2.8))+shake,cz+radius*Math.cos(a))
 camera.lookAt(cx,height,cz);camera.position.lerp(f.pos,1-blend);camera.quaternion.slerp(f.q,1-blend)
 camera.fov=f.fov+(49-f.fov)*blend;camera.updateProjectionMatrix();camera.updateMatrixWorld()
 if(age>.35&&!f.parts.length){
  root.updateMatrixWorld(true)
  root.traverseVisible(o=>{
   if(!o.isMesh)return
   const pos=o.getWorldPosition(new T.Vector3()),seed=(f.parts.length*.618034)%1
   f.parts.push([o,o.scale.clone(),seed])
   for(let i=0;i<3;i++)f.sparks.push([pos,Math.random()*6.28,Math.random(),seed])
  })
 }
 for(const [o,s,k] of f.parts)o.scale.copy(s).multiplyScalar(Math.max(.0001,1-ease((fade-.38*k)/.62)))
 root.visible=fade<1
 r.render(scene,camera)
 ctx.clearRect(0,0,W,H);ctx.save()
 if(wolf&&enemy.enraged)whiteout(clock+t)
 ctx.fillStyle='#040812';const bar=H*.065*blend
 ctx.fillRect(0,0,W,bar);ctx.fillRect(0,H-bar,W,bar)
 ctx.globalCompositeOperation='lighter'
 const dot=new T.Vector3()
 for(const [p,angle,k,seed] of f.sparks){
  const u=(age-.4-.67*seed)/(1.04+.36*k)
  if(u<=0||u>=1)continue
  const drift=u*(.4+1.4*k)
  dot.set(p.x+Math.cos(angle)*drift,p.y+u*(1.2+2.4*k),p.z+Math.sin(angle)*drift).project(camera)
  const px=(1+dot.x)*W/2,py=(1-dot.y)*H/2
  if(py<bar||py>H-bar)continue
  ctx.globalAlpha=Math.sin(u*pi)*(1-ease((t-3.26)/.44))
  ctx.fillStyle=k>.72?'#fff8ce':mirror?k>.36?'#91eaff':'#d2acff':train?'#74dbff':dragon?'#ff7033':'#ffca65'
  const size=(.7+k*1.9)*Math.min(1.6,H/680)
  ctx.fillRect(px,py,size,size*2.3)
 }
 ctx.restore()
 if(t>=3.7){$('hud').style.display='';$('over').hidden=false}
}
function finish(text){
 if(result)return
 if(!solo){result=text;return}
 showOutcome(text)
}
function showOutcome(text){
 window.battleAudio?.stopMusic()
 $('loot').innerHTML=''
 if(room)partyOutcome(text)
 if(!room&&text==='勝利'&&typeof Forge!=='undefined')Forge.result(bossIndex,hero,hp,loadout.hp,mode,fight)
 if(!room&&text==='敗北'&&typeof Forge!=='undefined')Forge.defeat(bossIndex,hero,mode,fight)
 if(mode===2&&!room){
  const retry=$('retry')
  const count=Forge.read().seals[bossIndex]
  retry.disabled=!count
  retry.textContent=count?'再戦（残り'+count+'枚）':'再戦（御札不足）'
 }
 result=text;clear();$('verdict').textContent=text
 if(text==='勝利')startFinale();else $('over').hidden=false
}
// Shared relative sweep for serpents and reflected light.
function diskContact(m,from,to,x0,z0,x1=x0,z1=z0){
 const keys=m.keys,span=to-from
 for(let j=1;j<keys.length;j++){
  const a=keys[j-1],b=keys[j],t=m.at+a.at,d=b.at-a.at
  const lo=Math.max(t,from),hi=Math.min(m.at+b.at,to)
  if(hi<lo)continue
  const vx=(b.x-a.x)/d-(x1-x0)/(span||1),vz=(b.z-a.z)/d-(z1-z0)/(span||1)
  const u=a.x-x0+(b.x-a.x)*(lo-t)/d-(x1-x0)*(lo-from)/(span||1)
  const v=a.z-z0+(b.z-a.z)*(lo-t)/d-(z1-z0)*(lo-from)/(span||1)
  const gap=u*u+v*v-m.radius*m.radius
  if(gap<=0)return lo
  const speed=vx*vx+vz*vz,dot=u*vx+v*vz,disc=dot*dot-speed*gap
  if(dot>=0||disc<0)continue
  const at=lo+gap/(-dot+Math.sqrt(disc))
  if(at<=hi+1e-8)return at
 }
 return Infinity
}
function lane(u,v){
 const e=enemy,a=u-e.sx,b=v-e.sz
 return [a*e.sn+b*e.cs,a*e.cs-b*e.sn]
}
function eta(u,v){
 if(mirror)return glassETA(u,v)
 if(medusa)return snakeETA(u,v)
 if(wolf)return iceEta(u,v)
 const e=enemy
 if(train&&e.rail){
  const a=e.rail
  if(a.kind==='doors')return a.wind+.12*Math.floor(v-.25)-a.t
  if(a.kind==='crowd'){
   const i=a.waves.findIndex(w=>!personal(w).done)
   return i<0?Infinity:(v+12-.58)/15+i*.94-a.t
  }
 }
 if(e.kind!=='rush')return e.timer
 return (e.phase==='wind'?e.timer:0)+Math.max(0,lane(u,v)[0]-e.progress-1.31)/SPEED
}
const BREATH=.66*2.5
const reach=k=>k==='fire'?9:k==='bite'?3.05:RANGE
const cone=k=>k==='fire'?.46:k==='bite'?.86:oniReach.halfAngle
function danger(u=x,v=z){
 if(mirror)return glassETA(u,v)<Infinity
 if(medusa)return snakeETA(u,v)<Infinity
 if(wolf)return iceRisk(u,v)
 if(train)return trainRisk(enemy.rail,u,v)
 const e=enemy
 if(e.kind==='tail')return Math.hypot(u-e.x,v-e.z)<=TAIL
 if(e.kind==='sky'){
  const c=e.line[e.index]
  return !!c&&Math.hypot(u-c.x,v-c.z)<=BLAST
 }
 if(e.kind==='jump')return Math.hypot(u-e.tx,v-e.tz)<=LAND
 if(e.kind==='rush'){
  const [f,l]=lane(u,v)
  return f>=e.progress-.15&&f<=e.length+1.31&&Math.abs(l)<=WIDTH
 }
 let a=u-e.x,b=v-e.z,d=Math.hypot(a,b)
 return d<=reach(e.kind)&&a*e.sn+b*e.cs>=d*Math.cos(cone(e.kind))
}
function parrySuccess(perfect){
 riposte=true;glint=0;gold=perfect;startSlow(.28)
 counter=buffered=false
 sound('just',1,1.16);sound('slice',.8,1.36)
 notice(perfect?'極・ジャストパリィ　反撃！':'パリィ成功　反撃！',1.05)
}
function dodgeSuccess(perfect){
  fight.just++
  if(higan){
   butterflyAt=clock
   higanLayers=Math.min(3,higanLayers+(perfect?3:1))
  }
  evadeTrait(perfect)
  if(kasumi)beginCross(true)
  const ctBefore=ct
  if(perfect){ct=0;bonusEnd=clock+1.35}
  else ct=Math.max(0,ct-5)
  glint=0;gold=perfect
  sound('swish',.36,.68);sound('just',perfect?1:.86,perfect?1.18:1)
  startSlow(SLOW_DURATION);notice(perfect?'極・ジャスト回避　CTリセット':ctBefore>0?(ct===0?'ジャスト回避　CT回復':'ジャスト回避　CT −5秒'):'ジャスト回避')
  if(!solo)return
  if(train||enemy.phase==='rush'||enemy.kind==='sky')enemy.recovery=perfect?1.62:1.26
  else enemy.timer=perfect?1.62:1.26
}
function recover(over,hit=true){
 const e=enemy
 e.phase='recover';e.timer=e.recovery;e.cut=clock
 if(hit){
  if(e.kind==='fire')playCue('fire',.9,.72)
  else if(e.kind==='jump')playCue('slam',.85,.83)
  else playCue('swish',.75,.62)
  forLiving(p=>p.incoming.resolveImpact(clock+over))
  if(e.kind==='fire'){
   e.breathDuration=BREATH
   // Preserve the recovery time after the last flames, including dodge bonuses.
   e.timer+=BREATH-.66
  }
 }
 cancelDodges()
 forLiving(p=>p.incoming.settleLanding())
}
function pick(d,last,roll=bossRoll()){
 if(dragon){
  if(last!=='sky'&&roll<(d>4?.57:.27))return 'sky'
  if(d>4)return 'fire'
  if(d>2.9)return roll<.78?'tail':'fire'
  if(last!=='tail'&&roll<.66)return 'tail'
  return roll<.87?'bite':'fire'
 }
 // Close combat favours the club. Beyond reach, pick a gap closer.
 let [s,r,j]=d<=2.6?[58,16,26]:d<=5?[0,39,61]:[0,72,28]
 if(last==='sweep')s*=.42
 if(last==='rush')r*=.42
 if(last==='jump')j*=.42
 const n=roll*(s+r+j)
 return n<s?'sweep':n<s+r?'rush':'jump'
}
function planSky(e,u,v){
 // Project the clearing onto the firing axis, measured from the locked target.
 let nx=e.sn,nz=e.cs
 const chord=()=>Math.sqrt(Math.max(0,RADIUS**2-(u*nz-v*nx)**2))
 if(chord()<7.2){
  // A tangent at the rim leaves no runway. Approach the target from the interior.
  const r=Math.hypot(u,v)
  nx=u/r;nz=v/r
 }
 const along=u*nx+v*nz,low=-chord()-along,high=chord()-along
 const d=Math.hypot(e.x-u,e.z-v)
 const start=clamp(-d,low,high-13.7)
 const spacing=clamp((high-start-2.7)/5,2.2,2.95)
 const first=clamp(-2.95,start+2.7,high-5*spacing)
 e.ax=u+start*nx;e.az=v+start*nz
 e.line=Array.from({length:6},(_,i)=>({x:u+nx*(first+i*spacing),z:v+nz*(first+i*spacing)}))
 e.index=0;e.lift=clock;e.recovery=1.45
 e.span=e.timer=PREVIEW+.58
}
function burn(){
 embers=embers.filter(c=>clock-c.at<BURN)
 const fire=periodicEffects.fire
 nextBurn=periodicDamage(fire,nextBurn,()=>embers.some(c=>clock-c.at>=fire.delay&&Math.hypot(x-c.x,z-c.z)<=BLAST))
}
const railOrder=['line','stamp','cross','crowd','brake','doors']
const railName={line:'直線突進！',stamp:'検札スタンプ！',cross:'横一文字！',crowd:'駆け込み乗車はおやめください！',brake:'急ブレーキ！',doors:'ドア閉鎖！'}
function trainRisk(a,u,v){
 if(!a||(a.kind==='doors'?personal(a).done:a.done))return false
 if(a.kind==='stamp')return Math.hypot(u-a.x,v-a.z)<2.22
 if(a.kind==='line')return Math.abs(u-a.x)<1.625
 if(a.kind==='cross')return Math.abs(v-a.z)<1.8
 if(a.kind==='crowd')return a.waves.some((w,i)=>!personal(w).done&&Math.abs(u-w.gap)>1.39&&Math.abs(-12+15*(a.t-.94*i)-v)<3.65)
 if(a.kind==='doors')return eta(u,v)>-.21
 return false
}
function beginRail(e){
 const {x,z}=bossTarget()
 const kind=railOrder[e.turn++%6]
 const a=e.rail={kind,t:0,wind:e.hp/maxHP<14/26?.515:.67,x:clamp(x,-2.8,2.8),z,from:e.x,next:0}
 e.kind=kind;e.phase='wind';cancelDodges()
 if(kind==='line')a.x=clamp(x,-2.375,2.375)
 if(kind==='crowd'){
  a.waves=Array.from({length:4},(_,i)=>({gap:i%2?0:bossRoll()<.5?-2:2,done:false}))
  sound('whistle',.59,1)
 }else if(kind==='brake'){a.wind=1.1;sound('swish',.7,.42)}
 else if(kind==='doors'){a.wind+=.58;sound('whistle',.46,.8)}
 else sound('swish',.46,.76)
 e.timer=a.wind
}
// Split at carriage rows and door motion changes. Within a piece,
// |x| - gap is convex, so any contact includes at least one endpoint.
function firstDoorContact(r,dt){
 const [u,v]=attacks.position(clock-dt),cuts=[0,1]
 if(v!==z)for(let i=1;i<8;i++){
  const t=(i+.25-v)/(z-v)
  if(t>0&&t<1)cuts.push(t)
 }
 cuts.sort((a,b)=>a-b)
 for(let i=1;i<cuts.length;i++){
  const a=cuts[i-1],b=cuts[i],row=clamp(Math.floor(v+(z-v)*(a+b)/2-.25),0,7)
  const age=r-dt-.12*row
  const touches=t=>Math.abs(u+(x-u)*t)+.18>=railGap(age+t*dt)
  let left=a
  if(touches(a))return clock-dt*(1-a)
  for(const key of [-.32,0,.18,.6,Infinity]){
   let right=Math.min(b,(key-age)/dt)
   if(right<=left)continue
   if(touches(right)){
    for(let j=0;j<30;j++){
     const mid=(left+right)/2
     if(touches(mid))right=mid
     else left=mid
    }
    return clock-dt*(1-right)
   }
   left=right
   if(left===b)break
  }
 }
 return Infinity
}
function railContact(a,r,f,dt){
 const k=a.kind
 function contact(hit,over=0){
  attacks.resolve({at:clock-over,hit})
 }
 if(k==='crowd'){
  for(const [i,w] of a.waves.entries()){
   const depth=-12+(a.t-i*.94)*15
   const [,z0]=attacks.position(clock-dt)
   const before=depth-15*dt-z0+.58,after=depth-z+.58
   if(!personal(w).done&&(before>=0||after>=0)){
    const over=before>=0?dt:dt*after/(after-before)
    const [u]=attacks.position(clock-over)
    personal(w).done=true;contact(Math.abs(u-w.gap)>1.39,over)
   }
  }

 }else if(k==='brake'){
  z=Math.max(.5,z-dt*13.2*(1-f))

 }else if(k==='doors'){
  const row=clamp(Math.floor(z-.25),0,7)
  const age=r-.12*row

  const touching=Math.abs(x)+.18>=railGap(age)
  const at=!personal(a).pending&&!personal(a).done?firstDoorContact(r,dt):Infinity
  if(at<Infinity){
   if(attacks.doorContact(at))personal(a).pending=at
   else{contact(true,clock-at);personal(a).done=true}
  }else if(personal(a).pending&&!attacks.invulnerable()){
   if(touching){attacks.cancel();contact(true)}
   else attacks.resolve({at:personal(a).pending,hit:false})
   personal(a).pending=0;personal(a).done=true
  }
 }else contact(trainRisk(a,...attacks.position(clock-r)),r)
}

function railAI(dt){
 const e=enemy
 if(e.phase==='wait')return
 if(!e.rail){
  if((e.timer-=dt)>0)return
  beginRail(e)
 }
 const a=e.rail,k=a.kind
 a.t+=dt
 const r=a.t-a.wind,f=clamp(a.t/a.wind,0,1)
 e.timer=-r
 const end=()=>{e.rail=null;e.phase='recover';e.timer=0;e.y=0;e.z=RAIL_HOME;cancelDodges();bossTarget(true)}
 if(k==='crowd'||k==='brake'||k==='doors'){
  if(k==='doors'&&r>=.12*a.next&&a.next<8){sound('door',.54,1);a.next++}
  forLiving(p=>p.incoming.railContact(a,r,f,dt))
  if(k==='crowd'&&a.t>3*.94+24/15||k==='doors'&&r>1.54)end()
  if(k==='brake'&&r>=0){end();beginRail(e)}
 }else{
  if(k==='stamp'){
   const j=clamp((f-.16)/.84,0,1),back=clamp((r-.12)/.56,0,1)
   e.x=a.from+(a.x-a.from)*j;e.z=RAIL_HOME+(a.z-RAIL_HOME)*j*(1-back)
   e.y=r<0?18.4*j*(1-j):7.4*back*(1-back)
  }else if(r<0)e.x+=(a.x-e.x)*Math.min(1,dt*boss.speed)
  if(r>=0&&!a.done){
   forLiving(p=>p.incoming.railContact(a,r,f,dt));a.done=true
   sound(k==='stamp'?'slam':'swish',.8,k==='stamp'?.86:.58)
  }
  if(k==='line'){
   const phase=r*boss.speed/5
   e.z=RAIL_HOME+(phase>=0&&phase<.48?(9-RAIL_HOME)*Math.sin(6.54*phase):0)
  }
  if(r>(k==='line'?Math.max(.86,2.4/boss.speed):.86))end()
 }
}
function railWarning(){
 const a=enemy.rail
 if(!a)return
 const r=a.t-a.wind
 const rect=(u,v,w,h)=>[[u-w,v-h],[u+w,v-h],[u+w,v+h],[u-w,v+h]].map(([px,pz])=>screen(px,pz,.06))
 const zone=(pts,color,stroke)=>{
  path(ctx,pts,color);path(ctx,[...pts,pts[0]],stroke,1.7)
 }
 if(a.kind==='crowd'){
  a.waves.forEach((w,i)=>{
   const depth=-12+(a.t-i*.94)*15
   if(!w.done&&depth>=-12)zone(rect(w.gap,depth+1,1.39,.53),'#37ffda42','#afffef')
  })
 }else if(a.kind==='doors'){
  for(let i=0;i<8;i++)if(r<i*.12){
   zone(rect(0,i+.75,4.46,.46),'#ff282b55','#ffb54a')
  }
 }else if(a.kind!=='brake'&&r<.3){
  const shape=f=>a.kind==='stamp'?Array.from({length:49},(_,j)=>screen(a.x+2.22*f*Math.sin(pi*j/24),a.z+2.22*f*Math.cos(pi*j/24),.05)):
   a.kind==='line'?rect(a.x,2,1.625*f,9*f):rect(0,a.z,4.5*f,1.8*f)
  zone(shape(1),'#ed536548','#ffba88')
  zone(shape(Math.min(1,a.t/a.wind)),'#ff2b415a','#fff5d4')
 }
}

function ai(dt){
 if(mirror)return glassAI(dt)
 if(medusa)return serpentAI(dt)
 if(wolf)return iceAI(dt)
 if(train)return railAI(dt)
 const e=enemy
 const {x,z}=bossTarget()
 const a=x-e.x,b=z-e.z,d=Math.hypot(a,b)||.001
 if(e.phase==='wait'||party&&seat&&!timeline&&e.phase==='pursue')return
 e.timer-=dt
 if(e.phase==='pursue'){
  e.angle=Math.atan2(a,b)
  e.walking=false
  if((e.plan==='sweep'||e.plan==='bite'||e.plan==='tail'&&d>4.3)&&d>3.3)e.plan=null
  if(!e.plan&&e.timer<=1e-9&&d<=8)e.plan=dragon&&!e.turn?'fire':pick(d,e.turn?e.kind:null)
  const kind=e.plan
  const proj=(e.x*a+e.z*b)/d
  const room=Math.sqrt(Math.max(0,RADIUS**2-e.x**2-e.z**2+proj**2))-proj
  // Give the ogre a runway when the player stands against the boundary.
  if(kind==='rush'&&room<7.82&&d<7.82&&Math.hypot(e.x-a/d*.2,e.z-b/d*.2)<RADIUS){
   e.walking=true
   const back=dt*boss.speed*(5.2/2.55)
   e.x-=back*a/d;e.z-=back*b/d
  }else if(d>({sky:8,tail:4.3,fire:8,bite:2.36,sweep:1.72,rush:8,jump:6}[kind]??1.72)){
   e.walking=true
   const step=Math.min(d-1.68,dt*boss.speed)
   e.x+=step*a/d;e.z+=step*b/d
  }else if(e.timer<=1e-9){
   e.turn++;e.plan=null;e.kind=kind;e.phase='wind';e.span={sky:1.45,tail:1.02,fire:1.12,bite:.68,sweep:.75,rush:.88,jump:1.28}[kind];e.timer=e.span
   cancelDodges();e.sx=e.x;e.sz=e.z;e.sn=a/d;e.cs=b/d;e.tx=x;e.tz=z;e.progress=0
   forLiving(p=>{p.incoming.state(e).resolved=false})
   e.recovery=kind==="fire"?1.38:.96
   e.length=Math.min(2*(d+2.6),room)
   if(kind==='sky'){
    planSky(e,x,z)
    sound('swish',.58,.57)
   }
  }
 }else if(e.phase==='landing'){
  e.y=4.2*Math.max(0,e.timer/.55)**2
  if(e.timer<=0){sound('slam',.51,.82);return recover(e.timer,false)}
 }else if(e.phase==='wind'){
  if(e.kind==='sky'){
   const u=clamp((clock-e.lift)/.58,0,1),blend=u*u*(3-2*u)
   e.x=e.sx+(e.ax-e.sx)*blend;e.z=e.sz+(e.az-e.sz)*blend
   e.y=4.2*u*u*(3-2*u)
   const c=e.line[e.index]
   e.angle=Math.atan2(e.tx-e.x,e.tz-e.z)
   if(e.timer<=0){
    c.at=clock+e.timer;embers.push(c)
    sound('fire',.55,1.28+e.index*.045)
    forLiving(p=>p.contact({at:c.at}));e.index++
    if(e.index===e.line.length){e.phase='landing';e.timer=.55}
    else{e.timer+=INTERVAL;e.span=INTERVAL}
   }
   return
  }
  if(e.kind==='jump'){
   const t=clamp(1-e.timer/.77,0,1)
   e.y=9*t*(1-t);e.x=e.sx+(e.tx-e.sx)*t;e.z=e.sz+(e.tz-e.sz)*t
  }
  if(e.timer<=0){
   if(e.kind!=='rush')return recover(e.timer)
   playCue('swish',.53,.5);e.phase='rush';e.timer+=e.length/SPEED
  }
 }else if(e.phase==='recover'){
  if(e.kind==='fire')forLiving(p=>p.incoming.breathContact(dt))
  if(e.timer<=1e-9){bossTarget(true);e.phase='pursue';e.timer=legacyDuration(.38)}
 }
 if(e.phase==='rush'){
  const next=Math.min(e.length,e.length-e.timer*SPEED)
  const end=clock+Math.min(0,e.timer)
  const prev=e.progress
  e.progress=next
  e.x=e.sx+e.sn*e.progress;e.z=e.sz+e.cs*e.progress
  forLiving(p=>p.incoming.rushContact(end,prev,next))
  if(e.timer<=0)recover(0,false)
 }
}
const combat=()=>clip===9||clip===8||clip>=1&&clip<=4
function clear(){
 if(kongo)releaseGuard()
 nextHit=false;resumeStage=0;counter=false;buffered=false;dx=dz=0;holding=false;request='';controls?.reset()
 if(!local)return
 document.querySelectorAll('#act button').forEach(b=>b.classList.remove('down'))
}
function resetPlayer(){
 contacts=new WeakMap()
 lancePoint=null;shockAt=guardFlashAt=-Infinity
 pending=0;previous=null
 butterflyAt=-Infinity
 higanLayers=0
 if(higan)beginHiganSkill()
 soulRemainder=traitUntil=traitBonus=0
 fight=newFight()
 wound=null
 resetShadow()
 clip=10;time=stageNo=actionAge=releaseAt=resumeUntil=0
 lock=gold=false;frost=thaw=immune=slipX=slipZ=0
 Object.assign(guardState,{held:false,start:-Infinity,contact:-Infinity,kind:'guard',spent:false,moving:false})
 riposte=false;waves.length=storms.length=0
 nextBurn=0;clear();x=z=stop=hits=damage=expires=0;heading=facing=pi;particles=[];ready=false
 yawSpeed=zoom=0;glint=1;camYaw=arenaSpec.yaw??.28;slow=0;buffered=false;hp=loadout.hp;ct=noticeEnd=bonusEnd=0;attacks.reset()
 z=arenaSpec.playerZ??0
}
function reset(){
 for(const member of players)member.reset()
 if(mirror){hallView=hallNormal=null;Object.assign(mirrorState,newGlass());enemy.hidden=false}
 if(medusa)snakeReset()
 restoreFinale()
 if(mode===2){
  if(result)window.location.reload()
  return
 }
 if(medusa)window.battleAudio?.serpentPhase(false)
 window.battleAudio?.startMusic()
 embers=[];clock=0;result=''
 Object.assign(enemy,{targetId:0,rail:null,x:spawnX,z:spawnZ,angle:-.4,hp:maxHP,phase:'wait',timer:0,flash:0,turn:0,plan:null,walking:false,y:0,kind:medusa?'snake':'sweep'})
 if(wolf)iceReset()
 foeTrail=[];$('over').hidden=true;display()
}
if(local&&!room)$('restart').onclick=$('retry').onclick=reset
function press(id,on){
 if(local)$(id).classList.toggle('down',on)
 if(kongo&&id==='evade'){guardButton(on);return}
 if(kongo&&guardState.held)return
 if(id==='hit'){
  holding=on
  if(on&&!pirate&&(clip===1||request==='evade'))counter=true
  if(on&&!result&&!riposte&&((clip===9&&stageNo<cuts.length)||request==='hit'))nextHit=true
 }
 if(!pirate&&on&&id==='tech'&&clip===1&&ct===0&&clock<bonusEnd)buffered=true
 if(on&&!result&&(id==='evade'||!ready||!combat())&&!(id==='tech'&&ct>0))request=id
}
if(local)controls=bindBattleControls({
 surface:$('stage'),pad:stick,knob,buttons:{hit:$('hit'),evade:$('evade'),tech:$('tech')},
 move(u,v){dx=u;dz=v},press,cancel:clear,
 intro(){if(!cinematic)return false;endIntro();return true}
})
let actionAge=0,releaseAt=0
function switchTo(i,blend=true){
 actionAge=releaseAt=0
 if(kasumi&&i!==8)resetShadow()
 if(i!==9&&!(request==='hit'&&!ready))nextHit=false
 if(i===1||i===8||i===9)resumeStage=0
 if(local){select(i,blend);playing=false}
 else if(!kongo&&!higan&&!pirate&&(!heavyHero&&!kasumi||i===1))samples[i]??=playerMotion().sample(i===10?12:i)
 clip=i;time=0;stageNo=i===9?1:0
}
// Newly formed pillars also displace stationary players. Resolve contact
// along the surface, searching around the rim if another pillar blocks it.
function resolveIce(){
 if(kasumi&&shadow.cross&&!shadow.landed)return
 const walls=enemy.ice
 const clearAt=(a,b)=>a*a+b*b<=RADIUS*RADIUS&&!walls.some(q=>q.radius&&q.size>.01&&Math.hypot(a-q.x,b-q.z)<iceContactRadius(q)-.0001)
 for(const p of walls){
  if(!p.radius||p.size<=.01)continue
  const d=iceContactRadius(p),dx=x-p.x,dz=z-p.z
  if(Math.hypot(dx,dz)>=d-.0001)continue
  const dir=Math.atan2(dx,dz)
  for(let i=0;i<=64;i++){
   const a=dir+Math.ceil(i/2)*(i%2?-1:1)*pi/32
   const u=p.x+Math.sin(a)*d,v=p.z+Math.cos(a)*d
   if(clearAt(u,v)){x=u;z=v;return}
  }
  // A fully surrounded pillar can occur in the middle of a dash trail.
  for(let l=.16;l<10;l+=.16)for(let i=0;i<32;i++){
   const a=dir+i*pi/16,u=x+l*Math.sin(a),v=z+l*Math.cos(a)
   if(clearAt(u,v)){x=u;z=v;return}
  }
 }
}
function move(u,v){
 if(mirror&&personal(mirrorState).bound>clock)return
 if(kasumi&&shadow.cross&&!shadow.landed)return
 if(wolf&&Math.hypot(u,v)>.22){
  const n=Math.ceil(Math.hypot(u,v)/.22)
  for(let i=0;i<n;i++)move(u/n,v/n)
  return
 }
 if(train){[x,z]=fieldPoint(x+u,z+v);return}
 x+=u;z+=v
 if(!enemy.y&&enemy.phase!=='rush'&&!(medusa&&(enemy.hidden||sn.slither||sn.label==='蛇牢')))for(let p of [enemy]){
  let a=x-p.x,b=z-p.z,l=Math.hypot(a,b)
  if(l<.0001){a=enemy.sn||0;b=enemy.cs??1;l=1}
  if(l<1.31){x=p.x+1.31*a/(l||1);z=p.z+1.31*b/(l||1)}
 }
 ;[x,z]=fieldPoint(x,z)
 if(medusa)pushStone()
 if(wolf)resolveIce()
}
const attackScale=kasumi?.9:1
function impact(value,radius,all,hitStop=(all||kasumi)?0:.038,source='',origin=null){
 if(result||mirror&&mirrorState.flip>clock||medusa&&sn.transition)return
 const raw=value*attackScale

 // Melee uses its original arc. Ranged single hits already resolved their
 // collision in flight, while a tornado pulses around its own fixed center.
 if(enemy.kind==='sky'&&(enemy.phase==='wind'||enemy.phase==='landing'))return
 const targets=mirror&&Number.isFinite(radius)
  ? [...mirrorState.adds,...(mirrorState.targets.length?mirrorState.targets:[enemy])]
  : [aimTarget()]
 for(const p of targets){
  if(p.hidden||p.y>1.15)continue
  const ox=origin?.x??x,oz=origin?.z??z
  const point=mirror&&p.wall!=null?panePoint(p,ox,oz):p
  const u=point.x-ox,v=point.z-oz,l=Math.hypot(u,v)
  if(l>radius||!all&&(u*Math.sin(heading)+v*Math.cos(heading))<.13*l)continue
  if(mirror&&p.wall!=null){
   // Each Kongo basic hit breaks at least one quarter of a pane.
   if(source==='thrust')strikeMirror(p,Math.max(raw,p.max/4),ox,oz,hitStop)
   else strikeMirror(p,raw,ox,oz)
   continue
  }
  const hit=balanced?Levels.damage(attackStats(source,p),boss,raw/20):{value:Math.round(raw+loadout.atk)}
  if(source==='storm')windTrait()
  value=mirror&&p===enemy&&mirrorState.down>clock?Math.round(hit.value*1.5):hit.value
  const heavy=raw>=64
  if(hit.critical)sound('critical',.95,1+.025*(hits%3))
  sound('slice',hit.critical?.28:heavy?.94:all?.58:.76,heavy?.88:all?1.16+.07*(hits%3):value===32?1.08:1.21)
  if(heavy)sound('slam',.29,1.4)
  // Compute the same hit, absorption, hit stop and score on each seat.
  // Only the host commits the change to shared HP.
  const floor=mirror&&p===enemy&&!mirrorState.inverted?Math.floor(maxHP/2):medusa&&sn.queen&&!sn.angry?Math.ceil(queenHP/2):0
  const remaining=Math.max(floor,p.hp-value),dealt=p.hp-remaining
  if(timeline&&p!==enemy){
   glassEvent([1,p.id,dealt])
   addImpact(p,hit,raw,value)
   stop=legacyDuration(hitStop)
   continue
  }
  if(!party||!seat)p.hp=remaining
  p.flash=clock+.14;stop=legacyDuration(hitStop)
  absorbSoul(dealt,source)
  fight.damage+=dealt
  fight.peak=Math.max(fight.peak,value)
  if(clock>expires)hits=damage=0
  hits++;damage+=value;expires=clock+2.2
  if(local){$('hits').textContent=hits;$('damage').textContent='　'+damage+' ダメージ'}
  addImpact(p,hit,raw,value)
  if(!p.hp&&p!==enemy){breakDouble(p);continue}
  if(!p.hp&&(!medusa||sn.queen))finish('勝利')
 }
}
// The blade arcs follow a fixed bearing after launch. Sweep the full frame's
// displacement in enemy-relative space, including the conductor's dash.
const waterRelease=1.56
function shoot(water=false){
 waves.push({x,z,u:Math.sin(heading),v:Math.cos(heading),d:0,ex:aimTarget().x,ez:aimTarget().z,shot:true,water,riposte:riposte&&gold&&!water})
 sound(water?'fire':'slam',water?.78:.64,water?1.32:1.65)
 sound('swish',water?.68:.28,water?.8:1.6)
}
function releaseWave(i){
 waves.push({x,z,u:Math.sin(heading),v:Math.cos(heading),i,d:0,ex:aimTarget().x,ez:aimTarget().z})
 sound('swish',.36,1.38-.2*i)
}
function fly(dt){
 const enemy=aimTarget()
 for(let j=waves.length-1;j>=0&&!result;j--){
  let w=waves[j],range=w.shot?16:11,step=Math.min(range-w.d,dt*(w.water?17:w.shot?34:19))
  let a=w.x-w.ex,b=w.z-w.ez
  w.x+=step*w.u;w.z+=step*w.v;w.d+=step
  if(mirror&&mirrorState.targets.length){
   const p=paneAt(w.x,w.z,w.water?1.54:1.08)
   if(p){
    waves.splice(j,1)
    strikeMirror(p,w.shot?(w.water?225:46):[32,38,64][w.i]*.95,w.x,w.z)
    continue
   }
   if(enemy.wall!=null){if(w.d>=range)waves.splice(j,1);continue}
  }
  w.ex=enemy.x;w.ez=enemy.z
  let du=w.x-w.ex-a,dv=w.z-w.ez-b
  let t=clamp(-(a*du+b*dv)/(du*du+dv*dv||1),0,1)
  if(Math.hypot(a+du*t,b+dv*t)<=(w.water?1.54:1.08)&&enemy.y<=1.15&&!(enemy.kind==='sky'&&['wind','landing'].includes(enemy.phase))){
   waves.splice(j,1)
   impact(w.shot?(w.water?225:46):[32,38,64][w.i]*.95,Infinity,true,0,w.riposte?'riposte':'')
  }else if(w.d>=range)waves.splice(j,1)
 }
}
function drawWaves(list=waves){
 for(let w of list){
  let [,,k,depth]=screen(w.x,w.z,1)
  if(depth<1.8)continue
  if(w.shot){
   const pos=d=>screen(w.x-w.u*d,w.z-w.v*d,1.47)
   const [a,b]=pos(0)
   ctx.save();ctx.globalCompositeOperation='lighter'
   for(const [width,color] of (w.water?[[.38,'#128fff66'],[.18,'#43eeffcc']]:[[.09,'#ff8b2788'],[.032,'#fff9ca']])){
    path(ctx,[pos(Math.min(w.d,1.6)),pos(0)],color,Math.max(1,width*k))
   }
   if(w.water)waterOrb(a,b,k*.34,w.d)
   ctx.restore();continue
  }
  drawWindWave(w,k)
 }
}
// Screen-space ink on the projected flight plane. Phase is distance-based,
// so the whole wake freezes on hit stop and follows render interpolation.
function drawWindWave(w,k){
 const finisher=w.i===2,tilt=[-.52,.52,.05][w.i]
 const span=(finisher?1.6:1.19)*Math.min(1,.42+w.d*.72)
 const phase=w.d*2.7+w.i*2,fade=Math.min(1,(11-w.d)*.75)
 const wake=Math.min(1,w.d*.86),power=finisher?1.24:1
 function point(q,lag=0,rise=0){
  const across=q*span,back=.82*q*q+lag
  return screen(w.x-w.v*across-w.u*back,w.z+w.u*across-w.v*back,1+q*tilt+rise)
 }
 // Shared pointed ends and a translucent emerald belly behind the white edge.
 const rim=[],body=[],light=[],core=[]
 for(let j=0;j<=32;j++){
  const q=j/16-1,s=(1-q*q)*power
  rim.push(point(q,0,.09*s))
  body.push(point(q,s*(.76+.09*Math.sin(phase+q*8)),-.19*s))
  light.push(point(q,.36*s,-.095*s))
  core.push(point(q,.096*s,.022*s))
 }
 ctx.save()
 ctx.globalAlpha=fade
 ctx.lineJoin='round'
 path(ctx,rim.concat(body.reverse()),'#006c54bf')
 path(ctx,rim.concat(light.reverse()),'#00d58fd9')
 ctx.globalCompositeOperation='lighter'
 path(ctx,rim.concat(core.reverse()),'#b8ffbfde')
 ctx.shadowBlur=Math.min(15,k*.12);ctx.shadowColor='#27ffb0'
 path(ctx,rim,'#eaffda',Math.max(1.4,k*.018*power))
 ctx.shadowBlur=0
 // Split the slipstream into tapered filaments curling away from either tip.
 for(let i=0;i<(finisher?6:4);i++){
  const sign=i%2?1:-1,band=i>>1,outer=[],inner=[]
  for(let j=0;j<=16;j++){
   const u=j/16,swirl=Math.sin(phase+u*5+band*2.4+sign)
   const q=sign*(1-.035*band-u*(1.44-.26*band)+u*.046*swirl+(band===2?.06*sign*u:0))
   const lag=(.23+.34*band+u*.56+.14*swirl)*u*wake
   const y=u*(.15*swirl+(band===2?.19*sign:-.13))
   const width=Math.sin(Math.PI*u)*(.026+band*.009)*power
   outer.push(point(q,lag,y))
   inner.push(point(q,lag+width,y-width))
  }
  path(ctx,outer.concat(inner.reverse()),['#83ffe8dc','#45fdb796','#e2ff96c0'][band])
 }
 // Tiny tumbling leaves and glints peel off into the wake.
 for(let i=0;i<(finisher?23:15);i++){
  const age=(i*.618034+w.d*.39)%1,a=i*17+phase*.7
  const q=Math.sin(i*41+w.i)*(.79+.28*age)
  const tail=wake*age*1.56,h=age*(.34*Math.sin(i*13)+.16*Math.sin(a))
  const [x0,y0,,depth]=point(q,tail,h)
  if(depth<.55)continue
  const size=Math.max(1.3,k*.06)*power*Math.sin(Math.PI*age)*wake
  const dx=size*Math.cos(a),dy=size*Math.sin(a)
  ctx.globalAlpha=fade*(1-age*.7)
  path(ctx,[[x0-dx,y0-dy],[x0+dy*.41,y0-dx*.41],[x0+dx,y0+dy],[x0-dy*.17,y0+dx*.17]],i%4?'#84ffc9':'#ffec7c')
  if(i%4===0){
   path(ctx,[[x0-size,y0],[x0+size,y0]],'#eaffb9',1)
   path(ctx,[[x0,y0-size*1.6],[x0,y0+size*1.6]],'#ffface',1)
  }
 }
 ctx.restore()
}
const storms=[]
function cast(){
 storms.push({x,z,u:Math.sin(heading),v:Math.cos(heading),age:0,d:0,hit:null,count:0,ex:aimTarget().x,ez:aimTarget().z})
 sound('swish',.85,.61)
}
function whirl(dt){
 const enemy=aimTarget()
 for(let j=storms.length-1;j>=0&&!result;j--){
  const w=storms[j],grounded=enemy.y<=1.15&&!(enemy.kind==='sky'&&['wind','landing'].includes(enemy.phase))
  w.age+=dt
  if(w.hit===null){
   const step=Math.min(14-w.d,dt*13),a=w.x-w.ex,b=w.z-w.ez
   const dx=w.u*step+w.ex-enemy.x,dz=w.v*step+w.ez-enemy.z
   const k=clamp(-(a*dx+b*dz)/(dx*dx+dz*dz||1),0,1)
   w.ex=enemy.x;w.ez=enemy.z
   const pane=mirror&&mirrorState.targets.length&&paneAt(w.x+w.u*step,w.z+w.v*step,1.12)
   if(pane){
    w.hit=w.age;w.x+=step*w.u;w.z+=step*w.v;sound('slam',.38,.83)
   }else if(enemy.wall==null&&grounded&&Math.hypot(a+k*dx,b+k*dz)<=1.12){
    w.hit=w.age;w.x=enemy.x;w.z=enemy.z;sound('slam',.38,.83)
   }else{
    w.d+=step;w.x+=step*w.u;w.z+=step*w.v
    if(w.d>=14)storms.splice(j,1)
    continue
   }
  }
  const elapsed=w.age-w.hit
  while(w.count<7&&elapsed+1e-6>=w.count*.17&&!result){
   w.count++
   impact(w.count===7?72:22,1.95,true,0,'storm',w)
  }
  if(elapsed>1.31)storms.splice(j,1)
 }
}
function drawStorms(list=storms){
 for(const w of list){
  let [, ,k,depth]=screen(w.x,w.z,1)
  if(depth<1.7)continue
  const locked=w.hit!==null,age=w.age,elapsed=age-w.hit
  const power=Math.min(1,.25+age*6,locked?(1.31-elapsed)*4:(14.8-w.d)*.5)
  const size=power*(locked?1.45+.09*Math.sin(elapsed*37):.86)
  function spiral(t,a,r){
   let d=size*(.22+t*t*.86+.08*Math.sin(7*t+age*9))*r
   return screen(w.x+Math.sin(a)*d+.15*t*Math.sin(age*9),w.z+Math.cos(a)*d,.05+t*size*2.7)
  }
  ctx.save();ctx.globalAlpha=.93*power;ctx.globalCompositeOperation='lighter'
  for(let i=0;i<6;i++){
   let edge=[],inside=[]
   for(let j=0;j<=48;j++){
    const t=j/48,a=t*10+age*14+i*pi/3
    edge.push(spiral(t,a,1))
    inside.unshift(spiral(t,a+.19*Math.sin(pi*t),.76))
   }
   path(ctx,edge.concat(inside),i%2?'#32eba434':'#56fce54d')
   path(ctx,edge,i%2?'#c7ffdfbc':'#56efb396',clamp(k*.012,1,4))
  }
  for(let i=0;i<40;i++){
   const t=(i*.619+age*.92)%1,a=age*8+i*44
   path(ctx,[spiral(t,a,1.5),spiral(t+.026,a+.19,1.56),spiral(t+.045,a+.36,1.48),spiral(t+.014,a+.22,1.42)],i%4?'#95ffbdae':'#ffe276')
  }
  for(let i=0;i<3;i++){
   const r=size*(.55+((age*2+i/3)%1)*.79)
   path(ctx,Array.from({length:45},(_,j)=>screen(w.x+r*Math.sin(j*pi/22),w.z+r*Math.cos(j*pi/22),.06)),'#afffbb99',1.5)
  }
  ctx.restore()
 }
}
function attackStart(walking,u,v,skill=false){
 const target=aimTarget(),a=target.x-x,b=target.z-z
 lock=Math.hypot(a,b)<=(ranged?(skill?14:11):TARGET)&&target.y<1.15&&!(enemy.kind==='sky'&&enemy.phase==='wind')
 heading=!walking||lock?Math.atan2(a,b):Math.atan2(u,v)
 if(skill)ct=loadout.ct
 if(higan&&skill)beginHiganSkill()
 if(kasumi&&skill){resetShadow();heading=Math.atan2(a,b)}
 const resume=!skill&&resumeStage&&clock<=resumeUntil?resumeStage:0
 switchTo(skill?8:9)
 if(resume){
  stageNo=resume+1
  time=chainEnd[resume-1]
 }
}
// All players sample controls at the same instant. Integration and
// projectile updates see the same end time; the boss ticks once per step.
function update(dt){
 if(!admitted||result)return
 const flipping=mirror&&mirrorState.flip>clock
 for(const p of players)p.beginStep(dt,flipping)
 if(solo&&intent.active){
  const slowed=Math.min(dt,slow)
  slow-=slowed;dt-=slowed*(1-SLOW_RATE)
 }
 clock+=dt
 for(const p of players)if(!result)p.advanceAction(dt)
 if(timeline)prepareBossStep()
 if(!flipping&&!result)ai(dt)
 if(timeline)finishBossStep()
 for(const p of players)p.finishStep(dt)
 if(embers.length&&(intent.active||!solo))forLiving(p=>p.incoming.burn())
 if(local&&intent.active){
  for(const [j,pip] of [...$('pips').children].entries())pip.classList.toggle('lit',j<stageNo)
 }
 display()
}
let actionLimit=1
const intent={active:false,u:0,v:0,walking:false}
function beginStep(dt,flipping){
 intent.active=false
 if(!solo&&!hp)return
 if(!flipping){
  if(enemy.phase!=='wait')fight.seconds+=dt
  attacks.track(clock,x,z)
 }
 if(flipping||medusa&&(clock<personal(sn).stone||sn.transition)||wolf&&clock<thaw){
  if(kongo)releaseGuard()
  ct=Math.max(0,ct-dt);request='';holding=false;return
 }
 intent.active=true
 if(!ready){if(local)for(let i of (kongo||higan?[]:kasumi?[1]:pirate?[]:heavyHero?[1]:[9,11,8,1,5]))if(!cache[i])cache[i]=M.sample(i);switchTo(10,false);ready=true}
 let u=dx,v=dz
 const len=Math.hypot(u,v),walking=len>.16
 if(walking){
  const a=u/len,b=v/len
  u=a*Math.cos(camYaw)+b*Math.sin(camYaw);v=b*Math.cos(camYaw)-a*Math.sin(camYaw)
 }
 if(enemy.phase==='wait'&&(walking||request)){fight.seconds+=dt;enemy.phase='pursue';enemy.timer=train?1.5:.72}
 if(kongo&&guardState.held){
  if(request==='evade'){
   if(clip===8&&time<lanceRelease)ct=0
   heading=facing;stop=0;resumeStage=0;counter=buffered=holding=false
   switchTo(10)
   sound('slam',.45,.8)
  }
  guardState.moving=walking
 }else if(pirate&&riposte&&clip===1&&time>=.25){
  switchTo(9);stageNo=3;time=1.26;lock=true
 }else if(pirate&&request==='evade'&&clip!==1&&!riposte){
  if(clip===8&&time<waterRelease)ct=0
  attacks.input();counter=buffered=false
  heading=Math.atan2(aimTarget().x-x,aimTarget().z-z)
  sound('swish',.54,1.24);switchTo(1);stop=0
 }else if(!kongo&&!pirate&&request==='evade'&&clip!==1&&!(kasumi&&shadow.cross&&time<1.26)){
  // A dodge can interrupt a cut. Judge at input, before the evasion moves the player.
  attacks.input();counter=counter||holding;buffered=false
  if(walking)heading=Math.atan2(u,v)
  else if(train)heading=enemy.kind==='doors'?pi:x>0?-pi/2:pi/2
  else heading=Math.atan2(aimTarget().x-x,aimTarget().z-z)+Math.PI/2
  sound('swish',.34,1.32);switchTo(1);stop=0
 }else if(!combat()||clip===1&&time>=.20&&(counter||buffered)){
  if(counter){request='hit';counter=false}
  if(buffered){request="tech";buffered=false;counter=false}
  if(walking)heading=Math.atan2(u,v)
  if(request==='hit'||request==='tech'&&ct<=0){
   attackStart(walking,u,v,request==='tech')
  }else{
   if(!walking&&!(medusa&&sn.label==='石化の魔眼'))heading=Math.atan2(aimTarget().x-x,aimTarget().z-z)
   if(clip!==(walking?11:10))switchTo(walking?11:10)
  }
 }
 request=''
 ct=Math.max(0,ct-dt)
 glint+=dt
 intent.walking=walking;intent.u=u;intent.v=v
}
function advanceAction(dt){
 if(!intent.active)return
 const {walking,u,v}=intent
 if(stop>1e-9){stop=Math.max(0,stop-dt)}
 else if(combat()){
  actionAge+=dt
  const old=time,limit=kongo?(clip===8?3.2:kongoEdges.at(-1)):higan?(clip===1?.52:clip===8?higanCast.duration:higanTiming.comboDuration):kasumi&&clip>=8?(clip===9?1.46:shadow.cross?1.58:1.01):pirate?(clip===1?.54:clip===8?2.65:2.94):heavyHero&&clip===9?4.39:heavyHero&&clip===8?2.55:playerMotion().clips[clip][2]
  actionLimit=limit
  const rate=kongo&&clip===9?kongoTempo.combo:higan?1:pirate?(clip===1?1:Mariner.speed):clip===8&&!ranged&&!heavyHero&&!kongo?2:1
  let next=Math.min(kasumi?kasumiTime(time,dt):time+dt*rate,limit)
  if(clip===9&&stageNo<cuts.length){
   let edge=chainEnd[stageNo-1]
   if(next>=edge){
    if(nextHit||holding||riposte){stageNo++;nextHit=false;releaseAt=0}
    else next=edge
   }
  }
  const custom=kongo||higan||pirate||(kasumi||heavyHero)&&clip>=8
  const prev=custom?null:rootAt(old)
  time=next
  let travel=custom?0:rootAt(time).sub(prev).multiplyScalar(local?s:playerMotion().S).z
  if(kongo){
   travel=kongoTravel(old)
  }else if(higan){
   travel=updateHigan(old)
  }else if(kasumi&&custom){
   travel=updateKasumi(old,dt)
  }else if(pirate){
   const gap=Math.hypot(aimTarget().x-x,aimTarget().z-z)
   const melee=clip===9&&stageNo<=2
   if(gap>.01&&gap<=(melee?TARGET:16))heading=Math.atan2(aimTarget().x-x,aimTarget().z-z)
   if(melee){
    const end=cuts[stageNo-1]
    if(old<end&&gap<=TARGET){
     const step=Math.min(time,end)-old
     travel=Math.min(step*10,Math.max(0,gap-1.55)*step/(end-old))
    }
   }
   if(clip===8&&old<waterRelease&&time>=waterRelease)shoot(true)
  }else if(custom){
   const end=clip===8?.66:cuts[stageNo-1]
   const gap=Math.hypot(aimTarget().x-x,aimTarget().z-z)
   if(old<end&&lock&&gap<=TARGET+.5){
    heading=Math.atan2(aimTarget().x-x,aimTarget().z-z)
    const dtStep=Math.min(time,end)-old
    travel=Math.min(dtStep*9,Math.max(0,gap-1.79)*dtStep/(end-old))
   }else if(!lock&&clip===9&&old<end)travel=Math.min(time-old,Math.max(0,time-end+.25)) * 1.8
   if(clip===8&&old<.19&&time>=.19)sound('fire',.65,1.17)
  }else if(ranged&&clip===8){
   if(old<.4&&lock)heading=Math.atan2(aimTarget().x-x,aimTarget().z-z)
   travel=Math.min(travel,Math.max(0,Math.hypot(aimTarget().x-x,aimTarget().z-z)-1.42))
   if(old<.35&&time>=.35)sound('swish',.52,.85)
   if(old<.56&&time>=.56)cast()
  }else if(ranged&&clip===9){
   const gap=Math.hypot(aimTarget().x-x,aimTarget().z-z)
   if(gap<=11&&gap>.01)heading=Math.atan2(aimTarget().x-x,aimTarget().z-z)
   travel=Math.min(Math.max(0,gap-1.46),Math.max(0,travel)*.22)
  }else if(lock&&(clip===9||clip===8)){
   const gap=Math.hypot(aimTarget().x-x,aimTarget().z-z)
   const end=clip===8?.416:[0,14/60,40/60,70/60][stageNo]
   if(old<end&&gap<=TARGET+.3){
    heading=Math.atan2(aimTarget().x-x,aimTarget().z-z)
    const step=Math.min(next,end)-old
    const extra=Math.min(step*(clip===8?9.6:16),Math.max(0,gap-1.52)*step/(end-old))
    travel=Math.min(Math.max(0,gap-1.4),travel+extra)
   }
  }
  move(travel*Math.sin(heading),travel*Math.cos(heading))
  if(!pirate&&(clip===9||clip===8&&!ranged&&!kasumi)){
   const cues=clip===9?cuts:heavyHero?[.75,1.25,1.66]:skillHits
   for(const [i,t] of cues.entries()){
    const wind=t-(clip===9?.105:.17)
    if(old<wind&&time>=wind)sound('swish',clip===9?.62:.46,heavyHero?.71:i===cues.length-1?.88:1.05+.12*(i%2))
   }
  }
  if(clip===9){
   for(let [i,t] of cuts.entries()){
    if(pirate&&i<2&&old<t-.11&&time>=t-.11)sound('swish',.68,1.1)
    if(old<t&&time>=t)kongo?impact([32,38,44,46,86][i]*.7,i===2?1.98:2.95,false,(i===4?2:1)/30,'thrust'):higan?impact([53,60,95][i],2.72,false,i===2?.12:.075):kasumi?impact([21,26,23,30,42][i],2.14,false):pirate?(i<2?impact([38,44][i],2.13,false):shoot()):heavyHero?impact([72,88,138][i],2.68,false,i===2?.12:.08):ranged?releaseWave(i):impact([32,38,64][i],1.93,false)
   }
  }
  if(riposte&&clip===9&&time>=cuts[3])riposte=false
  if(clip===8&&!ranged&&!pirate&&!kasumi&&!kongo)for(let t of skillHits)if(old<t&&time>=t){
   if(higan)impact(higanCast.power,higanCast.radius,false,.16,'scythe')
   else if(heavyHero){
    const final=t===skillHits.at(-1)
    impact(final?96:38,2.76,true,final?.14:.055)
   }else impact(t>2?80:28,2.18,true)
  }
  const atEdge=clip===9&&stageNo<cuts.length&&time>=chainEnd[stageNo-1]
  // Preserve the former recovery length without reducing the input or
  // contact sampling rate. A combo can still chain during the final half-tick.
  if((time>=limit-1e-8||atEdge)&&!releaseAt)releaseAt=legacyDuration(actionAge)
  if((time>=limit-1e-8||atEdge)&&actionAge+1e-8>=releaseAt){
   resumeStage=atEdge?stageNo:0
   resumeUntil=clock+.14
   riposte=false;switchTo(walking?11:10)
  }
 }else{
  time=(time+dt*(kongo&&clip===11?kongoTempo.walk:1))%(kongo?(clip===11?1.16:3.2):higan?(clip===11?1.6:3):pirate?(clip===11?.54:4):heavyHero?(clip===11?1/.6:5):clip===10&&ranged?5:playerMotion().clips[clip][2])
  if(wolf&&enemy.zones.some(p=>onGlaze(p,x,z))){
   const blend=1-Math.exp(-dt*(walking?1.25:.52))
   slipX+=((walking?u:0)-slipX)*blend;slipZ+=((walking?v:0)-slipZ)*blend
   const speed=runSpeed();move(slipX*speed*dt,slipZ*speed*dt)
  }else if(walking){slipX=u;slipZ=v;const speed=runSpeed();move(u*speed*dt,v*speed*dt)}
 }
 if(kongo)updateLance()
}
function finishStep(dt){
 attacks.stepAt=Infinity
 if(!intent.active)return
 if(waves.length)fly(dt)
 if(storms.length)whirl(dt)
 if(!local)turnPlayer(dt)
}
// Keep the input basis and camera bearing together on the fixed simulation tick.
// Camera positions in this game are relative to the player, not the arena.
let hallView=null,hallNormal=null
function hallShot(){
 const g=mirrorState
 if(g.flip>clock||enemy.phase==='wait')return null
 const gate=g.events.find(q=>q.kind==='渡')||
  g.flashes.find(q=>q.kind==='渡'&&clock-q.at<.24)
 if(gate)return {kind:'gate',target:gate}
 if(g.targets.length)return {kind:'ritual',target:g.targets[0]}
 const ray=g.events.find(q=>q.legs)||g.flashes.find(q=>q.legs&&clock<q.endAt+.18)
 if(ray)return {kind:'beam',target:ray}
 return null
}
function hallBearing(shot,dt){
 const {kind,target:p}=shot
 let yaw=camYaw
 if(kind==='gate'){
  // Show the image on the actual wall, even if the fighter is right beside it.
  const a=9.49*p.n-x,b=9.49*p.m-z
  yaw=Math.atan2(-a-1.6*p.n,-b-1.6*p.m)
 }else if(kind==='ritual'){
  const radius=Math.hypot(x,z)
  if(radius>2.2)yaw=Math.atan2(-x,-z)
  else if(!hallView||hallView.kind!=='ritual')yaw=Math.atan2(-p.n,-p.m)
  else yaw=hallView.bearing
 }
 const diff=Math.atan2(Math.sin(yaw-camYaw),Math.cos(yaw-camYaw))
 const gate=kind==='gate',limit=gate?10:4.2
 camYaw+=clamp(diff*(1-Math.exp(-dt*(gate?12:6))),-dt*limit,dt*limit)
 yawSpeed=0
 return yaw
}
function hallFrame(shot,bearing,dt,normal){
 if(!shot&&!hallView){hallNormal=normal;return normal}
 const sn=Math.sin(camYaw),cs=Math.cos(camYaw),aspect=W/H
 let dest=normal
 if(shot){
  const {kind,target:p}=shot
  if(kind==='ritual'){
   // Follow the fighter outwards from the centre, independent of target changes.
   const r=Math.hypot(x,z),span=Math.max(9.8,Math.min(12.5,r+2.15))
   const pitch=aspect<.8?.81:.72
   dest={mx:0,mz:0,y:1.23,pitch,d:span/Math.cos(pitch)}
  }else if(kind==='gate'){
   const a=9.49*p.n-x,b=9.49*p.m-z,gap=Math.hypot(a,b)
   dest={mx:a*.54,mz:b*.54,y:1.57,pitch:.31+.21*clamp(gap/14,0,1),d:8.8+.65*gap}
  }else{
   // Keep the local dodge lane readable instead of fitting distant bounces.
   dest={mx:-x*.22,mz:-z*.22,y:1,pitch:1.03,d:aspect<.8?23:20}
  }
  const c=Math.cos(dest.pitch),s=Math.sin(dest.pitch)
  function fit(px,pz,h,pad){
   const a=px-x-dest.mx,b=pz-z-dest.mz
   const along=a*sn+b*cs,side=a*cs-b*sn,up=h-dest.y
   const depth=along*c+up*s
   dest.d=Math.max(dest.d,depth+Math.max((Math.abs(side)+pad)/aspect,Math.abs(up*c-along*s)+pad)*2.86)
  }
  if(kind==='gate'){
   fit(p.n*11,p.m*11,.28,1.1);fit(p.n*11,p.m*11,3.6,1.1)
   if(p.from&&clock-p.start<p.enter)fit(p.from[0],p.from[1],1.6,.75)
  }
  fit(x,z,0,.7);fit(x,z,2.2,.7)
  dest.d=Math.min(84,dest.d)
 }
 const prev=hallView||hallNormal||normal
 const f=1-Math.exp(-dt*(shot?.kind==='gate'?11:shot?6.8:6))
 const view={kind:shot?.kind,fromGate:shot?shot.kind==='gate':prev.fromGate,bearing,exit:shot?0:(prev.exit||0)+dt}
 for(const key of ['mx','mz','y','pitch','d'])view[key]=prev[key]+(dest[key]-prev[key])*f
 hallNormal=normal
 hallView=view.exit>.95?null:view
 return hallView||normal
}
function cameraSetup(dt){
 W=innerWidth;H=innerHeight
 if(train){
  const mobile=W/H<.88
  camYaw=0;D=mobile?11:8
  camera.clearViewOffset();camera.fov=mobile?67:60;camera.aspect=W/H;camera.far=170;camera.updateProjectionMatrix()
  camera.position.set(-x*.34,mobile?7.7:5.7,mobile?9.3:6.4)
  camera.lookAt(-x*.56,1.35,mobile?-6:-5.2);camera.updateMatrixWorld()
  F=H/(2*Math.tan(camera.fov*pi/360));return
 }
 const exchange=medusa&&enemy.serpent.swap&&enemy.serpent.exchange
 const cage=medusa&&enemy.serpent.label==='蛇牢'&&enemy.serpent.motion
 const stationary=exchange||cage
 const shot=mirror&&hallShot()
 // Keep both normal zoom and the return blend independent of nearby doubles.
 const crossing=shot?.kind==='gate'
 let focus=crossing?shot.target:hallView?.fromGate&&!shot?enemy:aimTarget()
 if(stationary){
  const p=stationary
  const u=clamp(exchange?(clock-enemy.serpent.swap)/p.duration:(clock-p.at)/1.06,0,1)
  const f=u*u*(3-2*u)
  focus=exchange?{x:p.x+(p.tx-p.x)*f,z:p.z+(p.tz-p.z)*f}:
   {x:p.fromX+(p.x-p.fromX)*f,z:p.fromZ+(p.z-p.fromZ)*f}
  yawSpeed=0
 }
 const a=focus.x-x,b=focus.z-z,gap=Math.hypot(a,b)
 // Hold the entry bearing during the entire summon. Only player translation
 // affects the camera until the real wolf has landed.
 const lockedPack=wolf&&enemy.kind==='pack'&&enemy.phase!=='recover'
 if(lockedPack){
  if(!packStart)packStart={pos:camera.position.clone(),q:camera.quaternion.clone(),yaw:camYaw}
  yawSpeed=0;camYaw=packStart.yaw
  packView=Math.min(1,packView+dt/.52)
  const mix=packView*packView*(3-2*packView),distance=W/H<.8?15.5:12.6,pitch=.38
  camera.clearViewOffset();camera.fov=48;camera.aspect=W/H;camera.far=115;camera.updateProjectionMatrix()
  const horizontal=distance*Math.cos(pitch)
  camera.position.set(horizontal*Math.sin(camYaw),1.24+distance*Math.sin(pitch),horizontal*Math.cos(camYaw))
  camera.rotation.set(-pitch,camYaw,0,'YXZ')
  camera.position.lerp(packStart.pos,1-mix);camera.quaternion.slerp(packStart.q,1-mix)
  camera.updateMatrixWorld();F=H/(2*Math.tan(24*pi/180));return
 }
 if(packStart){
  packStart=null;packView=1
 }
 const oldPos=packView?camera.position.clone():null,oldQuat=packView?camera.quaternion.clone():null
 // Offset the sight line to keep both silhouettes readable up close.
 const portrait=W/H<.8
 const aerial=enemy.kind==='sky'?enemy.y/4.2:0
 const bearing=shot?hallBearing(shot,dt):camYaw
 const desired=shot||stationary||gap<.55?camYaw:Math.atan2(-a,-b)+(portrait?Math.max(.25,1.18-gap*.17)*(1-aerial)+.11*aerial:1.03)
 let change=Math.atan2(Math.sin(desired-camYaw),Math.cos(desired-camYaw))
 const passing=enemy.kind==='rush'&&(enemy.phase==='rush'||enemy.phase==='recover')
 // Preserve the chosen rotation past the +/- pi boundary.
 if(Math.abs(change)>2.65&&change*yawSpeed<0&&Math.abs(yawSpeed)>.55)change-=Math.sign(change)*2*pi
 const limit=passing?3.13:3.95
 const goal=clamp(change*(passing?4.7:6.2),-limit,limit)
 yawSpeed+=(goal-yawSpeed)*(1-Math.exp(-dt*(passing?8:15)))
 camYaw+=dt*yawSpeed
 const sn=Math.sin(camYaw),cs=Math.cos(camYaw)
 const lateral=Math.abs(a*cs-b*sn),depth=Math.abs(a*sn+b*cs)
 let incline=.265+Math.min(.37,gap*.036)+aerial*.13
 const fit=Math.max(6.65+.9*gap,(1.22*lateral+2.32)*H/W+.4*depth)
 // Release the wide framing gradually after the pass.
 zoom=zoom>fit?fit+(zoom-fit)*Math.exp(-dt*(passing?4:8)):fit
 D=Math.min(49,zoom)+(medusa?2:0)+(dragon?2.35:0)
 const leapAge=medusa&&enemy.serpent.label==='地穿ち'?clock-enemy.serpent.begin:0
 const leap=Math.sin(pi*.5*clamp(Math.min((leapAge-2.36)/.91,(5.54-leapAge)/.94),0,1))**2
 const liftAge=medusa&&enemy.serpent.label==='大蛇落とし'?clock-enemy.serpent.begin:0
 const lift=Math.sin(pi*.5*clamp(Math.min(liftAge/.86,(2.9-liftAge)/1.26),0,1))**2
 D+=lift*(portrait?9.4:7.8)+leap*(portrait?8:6.1)
 let midY=dragon?1.53+enemy.y*.36:1.24+enemy.y*.36+lift*3.12+leap*2.03;D+=enemy.y*.89
 camera.clearViewOffset();camera.fov=48;camera.aspect=W/H;camera.far=115;camera.updateProjectionMatrix()
 let mx=a*(dragon?.67:.54),mz=b*(dragon?.67:.54)
 if(aerial>0){
  // Keep the fighter and airborne dragon in view without chasing the far end of the line.
  mx+=(a*.48-mx)*aerial
  mz+=(b*.48-mz)*aerial
  const c=Math.cos(incline),s=Math.sin(incline)
  for(const [px,pz,h] of [[a,b,enemy.y+3.05],[0,0,0]]){
   const along=(px-mx)*sn+(pz-mz)*cs
   const up=(h-midY)*c-along*s,depth=along*c+(h-midY)*s
   D+=Math.max(0,depth+Math.abs(up)*2.99-D)*aerial
  }
 }
 if(mirror){
  const view=hallFrame(shot,bearing,dt,{mx,mz,y:midY,pitch:incline,d:D})
  mx=view.mx;mz=view.mz;midY=view.y;incline=view.pitch;D=view.d
 }
 camera.position.set(mx+D*Math.cos(incline)*sn,midY+D*Math.sin(incline),mz+D*Math.cos(incline)*cs)
 camera.rotation.set(-incline,camYaw,0,'YXZ')
 if(packView){
  packView=Math.max(0,packView-dt/.95)
  const retain=Math.exp(-dt*5)*Math.min(1,packView*4)
  camera.position.lerp(oldPos,retain);camera.quaternion.slerp(oldQuat,retain)
 }
 if(medusa&&enemy.serpent.transition){
  const age=clock-enemy.serpent.transition,ease=u=>{u=clamp(u,0,1);return u*u*(3-2*u)}
  const mix=ease(age/.72)*(1-ease((age-4.1)/.85)),rise=ease((age-1.15)/2.65)
  const az=enemy.serpent.from.yaw+.63*(1-rise),range=(portrait?27:18)*(1-.49*rise)
  const pos=camera.position.clone(),q=camera.quaternion.clone()
  camera.position.set(-x+range*Math.sin(az),15-10*rise,-z+range*Math.cos(az))
  camera.lookAt(-x,1+2.2*rise,-z)
  camera.position.lerp(pos,1-mix);camera.quaternion.slerp(q,1-mix)
 }
 camera.updateMatrixWorld()
 F=H/(2*Math.tan(24*pi/180))
}
function screen(a,b,h=0){
 const p=new T.Vector3(a-x,h,b-z).applyMatrix4(camera.matrixWorldInverse)
 const k=F/Math.max(.01,-p.z)
 return [W*.5+p.x*k,H*.5-p.y*k,k,-p.z]
}
// Each shot returns an orbit in metres, relative to the boss. Optional pose
// data travels with the same clock to the model, never into combat timers.
function groundShot({rise,slam}){
 return {dist:5.4-1.11*rise+2.43*slam,height:.35+.96*rise+.05*slam}
}
function ogreShot(tl){
 const {ease,end,rise,slam}=tl
 return {...groundShot(tl),turn:.56-1.27*ease(0,end-1),target:1.07+1.11*rise-.79*slam}
}
function dragonShot({ease,beat,end,rise,slam}){
 return {turn:-.44-.67*rise+.93*ease(beat,end),dist:5.7-1.1*rise+1.46*slam,
  target:1.55+.24*rise+.56*slam,height:1.26+.54*rise-.57*slam,offset:.92*rise-.72*slam}
}
function trainShot({rise,slam}){
 return {turn:1.16*(1-rise)-.23*slam,dist:6.8-3.15*rise+1.85*slam,
  target:1.02+1.67*rise-.53*slam,height:.49+1.87*rise-1.57*slam}
}
function wolfShot(tl){
 const {ease,end}=tl
 return {...groundShot(tl),turn:1.27-.92*ease(0,end-1),
  target:1.34+.52*ease(.62,1.46)*(1-ease(2.15,3.15)),
  pose:{dip:ease(.04,.56)*(1-ease(.58,1.12)),howl:ease(.63,1.51)*(1-ease(2.17,3.18))}}
}
function serpentShot({t,end,ease,mobile}){
 const reveal=ease(0,1.05),cross=ease(.98,2.19),centre=ease(2.12,3.16)
 const rush=ease(3.02,3.71),pull=ease(3.75,4.76),release=ease(4.52,end)
 const focus=2.86*(reveal-2*cross+centre)
 const heads=[2.48,.42,1.39].map((at,i)=>{
  const u=t-at
  const rise=ease(at,at+.78),strike=i===0?ease(3.44,3.74)*(1-ease(3.78,4.51)):0
  return {age:u,rise,strike,open:ease(at+.32,at+.67)*(1-ease(at+.94,at+1.49))}
 })
 return {
  turn:-.32+.5*reveal-.45*cross+.28*centre+.17*pull,
  dist:16.5-9.3*reveal+3.6*centre-4.81*rush+3.06*pull+(mobile?2.7*(1-rush)+2.1*pull:0),
  height:10.4-8*reveal+.72*centre-1.19*rush+.93*pull,
  target:.42+1.04*reveal+.62*centre-.12*rush,pan:focus,offset:.85*rush,
  pose:{trio:{heads,release,orbitTime:t-end}}
 }
}

function mirrorShot({t,ease}){
 const f=ease(.1,3.7)
 return {turn:-1.4*(1-f),height:1.9+.4*f,target:1.72-f*.46,dist:1.4+4*f,pose:{summon:Math.sin(f*pi)}}
}
// Camera and entrance poses share a timeline separate from the battle clock.
let introTicks=0,introTime=0,cinematic=false,shown=false,audioWait=0
const intro=arenaSpec.intro
const cuesNeeded=intro.cues.map(c=>c[1]).filter(name=>!mirror&&name!=='hiss'&&name!=='scaleRush')
if(kasumi)cuesNeeded.push('warpOut','warpIn')
function endIntro(){
 if(!cinematic)return
 window.battleAudio?.stop()
 window.battleAudio?.startMusic()
 cinematic=false;enemy.cine=null;intro.finish?.();model.visible=true
 document.documentElement.classList.remove('cinematic')
 ctx.clearRect(0,0,innerWidth,innerHeight)
 clear()
}
function entrance(dt){
 if(!shown){
  shown=cinematic=true
  document.documentElement.classList.add('cinematic')
  $('skipIntro').onclick=endIntro
  $('hearIntro').onclick=()=>window.battleAudio?.unlock()
  $('legend').textContent=intro.title||arenaSpec.name
  $('chapter').textContent=[...arenaSpec.place].join(' ')+'　/　'+modeName
 }
 if(!cinematic)return false
 if(!introTime&&window.battleAudio){
  const state=window.battleAudio.status(cuesNeeded)
  audioWait+=dt
  $('hearIntro').hidden=state!=='blocked'||audioWait<.35
  if(state==='blocked'||state==='loading'&&audioWait<4)dt=0
 }
 const old=introTime,t=introTime+=dt
 const {beat,end}=intro
 // The orbit feeds movement direction once play begins. Advance that part
 // at combat cadence, but sample the cinematic itself at display cadence.
 const due=Math.floor(Math.min(t,end)/STEP+1e-8)
 while(introTicks<due){cameraSetup(STEP);introTicks++}
 if(t>=end){endIntro();return false}
 const ease=(a,b)=>{let k=clamp((t-a)/(b-a),0,1);return k*k*(3-2*k)}
 const rise=ease(.33,beat-.24),slam=ease(beat-(intro.impactLead??.19),beat+.05),hold=1-ease(end-1.45,end-.18)
 const back=ease(end-1.08,end),age=t-beat
 for(const [at,name,gain,rate] of intro.cues)if(old<at&&t>=at)sound(name,gain,rate)
 cameraSetup(0)
 const pos=camera.position.clone(),q=camera.quaternion.clone(),fov=camera.fov
 const ex=enemy.x-x,ez=enemy.z-z,front=Math.atan2(-ex,-ez)
 const mobile=W/H<.8
 const shot=intro.shot({t,beat,end,ease,rise,slam,mobile})
 const angle=shot.turn+front,dist=shot.dist*(mobile?1.24:1)
 const shake=age<0?0:Math.exp(-age*(intro.decay??6))*(intro.shake??.115)
 const {pan=0,offset=0,height,target}=shot
 const cx=ex+pan*Math.cos(front),cz=ez-pan*Math.sin(front)
 camera.position.set(cx+Math.sin(angle)*dist,height+shake*Math.sin(67*t),cz+Math.cos(angle)*dist)
 camera.lookAt(cx+offset*Math.sin(front)+shake*Math.sin(86*t),target,cz+offset*Math.cos(front))
 camera.position.lerp(pos,back);camera.quaternion.slerp(q,back)
 camera.fov=46+(fov-46)*back;camera.updateProjectionMatrix();camera.updateMatrixWorld()
 enemy.cine={rise,slam,hold,...shot.pose};enemy.angle=front
 model.visible=back>.38
 if(model.visible){model.rotation.y=front+pi;drawLocalPose(clip,time)}
 drawStage(angle,t)
 r.render(scene,camera)
 ctx.clearRect(0,0,W,H)
 const shade=ctx.createLinearGradient(0,H*.55,0,H)
 shade.addColorStop(0,'#05081400');shade.addColorStop(1,'#030713ed')
 ctx.globalAlpha=1-back;ctx.fillStyle=shade;ctx.fillRect(0,0,W,H)
 if(age>=0){
  const color=intro.color||'#c0e3ff'
  ctx.fillStyle=color;ctx.globalAlpha=.42*Math.exp(-age*9);ctx.fillRect(0,0,W,H)
  for(let i=0;i<74;i++){
   const f=(i*.377+age*.49)%1,u=W*((i*73%101)/101+.032*Math.sin(age*3+i)),v=H*(1-f)
   ctx.globalAlpha=(1-back)*Math.sin(f*pi)*.78
   ctx.fillRect(u,v,1+i%3,2+i%4)
  }
 }
 ctx.globalAlpha=1;ctx.fillStyle='#03060b'
 const bar=Math.round(H*.075*(1-back));ctx.fillRect(0,0,W,bar);ctx.fillRect(0,H-bar,W,bar)
 $('placard').style.opacity=ease(beat-.03,beat+.31)*(1-ease(end-1.31,end-.81))
 $('placard').style.transform='translateY('+(18*(1-ease(beat,beat+.46)))+'px)'
 return true
}
// Only debit a ticket on the user's explicit start after assets are ready.
function showGate(){
 if(gateShown||admitted)return
 gateShown=true
 const gate=$('sealGate'),button=$('spendSeal'),label=Forge.seals[bossIndex]
 gate.hidden=false
 $('hud').style.display='none'
 $('gateDifficulty').textContent=modeName
 $('sealTitle').textContent=Levels.names[bossId]
 if(unlockHint){
  button.hidden=true
  $('sealExplain').textContent=unlockHint
  return
 }
 $('sealPicture').innerHTML=Forge.paper(bossIndex)
 function refresh(){
  const p=Forge.read(),n=p.seals[bossIndex],hint=Forge.unlockHint(p,bossIndex,mode)
  if(hint){button.disabled=true;$('sealExplain').textContent=hint;return}
  button.disabled=n<1
  $('sealExplain').textContent=label+'　所持 '+n+' 枚。'+(n?'敗北・中断でも返却されません。':'同じボスのHARDを討伐して入手できます。')
 }
 refresh()
 button.onclick=()=>{
  if(admitted||button.disabled)return
  button.disabled=true
  try{
   if(!Forge.spendSeal(bossIndex)){refresh();return}
  }catch{
   $('sealExplain').textContent='御札の消費を保存できませんでした。'
   button.disabled=false;return
  }
  admitted=true;gate.hidden=true;$('hud').style.display=''
  clear()
 }
}
// Two combat ticks per original 30 FPS frame. Keep fractional wall time
// across display frames, including during hit stop and intentional slow motion.
const STEP=1/60,TRAIL_SECONDS=5/30
// Hit stops consumed whole 30 Hz updates. Keep their effective duration
// while still checking input, cooldowns and collisions every 1/60 second.
function legacyDuration(seconds){return Math.ceil(seconds*30-1e-9)/30}
let pending=0,previous=null
// Track continuous fields on existing effects only. Discrete events (hits,
// spawns, phase switches) stay authoritative on the current simulation tick.
function visualTracks(){
 const rows=[]
 function track(o,fields){
  if(!o)return
  for(const key of fields){
   if(Number.isFinite(o[key]))rows.push({o,key,from:o[key]})
  }
 }
 track(enemy.rail,['t'])
 track(enemy.clone,['x','z','a'])
 if(wolf){
  for(const ice of enemy.ice)track(ice,['size'])
  for(const zone of enemy.zones)track(zone,['to'])
 }
 if(mirror&&mirrorState.eclipse>clock)track(mirrorState.solar,['x','z'])
 if(mirror)for(const copy of mirrorState.adds)track(copy,['x','z','angle'])
 for(const wave of waves)track(wave,['x','z','d'])
 for(const storm of storms)track(storm,['x','z','age','d'])
 if(kasumi)track(shadow.shot,['x','z'])
 return rows
}
function combatPose(){
 return {x,z,clip,time,facing,clock,glint,camYaw,ex:enemy.x,ey:enemy.y,ez:enemy.z,angle:enemy.angle,
  phase:enemy.phase,kind:enemy.kind,stage:enemy.stage,index:enemy.index,
  pos:camera.position.clone(),q:camera.quaternion.clone()}
}
function beforeStep(){
 const p=combatPose()
 p.tracks=visualTracks()
 p.boss=[]
 for(const key of ['timer','motion','progress','travel','sweep','paw','tracked','a']){
  if(Number.isFinite(enemy[key]))p.boss.push({o:enemy,key,from:enemy[key]})
 }
 return p
}
function advanceBattle(dt){
 // Allow a small delivery cushion, then drain bursts without skipping AI ticks.
 if(timeline&&seat&&room.them.frames.length>8)dt+=Math.min(dt*.2,STEP*2)
 pending+=dt
 while(pending+1e-9>=STEP&&!result&&!finale){
  pending=Math.max(0,pending-STEP)
  previous=ready&&pending+1e-9<STEP?beforeStep():null
  if(room&&!networkStep())continue
  update(STEP)
  if(room)publishStep()
  if(room&&!hp)withAllyOrigin(()=>cameraSetup(STEP))
  else cameraSetup(STEP)
  turnPlayer(STEP)
 }
}
function frame(dt){
 if(!admitted){showGate();return}
 if(!stageView)stageView=arenaSpec.mount()
 const entering=cinematic||!shown
 if(entrance(dt))return
 if(finale){if(finale.t<3.7)finalFrame();return}
 if(result)return
 // Only the tail of a frame that crossed the intro boundary belongs to play.
 if(entering)dt=Math.max(0,introTime-intro.end)
 if(room&&!room.me.ready){
  room.me.ready=true;room.send()
  notice('仲間の準備を待っています',60)
 }
 advanceBattle(dt)
 if(finale){finalFrame();return}
 if(!ready||result)return
 if(!previous){drawBattle();return}
 // Smooth presentation only. Never feed interpolated positions back to AI,
 // targeting, collisions, timers or the next camera integration step.
 const now=combatPose(),a=pending/STEP,p=previous
 const mix=(u,v)=>u+(v-u)*a
 const turn=(u,v)=>u+a*Math.atan2(Math.sin(v-u),Math.cos(v-u))
 const sameMove=p.phase===enemy.phase&&p.kind===enemy.kind&&p.stage===enemy.stage&&p.index===enemy.index
 const tracks=sameMove?p.tracks.concat(p.boss):p.tracks
 try{
  clock=mix(p.clock,clock)
  camYaw=turn(p.camYaw,camYaw)
  if(glint>=p.glint)glint=mix(p.glint,glint)
  for(const row of tracks){
   const {o,key,from}=row
   row.to=o[key]
   if(!Number.isFinite(row.to))continue
   if(key==='angle'||key==='a')o[key]=turn(from,row.to)
   else if(key!=='timer'||Math.abs(row.to-from)<.1)o[key]=mix(from,row.to)
  }
  // Do not glide through a teleport or a sudden switch of combatant.
  if(Math.hypot(x-p.x,z-p.z)<1.5){x=mix(p.x,x);z=mix(p.z,z)}
  if(Math.hypot(enemy.x-p.ex,enemy.z-p.ez)<1.5){
   enemy.x=mix(p.ex,enemy.x);enemy.z=mix(p.ez,enemy.z)
   enemy.y=mix(p.ey,enemy.y);enemy.angle=turn(p.angle,enemy.angle)
  }
  facing=turn(p.facing,facing)
  if(p.clip===clip&&time>=p.time&&time-p.time<.12)time=mix(p.time,time)
  camera.position.lerp(p.pos,1-a);camera.quaternion.slerp(p.q,1-a)
  camera.updateMatrixWorld()
  drawBattle()
 }finally{
  for(const row of tracks)row.o[row.key]=row.to
  clock=now.clock;glint=now.glint;camYaw=now.camYaw
  x=now.x;z=now.z;time=now.time;facing=now.facing
  enemy.x=now.ex;enemy.y=now.ey;enemy.z=now.ez;enemy.angle=now.angle
  camera.position.copy(now.pos);camera.quaternion.copy(now.q);camera.updateMatrixWorld()
 }
}
function drawBattle(){
 if(room&&!hp)return withAllyOrigin(renderBattle)
 renderBattle()
}
function renderBattle(){
 if(kongo)drawKongoState()
 if(higan){
  akaActor.justAge=clock-butterflyAt
  akaActor.skillId=higanCast.id
  akaActor.soulCount=higanLayers
  akaActor.soulClock=clock
 }
 if(kasumi)akaActor.battle={shadow,x,z}
 const frozen=arenaSpec.prepare?.(stageView)
 if(!frozen){model.rotation.y=facing;drawLocalPose(clip,time)}
 else ctx.clearRect(0,0,W,H)
 const weapon=drawStage(camYaw,clock,enemy.phase==='pursue'&&enemy.walking)
 trackClub(weapon)
 arenaSpec.ground?.()
 if(room)drawAlly()
 r.render(scene,camera)
 arenaSpec.overlay();if(room)allyEffects(sync.s);effects()
 if(room)drawPartyTags()
}

function trackClub(weapon){
 if(weapon&&enemy.kind==='sweep'&&(enemy.phase==='recover'&&clock-enemy.cut<.19||enemy.phase==='wind'&&enemy.timer<.14)){
  // A smooth tip at render cadence, with the original five-frame lifetime.
  if(!foeTrail.length||clock>foeTrail.at(-1).at){
   const sample=weapon.map(p=>screen(p.x+x,p.z+z,p.y))
   sample.at=clock;foeTrail.push(sample)
  }
  while(foeTrail.length&&clock-foeTrail[0].at>=TRAIL_SECONDS-1e-8)foeTrail.shift()
 }else foeTrail=[]
}
function ambient(){
 for(const [a,h,b] of stageView.lights){
  const [u,v,k,d]=screen(a,b,h)
  if(d<2||u<0||v<0||u>W||v>H||(a-x)*Math.sin(camYaw)+(b-z)*Math.cos(camYaw)>1.4)continue
  const g=ctx.createRadialGradient(u,v,0,u,v,k*.84)
  g.addColorStop(0,'#fff5aabf');g.addColorStop(.2,'#ffb8407f');g.addColorStop(1,'#ff722500')
  oval(ctx,u,v,k*.84,k*.84,g)
 }
 for(let [a,r,h] of stageView.glow){
  const [u,v,k,d]=screen(r*Math.sin(a+clock*.012),r*Math.cos(a+clock*.012),dragon?(h+clock*1.5)%4:h+.24*Math.sin(clock+a*5)+.3)
  if(d>2&&u>0&&u<W&&v>0&&v<H){
   const sz=clamp(k*.017,.6,2.2)
   oval(ctx,u,v,sz*3,sz*3,dragon?'#ff6a3080':'#8dffda30');oval(ctx,u,v,sz,sz,dragon?'#ffe280':'#beffdf')
  }
 }
}
function path(c,pts,color,width=0){
 c.beginPath();for(let [u,v] of pts)c.lineTo(u,v)
 if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke()}else{c.closePath();c.fillStyle=color;c.fill()}
}
function oval(c,u,v,w,h,col){
 c.fillStyle=col;c.beginPath();c.ellipse(u,v,w,h,0,0,2*pi);c.fill()
}
// One reusable, depth-tested mesh per impact, including the glowing floor boundary.
const scorchPool=[]
function newScorch(){
 const xyz=[],colors=[],idx=[],tips=[]
 function vertex(x,y,z,c){
  colors.push(...new T.Color(c).toArray())
  xyz.push(x,y,z)
  return xyz.length/3-1
 }
 const center=vertex(0,0,0,0x663331)
 for(let j=0;j<=56;j++){
  const a=j*pi/28,dx=Math.sin(a),dz=Math.cos(a)
  const k=vertex(dx*BLAST*.983,0,dz*BLAST*.983,0x992e1b)
  vertex(dx*BLAST*.986,.002,dz*BLAST*.986,0xff9434)
  vertex(dx*BLAST,.002,dz*BLAST,0xff5015)
  if(j)idx.push(center,k-3,k,k-3,k-2,k,k-2,k+1,k,k-2,k-1,k+1,k-1,k+2,k+1)
 }
 for(let j=0;j<32;j++){
  const a=j*2.4,r=BLAST*(.28+.65*Math.abs(Math.sin(j*47)))
  const x=Math.sin(a)*r,z=Math.cos(a)*r
  for(let n=0;n<2;n++){
   const dx=.139*Math.cos(a+n*pi/2),dz=.139*Math.sin(a+n*pi/2)
   const k=vertex(x-dx,0,z-dz,0xff4b08)
   vertex(x+dx,0,z+dz,0xff5708)
   vertex(x,.16,z,0xffec73)
   vertex(x,.4,z,0xff4707)
   vertex(x,.24,z,0xff9a12)
   idx.push(k,k+1,k+2,k,k+2,k+3,k+2,k+1,k+4,k+2,k+4,k+3)
   tips.push({k,x,z,dx,dz,j})
  }
 }
 const geo=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(xyz,3)
 geo.setAttribute('position',pos);geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setIndex(idx);geo.computeVertexNormals()
 geo.boundingSphere=new T.Sphere(new T.Vector3(),BLAST+1)
 const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,depthTest:true,depthWrite:true}))
 scene.add(mesh)
 return {mesh,tips,pos}
}
function drawScorch(){
 for(let i=0;i<Math.max(embers.length,scorchPool.length);i++){
  const {mesh,tips,pos}=scorchPool[i]??=newScorch(),c=embers[i]
  mesh.visible=!!c&&clock-c.at>=.21
  if(!mesh.visible)continue
  const age=clock-c.at
  const strength=clamp(Math.min((age-.21)*5,(BURN-age)*2),0,1)
  mesh.position.set(c.x-x,.024+.00085*i,c.z-z)
  mesh.rotation.y=c.at
  mesh.scale.y=strength
  for(const {k,x:cx,z:cz,dx,dz,j} of tips){
   const h=.47+.22*Math.sin(11*age+j*29)+.09*Math.sin(age*17+j)
   const bend=Math.sin(age*7+j)
   pos.setXYZ(k+2,cx,h*.41,cz)
   pos.setXYZ(k+3,cx+dx*bend,h,cz+dz*bend)
   pos.setXYZ(k+4,cx+dx*.74,h*.52,cz+dz*.74)
  }
  pos.needsUpdate=true
 }
}
function skyFire(e){
 if(clock-e.lift<.58)return
 for(let [i,c] of e.line.entries()){
  const ring=r=>Array.from({length:37},(_,j)=>screen(c.x+r*Math.sin(j*pi/18),c.z+r*Math.cos(j*pi/18),.03))
  const age=clock-c.at
  if(c.at===undefined){
   const next=i===e.index
   const edge=next?'#ffdc72':'#ff8265'
   path(ctx,ring(BLAST),next?'#ff621b62':'#ff533338')
   path(ctx,ring(BLAST),edge,next?2.6:1.4)
   const left=e.timer+(i-e.index)*INTERVAL
   if(left<PREVIEW)path(ctx,ring(BLAST*clamp(1-left/PREVIEW,0,1)),next?edge:'#ffc28a',next?3:1.8)
   continue
  }
  if(age<0||age>.46)continue
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=1-age/.46
  path(ctx,ring(BLAST),'#ff5b1aaf');path(ctx,ring(BLAST),'#ffdc66',3)
  const [u,v,k]=screen(c.x,c.z,.06)
  if(age<.225){
   const [a,b]=screen(e.x+1.26*Math.sin(e.angle),e.z+1.26*Math.cos(e.angle),e.y+1.04)
   for(let j=0;j<19;j++){
    const d=Math.sin(j*92.2+age*16)*k*.83
    path(ctx,[[a,b],[u+d-k*.14,v],[u+d+k*.14,v]],j%4?'#ff360e5a':'#ffca4090')
   }
  }
  for(let j=0;j<19;j++){
   const a=j*2.4+age,h=.6+Math.abs(Math.sin(6*a+age*9))*1.2
   const pt=(r,y)=>screen(c.x+r*Math.sin(a),c.z+r*Math.cos(a),y)
   path(ctx,[pt(.17,.04),pt(2.35,.04),pt(1.78,h*(1-age))],j%3?'#ff540879':'#ffe65f9c')
  }
  ctx.restore()
 }
}
function warning(){
 const e=enemy
 if(!e.hp)return
 if(e.kind==='tail'&&(e.phase==='wind'||e.phase==='recover')){
  const u=e.phase==='wind'?-e.timer:clock-e.cut
  if(u>-.28&&u<.32){
   const angle=e.angle+(u<0?u*(pi+.85)/.2856:pi*Math.sin(u/.32*pi/2))
   const p=(j,r)=>screen(e.x+r*Math.sin(angle-j*.1),e.z+r*Math.cos(angle-j*.1),.7)
   ctx.save();ctx.globalCompositeOperation='lighter'
   for(let j=0;j<21;j++){
    ctx.globalAlpha=(1-j/21)*Math.min(1,(.32-u)*9)
    path(ctx,[p(j,3.2),p(j,TAIL),p(j+1,TAIL),p(j+1,3.2)],'#ff531788')
    path(ctx,[p(j,TAIL),p(j+1,TAIL)],'#ffe4a2',2)
   }
   ctx.restore()
  }
 }
 if(e.kind==='sky'){
  if(e.phase==='wind'||e.phase==='landing')skyFire(e)
  return
 }
 const jump=e.kind==='jump',rush=e.kind==='rush'
 const ring=(r)=>Array.from({length:65},(_,j)=>{
  const a=e.angle+(j/32-1)*(jump||e.kind==='tail'?pi:cone(e.kind))
  return screen((jump?e.tx:e.x)+r*Math.sin(a),(jump?e.tz:e.z)+r*Math.cos(a),.02)
 })
 if(jump&&e.phase==='recover'&&clock-e.cut<.32){
  const f=Math.max(0,clock-e.cut)/.32
  ctx.save();ctx.globalAlpha=1-f;path(ctx,ring(LAND*Math.sqrt(f)),'#ffe2ab',5);ctx.restore()
 }
 if(rush){
  if(e.phase==='wind'||e.phase==='rush')chevrons(e,e.length,WIDTH)
  return
 }
 if(e.phase!=='wind')return
 const color='#ff6755'
 const radius=jump?LAND:e.kind==='tail'?TAIL:reach(e.kind)
 const shape=jump||e.kind==='tail'?ring(radius):[screen(e.x,e.z),...ring(radius)]
 const edge=ring(radius*(1-e.timer/e.span))
 path(ctx,shape,'#e4393333');path(ctx,[...shape,shape[0]],color,2);path(ctx,edge,color,4)
}
function breathe(e){
 const age=clock-e.cut
 if(e.kind!=='fire'||e.phase!=='recover'||age>=BREATH)return
 const tail=0,front=clamp(.45+age*9,0,1)
 const point=(q,l,h)=>screen(e.x+e.sn*(1.53+q*7.31)+e.cs*l*q,e.z+e.cs*(1.53+q*7.31)-e.sn*l*q,1.31-.91*q+h)
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=clamp((BREATH-age)/.18,0,1)
 for(let i=0;i<15;i++){
  const q=i/15
  if(q<tail||q>front)continue
  const [u,v,k,d]=point(q,0,0)
  if(d<1)continue
  const radius=k*(.34+q*2.25)
  const glow=ctx.createRadialGradient(u,v,0,u,v,radius)
  glow.addColorStop(0,'#ffb2271a');glow.addColorStop(.45,'#ff410f12');glow.addColorStop(1,'#ff310000')
  oval(ctx,u,v,radius,radius,glow)
 }
 for(let i=0;i<48;i++){
  const lane=Math.sin(i*71.27)*3.72,phase=(i*.618+age*2.6)%1
  const start=Math.max(tail,phase-.48),end=Math.min(front,phase+.12)
  if(end<=start)continue
  const pts=[]
  for(const sign of [-1,1])for(let j=0;j<=9;j++){
   const u=sign===1?j/9:1-j/9,q=start+(end-start)*u
   const h=.32*Math.sin(i*9+q*18-clock*32)*q+.38*Math.cos(i*43)*q
   const w=Math.sin(pi*u)*(.048+.27*q)
   pts.push(point(q,lane+sign*w,h+sign*w))
  }
  path(ctx,pts,i%4?'#ff410f4d':'#ffac335e')
 }
 for(let i=0;i<55;i++){
  const q=(i*.56+age*2.3)%1
  if(q>front||q<tail)continue
  const [u,v,k,d]=point(q,Math.sin(i*2.7)*3.5,q*(.89+Math.cos(i*9)))
  if(d>1)oval(ctx,u,v,k*.021,k*.037,'#ffd765')
 }
 ctx.restore()
}
function battleFX(){
 breathe(enemy)
 const e=enemy
 if(!party||hp)justBurst(x,z,glint,gold)
 for(let i=1;i<foeTrail.length;i++){
  const [a,b]=foeTrail[i-1],[c,d]=foeTrail[i]
  path(ctx,[a,b,d,c],'#ff3a2544');path(ctx,[a,c],'#ffcf77',3)
 }
 if(bonusEnd>clock&&!wound){
  let g=ctx.createRadialGradient(W/2,H/2,0,W/2,H/2,Math.max(W,H)*.56)
  g.addColorStop(.38,'transparent');g.addColorStop(1,'#40eeff6f')
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H)
 }
}

function justBurst(x,z,glint,gold){
 if(glint<SPARK_TIME){
  const [u,v,k]=screen(x,z,.9),t=glint/SPARK_TIME
  const color=gold?'#ffba38':'#39dfff',pale=gold?'#fff2ac':'#cdffff'
  const size=clamp(k,Math.min(W,H)*.17,Math.min(W,H)*.32)
  const point=(a,r)=>[u+Math.cos(a)*r*size,v+Math.sin(a)*r*size]
  ctx.save();ctx.globalCompositeOperation='lighter'
  const out=1-(1-t)**4
  ctx.globalAlpha=(1-t)**1.65
  const halo=ctx.createRadialGradient(u,v,0,u,v,size*2.5)
  halo.addColorStop(0,'transparent');halo.addColorStop(.43,color+'47');halo.addColorStop(1,'transparent')
  oval(ctx,u,v,size*2.5,size*2.5,halo)
  ctx.shadowColor=color;ctx.shadowBlur=8
  for(let j=0;j<3;j++){
   ctx.beginPath();ctx.ellipse(u,v,size*(.38+out*(1.5+.3*j)),size*(.12+out*(.38+j*.1)),[.34,-.34,-.07][j],0,2*pi)
   ctx.lineWidth=2.45*(1-t)+.5;ctx.strokeStyle=j===1?pale:color;ctx.stroke()
  }
  ctx.shadowBlur=0
  // The burst follows real time even while combat is slowed.
  for(let j=0;j<(gold?156:128);j++){
   const p=(t-(j%5)*.032)/(.58+(j*37%43)*.01)
   if(p<0||p>=1)continue
   const a=j*2.39996+.08*Math.sin(j*13),speed=1.5+(j*43%97)*.044
   const r=.29+speed*(1-(1-p)**3),w=(1.1+j%4)*.0055/(r+.3)
   ctx.globalAlpha=(1-p)**1.25
   if(j%3===0){
    const len=.08+(.25+.12*(j%5))*(1-p)**3
    path(ctx,[point(a,Math.max(.17,r-len)),point(a-w,r),point(a,r+.12),point(a+w,r)],j%2?color:pale)
   }else{
    const [px,py]=point(a+.12*p*Math.sin(j),r*.83)
    const y=py+p*p*size*.74,b=(1.2+j%4)*(.76+.24*Math.cos(p*24+j))
    oval(ctx,px,y,b*2.5,b*2.5,color+'38')
    if(j%5===1)path(ctx,[[px-b*2,y],[px-b*.44,y-b*.36],[px,y-b*3],[px+b*.44,y-b*.36],[px+2*b,y],[px+b*.44,y+b*.36],[px,y+b*3],[px-b*.44,y+b*.36]],pale)
    else oval(ctx,px,y,b*.62,b*.62,j%2?color:pale)
   }
  }
  ctx.globalAlpha=Math.max(0,1-t*4.5)
  path(ctx,[point(-.32,3.5),[u,v-6],point(pi-.32,3.5),[u,v+6]],pale)
  ctx.restore()
 }
}
function criticalBurst(u,v,k,a,value,side){
 const pop=1+.32*Math.sin(Math.min(1,a*4)*pi)
 const size=Math.min(W/385,H/310,1)*pop
 ctx.translate(clamp(u+side*(52+30*a),85,W-85),clamp(v-k*.48-72*Math.sqrt(a),72,H-18))
 ctx.scale(size,size);ctx.rotate(-.12)
 ctx.shadowColor='#ff6716';ctx.shadowBlur=12
 if(a<.42){
  const reach=55+110*a
  for(let i=0;i<8;i++){
   ctx.save();ctx.rotate(i*pi/4)
   path(ctx,[[24,0],[42,-4],[reach*(i%2?1:1.4),0],[42,4]],i%2?'#fffbd2':'#ffc42c')
   ctx.restore()
  }
 }
 ctx.lineJoin='round';ctx.strokeStyle='#5c150f'
 ctx.font='900 italic 46px system-ui';ctx.lineWidth=7
 ctx.strokeText(value,0,8,118)
 const gold=ctx.createLinearGradient(0,-26,0,9)
 gold.addColorStop(0,'#fff');gold.addColorStop(.48,'#fff492');gold.addColorStop(1,'#ff9700')
 ctx.shadowBlur=0;ctx.fillStyle=gold;ctx.fillText(value,0,8,118)
 ctx.font='900 italic 13px system-ui';ctx.lineWidth=4
 ctx.strokeText('CRITICAL',0,-31);ctx.fillStyle='#fff8c7';ctx.fillText('CRITICAL',0,-31)
}
function waterOrb(u,v,r,a){
 if(r<.1)return
 ctx.save();ctx.translate(u,v);ctx.rotate(a*5)
 const g=ctx.createRadialGradient(-r*.25,-r*.35,0,0,0,r)
 g.addColorStop(0,'#efffff');g.addColorStop(.72,'#00aaff');g.addColorStop(1,'#36ffff')
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r,0,pi*2);ctx.fill()
 for(let j=0;j<3;j++){
  ctx.rotate(2.1);ctx.beginPath();ctx.ellipse(0,0,r*1.25,r*.66,0,0,4.4)
  ctx.strokeStyle='#bcffff';ctx.lineWidth=1.7;ctx.stroke()
 }
 ctx.restore()
}
function gunFX(p=akaActor?.muzzle,action=clip,age=time,ox=x,oz=z){
 if(!p)return
 const clip=action,time=age
 const [u,v,k]=screen(ox+p.x,oz+p.z,p.y)
 ctx.save();ctx.globalCompositeOperation='lighter'
 if(clip===8&&time>.42&&time<1.56){
  const f=(time-.42)/1.14
  waterOrb(u,v,k*(.025+.18*f*f),time)
  for(let i=0;i<19;i++){
   const a=i*2.4+time*7,d=k*(.6-.38*f)*((time*2+i*.37)%1)
   ctx.fillStyle='#75eeff';ctx.fillRect(u+Math.cos(a)*d,v+Math.sin(a)*d,3,3)
  }
 }
 if(clip===9)for(let t of (pirate?cuts.slice(2):[1.76,2.14])){
  const a=(time-t)/.13
  if(a<0||a>=1)continue
  ctx.globalAlpha=1-a
  path(ctx,Array.from({length:18},(_,i)=>{
   let d=k*(i%2?.08:.32)*(1-a*.6)
   return [u+d*Math.cos(i*pi/9),v+d*Math.sin(i*pi/9)]
  }),'#ffdb89')
 }
 ctx.restore()
}
function drawWound(){
 if(!wound||clock<wound.t)return
 const u=(clock-wound.t)/.58
 if(u>=1){wound=null;return}
 const [cx,cy,k]=screen(x,z,1),size=clamp(k,36,Math.min(W,H)*.21)
 ctx.save()
 if(u<.57){
  const f=u/.57
  ctx.globalAlpha=(1-f)**1.5
  ctx.save();ctx.translate(W/2,H/2);ctx.scale(W*.54,H*.54)
  const vignette=ctx.createRadialGradient(0,0,.1,0,0,1)
  vignette.addColorStop(0,'#ff190900');vignette.addColorStop(.65,'#f5191525');vignette.addColorStop(1,'#ff1820ed')
  ctx.fillStyle=vignette;ctx.fillRect(-1,-1,2,2);ctx.restore()
  for(let j=0;j<16;j++){
   const a=j*2.4,r=size*(.22+Math.sqrt(f)*(.6+.23*(j%4)))
   const point=(d,b)=>[cx+r*d*Math.cos(a+b),cy+r*d*Math.sin(a+b)]
   path(ctx,[point(.37+f*.54,0),point(.78,-.079),point(1.16,0),point(.78,.079)],j%2?'#ff2c11':'#ffe5a0')
  }
 }
 ctx.globalAlpha=Math.min(1,4*(1-u))
 ctx.textAlign='center';ctx.font='900 '+Math.round(clamp(size*.53,23,36))+'px sans-serif'
 ctx.lineWidth=4;ctx.strokeStyle='#470714';ctx.fillStyle='#ff9782'
 const args=['−'+wound.value,cx,Math.max(46,cy-size*(1.1+.88*Math.sqrt(u)))]
 ctx.strokeText(...args);ctx.fillText(...args);ctx.restore()
}
function addImpact(p,hit,raw,value,side=party?1:hits%2?1:-1){
 particles.push({p,t:clock,critical:hit.critical,raw,value,x,z,side})
 if(party&&particles.length>32)particles.shift()
}
function effects(){
 if(pirate&&!party)gunFX()
 battleFX()
 if(!party||hp||targets.every(p=>!p.hp))drawWound()
 if(waves.length)drawWaves()
 if(storms.length)drawStorms()
 particles=particles.filter(q=>clock-q.t<.64)
 for(let {p,t,critical,raw,value,side,x:ox,z:oz} of particles){
  if(t>clock)continue
  let a=(clock-t)/.64,[u,v,k]=screen(p.x,p.z,1.53)
  ctx.save();ctx.globalAlpha=Math.min(1,2-2*a)
  if(a<.5)for(let j=0;j<14;j++){
   let l=k*(.15+a*(.65+(j%3)*.34)),r=j*2.4
   const point=d=>[u+Math.cos(r)*d,v+Math.sin(r)*d]
   path(ctx,[point(l*.63),point(l)],j%2?'#fffad1':'#ffbf53',2)
  }
  ctx.font='italic bold 30px Georgia';ctx.textAlign='center';ctx.fillStyle='#fff3b4';ctx.shadowColor='#774316';ctx.shadowBlur=5;if(critical){
   criticalBurst(u,v,k,a,value,side)
  }else if(ranged&&(raw===22||raw===72)){
   ctx.fillStyle=raw===72?'#ffeb85':'#eaffea';ctx.shadowColor='#003820'
   ctx.fillText(value,clamp(u+side*(30+a*24),28,W-28),v-k*.48-a*83)
  }else ctx.fillText(value,u+(party&&side===-1?-48:25),v-k*.48-a*42);ctx.restore()
 }

}
// Share only presentation data. The receiving seat never integrates a second hitbox.
function partyVisuals(){
 const fx={
  audio:cues.filter(c=>clock-c[4]<.25).map(c=>c.slice(0,4)),
  shots:waves.slice(-4).map(w=>[w.x,w.z,w.u,w.v,w.d,w.shot?w.water?4:3:w.i]),
  wind:storms.map(w=>[w.x,w.z,w.age,w.hit,w.d])
 }
 if(kongo){
  const state={}
  drawKongoState(state)
  const l=state.lance
  fx.shield=[state.guard?.id||'',state.guard?.t||0,Math.min(10,state.guardAge),
   Math.min(10,state.guardFlashAge),Math.min(10,state.counterAge),state.counterRadius]
  if(l)fx.lance=[l.t,l.dx,l.dz,l.yaw,l.range]
 }
 if(kasumi){
  const k=shadow.shot||shadow.impact
  fx.shadow=[+!!shadow.cross,+!!shadow.back,+!!shadow.landed,+!!shadow.shot,
   k?.x??0,k?.z??0,k?.dx??0,k?.dz??0,shadow.origin?.x??x,shadow.origin?.z??z]
 }
 return fx
}
const allies=party?.map((_,i)=>({i,heard:0,damage:0})).filter(a=>a.i!==seat)
function allyEffects(s){for(const a of allies)drawAllyEffects(s,a)}
function drawAllyEffects(s,a){
 const other=a.i,fx=s.fx[other]
 if(!fx)return
 for(const [id,name,gain,rate] of fx.audio)if(id>a.heard){
  a.heard=id
  playCue(name,gain*.48,rate)
 }
 if(s.damage[other]>a.damage){
  const value=s.damage[other]-a.damage
  addImpact(enemy,{},value,value,-1)
  a.damage=s.damage[other]
 }
 const [,,,depth]=screen(s.px[other],s.pz[other],1)
 if(depth>1)justBurst(s.px[other],s.pz[other],(s.tick-s.just[other])/60,s.perfect[other])
 if(fx.shots.length)drawWaves(fx.shots.map(([x,z,u,v,d,i])=>({x,z,u,v,d,i,shot:i>2,water:i===4})))
 if(fx.wind.length)drawStorms(fx.wind.map(([x,z,age,hit,d])=>({x,z,age,hit,d})))
}
// The connection survives in the lobby. Only simulation snapshots cross it.
let sync,inputs
async function mountAlly(){
 const {me,host}=room
 inputs=room.members
 me.maximum=loadout.hp
 sync=partySync(host,maxHP,inputs.map(p=>p.maximum??1),bossId,seat)
 sync.attach(this)
 for(const a of allies){
  a.root=new T.Group()
  a.pose=await coopAvatar(T,r,party[a.i],a.root)
  a.root.visible=false;scene.add(a.root)
  a.x=targets[a.i].x;a.z=targets[a.i].z
 }
 if(host)me.fight=sync.s
 else me.report=sync.report()
 $('restart').style.display='none'
 $('retry').textContent='同じメンバーで連戦'
 $('retry').onclick=()=>{
  if(!$('claim').hidden&&!$('claim').disabled){
   $('claim').onclick()
   if(!$('claim').disabled)return
  }
  room.again()
 }
 for(const a of document.querySelectorAll('a[href="./"]'))a.target='_top'
 $('partner').hidden=false
 $('partner').textContent='協力討伐　'+party.length+'人'
 $('partner').style.maxWidth='100%'
}
function networkStep(){
 const {me,them,host}=room,state=sync.s
 if(state.phase==='wait')for(const {i} of allies)if(inputs[i].ready)state.life[i]=inputs[i].maximum
 if(timeline&&seat&&them.fight&&!them.fight.done&&!['wait','start'].includes(them.fight.phase)){
  if(them.frames.length<(ready?1:4))return false
 }
 const running=sync.before(inputs)
 if(!running){
  if(state.done&&!host){
   display()
   showOutcome(state.won?'勝利':'敗北')
  }else{
   $('notice').style.opacity='1'
   $('notice').textContent=state.phase==='start'?'討伐開始まで　'+Math.ceil(state.left/60):'仲間の準備を待っています'
   $('tell').textContent=''
  }
  return false
 }
 if(timeline){
  if(seat)currentFrame=them.frames.shift()
  else if(mirror)for(const {i} of allies)glassOps.push(...inputs[i].events.splice(0,16))
 }
 if(!ready)notice('',0)
 return true
}
function publishStep(){
 const {me,them,host}=room,state=sync.s
 const turn=state.plan?.turn,life=state.life[seat],damage=state.damage[seat]
 sync.after()
 if(!host)me.report=sync.report()
 if(state.done||turn!==state.plan?.turn||life!==hp||damage!==fight.damage)room.send()
 if(state.done){showOutcome(result);return}
 $('partner').textContent=me.lag?'通信待ち…':allies.map(({i})=>'P'+(i+1)+' '+Levels.names[party[i]]+' '+(state.life[i]?state.life[i]+' / '+inputs[i].maximum:'戦闘不能')).join('　')+(!hp?'　観戦中':'')
 if(!hp){
  model.visible=false
  $('act').style.display=$('stick').style.display='none'
 }
}
function withAllyOrigin(draw){
 const ox=x,oz=z,peer=targets.find(t=>t.hp)||targets[0]
 try{x=peer.x;z=peer.z;draw()}finally{x=ox;z=oz}
}
function drawAlly(){for(const a of allies)drawPeer(a)}
function drawPeer(a){
 const s=sync.s,n=a.i,c=s.clip[n],u=s.progress[n],allyRoot=a.root,poseAlly=a.pose
 allyRoot.visible=!!s.life[n]
 if(!allyRoot.visible)return
 const gap=Math.hypot(s.px[n]-a.x,s.pz[n]-a.z)
 const k=!hp||gap>2?1:1-Math.exp(-32*Math.max(0,clock-(allyRoot.userData.last??0)))
 allyRoot.userData.last=clock
 a.x+=(s.px[n]-a.x)*k;a.z+=(s.pz[n]-a.z)*k
 allyRoot.position.set(a.x-x,0,a.z-z);allyRoot.rotation.y=s.yaw[n]
 poseAlly(s.time[n],c===11,c===9?u:-1,c===8?u:-1,c===1?u:s.guard[n]?.5:-1,
  c===8?s.spent[n]:s.souls[n],s.just[n]<0?-1:(s.tick-s.just[n])/60,s.fx[n],clock,a.x,a.z,gunFX)
}
// Anchor to the interpolated ally position after the camera and combat effects.
function drawPartyTags(){
 if(!sync||sync.s.done)return
 const placed=[]
 ctx.save()
 ctx.textAlign='center';ctx.textBaseline='bottom'
 ctx.font='bold 13px system-ui';ctx.lineWidth=3;ctx.lineJoin='round'
 for(const {i,x,z,root} of allies){
  if(!root?.visible||!sync.s.life[i])continue
  const [u,v,,depth]=screen(x,z,party[i]==='higan'?2.65:2.25)
  if(depth<.4||u<0||u>W||v<0||v>H)continue
  const left=clamp(Math.round(u),56,W-56)
  let y=Math.max(24,Math.round(v))
  while(placed.some(([a,b])=>Math.abs(a-left)<112&&Math.abs(b-y)<26))y-=26
  if(y<22)continue
  placed.push([left,y])
  const name=inputs[i].name||'隊士',ratio=clamp(sync.s.life[i]/Math.max(1,inputs[i].maximum),0,1)
  ctx.strokeStyle='#05111f';ctx.fillStyle='#edffff'
  ctx.strokeText(name,left,y-6,108);ctx.fillText(name,left,y-6,108)
  ctx.fillStyle='#071323';ctx.fillRect(left-39,y-5,78,7)
  ctx.fillStyle='#394856';ctx.fillRect(left-38,y-4,76,5)
  ctx.fillStyle=ratio<=.25?'#ff856c':'#62efbf'
  ctx.fillRect(left-38,y-4,Math.ceil(76*ratio),5)
 }
 ctx.restore()
}
function partyOutcome(text){
 room.me.complete=true
 for(const a of allies)a.root.visible=false
 const s=sync.s
 $('fightReport').textContent='協力討伐　'+(Math.max(0,s.tick-150)/60).toFixed(2)+' 秒　'+modeName+'　与ダメージ　'+s.damage.map((v,i)=>(i===seat?'自分':'P'+(i+1))+' '+v).join(' ／ ')
 if(text==='勝利')coopReward(s,seat,room.local,loadout.hp,bossIndex,mode)
}
// Per-player closure. The action routines above operate on this instance's
// private fields. Only this interface crosses the player / match boundary.
function turnPlayer(dt){
 const diff=heading-facing
 facing+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-dt*(clip===1?54:combat()?33:22)))
}
const member={
 hero,local,loadout,press,clear,reset:resetPlayer,
 get yaw(){return camYaw},get x(){return x},get z(){return z},get facing(){return facing},
 get progress(){return combat()?Math.min(1,time/actionLimit):0},
 get perfect(){return gold},get parrying(){return riposte},
 get hp(){return hp},get ct(){return ct},get fight(){return fight},
 get clip(){return clip},get time(){return time},get slow(){return slow},
 get layers(){return higanLayers},get guarding(){return guardState.held},
 get stage(){return stageNo},get trait(){return traitBonus},
 get waves(){return waves},get storms(){return storms},
 setMove(u,v,yaw=camYaw){
  if(!Number.isFinite(u)||!Number.isFinite(v)||!Number.isFinite(yaw))return
  const scale=Math.max(1,Math.hypot(u,v))
  dx=u/scale;dz=v/scale;camYaw=yaw
 },
 incoming:{
  state:personal,cancel:()=>attacks.cancel(),resolveImpact,breathContact,rushContact,settleLanding,burn,
  railContact,iceContact,iceEnvironment,iceTrap,iceCharge,iceBreath,
  settle:()=>move(0,0),snakeContact,pushStone,tailStrike,routeStrike,snakeTransition,snakeHazards,
  beamContact,glassImpact,glassPulse,glassReset,
 },
 contact:options=>attacks.resolve(options),
 beginStep,advanceAction,finishStep
}
players.push(member)
 if(primary&&party){
  return {players,enemy,targets,update,frame,
   sharedHit(amount){
    const floor=mirror&&!mirrorState.inverted?Math.floor(maxHP/2):medusa&&sn.queen&&!sn.angry?Math.ceil(queenHP/2):0
    const credit=Math.min(amount,Math.max(0,enemy.hp-floor))
    enemy.hp-=credit
    return credit
   },mountAlly,partyVisuals,allyEffects,gunFX,start(){enemy.phase='pursue';enemy.timer=.72},
   settle(){
    if(!enemy.hp&&(!medusa||sn.queen&&!sn.transition))finish('勝利')
    else if(targets.every(p=>!p.hp))finish('敗北')
   },
   replay(plan,remaining){
    if(!seat||plan.turn<=enemy.turn)return
    cancelDodges()
    personal(enemy).resolved=false
    Object.assign(enemy,{turn:plan.turn,phase:'wind',kind:plan.kind,angle:plan.angle,
     x:plan.sx,z:plan.sz,sx:plan.sx,sz:plan.sz,tx:plan.tx,tz:plan.tz,y:0,
     sn:plan.sn,cs:plan.cs,length:plan.length,progress:0,
     timer:remaining+STEP,span:plan.span,recovery:plan.recovery})
   },get result(){return result}}
 }
 if(local){
  return {frame,players}
 }
 }
 // Network play mounts the same local player and frame as solo.
 if(party){
  admitted=true
  const simulation=createPlayer({hero:party[seat],primary:true,local:!!room,stats:encounter?.players[seat]})
  targets[seat]=players[0]
  return simulation
 }
 const controller=createPlayer({hero:selectedHero(),local:true})
 for(const member of companions)createPlayer({...member,local:false})
 return controller
}
