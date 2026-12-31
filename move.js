;(()=>{
 const old='https://chidori-ken.workspace-867577.chatgpt.site'
 const $=id=>document.getElementById(id),home=$('home'),button=$('move'),status=$('status')
 const dest=new URL(home.href),saveKey='chidori.forge.v1',backup='mononoke.backup'
 const names={chidori:'凛',sui:'翠',aka:'紅金',pirate:'ヴァルター',kasumi:'霞',higan:'彼岸',kongo:'金剛'}
 const summary=p=>p.heroes.map(h=>names[h]+' Lv.'+p.levels[h]).join('　')+'\n古銭 '+p.coins.toLocaleString('ja-JP')+'文　金の小石 '+p.pebbles+'個　討伐 '+p.wins.flat().reduce((a,b)=>a+b,0)+'回'
 function show(text){$('summary').textContent=text;$('summary').hidden=false}
 function action(label,fn){
  button.textContent=label;button.hidden=false;button.onclick=fn;home.className='secondary'
 }
 function fail(text){button.hidden=true;home.className='';status.textContent=text}
 if(window.top!==window.self)return fail('ブラウザで直接開いてください。')
 if(location.origin===old){
  $('title').textContent='公開サイト移転のお知らせ'
  try{
   if(localStorage.getItem(saveKey)===null){
    status.textContent='このブラウザには旧サイトのセーブがありません。以前のデータを移すには、プレイしていた端末とブラウザでこのページを開いてください。'
    return
   }
   show('旧サイトのセーブ\n'+summary(Forge.read()))
  }catch{return fail('セーブを読み込めません。ブラウザの保存設定をご確認ください。旧サイトのデータは変更していません。')}
  status.textContent='もののけ討伐隊はGitHub Pagesに移転しました。セーブを新しいタブにコピーします。旧サイトのデータは残ります。今後の進行は新サイトに保存されます。'
  home.textContent='移行せず新サイトを開く'
  $('manual').hidden=false
  function read(){if(localStorage.getItem(saveKey)===null)throw Error();return Forge.read()}
  $('copy').onclick=async()=>{
   try{
    const code=await Transfer.encode(read())
    $('code').value=code;$('code').hidden=false
    try{await navigator.clipboard.writeText(code);$('notice').textContent='コピーしました。'}
    catch{$('code').select();$('notice').textContent='選択されたコードを手動でコピーしてください。'}
   }catch{$('notice').textContent='コードを発行できませんでした。'}
  }
  let child,timer
  function fallback(){
   child=null;button.disabled=false;$('manual').open=true
   status.textContent='新サイトと通信できません。別タブを許可して再試行するか、下の引き継ぎコードをご利用ください。'
  }
  action('データを引き継いで移動',()=>{
   child=window.open(new URL('move.html',dest).href,'_blank')
   if(!child)return fallback()
   button.disabled=true;status.textContent='新しいタブで移行を進めています。'
   timer=setTimeout(fallback,20000)
  })
  window.addEventListener('message',e=>{
   if(!child||e.source!==child||e.origin!==dest.origin||e.data!=='mnt-ready')return
   clearTimeout(timer)
   try{
    child.postMessage({type:'mnt-save',save:read(),hero:localStorage.getItem('duel.hero'),bgm:localStorage.getItem('duel.bgm')},dest.origin)
    child=null;button.disabled=false;status.textContent='新しいタブにデータを送りました。移行結果は新しいタブで確認してください。旧サイトのセーブは残っています。'
   }catch{fallback()}
  })
  return
 }
 const source=window.opener
 if(location.origin!==dest.origin||!source)return fail('旧サイトの「データを引き継いで移動」から開いてください。')
 let received=false
 const timer=setTimeout(()=>fail('旧サイトと通信できません。旧サイトから再試行するか、引き継ぎコードをご利用ください。'),20000)
 window.addEventListener('message',e=>{
  if(received||e.origin!==old||e.source!==source||e.data?.type!=='mnt-save')return
  received=true;clearTimeout(timer);window.opener=null
  try{
   const p=Forge.normalize(e.data.save),before=localStorage.getItem(saveKey)
   const current=before===null?null:Forge.read()
   if(current&&JSON.stringify(current)===JSON.stringify(p))return location.replace(home.href)
   function apply(){
    try{
     if(localStorage.getItem(saveKey)!==before)return fail('新サイトのデータが変わりました。旧サイトからやり直してください。')
     if(current)localStorage.setItem(backup,before)
     Forge.save(p)
    }catch{return fail('保存できませんでした。空き容量と保存設定を確認し、旧サイトから再試行してください。')}
    try{
     if(p.heroes.includes(e.data.hero))localStorage.setItem('duel.hero',e.data.hero)
     if(['on','off'].includes(e.data.bgm))localStorage.setItem('duel.bgm',e.data.bgm)
    }catch{}
    location.replace(home.href)
   }
   if(!current)return apply()
   $('title').textContent='新サイトにもセーブがあります'
   status.textContent='進行状況は合算できません。上書きすると、直前のセーブを1件だけ「データ引き継ぎ」のバックアップに残します。'
   show('新サイト（現在）\n'+summary(current)+'\n\n旧サイト（移行元）\n'+summary(p))
   home.textContent='新サイトのセーブで続ける'
   action('旧サイトのデータで上書きする',apply)
  }catch{fail('データを読み込めませんでした。旧サイトのセーブは残っています。')}
 })
 source.postMessage('mnt-ready',old)
})()
