// Stay in the document that received the tap so the unlocked AudioContext
// survives loading the stage. The battle URL still works on its own.
(()=>{
 let busy=false
 async function start(e){
  if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return
  e.preventDefault()
  if(e.currentTarget.getAttribute?.('aria-disabled')==='true'){

   return
  }
  if(window.coopLobby){
   window.coopLobby.choose()
   return
  }
  if(busy)return
  busy=true
  const dest=e.currentTarget.href
  try{
   window.battleAudio.unlock()
   e.currentTarget.querySelector('.launch').textContent='準備中'
   const response=await fetch('battle.html')
   if(!response.ok)throw Error('battle')
   const page=new DOMParser().parseFromString(await response.text(),'text/html')
   if(!page.getElementById('stage'))throw Error('stage')
   const scripts=[...page.scripts]
   scripts.forEach(s=>s.remove())
   history.pushState(null,'',dest)
   window.addEventListener('popstate',()=>location.reload(),{once:true})
   document.head.replaceChildren(...page.head.childNodes)
   document.body.replaceChildren(...page.body.childNodes)
   window.scrollTo(0,0)
   for(const original of scripts){
    const src=original.getAttribute('src')
    if(src==='coop-fight.js'&&typeof partySync==='function')continue
    if(src==='levels.js'||src==='forge.js'||src==='sound.js')continue
    const script=document.createElement('script')
    if(src){
     script.src=src;script.async=false
     script.onerror=()=>location.replace(dest)
    }else script.textContent=original.textContent
    document.body.append(script)
   }
  }catch{location.replace(dest)}
 }
 document.getElementById('confirmHunt').addEventListener('click',start)
})()
