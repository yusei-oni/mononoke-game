// Home dialogs share opening, dismissal and scroll reset. Native Escape stays
// available to each dialog's cancel handler (notably the summon animation).
const GameUI=(()=>{
 function bind(dialog,closeButton,{backdrop=false,canClose=()=>true,scroll=dialog}={}){
  function close(){if(canClose())dialog.close()}
  closeButton.onclick=close
  if(backdrop)dialog.addEventListener('click',e=>{
   if(e.target!==dialog)return
   const r=dialog.getBoundingClientRect()
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
  })
  return ()=>{
   if(!dialog.open)dialog.showModal()
   if(scroll!==dialog)dialog.scrollTop=0
   scroll.scrollTop=0
   scroll.scrollLeft=0
  }
 }
 function select(buttons,value,key){
  buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String((key?button.dataset[key]:i)===value)))
 }
 const baseStats=[['power','攻撃力'],['defense','防御力'],['hp','HP'],['speed','移動速度',' m/s'],['crit','クリティカル確率','%'],['mult','クリティカル倍率','倍']]
 function statList(values){
  const fields=values.ct==null?baseStats:[...baseStats,['ct','スキルCT','秒']]
  return fields.map(([key,label,unit=''])=>'<div><dt>'+label+'</dt><dd>'+values[key].toLocaleString('ja-JP',{maximumFractionDigits:6})+unit+'</dd></div>').join('')
 }
 function recordList(r,wins){
  const rows=[['総与ダメージ',r.damage,''],['ノーダメージ討伐',r.untouched],['ジャスト回避成功',r.just]]
  if(wins!==undefined)rows.unshift(['討伐数',wins])
  let html=rows.map(([label,n,unit='回'])=>'<div><dt>'+label+'</dt><dd>'+Forge.quantity(n,unit)+'</dd></div>').join('')
  if(wins===undefined){
   const best=r.fastest
   const value=best?(best.value/1000).toFixed(3)+'秒<small>'+Levels.names[best.h]+'</small>':'未記録'
   html+='<div><dt>最速討伐</dt><dd>'+value+'</dd></div>'
  }
  return html
 }
 function traitInfo(hero,level){
  if(!Levels.traits[hero])return ''
  const [name,effect]=Levels.traits[hero],required=Levels.traitLevel
  const state=level>=required?'Lv.'+required+' 解放済み':'Lv.'+required+'で解放'
  return '<div class="traitInfo"><small>固有特性</small><b class="sectionTitle">'+name+'</b><span class="traitState">'+state+'</span><p>'+effect+'</p></div>'
 }
 return {traitInfo,bind,select,baseStats,statList,recordList}
})()
