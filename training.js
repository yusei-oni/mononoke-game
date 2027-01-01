;(()=>{
 const $=id=>document.getElementById(id),dialog=$('academy')
 const bosses=['oni','dragon','train','wolf','medusa','kagerou']
 const rows=GameUI.baseStats
 const fmt=Forge.quantity,mon=Forge.amount
 let id='chidori',shown,cost
 let mode=-1,target=0
 const hunt=$('hunt'),confirmHunt=$('confirmHunt')
 const modeButtons=[...document.querySelectorAll('[data-mode]')]
 modeButtons.forEach(t=>t.disabled=true)
 const cardList=[...document.querySelectorAll('.card')]
 const recommend=[['1','3','6','10','15','20'],['30〜40','40〜50','50〜60','55〜65','60〜70','65〜75'],['90〜95','95〜100','100','100','100','100']]
 function showHunts(p){
  if(!modeButtons.length)return
  GameUI.select(modeButtons,mode)
  cardList.forEach((card,i)=>{
   const locked=!!Forge.unlockHint(p,i,0)
   card.classList.toggle('locked',locked)
   card.querySelector('.launch').textContent=locked?'解放条件を確認':'難易度選択'
   let badge=card.querySelector('.sealCount')
   if(!badge){badge=document.createElement('span');badge.className='sealCount';card.append(badge)}
   badge.innerHTML=Forge.paper(i)+'<span>'+Forge.seals[i]+'<br>× '+fmt(p.seals[i])+'</span>'
  })
  const hero=document.querySelector('[data-hero][aria-pressed=true]').dataset.hero
  $('hunter').textContent=Levels.names[hero]+'　Lv.'+p.levels[hero]
  modeButtons.forEach((el,i)=>{
   const locked=!!Forge.unlockHint(p,target,i)
   el.classList.toggle('locked',locked)
   el.querySelector('small').textContent=locked?'未解放':'推奨 Lv.'+recommend[i][target]
  })
  const hint=mode<0?'':Forge.unlockHint(p,target,mode)
  const noSeal=mode===2&&!p.seals[target]
  const wins=mode<0?0:p.wins[target][mode]
  $('rewardPanel').hidden=$('huntRecord').hidden=mode<0
  $('huntHistory').open=false
  $('huntHistory').hidden=mode<0||!!hint
  $('huntTotals').innerHTML=mode<0||hint?'':GameUI.recordList(p.records[target][mode])
  const details=$('bossStats')
  details.hidden=!wins
  if(!wins)details.open=false
  $('bossBase').innerHTML=wins?GameUI.statList(Levels.get(bosses[target],mode+1)):''
  confirmHunt.setAttribute('aria-disabled',String(mode<0||!!hint||noSeal))
  confirmHunt.removeAttribute('href')
  confirmHunt.querySelector('.launch').textContent=mode<0?'難易度を選んでください':hint?'未解放':noSeal?'御札不足':'確定して出撃'
  if(mode<0)return
  $('recordLabel').textContent=Levels.modes[mode]
  $('killCount').textContent='討伐数　'+fmt(wins,'回')
  $('unlockHint').hidden=!!wins&&!hint
  $('unlockHint').textContent=hint||(Forge.hasLegacyAccess(p,target)?'この難易度で再討伐すると能力値を表示':'この難易度で初討伐すると能力値を表示')
  $('basePay').textContent='基礎報酬　'+Forge.amount(Forge.rewardBase(target,mode))
  $('stoneRate').textContent='金の小石　入手率 '+Math.round(Forge.stoneRate*100)+'%'
  $('dropRates').textContent=Forge.chance[mode].map((n,j)=>'R'+(j+1)+'素材 '+(n?n+'%':'対象外')).join('　')
  $('modeInfo').textContent=Forge.seals[target]+'　'+Forge.held(p.seals[target],'枚')+'　／　'+['勝利時に20%で獲得','勝利時に1枚獲得',noSeal?'HARDで入手できます':'出撃後に1枚使用して挑戦'][mode]
  if(window.coopLobby&&!hint&&!noSeal){
   confirmHunt.querySelector('.launch').textContent=window.coopLobby.host?'討伐先に設定':'作成者が選択します'
   confirmHunt.setAttribute('aria-disabled',String(!window.coopLobby.host))
   confirmHunt.href='#coop-bar'
   window.coopLobby.selection={boss:bosses[target],mode}
  }else if(!hint&&!noSeal)confirmHunt.href='battle.html?'+new URLSearchParams({boss:bosses[target],hero,mode:['normal','hard','very-hard'][mode]})
 }
 function openHunt(i,recommended){
  const p=Forge.read(),card=cardList[i]
  target=i;mode=recommended??(Forge.unlockHint(p,i,0)?0:-1)
  $('bossStats').open=false
  $('targetName').textContent=card.querySelector('h3').textContent
  $('region').textContent=card.querySelector('small').textContent
  $('targetArt').src=card.querySelector('img').src
  showHunts(p);showHunt()
 }
 GameUI.openHunt=openHunt
 cardList.forEach((card,i)=>card.onclick=()=>openHunt(i))
 const showHunt=GameUI.bind(hunt,$('closeHunt'))
 modeButtons.forEach((button,i)=>button.onclick=()=>{
  mode=i;$('bossStats').open=false;showHunts(Forge.read())
 })
 function redraw(message=''){
  if(!dialog.isConnected)return
  const p=Forge.read(),lv=p.levels[id],a=Levels.get(id,lv),b=lv<100?Levels.get(id,lv+1):null
  shown=lv;cost=a.cost
  $('balance').textContent=$('pocket').textContent=mon(p.coins)
  document.querySelectorAll('[data-hero] b').forEach(t=>{
   const h=t.closest('[data-hero]').dataset.hero
   if(!p.heroes.includes(h))return
   t.innerHTML=Levels.names[h]+' <span class="rosterLevel">Lv.'+p.levels[h]+'</span>'
  })
  showHunts(p)
  $('levelName').textContent=Levels.names[id]
  $('levelRange').textContent='Lv.'+lv+(b?' → '+(lv+1):'　MAX')
  $('levelFill').style.width=lv+'%'
  $('comparison').innerHTML='<div class="trainRow labels"><span>基礎能力</span><span>現在</span><span>'+(b?'強化後':'上限')+'</span></div>'+rows.map(([key,label,unit=''])=>
    '<div class="trainRow"><span>'+label+'</span><span>'+fmt(GameUI.statValue(key,a[key]))+unit+'</span><strong>'+(b?fmt(GameUI.statValue(key,b[key]))+unit:'—')+'</strong></div>').join('')
  const live=Levels.combat(id,p)
  $('liveStats').textContent='装備込み　'+rows.map(([k,label,unit=''])=>label+' '+fmt(GameUI.statValue(k,live[k]))+unit).join('　')+'　CT '+live.ct+'秒'
  $('trainTrait').innerHTML=GameUI.traitInfo(id,lv)
  const lack=cost-p.coins
  $('advance').disabled=!b||lack>0
  $('advance').textContent=b?'レベルアップ　'+mon(cost):'最高レベル到達'
  $('trainMessage').textContent=[message,b&&lack>0?'あと '+mon(lack)+' 必要です':''].filter(Boolean).join('　')
 }
 $('trainOpen').onclick=()=>{
  id=document.querySelector('[data-hero][aria-pressed=true]').dataset.hero
  $('academyTitle').textContent=Levels.names[id]+'の育成'
  redraw();showAcademy()
 }
 const showAcademy=GameUI.bind(dialog,$('trainClose'))
 const award=$('traitAward'),confirmAward=$('traitConfirm')
 const showAward=GameUI.bind(award,confirmAward,{canClose:()=>!confirmAward.disabled})
 let armTimer,earliest
 function waitForPause(){
  clearTimeout(armTimer)
  confirmAward.disabled=true
  armTimer=setTimeout(()=>{confirmAward.disabled=false},Math.max(400,earliest-Date.now()))
 }
 award.oncancel=e=>{if(confirmAward.disabled)e.preventDefault()}
 award.onpointerdown=()=>{if(confirmAward.disabled)waitForPause()}
 award.onkeydown=e=>{if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault()}
 function celebrate(from,to){
  const [name,effect]=Levels.traits[id]
  dialog.querySelector('.rewardFlash')?.remove()
  $('traitPortrait').className='portrait '+id+'Face'
  $('traitHero').textContent=Levels.names[id]+'　Lv.'+from+' → '+to
  $('traitTitle').textContent=name
  $('traitEffect').textContent=effect
  earliest=Date.now()+1300
  waitForPause()
  showAward()
  try{window.battleAudio?.reward(false,true)}catch{}
 }
 $('advance').onclick=()=>{
  if(award.open)return
  try{
   // inventorychange redraws the next preview synchronously and replaces shown.
   const from=shown,to=Forge.advance(id,from,cost)
   window.dispatchEvent(new Event('inventorychange'))
   const unlock=to===Levels.traitLevel&&Levels.traits[id]?'固有特性「'+Levels.traits[id][0]+'」解放！':''
   if(unlock)celebrate(from,to)
   else window.showReward?.('academy',Levels.names[id]+'　レベルアップ','Lv.'+from+' → '+to,'<span class="upMark">↑</span>')
   redraw(Levels.names[id]+'が Lv.'+to+' になりました'+(unlock?'　'+unlock:''))
  }catch{redraw('育成できませんでした。残高と保存設定をご確認ください')}
 }
 Levels.ready.then(()=>{
  if(!dialog.isConnected)return
  redraw();$('trainOpen').disabled=false;modeButtons.forEach(t=>t.disabled=false)
  for(const event of ['pageshow','storage','inventorychange'])window.addEventListener(event,()=>{if(dialog.isConnected){Levels.select();redraw()}})
 }).catch(()=>{$('trainOpen').textContent='育成データを読み込めませんでした'})
})()
