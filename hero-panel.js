;(()=>{
 const $=id=>document.getElementById(id)
 const panel=$('heroPanel'),zoom=$('hpZoom')
 const profiles={
  chidori:['刀','踏み込みながら斜めに二度斬り、最後に横薙ぎで仕留める三連撃。','連撃・飛千鳥','一気に間合いを詰め、刀で五連撃を浴びせる。最後の一撃が最も強い。'],
  sui:['風の斬撃','刀を振るたびに風の刃を飛ばす。離れた場所から三回続けて攻撃できる。','風巻','前方に竜巻を放つ。敵に当たるとその場にとどまり、範囲内の敵に最大七回ダメージを与える。'],
  aka:['大剣','重い大剣を振り抜く三連撃。三段目の威力が特に高い。','炎旋斬','炎をまとった大剣で回転斬りを繰り出す。敵を間合いに捉え続けると最大七回ヒットする。'],
  pirate:['カトラスと銃','カトラスで左右から斬り込み、左手の銃で二連射する四段攻撃。','水弾','銃に水の力を溜め、前方へ強力な水弾を撃つ。通常の銃弾より弾速が遅い。'],
  higan:['大鎌','左右から斜めに斬り下ろし、右足を軸に一回転して水平に薙ぎ払う。','巨大鎌','ジャスト回避で魂蝶（こんちょう）を1匹、極・ジャスト回避で3匹獲得（最大3匹）。発動時に魂蝶をすべて消費し、1匹につき1回鎌を拡大。威力と攻撃範囲が上がる。0匹でも使用可能。'],
  kasumi:['クナイと小刀','逆手に構えたクナイと小刀で、左右交互に素早く斬り込む五連撃。','瞬身斬','前方にクナイを投げる。命中すると敵の近くへ瞬間移動し、両手の刃でクロス斬りを繰り出す。']
 }
 const stats=[['power','攻撃力'],['defense','防御力'],['hp','HP'],['speed','移動速度',' m/s'],['crit','クリ率','%'],['mult','クリ倍率','倍'],['ct','スキルCT','秒']]
 const num=n=>n.toLocaleString('ja-JP',{maximumFractionDigits:6})
 let hero,data,slot,candidate
 function open(details){
  hero=document.querySelector('[data-hero][aria-pressed=true]').dataset.hero
  data=Forge.read()
  if(!data.heroes.includes(hero))return
  $('heroHeading').textContent=Levels.names[hero]+(details?'の詳細':'の装備')
  $('heroCaption').textContent=Levels.roman[hero]+'　Lv.'+data.levels[hero]
  $('hpGear').hidden=details;$('hpDetails').hidden=!details
  if(details){
   const [weapon,attack,skill,desc]=profiles[hero]
   $('heroBase').innerHTML=GameUI.statList({...Levels.get(hero,data.levels[hero]),ct:Forge.baseCT})
   const sheet=$('hpSheet')
   sheet.src=Levels.sheets[hero];sheet.alt=Levels.names[hero]+'の三面図'
   const defense=hero==='pirate'
    ?['パリィ','カトラスで弾く','攻撃を受ける直前に構える。成功するとダメージを防ぎ、そのまま銃で二連射して反撃する。']
    :['回避',hero==='kasumi'?'瞬身の反撃':'ジャスト回避',
      (hero==='higan'?'前傾姿勢のまま右に一回転してかわす。ジャスト回避に成功すると紅い蝶が舞う。':hero==='aka'?'ステップで攻撃をかわす。':hero==='kasumi'?'ジャスト回避で姿を消し、敵の背後からクロス斬り。背後が場外なら場内の敵に近い位置へ移る。':'敵の攻撃に合わせて素早く身をかわす。')+
      'ジャスト回避でスキルの残りCTを5秒短縮。極・ジャスト回避なら即座に再使用できる。']
   $('hpMoves').innerHTML=[['通常攻撃',weapon,attack],defense,['スキル',skill,desc]].map(([kind,title,body])=>
    '<div><small>'+kind+'</small><b class="sectionTitle">'+title+'</b><p>'+body+'</p></div>').join('')+
    GameUI.traitInfo(hero,data.levels[hero])
  }else chooseSlot(0)
  showPanel()
 }
 function chooseSlot(index){
  slot=index;candidate=data[hero][slot]
  $('hpSlots').innerHTML=Forge.slotButtons(data[hero],slot)
  const list=Forge.gear.filter(g=>g.slot===slot&&data.owned.includes(g.id)).sort((a,b)=>b.rank-a.rank||a.id-b.id)
  $('hpCategory').textContent='所持'+Forge.slots[slot]+'　'+list.length+'件'
  const current=data[hero][slot]
  const items=$('hpItems')
  items.innerHTML=list.map(g=>'<button class="dialogChoice rank'+g.rank+'" data-item="'+g.id+'">'+Forge.equipment(g.id)+
    '<span><small>R'+g.rank+'</small> '+g.name+(g.id===current?'<em>装備中</em>':'')+'<span>'+Forge.effects(g.effects)+'</span></span></button>').join('')||
    '<p>この部位の装備はまだありません。<br>「装備作成へ」から素材を使って作れます。</p>'
  if(current!==null)items.insertAdjacentHTML('afterbegin','<button class="dialogChoice" data-item="none">−　この部位の装備を外す</button>')
  $('hpScroll').scrollTop=0
  preview()
 }
 function preview(){
  const current=data[hero][slot],changed=candidate!==current
  const choices=[...$('hpItems').children].filter(el=>el.dataset.item!=null)
  GameUI.select(choices,candidate===null?'none':String(candidate),'item')
  const before=Levels.combat(hero,data)
  const next=data[hero].slice();next[slot]=candidate
  const after=Levels.combat(hero,{...data,[hero]:next})
  const name=i=>i===null?'未装備':Forge.gear[i].name
  $('hpCandidate').textContent=changed?name(current)+' → '+name(candidate):'現在の能力値'
  $('hpStats').innerHTML=stats.map(([key,label,unit=''])=>{
   const a=before[key],b=after[key],gain=key==='ct'?b<a:b>a
   return '<div><span>'+label+'</span><span>'+(a===b?num(a)+unit:num(a)+' → <b class="'+(gain?'hpGain':'hpLoss')+'">'+num(b)+unit+'</b>')+'</span></div>'
  }).join('')
  $('hpMessage').textContent=changed?'変更後の能力値を表示中':''
  $('hpApply').textContent=!changed?'変更する装備を選択':candidate===null?'装備を外す':'この装備に変更'
  $('hpApply').disabled=!changed
 }
 $('hpSlots').onclick=e=>{
  const b=e.target.closest('[data-slot]')
  if(b){chooseSlot(+b.dataset.slot);$('hpSlots').children[slot].focus({preventScroll:true})}
 }
 $('hpItems').onclick=e=>{
  const b=e.target.closest('[data-item]')
  if(b){candidate=b.dataset.item==='none'?null:+b.dataset.item;preview()}
 }
 $('hpApply').onclick=()=>{
  const item=candidate
  try{data=Forge.equip(hero,slot,item,data[hero][slot])}
  catch{$('hpMessage').textContent='保存できませんでした。装備画面を開き直してください。';return}
  chooseSlot(slot)
  $('hpMessage').textContent=item===null?'装備を外しました':Forge.gear[item].name+'を装備しました'
  window.dispatchEvent(new Event('inventorychange'))
 }
 $('hpSmith').onclick=()=>{panel.close();Forge.openSmith(slot)}
 $('hpArt').onclick=()=>{
  const img=$('hpFull');img.src=$('hpSheet').src;img.alt=$('hpSheet').alt
  showZoom()
 }
 const showZoom=GameUI.bind(zoom,$('hpBack'),{scroll:$('hpFull').parentElement})
 const showPanel=GameUI.bind(panel,$('hpClose'))
 $('detailsOpen').onclick=()=>open(true)
 $('equipOpen').onclick=()=>open(false)
 const equipButton=$('equipOpen')
 const detailsButton=$('detailsOpen')
 detailsButton.disabled=true
 Levels.ready.then(()=>{equipButton.disabled=detailsButton.disabled=false}).catch(()=>{equipButton.textContent=detailsButton.textContent='読込失敗'})
 window.addEventListener('storage',()=>{
  if(panel.open){if(zoom.open)zoom.close();panel.close()}
 })
})()
