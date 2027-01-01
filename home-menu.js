;(()=>{
 const $=id=>document.getElementById(id),menu=$('homeMenu'),history=$('updateHistory'),trigger=$('homeMenuOpen')
 trigger.onclick=GameUI.bind(menu,$('homeMenuClose'),{backdrop:true})
 const records=$('records'),showRecords=GameUI.bind(records,$('recordsClose'),{backdrop:true})
 $('recordsOpen').onclick=()=>{
  const p=Forge.read(),r=Forge.overall(p)
  const describe=best=>best?[Forge.bosses[best.b],Levels.modes[best.m],Levels.names[best.h]].join('　'):''
  const boss=$('recordBoss'),mode=$('recordMode')
  const options=names=>names.map((name,i)=>'<option value="'+i+'">'+name+'</option>').join('')
  boss.innerHTML='<option value="">ボスを選択</option>'+options(Forge.bosses)
  mode.innerHTML='<option value="">難易度を選択</option>'+options(Levels.modes)
  mode.onchange=()=>{
   const selected=boss.value!==''&&mode.value!==''
   const best=selected?p.records[boss.value][mode.value].fastest:null
   $('bestTime').textContent=best?(best.value/1000).toFixed(3)+'秒':selected?'未記録':'—'
   $('timeInfo').textContent=best?Levels.names[best.h]:''
  }
  boss.onchange=()=>{mode.value='';mode.disabled=boss.value==='';mode.onchange()}
  boss.value='';boss.onchange()
  $('bestHit').textContent=r.strongest?Forge.quantity(r.strongest.value):'未記録'
  $('hitInfo').textContent=describe(r.strongest)
  const wins=p.wins.flat().reduce((a,b)=>a+b,0)
  $('totals').innerHTML=GameUI.recordList(r,wins)
  menu.close();showRecords()
 }
 records.addEventListener('close',()=>trigger.focus({preventScroll:true}))
 const credits=$('credits'),showCredits=GameUI.bind(credits,$('creditsClose'),{backdrop:true})
 $('creditsOpen').onclick=()=>{menu.close();showCredits()}
 credits.addEventListener('close',()=>trigger.focus({preventScroll:true}))
 const showHistory=GameUI.bind(history,$('updatesClose'),{backdrop:true,scroll:$('releaseList')})
 $('updatesOpen').onclick=()=>{menu.close();showHistory()}
 $('passOpen').addEventListener('click',()=>menu.close(),true)
 history.addEventListener('close',()=>trigger.focus({preventScroll:true}))
 $('transfer').addEventListener('close',()=>trigger.focus({preventScroll:true}))
 menu.addEventListener('close',()=>{if(!$('coop-namePanel')?.open&&!credits.open&&!records.open&&!history.open&&!$('transfer').open)trigger.focus({preventScroll:true})})
})()

// Lock once across dialog switches, including mobile browsers with viewport scrolling.
;(()=>{
 const root=document.documentElement,dialogs=[...document.querySelectorAll('dialog')]
 let saved=null
 function sync(){
  if(dialogs.some(d=>d.isConnected&&d.open)){
   if(saved)return
   saved={x:window.scrollX,y:window.scrollY}
   root.classList.add('dialogOpen')
  }else if(saved){
   root.classList.remove('dialogOpen')
   window.scrollTo(saved.x,saved.y)
   saved=null
  }
 }
 const observer=new MutationObserver(sync)
 for(const d of dialogs)observer.observe(d,{attributes:true,attributeFilter:['open']})
 observer.observe(document.body,{childList:true})
 window.addEventListener('pageshow',sync)
 sync()
})()
