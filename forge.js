// A single inventory, separate loadouts for each hero.
const Forge=(()=>{
 const key='chidori.forge.v1'
 const bosses=['大鬼・朱嶽','炎龍・焔牙','深夜の車掌','氷狼・白夜','蛇姫・冥沙','鏡妖・影朧']
 const seals=['朱嶽の御札','焔牙の御札','車掌の御札','白夜の御札','冥沙の御札','影朧の御札']
 const sealRate=[.2,1,0],stoneRate=.25
 const sealArt=b=>"seal"+b+".webp"
 const paper=b=>'<img class="paper" src="'+sealArt(b)+'" alt="">'
 const bounty=[100,150,200,220,250,300]
 const quantity=(n,unit='')=>n.toLocaleString('ja-JP')+unit
 const amount=n=>quantity(n,' 文')
 const held=(n,unit='')=>'所持 '+quantity(n,unit)
 function requirement(have,need,label,format){
  const value=format?format(need):quantity(have)+'/'+quantity(need)
  return '<span class="'+(have>=need?'enough':'need')+'">'+label+'<b>'+value+'</b></span>'
 }
 const items=['鬼の角','鬼の牙','虎柄パンツ','炎龍の鱗','炎龍の爪','焔の心核','車掌の笛','車掌の制帽','金の懐中時計','氷狼の白毛','凍てつく狼牙','白夜の氷核','妖蛇の鱗','蛇姫の毒牙','石化の魔眼','鏡妖の欠片','奪われた影','月蝕の瞳']
 const veryHardFactor=4
 const rewardBase=(b,mode)=>bounty[b]*[1,3,3*veryHardFactor][mode]
 const chance=[[85,0,0],[95,60,0],[100,85,50]],slots=['武器','防具','装飾']
 // Stable inventory indices. Ingredient keys are absolute IDs in items.
 const gear=[
  ['鬼角刀',0,{0:1},{atk:8}],
  ['虎縞の胴当て',1,{1:1,2:1},{hp:600,defense:40}],
  ['鬼牙の首飾り',2,{0:1,1:2},{atk:18,hp:100,crit:3}],
  ['焔爪刀',0,{3:1,4:2},{atk:38,mult:0.20}],
  ['赤鱗の胸当て',1,{3:1},{hp:70,defense:5}],
  ['心火の護符',2,{3:1,5:1},{atk:55,ct:1,mult:0.33}],
  ['急行斬鉄剣',0,{6:2,7:1},{atk:26,ct:2}],
  ['夜行の羽織',1,{7:1,8:1},{hp:450,ct:2,speed:0.4}],
  ['合図の根付',2,{6:1},{ct:2,speed:0.15}],
  ['荒鬼の鉈',0,{0:8},{atk:14,mult:0.20}],
  ['羅刹の大鎧',1,{0:6,1:4},{defense:35,hp:250}],
  ['白虎の面',2,{1:6,2:3},{crit:10,mult:0.33}],
  ['翠焔刀',0,{3:5,4:4},{atk:42,crit:7}],
  ['紅蓮の兜',1,{3:8,4:4,5:3},{defense:62,atk:35,crit:4}],
  ['龍の宝珠',2,{3:7},{mult:0.40}],
  ['雷鳴の軍刀',0,{6:8,7:4,8:2},{atk:88,speed:0.65,ct:1}],
  ['飛脚の具足',1,{6:6},{speed:0.6}],
  ['時渡りの時計',2,{6:6,7:4},{ct:3,speed:0.3}],
  ['鬼火ノ太刀',0,{0:4,3:4},{atk:12,crit:5}],
  ['虎縞の制服',1,{0:4,1:3,6:4,7:3},{defense:30,speed:0.55}],
  ['風龍の笛',2,{3:4,6:5},{speed:0.45,crit:4}],
  ['紫電一閃',0,{4:6,5:3,7:6,8:3},{atk:100,crit:10,mult:0.26}],
  ['龍虎の胴丸',1,{1:5,2:4,4:5,5:4},{hp:1200,defense:75}],
  ['幻虎の瞳',2,{0:8,1:4,2:2,6:8,8:2},{crit:8,mult:0.58}],
  ['天照・焔断',0,{0:10,2:5,4:8,5:5,8:5},{atk:155,mult:0.52,crit:8}],
  ['日輪の鎧',1,{1:8,2:5,3:10,5:5,7:8,8:5},{hp:1600,defense:110,speed:0.6}],
  ['星巡りの天球',2,{2:6,5:6,6:12,8:6},{crit:12,mult:0.46,ct:3}]
 ,['霜月刀',0,{9:5,10:2},{atk:48,crit:6}],
  ['白狼の外套',1,{9:4},{defense:18,speed:.22}],
  ['白夜の牙飾り',2,{9:6,10:3,11:2},{crit:10,mult:0.33}],
  ['氷炎剣・双極',0,{4:6,5:4,10:6,11:4},{atk:145,mult:0.58,crit:6}],
  ['雪紋の衣',1,{9:3,12:3},{defense:25,speed:.24}],
  ['鏡牙の双刃',0,{12:4,13:3,15:5,16:2},{atk:75,crit:9}],
  ['冥沙の魔眼',2,{11:2,13:7,14:4},{crit:12,mult:0.44,ct:1}],
  ['蛇行剣・翠毒',0,{12:8,13:6,14:3},{atk:110,crit:14}],
  ['蛇姫の鱗鎧',1,{12:8,13:4},{hp:560,defense:52}],
  ['金蛇の腕輪',2,{12:5,13:3},{crit:7,speed:.38}],
  ['鏡片槍',0,{15:5},{atk:32,speed:.18}],
  ['影渡りの羽織',1,{15:6,16:4},{defense:32,speed:.62,ct:1}],
  ['月蝕の手鏡',2,{15:8,16:5,17:3},{mult:.55,ct:2}],
  ['三妖剣・凍月',0,{10:8,11:5,13:8,14:5,17:5},{atk:175,crit:14,ct:1}],
  ['三妖鎧・白銀',1,{9:10,11:5,12:10,14:5,17:5},{hp:1900,defense:140,ct:1}],
  ['三妖の星印',2,{11:5,14:5,15:10,16:6,17:5},{atk:85,crit:9,mult:.65}]
 ].map(([name,slot,recipe,effects],id)=>{
  const cost=Object.entries(recipe).map(([item,n])=>[Number(item),n])
  const rank=cost.filter(([item])=>item%3===2).length===3?4:Math.max(...cost.map(([item])=>item%3+1))
  const fee=[0,100,1000,5000,20000][rank]
  return {id,name,slot,cost,effects,rank,fee}
 })
 const labels=[...slots,'すべて']
 const ready=(g,p)=>!p.owned.includes(g.id)&&affordable(g.id,p)
 const fmt=(k,v)=>({
  atk:'攻撃力 +'+v,defense:'防御力 +'+v,hp:'HP +'+v,
  crit:'会心確率 +'+v+'%',mult:'会心倍率 +'+v+'%',
  speed:'移動速度 +'+v+' m/s',ct:'CT −'+v+'秒'
 })[k]
 const effects=values=>Object.entries(values).filter(([,v])=>v).map(([k,v])=>fmt(k,GameUI.statValue(k,v))).join('　')
 const heroName=h=>Levels.names[h]
 const summonable=['chidori','sui','aka','pirate','kasumi','higan','kongo']
 const characters=summonable
 // Item weights are conditional on the item branch, independent of ownership.
 const itemPrizes=[
  {kind:'coins',name:'古銭',count:500,art:'mon.webp',weight:35},
  {kind:'coins',name:'古銭',count:1500,art:'mon.webp',weight:15},
  ...seals.map((name,index)=>({kind:'seal',name,index,count:1,art:sealArt(index),weight:45/seals.length})),
  {kind:'pebbles',name:'金の小石',count:5,art:'pebble.webp',weight:5}
 ]
 function summonOdds(p=read()){
  const pool=summonable.filter(id=>!p.heroes.includes(id)),heroRate=pool.length?.5:0
  return {pool,heroRate,itemRate:1-heroRate}
 }
 function recruit(random=Math.random){
  const p=read(),{pool,heroRate}=summonOdds(p)
  if(p.pebbles<1)return null
  let reward
  if(heroRate&&random()<heroRate){
   const hero=pool[Math.floor(random()*pool.length)]
   p.heroes.push(hero)
   reward={kind:'hero',hero}
  }else{
   let roll=random()*100
   reward=itemPrizes.find(item=>(roll-=item.weight)<0)||itemPrizes.at(-1)
   if(reward.kind==='seal')p.seals[reward.index]+=reward.count
   else p[reward.kind]+=reward.count
  }
  p.pebbles--;save(p)
  return {...reward}
 }
 // Inventory IDs are append-only. Add a migration at the old version before
 // changing existing IDs or fields. The transfer envelope has its own version.
 const baseCT=15
 const schema=4
 const counters=['damage','losses','untouched','just']
 function overall(p){
  const total=emptyRecords()
  p.records.forEach((row,b)=>row.forEach((r,m)=>{
   for(const k of counters)total[k]+=r[k]
   if(r.strongest&&r.strongest.value>(total.strongest?.value??0))total.strongest={...r.strongest,b,m}
  }))
  return total
 }
 const emptyRecords=()=>({damage:0,losses:0,untouched:0,just:0,strongest:null,fastest:null})
 const migrations=[p=>({...p,heroes:p.heroes??['chidori'],levels:p.levels??{},coins:p.coins??0,pebbles:p.pebbles??0,seals:p.seals??[],bag:p.bag??[],owned:p.owned??[]}),p=>({...p,bag:[...p.bag,0,0,0],seals:[...p.seals,0]}),
  // A real pre-record save keeps access. Never infer clears from drops or seals.
  (p,existing)=>({...p,records:bosses.map(()=>[0,1,2].map(emptyRecords)),legacyAccess:existing,wins:bosses.map(()=>[0,0,0])}),
  p=>p.wins?.length===5&&p.records?.length===5?{...p,wins:[...p.wins,[0,0,0]],records:[...p.records,[0,1,2].map(emptyRecords)]}:p]
 function normalize(input){
  const check=ok=>{if(!ok)throw Error('セーブ内容が正しくありません。')}
  const nat=v=>Number.isSafeInteger(v)&&v>=0
  check(input&&typeof input==='object'&&!Array.isArray(input))
  let v=input.schema??0,p=input
  check(nat(v))
  if(v>schema)throw RangeError('新しいセーブ形式です。ゲームを更新してください。')
  const existing=Object.keys(input).length>0
  while(v<schema)p=migrations[v++](p,existing)
  const counts=(a,n)=>{
   check(Array.isArray(a)&&a.length<=n&&a.every(nat))
   return Array.from({length:n},(_,i)=>a[i]??0)
  }
  const ids=(a,valid)=>{
   check(Array.isArray(a)&&a.every(valid)&&new Set(a).size===a.length)
   return a.slice()
  }
  check(nat(p.coins)&&nat(p.pebbles)&&p.levels&&typeof p.levels==='object'&&!Array.isArray(p.levels))
  check(typeof p.legacyAccess==='boolean'&&Array.isArray(p.wins)&&p.wins.length===bosses.length)
  const wins=bosses.map((_,i)=>{
   const row=p.wins[i]
   check(Array.isArray(row)&&row.length===3&&[0,1,2].every(k=>nat(row[k])))
   return row.slice()
  })
  check(Array.isArray(p.records)&&p.records.length===bosses.length)
  const records=wins.map((row,b)=>{
   check(Array.isArray(p.records[b])&&p.records[b].length===3)
   return row.map((_,m)=>{
    const r=p.records[b][m],clean=emptyRecords()
    for(const k of counters){
     check(nat(r?.[k]));clean[k]=r[k]
    }
    for(const k of ['strongest','fastest']){
     if(r[k]===null)continue
     const {value,h}=r[k]??{}
     check(nat(value)&&value>0&&characters.includes(h))
     clean[k]={value,h}
    }
    return clean
   })
  })
  const out={schema,records,wins,legacyAccess:p.legacyAccess,coins:p.coins,pebbles:p.pebbles,heroes:ids(p.heroes,h=>characters.includes(h)),levels:{},
   bag:counts(p.bag,items.length),seals:counts(p.seals,seals.length),owned:ids(p.owned,i=>nat(i)&&i<gear.length)}
  check(out.heroes.length>0)
  for(const h of characters){
   const lv=p.levels[h]??1
   check(nat(lv)&&lv>=1&&lv<=100)
   out.levels[h]=lv
   const a=p[h]??[]
   check(Array.isArray(a)&&a.length<=slots.length)
   out[h]=slots.map((_,j)=>{
    const i=a[j]??null
    check(i===null||out.owned.includes(i)&&gear[i].slot===j)
    return i
   })
  }
  return out
 }
 function read(){
  const raw=localStorage.getItem(key)
  return normalize(raw===null?{}:JSON.parse(raw))
 }
 function save(p){localStorage.setItem(key,JSON.stringify(normalize(p)))}
 function advance(id,level,price){
  const p=read()
  if(!p.heroes.includes(id)||p.levels[id]!==level||level>=100)throw Error('レベルを確認してください')
  const cost=Levels.get(id,level).cost
  if(price!==cost||p.coins<cost)throw Error('必要な古銭を確認してください')
  p.coins-=cost;p.levels[id]++
  save(p)
  return p.levels[id]
 }
 function stats(h,p){
  const bonus={atk:0,defense:0,hp:0,crit:0,mult:0,speed:0,ct:0}
  try{
   p=p||read()
   for(const i of p[h])if(i!==null&&p.owned.includes(i)&&gear[i]){
    for(const [key,n] of Object.entries(gear[i].effects))bonus[key]=Number((bonus[key]+n).toFixed(3))
   }
  }catch{}
  return {...bonus,hp:100+bonus.hp,ct:baseCT-bonus.ct,bonus}
 }
 const iceIcon=i=>'<i class="lootArt" aria-hidden="true" style="background:center/contain no-repeat url(ice'+i+'.webp);border-radius:12%"></i>'
 const jewel=i=>iceIcon(i).replace("url(ice","url(snake")
 const icon=i=>i>=15?iceIcon(i-15).replace("url(ice","url(mirror"):i>=12?jewel(i-12):i>=9?iceIcon(i-9):'<i class="lootArt" aria-hidden="true" style="background-position:'+i%3*50+'% '+Math.floor(i/3)*50+'%"></i>'
 const artFile=i=>i>=31&&i<=33?'snake'+(i-28):i>=27&&i<=30?'ice'+(i-24):'gear/'+i
 const equipment=i=>'<i class="lootArt gearArt rank'+gear[i].rank+'" aria-hidden="true" style="background-image:url('+artFile(i)+'.webp)"></i>'
 // Use the equipped IDs, never a preview candidate. The smith's "all" tab selects none.
 function slotButtons(equipped,selected){
  return slots.map((name,index)=>{
   const id=equipped[index],g=gear[id]
   const art=g?equipment(id):'<i class="slotEmpty" aria-hidden="true">＋</i>'
   return '<button type="button" class="gearSlot dialogChoice" data-slot="'+index+'" aria-pressed="'+(selected===index)+'">'+
    '<small>'+name+(g?'　R'+g.rank:'')+'</small>'+art+'<span>'+(g?g.name:'未装備')+'</span></button>'
  }).join('')
 }

 const group=b=>[3*b,3*b+1,3*b+2]
 const cost=i=>gear[i].cost
 const affordable=(i,p)=>p.coins>=gear[i].fee&&cost(i).every(([id,n])=>p.bag[id]>=n)
 // Ver.1.5.0 introduced records after Medusa. Never extend this exemption to new bosses.
 const legacyBossCount=5
 const hasLegacyAccess=(p,b)=>p.legacyAccess&&b>=0&&b<legacyBossCount
 function unlockHint(p,b,mode){
  if(hasLegacyAccess(p,b)||(!b&&!mode))return ''
  const prev=mode?b:b-1,required=mode?mode-1:0
  return p.wins[prev][required]?'':bosses[prev]+'の'+(required?'HARD':'NORMAL')+'をクリアすると解放'
 }
 function spendSeal(b){
  const p=read()
  if(unlockHint(p,b,2)||!(p.seals[b]>0))return false
  p.seals[b]--
  save(p)
  return true
 }
 const fightMillis=fight=>Math.max(1,Math.round(fight.seconds*1000))
 const fightTime=fight=>(fightMillis(fight)/1000).toFixed(3)+'秒'
 function recordFight(p,b,m,h,fight,won){
  const r=p.records[b][m]
  if(!won)r.losses++
  if(!fight)return
  r.damage+=fight.damage
  r.just+=fight.just
  const value=fightMillis(fight)
  const peak=fight.peak>(r.strongest?.value??0)
  const fast=won&&(!r.fastest||value<r.fastest.value)
  if(peak)r.strongest={value:fight.peak,h}
  if(fast)r.fastest={value,h}
  if(won&&!fight.hurt)r.untouched++
  return {peak,fast}
 }
 function report(b,m,fight,won,updates){
  const box=document.getElementById('fightReport')
  if(!box)return
  if(box.parentElement)box.parentElement.scrollTop=0
  if(!fight){box.innerHTML='';return}
  const row=(label,value,best)=>'<div><dt>'+label+'</dt><dd>'+value+(best?'<strong>自己ベスト更新</strong>':'')+'</dd></div>'
  box.innerHTML='<h2>今回の戦績</h2><p>'+bosses[b]+'　'+['NORMAL','HARD','VERY HARD'][m]+(won&&!fight.hurt?'　ノーダメージ討伐':'')+'</p><dl>'+
   row(won?'討伐タイム':'戦闘時間',fightTime(fight),updates?.fast)+
   row('一撃の最大ダメージ',quantity(fight.peak),updates?.peak)+
   row('総与ダメージ',quantity(fight.damage))+row(fight.guard?'ジャストガード':'ジャスト回避',quantity(fight.just,'回'))+'</dl>'
 }
 function defeat(b,h,m,fight){
  const share=document.getElementById('shareVictory')
  if(share){share.hidden=true;share.removeAttribute('href')}
  let updates
  try{
   const p=read()
   const changes=recordFight(p,b,m,h,fight,false)
   save(p)
   updates=changes
  }catch{document.getElementById('loot').textContent='戦績を保存できませんでした。'}
  report(b,m,fight,false,updates)
 }
 function rollLoot(b,hp,maxHP,mode){
  const base=rewardBase(b,mode)
  // Round the HARD bonus first to keep the entire VERY HARD payout exactly 4x.
  const factor=mode===2?veryHardFactor:1
  const bonus=factor*Math.round((base/factor)*Math.min(maxHP,Math.max(0,hp))/(2*maxHP))
  const coins=base+bonus
  const drops=group(b).map(i=>Math.random()*100<chance[mode][i%3]?1:0)
  const rare=Math.random()<stoneRate,seal=Math.random()<sealRate[mode]
  return {b,mode,base,bonus,coins,drops,rare,seal}
 }
 function addLoot(p,{b,coins,drops,rare,seal}){
   p.coins+=coins
   if(rare)p.pebbles++
   if(seal)p.seals[b]++
   drops.forEach((n,j)=>p.bag[b*3+j]+=n)
 }
 function drawLoot({b,mode,base,bonus,coins,drops,rare,seal},p,coop=false){
  const box=document.getElementById('loot')
  if(!p){box.innerHTML='<p>端末に保存できませんでした。ブラウザの保存設定をご確認ください。</p>';return}
  const won=group(b).filter((id,j)=>drops[j])
  const cards=won.map(i=>'<div class="lootTile won rank'+(i%3+1)+'">'+icon(i)+'<span class="lootGrade">R'+(i%3+1)+'</span><strong>'+items[i]+'</strong><em>＋1</em><small>所持 '+p.bag[i]+'</small></div>')
  if(rare)cards.push('<div class="lootTile won"><img src="pebble.webp" alt=""><strong>金の小石</strong><em>＋1</em><small>所持 '+p.pebbles.toLocaleString('ja-JP')+'</small></div>')
  if(seal)cards.push('<div class="lootTile won">'+paper(b)+'<strong>'+seals[b]+'</strong><em>＋1</em><small>所持 '+p.seals[b]+'</small></div>')
  box.innerHTML='<div class="payout"><div class="prize"><img src="mon.webp" alt=""><div>討伐報酬<strong>+'+amount(coins)+'</strong></div><div>所持金<strong>'+amount(p.coins)+'</strong></div></div>'+
    '<div class="breakdown">基礎 '+amount(base)+'　＋　残HPボーナス '+amount(bonus)+'</div></div>'+
    '<div class="dropsHead">'+bosses[b]+(coop?'　協力討伐':'　討伐 '+quantity(p.wins[b][mode],'回'))+'　／　'+(cards.length?'ドロップ '+cards.length+'点':'ドロップなし')+'</div>'+
    (cards.length?'<div class="wonItems">'+cards.join('')+'</div>':'')
 }
 function claimLoot(loot){
  const p=read()
  addLoot(p,loot)
  save(p)
  return p
 }
 function award(loot,h,fight){
  const {b,mode}=loot
  try{
   const p=read()
   const updates=recordFight(p,b,mode,h,fight,true)
   p.wins[b][mode]++
   addLoot(p,loot)
   save(p)
   return {p,updates}
  }catch{return {p:null}}
 }
 function result(b,h,hp,maxHP,mode=0,fight){
  const share=document.getElementById('shareVictory')
  if(share){
   const lines=[heroName(h)+'で'+bosses[b]+' '+Levels.modes[mode]+'に勝利した！']
   if(fight){
    lines.push('討伐タイム：'+fightTime(fight))
    if(!fight.hurt)lines.push('ノーダメージ討伐達成！')
   }
   lines.push('','#もののけ討伐隊','https://yusei-oni.github.io/mononoke-game/')
   share.href='https://x.com/intent/tweet?text='+encodeURIComponent(lines.join('\n'))
   share.hidden=false
  }
  const loot=rollLoot(b,hp,maxHP,mode)
  const {p,updates}=award(loot,h,fight)
  report(b,mode,fight,true,updates)
  drawLoot(loot,p)
 }
 // Only the smith can consume materials. This path accepts owned gear or an empty slot.
 function equip(h,slot,id,expected){
  const p=read()
  if(!p.heroes.includes(h)||!Number.isInteger(slot)||slot<0||slot>=slots.length||
     p[h][slot]!==expected||id!==null&&(!p.owned.includes(id)||gear[id].slot!==slot))
   throw Error('装備の状態が変わりました')
  p[h][slot]=id
  save(p)
  return p
 }
 function use(i,h){
  const p=read(),{name,slot}=gear[i],made=!p.owned.includes(i)
  if(!p.heroes.includes(h))return '未所持の剣士です'
  if(made){
   if(p.coins<gear[i].fee)return '古銭が足りません'
   if(!affordable(i,p))return '素材が足りません'
   p.coins-=gear[i].fee
   cost(i).forEach(([id,n])=>p.bag[id]-=n)
   p.owned.push(i)
  }
  const remove=p[h][slot]===i
  p[h][slot]=remove?null:i
  save(p)
  if(made)window.showReward?.('smith','R'+gear[i].rank+'　装備完成',name,equipment(i))
  return name+(remove?'を外しました':(made?'を作成し、':'を')+heroName(h)+'に装備しました')
 }
 let openSmith
 function home(){
  const $=id=>document.getElementById(id),dialog=$('smith'),url=new URL(location.href)
  let tab=0
  let filter='all',rank=0
  const hero=()=>document.querySelector('[data-hero][aria-pressed=true]').dataset.hero
  function draw(message=''){
   if(dialog.isConnected===false)return
   let p
   try{p=read()}catch{$('gearInfo').textContent='保存データを読み込めません';return}
   $('smithMoney').textContent=held(p.coins,' 文')
   $('summonStock').textContent=quantity(p.pebbles)
   $('balance').textContent=amount(p.coins)
   $('stones').textContent=quantity(p.pebbles,' 個')
   const h=hero(),s=stats(h,p),equipped=p[h]
   const count=gear.filter((g,i)=>!p.owned.includes(i)&&affordable(i,p)).length
   $('gearInfo').textContent=count?'作成可能 '+count+'件　›':'素材 '+p.bag.reduce((a,n)=>a+n,0)+'点　›'
   $('smithTitle').textContent=heroName(h)+'の装備'
   $('bonus').textContent=(effects(s.bonus)||'装備効果なし')+'　／　発動間隔 '+s.ct+'秒'
   $('worn').innerHTML=slotButtons(equipped,tab)
   $('tabs').innerHTML=labels.map((n,b)=>'<button class="dialogChoice" data-tab="'+b+'" aria-pressed="'+(tab===b)+'">'+n+'</button>').join('')
   $('stock').innerHTML=items.map((_,i)=>i).map(i=>'<div class="lootTile rank'+(i%3+1)+'">'+icon(i)+'<span class="lootGrade">R'+(i%3+1)+'</span><strong>'+items[i]+'</strong><em>'+held(p.bag[i])+'</em><small>'+['NORMAL〜','HARD〜','VERY HARD'][i%3]+'</small></div>').join('')
   const shown=gear.filter(g=>(tab===3||g.slot===tab)&&(!rank||g.rank===rank)&&(filter==='all'||filter==='ready'&&ready(g,p)||filter==='owned'&&p.owned.includes(g.id)||filter==='missing'&&!p.owned.includes(g.id))).sort((a,b)=>a.rank-b.rank||a.slot-b.slot)
   $('gearFilter').value=filter;$('rankFilter').value=rank
   $('planCount').textContent=shown.length+'件'
   $('plans').innerHTML=shown.map(({id:i,name,slot,effects:bonus,rank})=>{
    const owned=p.owned.includes(i),on=equipped[slot]===i,ok=affordable(i,p)
    const paid=p.coins>=gear[i].fee
    const req=requirement(p.coins,gear[i].fee,'<img width="20" height="20" src="mon.webp" alt="古銭">',amount)+
     cost(i).map(([id,n])=>'<button type="button" class="materialLink" data-material="'+id+'" aria-haspopup="dialog">'+
      requirement(p.bag[id],n,icon(id)+'<small class="rank'+(id%3+1)+'">R'+(id%3+1)+'</small>'+items[id]+' ')+'</button>').join('')
    return '<div id="plan'+i+'" class="recipe rank'+rank+'"><button type="button" class="zoomGear" data-zoom="'+i+'" aria-haspopup="dialog" aria-label="'+name+'を拡大">'+equipment(i)+'</button><div><small>R'+rank+'　'+slots[slot]+'</small><strong>'+name+'</strong><div class="effect">'+effects(bonus)+'</div><div class="req">'+(on?'装備中':owned?'作成済み':req)+'</div></div><button class="dialogButton primary" data-use="'+i+'" '+(!owned&&!ok?'disabled':'')+'>'+(on?'外す':owned?'装備する':ok?'作成・装備':!paid?'古銭不足':'素材不足')+'</button></div>'
   }).join('')||'<p class="saveNote">該当する装備がありません</p>'
   $('feedback').textContent=message||'作成済みの装備は全キャラで共有できます'
  }
  $('gearFilter').onchange=e=>{filter=e.target.value;draw()}
  $('rankFilter').onchange=e=>{rank=Number(e.target.value);draw()}
  const showSmith=GameUI.bind(dialog,$('closeSmith'))
  const detail=$('smithDetail'),jump=$('materialHunt')
  const showDetail=GameUI.bind(detail,$('closeSmithDetail'))
  function inspect(id,material){
   const g=material?null:gear[id]
   $('smithDetailTitle').textContent=material?items[id]:g.name
   $('smithDetailArt').innerHTML=material?icon(id):equipment(id)
   jump.hidden=!material
   jump.onclick=null
   if(material){
    const boss=Math.floor(id/3),mode=id%3
    $('smithDetailInfo').innerHTML='<b>'+bosses[boss]+'</b>R'+(mode+1)+'　'+Levels.modes[mode]+(mode<2?' 以上':'')+'で入手'
    jump.onclick=()=>{detail.close();GameUI.openHunt(boss,mode)}
   }else{
    $('smithDetailInfo').innerHTML='<b>R'+g.rank+'　'+slots[g.slot]+'</b>'+effects(g.effects)
   }
   showDetail()
  }
  function focusSlot(slot){
   $('worn').children?.[slot]?.focus({preventScroll:true})
   const id=read()[hero()][slot]
   if(id!=null)$('plan'+id)?.scrollIntoView?.({block:'center'})
  }
  function open(slot){
   if(slot!=null)tab=slot
   filter='all';rank=0;draw();showSmith()
   if(slot!=null)focusSlot(slot)
  }
  openSmith=open
  $('forgeButton').onclick=()=>open()
  dialog.onclick=e=>{
   const button=e.target.closest('button')
   if(!button)return
   const {tab:b,use:i,slot,zoom,material}=button.dataset
   if(zoom!=null)return inspect(+zoom,false)
   if(material!=null)return inspect(+material,true)
   if(b!=null){tab=+b;draw();$('tabs').children?.[tab]?.focus({preventScroll:true})}
   if(slot!=null)open(+slot)
   if(i!=null){
    try{draw(use(+i,hero()))}catch{$('feedback').textContent='保存できませんでした。空き容量と保存設定をご確認ください。'}
   }
  }
  window.addEventListener('pageshow',()=>draw())
  window.addEventListener('storage',()=>draw())
  window.addEventListener('inventorychange',()=>draw())
  if(url.searchParams.has('forge')){
   open();url.searchParams.delete('forge');url.searchParams.delete('hero');history.replaceState(null,'',url)
  }else draw()
 }
 return {rollLoot,drawLoot,claimLoot,baseCT,bosses,hasLegacyAccess,unlockHint,quantity,held,openSmith:slot=>openSmith(slot),equip,slots,slotButtons,equipment,effects,normalize,characters,summonable,recruit,summonOdds,itemPrizes,stoneRate,items,save,gear,amount,chance,rewardBase,home,stats,overall,defeat,result,advance,read,seals,sealRate,paper,spendSeal}
})()
