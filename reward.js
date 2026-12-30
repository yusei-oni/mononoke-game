// Only a successful purchase or first craft triggers the effect.
window.showReward=(panel,label,value,art)=>{
 const host=document.getElementById(panel)
 if(!host?.open)return
 const forge=panel==='smith'
 host.querySelector('.rewardFlash')?.remove()
 const flash=document.createElement('div')
 flash.className='rewardFlash '+(forge?'crafted':'levelled')
 flash.setAttribute('role','status')
 flash.innerHTML='<div class="rewardSign">'+art+'</div><div><div class="rewardLabel"></div><strong></strong></div>'
 flash.querySelector('.rewardLabel').textContent=label
 flash.querySelector('strong').textContent=value
 const sign=flash.firstChild
 for(let i=0;i<18;i++){
  const mote=document.createElement('i')
  const angle=i*2.4,radius=39+Math.random()*52
  mote.style.setProperty('--tx',(Math.cos(angle)*radius)+'px')
  mote.style.setProperty('--ty',(forge?Math.sin(angle)*radius:-radius)+'px')
  mote.style.animationDelay=(Math.random()*.19)+'s'
  mote.className='rewardSpark';sign.append(mote)
 }
 host.append(flash)
 setTimeout(()=>flash.remove(),1550)
 try{window.battleAudio.reward(forge)}catch{}
}
