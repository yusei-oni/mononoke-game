const Transfer=(()=>{
 const el=id=>document.getElementById(id),dialog=el('transfer'),input=el('passCode'),msg=el('passMsg')
 const backup='mononoke.backup',encoder=new TextEncoder()
 // Preserve old envelope decoders and keys when introducing a new format.
 const prefix='MNT1-',from64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
 const key=()=>crypto.subtle.importKey('raw',from64('ScMci0Q6sd1TMPRWP7UzU/W2wlDh73OI7MhqtyrWZ5c='),'AES-GCM',false,['encrypt','decrypt'])
 const params=iv=>({name:'AES-GCM',iv,additionalData:encoder.encode(prefix)})
 async function encode(save){
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const buf=await crypto.subtle.encrypt(params(iv),await key(),encoder.encode(JSON.stringify(save)))
  return prefix+btoa(String.fromCharCode(...iv,...new Uint8Array(buf))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
 }
 async function decode(text){
  const s=text.replace(/\s/g,'')
  if(/^MNT\d+-/.test(s)&&!s.startsWith(prefix))throw RangeError('未対応のコードです。ゲームを更新してください。')
  if(s.length>32000||!/^MNT1-[a-zA-Z0-9_-]+$/.test(s))throw Error()
  const b=from64(s.slice(prefix.length).replaceAll('-','+').replaceAll('_','/'))
  const bytes=await crypto.subtle.decrypt(params(b.slice(0,12)),await key(),b.slice(12))
  const data=JSON.parse(new TextDecoder().decode(bytes))
  if(!Number.isInteger(data.schema)||data.schema<1)throw Error()
  return Forge.normalize(data)
 }
 if(!dialog)return {encode}
 let pending,rev=0
 function reset(){
  rev++;pending=null;msg.textContent=''
  el('passPreview').hidden=true;el('passCopy').hidden=true
  el('passCheck').hidden=input.readOnly
 }
 function summary(p){
  return p.heroes.map(h=>Levels.names[h]+' Lv.'+p.levels[h]).join('　')+'\n古銭 '+p.coins.toLocaleString('ja-JP')+'文　金の小石 '+p.pebbles+'個　装備 '+p.owned.length+'点'
 }
 function preview(p,label){
  pending={p,before:JSON.stringify(Forge.read())}
  el('passInfo').textContent=label+'\n'+summary(p)
  el('passPreview').hidden=false
  el('passApply').scrollIntoView({block:'nearest'})
 }
 function clear(){
  input.value='';input.readOnly=false;reset()
  try{el('passRestore').hidden=!localStorage.getItem(backup)}catch{el('passRestore').hidden=true}
 }
 const showTransfer=GameUI.bind(dialog,el('passClose'))
 el('passOpen').onclick=()=>{clear();showTransfer()}
 dialog.onclose=clear
 input.oninput=reset
 el('passNew').onclick=async()=>{
  clear();const token=rev
  try{
   const code=await encode(Forge.read())
   if(token!==rev)return
   input.value=code;input.readOnly=true;el('passCheck').hidden=true;el('passCopy').hidden=false
   input.select();msg.textContent='発行しました。移行先の「引き継ぎ」に貼り付けてください。'
  }catch{if(token===rev)msg.textContent='発行できません。保存設定と暗号化機能をご確認ください。'}
 }
 el('passPaste').onclick=()=>{clear();input.focus()}
 el('passCopy').onclick=async()=>{
  input.select()
  try{await navigator.clipboard.writeText(input.value);msg.textContent='コピーしました。'}
  catch{msg.textContent='選択したコードを手動でコピーしてください。'}
 }
 el('passCheck').onclick=async()=>{
  reset();const token=rev
  try{
   const p=await decode(input.value)
   if(token===rev)preview(p,'引き継ぐデータ')
  }catch(e){if(token===rev)msg.textContent=e instanceof RangeError?e.message:'読み込めません。コード全体を貼り付けてください。'}
 }
 el('passRestore').onclick=()=>{
  clear()
  try{preview(Forge.normalize(JSON.parse(localStorage.getItem(backup))),'前回の上書き直前のデータ')}
  catch{msg.textContent='バックアップを読み込めません。'}
 }
 el('passApply').onclick=()=>{
  if(!pending)return
  try{
   const current=JSON.stringify(Forge.read())
   if(current!==pending.before){reset();msg.textContent='所持状況が変わりました。再確認してください。';return}
   localStorage.setItem(backup,current)
   Forge.save(pending.p)
  }catch{msg.textContent='保存できません。ブラウザの空き容量と保存設定をご確認ください。';return}
  pending=null;location.reload()
 }
})()
