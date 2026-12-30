;(()=>{
 const $=id=>document.getElementById(id)
 const cards=[...document.querySelectorAll('[data-hero]')]
 const rail=document.querySelector('.roster'),summon=$('summon')
 const train=document.createElement('button')
 train.id='trainOpen';train.disabled=true
 const actions=document.createElement('div')
 actions.className='heroActions'
 actions.innerHTML='<button id="equipOpen" aria-haspopup="dialog" disabled>装備</button><button id="detailsOpen" aria-haspopup="dialog">詳細</button>'
 for(const card of cards){
  const col=document.createElement('div')
  col.className='heroColumn'
  card.before(col);col.append(card)
  card.onclick=()=>{
   const id=card.dataset.hero
   if(!Forge.read().heroes.includes(id)){openSummon();return}
   select(id,true)
  }
 }
 let active
 function select(requested,scroll=false){
  const p=Forge.read()
  active=p.heroes.includes(requested)?requested:p.heroes[0]
  for(const card of cards){
   const h=card.dataset.hero,owned=p.heroes.includes(h)
   card.setAttribute('aria-pressed',String(h===active))
   card.classList.toggle('locked',!owned)
   card.querySelector('b').innerHTML=Levels.names[h]+' <span class="rosterLevel">'+(owned?'Lv.'+p.levels[h]:'ガチャで入手')+'</span>'
   card.disabled=false
   if(h!==active)continue
   card.parentNode.append(train,actions)
   train.textContent=Levels.names[h]+'を育成　›'
   if(scroll||card.offsetLeft+card.offsetWidth>rail.offsetWidth)rail.scrollTo({left:card.parentNode.offsetLeft-(rail.clientWidth-card.offsetWidth)/2,behavior:scroll?'smooth':'instant'})
  }
  $('choice').textContent=Levels.names[active]+'で出撃'
  $('stones').textContent=Forge.quantity(p.pebbles,' 個')
  try{localStorage.setItem('duel.hero',active)}catch{}
 }
 rail.addEventListener('wheel',e=>{
  if(Math.abs(e.deltaX)>=Math.abs(e.deltaY)||!e.deltaY)return
  if(e.deltaY<0?rail.scrollLeft<=0:rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-1)return
  e.preventDefault();rail.scrollLeft+=e.deltaY
 },{passive:false})
 const scene=$('summonScene'),fx=SummonFX($('summonCanvas'))
 let busy=false,pending=null,sequence=0
 const pct=n=>(Math.round(n*10000)/100).toLocaleString('ja-JP')+'%'
 function refresh(){
  const p=Forge.read(),{pool,heroRate,itemRate}=Forge.summonOdds(p)
  $('summonRates').innerHTML='<div><span>未所持キャラ</span><strong>'+pct(heroRate)+'</strong></div><div><span>アイテム</span><strong>'+pct(itemRate)+'</strong></div>'
  $('odds').innerHTML='<h3>キャラ</h3>'+Forge.characters.map(h=>
   '<div><i class="portrait '+h+'Face"></i><b><span class="heroRoman">'+Levels.roman[h]+'</span>'+Levels.names[h]+'</b><small>'+(pool.includes(h)?pct(heroRate/pool.length):'所持済み')+'</small></div>').join('')+
   '<h3>アイテム</h3>'+Forge.itemPrizes.map(item=>'<div><img src="'+item.art+'" alt=""><b>'+item.name+' ×'+item.count.toLocaleString('ja-JP')+'</b><small>'+pct(itemRate*item.weight/100)+'</small></div>').join('')
  $('stoneCount').textContent='金の小石　'+Forge.held(p.pebbles,' 個')
  $('drawHero').disabled=busy||!p.pebbles
  $('drawHero').textContent=busy?'召喚中…':!p.pebbles?'金の小石が足りません':'金の小石 1個で引く'
  $('summonClose').disabled=busy
  $('skipSummon').hidden=!busy
 }
 function phase(name,type,title,detail=''){
  scene.dataset.phase=name
  $('summonType').textContent=type
  $('outcome').textContent=title
  $('summonDetail').textContent=detail
 }
 function resetScene(){
  fx.stop()
  $('arrival').hidden=true;$('gem').hidden=false
  scene.dataset.tier='item'
  phase('ready','祈願','新たな仲間と宝を迎える')
 }
 function finish(){
  if(!busy||!pending)return
  const won=pending;busy=false;pending=null;sequence++
  const hero=won.kind==='hero'
  $('gem').hidden=true;$('arrival').hidden=false
  $('arrival').innerHTML=hero?'<i class="portrait '+won.hero+'Face"></i>':'<img src="'+won.art+'" alt="">'
  phase('result',hero?'新たな仲間':'アイテム獲得',hero?Levels.names[won.hero]:won.name,hero?Levels.roman[won.hero]+'　仲間に加わった！':'× '+won.count.toLocaleString('ja-JP'))
  fx.burst(hero)
  try{window.battleAudio.summon('result',hero)}catch{}
  select(hero?won.hero:active,true)
  refresh()
  window.dispatchEvent(new Event('inventorychange'))
 }
 function openSummon(){
  if(busy||summon.open)return
  resetScene();refresh();showSummon()
  fx.idle()
 }
 $('summonOpen').onclick=openSummon
 const showSummon=GameUI.bind(summon,$('summonClose'),{canClose:()=>!busy})
 $('skipSummon').onclick=finish
 summon.addEventListener('cancel',e=>{if(busy){e.preventDefault();finish()}})
 summon.addEventListener('close',()=>{if(busy)finish();fx.stop()})
 $('drawHero').onclick=()=>{
  if(busy)return
  let won
  try{won=Forge.recruit()}catch{$('outcome').textContent='保存できませんでした';return}
  if(!won){refresh();return}
  busy=true;pending=won;const token=++sequence
  $('arrival').hidden=true;$('gem').hidden=false
  scene.dataset.tier=won.kind==='hero'?'hero':'item'
  $('oddsDetails').open=false;summon.scrollTop=0
  phase('charge','召喚','光を集めています…')
  refresh()
  try{window.battleAudio.summon('charge')}catch{}
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return}
  fx.play(won.kind==='hero')
  setTimeout(()=>{if(token!==sequence||!busy)return;phase('gate','召喚','召喚陣が開く…');try{window.battleAudio.summon('gate',won.kind==='hero')}catch{}},1250)
  setTimeout(()=>{if(token!==sequence||!busy)return;phase('flash','召喚','');try{window.battleAudio.summon('flash')}catch{}},2400)
  setTimeout(()=>{if(token===sequence&&busy)finish()},2850)
 }
 let last
 try{last=localStorage.getItem('duel.hero')}catch{}
 select(params.get('hero')||last)
 for(const ev of ['storage','pageshow'])window.addEventListener(ev,()=>{
  if(!rail.isConnected)return
  select(active)
  if(summon.open&&!busy)refresh()
 })
 Forge.home()
})()
