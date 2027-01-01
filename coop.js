;(()=>{
 const by=id=>document.getElementById(id),$=id=>by('coop-'+id)
 const panel=$('dialog'),arena=$('arena'),bar=$('bar')
 const names=Levels.names,stages=['oni','dragon','train','wolf','medusa','kagerou'],modes=['normal','hard','very-hard']
 const portraits={oni:'oni.jpg',dragon:'dragon.jpg',train:'train.jpg',wolf:'wolf-model.webp',medusa:'medusa.webp',kagerou:'kagerou.webp'}
 const validHero=id=>typeof id==='string'&&Forge.characters.includes(id)
 const hero=()=>document.querySelector('[data-hero][aria-pressed=true]').dataset.hero
 const nameKey='mononoke.playerName'
 const clean=s=>typeof s==='string'?Array.from(s.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,'').trim()).slice(0,12).join(''):''
 let nickname=''
 try{nickname=clean(localStorage.getItem(nameKey))}catch{}
 const updateName=()=>{$('currentName').textContent=nickname||'隊士（未設定）'}
 updateName()
 const nameHelp=$('nameHelp').textContent
 const showName=GameUI.bind($('namePanel'),$('nameClose'),{backdrop:true})
 $('nameOpen').onclick=()=>{
  $('nameHelp').textContent=nameHelp;by('homeMenu').close();$('name').value=nickname;showName();$('name').focus()
 }
 $('nameForm').onsubmit=e=>{
  e.preventDefault()
  const n=clean($('name').value)
  if(Array.from($('name').value.trim()).length>12){
   $('nameHelp').textContent='12文字以内で入力してください。';return
  }
  try{localStorage.setItem(nameKey,n)}catch{$('nameHelp').textContent='保存できませんでした。';return}
  nickname=n;updateName();$('namePanel').close();syncProfile()
 }
 const links=new Map()
 let host=false,size=4,ended=false,timeout,timer,finishRoom,session,round=0,proposal,serial=0,inLobby=true
 let joined=false,roomCode='',revision=0,ready=false,roster=[],config={boss:'oni',mode:0},mine=0,profileKey='',note=''
 const connected=()=>[...links.values()].filter(l=>l.profile)
 const say=t=>{$('status').textContent=t}
 const run=fn=>()=>Promise.resolve().then(fn).catch(fail)
 const openPanel=GameUI.bind(panel,$('close'),{backdrop:true})
 $('open').onclick=()=>{if(joined){$(host?'start':'ready').focus();return}openPanel()}
 const back=()=>location.replace('./')
 $('exit').onclick=back
 $('again').onclick=back
 $('choose').onclick=()=>GameUI.openHunt(stages.indexOf(config.boss),config.mode)
 function choose(){
  const c=window.coopLobby?.selection
  if(!host||!c||proposal)return
  by('hunt').close()
  if(c.boss===config.boss&&c.mode===config.mode)return
  config={...c};revision++;ready=false
  for(const l of connected())l.ready=false
  note='討伐先が変わりました。ゲストの準備を待っています。'
  publish()
 }
 function member(){
  const id=hero()
  return {id,name:nickname||'隊士',level:Forge.read().levels[id]}
 }
 function profileSignature(){
  const p=Forge.read(),id=hero()
  return JSON.stringify([id,nickname,p.levels[id],p[id]])
 }
 function syncProfile(){
  if(!joined||!inLobby||ended||!roster.length)return
  const key=profileSignature()
  if(key===profileKey)return
  if(proposal&&host)cancelStart()
  profileKey=key;ready=false
  note='編成を変更しました。'
  announce()
 }
 for(const card of document.querySelectorAll('[data-hero]'))card.addEventListener('click',syncProfile)
 addEventListener('inventorychange',syncProfile)
 function cleanMember(p){
  if(!p||!validHero(p.id)||!Number.isInteger(p.level)||p.level<1||p.level>100)return null
  return {id:p.id,name:clean(p.name)||'隊士',level:p.level,ready:!!p.ready}
 }
 function check(c){
  const p=Forge.read(),b=stages.indexOf(c.boss)
  return Forge.unlockHint(p,b,c.mode)||(c.mode===2&&!p.seals[b]?'御札が不足しています。':'')
 }
 function resizeBar(){if(!bar.hidden)document.documentElement.style.setProperty('--coopSpace',bar.offsetHeight+'px')}
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(resizeBar).observe(bar)
 function render(){
  if(!inLobby||!joined)return
  const n=roster.length,ok=n>=2&&roster.slice(1).every(m=>m.ready)
  $('count').textContent='協力討伐　'+n+' / 4人'
  $('code').textContent=roomCode?'部屋 '+roomCode:''
  $('boss').textContent=names[config.boss]
  $('mode').textContent=Levels.modes[config.mode]+(n>=2?'　HP ×'+(n+1)/2:'')
  $('picture').src=portraits[config.boss]
  $('ready').hidden=host
  $('choose').hidden=$('start').hidden=!host
  $('start').disabled=!ok||!!proposal
  $('ready').disabled=!!proposal||!roster.length
  $('ready').setAttribute('aria-pressed',String(ready))
  $('ready').textContent=ready?'準備を解除':'出撃OK'
  $('crew').replaceChildren(...roster.map((m,i)=>{
   const row=document.createElement('div'),info=document.createElement('div'),name=document.createElement('b'),desc=document.createElement('small'),state=document.createElement('span')
   row.className='coopSeat'+(m.ready?' ok':'')
   name.textContent=m.name+(mine===i?'（自分）':'')
   desc.textContent=names[m.id]+' Lv.'+m.level
   state.textContent=i===0?'ホスト':m.ready?'✓ 出撃OK':'準備中'
   info.append(name,desc);row.append(info,state);return row
  }))
  say(note||(roster.length?check(config):'部屋に接続中…')||(proposal?'出撃確認中…':n<2?'仲間を待っています。ホームのボス一覧から討伐先を選べます。':ok?host?'全員準備完了。討伐を開始できます。':'作成者の開始を待っています。':host?'ゲスト全員の出撃OKを待っています。':'編成を確認し、出撃OKを押してください。'))
  resizeBar()
 }
 function publish(){
  const peers=connected()
  roster=[{...member(),ready},...peers.map(l=>({...l.profile,ready:!!l.ready}))]
  for(const [i,l] of peers.entries())post(l,{type:'lobby',roster,mine:i+1,config,revision,roomCode,round})
  render()
 }
 function announce(){
  if(host)return publish()
  post(links.get(0),{type:'member',profile:member(),ready,revision,round})
  render()
 }
 $('ready').onclick=()=>{
  if(host||ended||!inLobby||proposal)return
  syncProfile()
  note=ready?'':check(config)
  if(!note)ready=!ready
  announce()
 }
 function home(){
  if(panel.open)panel.close();arena.hidden=true
  document.body.classList.remove('coopBattle')
  document.body.classList.add('coopWaiting')
  bar.hidden=false;profileKey=profileSignature()
  window.coopLobby={host,choose}
  $('open').textContent='入室中'
  render()
 }
 function close(){
  if(ended)return
  ended=true;clearInterval(timer);clearTimeout(timeout);finishRoom?.()
  for(const l of links.values()){l.ch?.close();l.pc?.close();l.bus?.close()}
 }
 function fail(e){
  if(ended)return
  close()
  if(session?.me.complete&&!inLobby){
   const retry=arena.contentDocument?.getElementById('retry')
   if(retry){retry.textContent='通信終了・ホームへ';retry.onclick=back}
   return
  }
  arena.hidden=true;arena.removeAttribute('src');bar.hidden=true
  document.body.classList.remove('coopBattle','coopWaiting')
  $('menu').hidden=true;$('again').hidden=false
  $('error').textContent=typeof e==='string'?e:'接続または読み込みに失敗しました。'
  if(typeof e!=='string')console.error(e)
  $('close').onclick=back;panel.oncancel=back;panel.onclose=back;openPanel()
 }
 addEventListener('pagehide',close)
 addEventListener('pageshow',e=>{if(e.persisted)back()})
 function limit(){
  clearTimeout(timeout)
  timeout=setTimeout(()=>{
   if(host&&connected().length){finishRoom?.();roomCode='';note='募集時間が終了しました。現在の仲間で出撃できます。';publish()}
   else fail('接続がタイムアウトしました。部屋を作り直してください。')
  },300000)
 }
 function begin(owner){
  host=owner;joined=true
  $('menu').hidden=true
  home()
  if(host)publish()
  else say('部屋に接続中…')
  limit()
  timer=setInterval(tick,50)
 }
 function post(l,p){if(!ended&&l.ch?.readyState==='open')l.ch.send(JSON.stringify({...p,v:11}))}
 function broadcast(p){for(const l of links.values())if(!host||l.profile)post(l,p)}
 function tick(){
  if(ended)return
  const now=performance.now()
  if(inLobby&&now-(tick.lastCheck??-1000)>=450){tick.lastCheck=now;syncProfile()}
  let lag=false
  for(const l of links.values())if(l.open){
   if(now-l.last>30000)return disconnected(l)
   if(now-l.last>2000)lag=true
   if(now-l.ping>3000){l.ping=now;post(l,{type:'ping'})}
  }
  if(session&&!inLobby){session.me.lag=lag;if(!session.sentResult&&(host||!session.me.complete))send()}
 }
 function send(){
  if(!session||ended||session.sentResult)return
  const {me,members}=session
  if([...links.values()].some(l=>l.ch.bufferedAmount>=16384))return
  if(me.frames.length>900||me.events.length>128)return fail('通信の遅れが大きいため再接続してください。')
  const frames=me.frames.splice(0,60),events=me.events.splice(0,64)
  const ready=!!me.ready&&(!host||members.every(p=>p.ready))
  const packet={type:'play',round,ready,frames,events}
  if(ready){
   if(host){
    packet.maxima=members.map(p=>p.maximum)
    packet.fight=me.fight
   }else{packet.maximum=me.maximum;packet.report=me.report}
  }
  broadcast(packet)
  if(ready&&host&&packet.fight.done)session.sentResult=true
 }
 function receive(l,p){
  if(!session||session.me.complete||p.round!==round||!p.ready)return
  const {members,me}=session,peer=members[l.slot??l.i]
  const valid=n=>Number.isSafeInteger(n)&&n>0&&n<=1e6
  if(!validTimeline(p,host,size)||me.boss==='oni'&&p.frames.length||me.boss!=='kagerou'&&p.events.length)return
  if(host){
   if(!valid(p.maximum)||!coopSeat(p.report)||peer.ready&&peer.maximum!==p.maximum)return
   if(p.events.some(op=>op[0]===2&&op[1]!==l.slot))return
   peer.maximum=p.maximum;peer.report=p.report
  }else{
   if(!Array.isArray(p.maxima)||p.maxima.length!==size||!p.maxima.every(valid)||!coopSnapshot(p.fight,me.boss,size))return
   members.forEach((m,i)=>{if(m!==me){m.maximum=p.maxima[i];m.ready=true}})
   peer.fight=p.fight
  }
  peer.ready=true
  if(peer.frames.length>900||peer.events.length>128)return fail('通信の遅れが大きいため再接続してください。')
  peer.frames.push(...p.frames);peer.events.push(...p.events)
 }
 function propose(){
  syncProfile()
  const peers=connected()
  if(!host||!inLobby||ended||proposal||!peers.length||!peers.every(l=>l.ready))return
  const error=check(config)
  if(error){note=error;ready=false;publish();return}
  proposal={...config,round:round+1,serial:++serial,revision}
  for(const l of peers)l.accepted=false
  note='';render()
  for(const l of peers)post(l,{type:'offer',...proposal})
 }
 $('start').onclick=propose
 function again(){
  if(ended)return back()
  if(!session?.me.complete||inLobby)return
  inLobby=true;ready=false;proposal=null;note='';roster=[]
  arena.removeAttribute('src');delete arena.duelRoom
  window.dispatchEvent(new Event('inventorychange'))
  home()
  if(host)publish()
  else announce()
 }
 function launch(c,ids,seat){
  if(!inLobby||!proposal||c.serial!==proposal.serial||c.round!==round+1)return
  if(!Array.isArray(ids)||ids.length<2||ids.length>4||!ids.every(validHero)||ids[seat]!==hero())return fail('編成が変わりました。再接続してください。')
  size=ids.length;round=c.round;inLobby=false;proposal=null;ready=false
  clearTimeout(timeout);finishRoom?.();roomCode=''
  for(const l of links.values())l.ready=false
  const members=ids.map((id,i)=>({id,name:roster[i]?.name||'隊士',ready:false,boss:c.boss,frames:[],events:[]}))
  const me=members[seat]
  session={me,members,seat,them:members[host?1:0],host,local:false,send,again,fail}
  arena.duelRoom=session
  arena.onload=()=>arena.contentWindow.focus()
  for(const d of document.querySelectorAll('dialog[open]'))d.close()
  bar.hidden=true;
  document.body.classList.remove('coopWaiting');document.body.classList.add('coopBattle')
  arena.src='./battle.html?boss='+c.boss+'&mode='+modes[c.mode]+'&hero='+me.id+'&party=1&round='+round
  arena.hidden=false
 }
 function cancelStart(){
  proposal=null
  for(const q of connected())post(q,{type:'cancel'})
 }
 function message(l,p){
  if(!p||p.v!==11)return fail('バージョンが異なります。全員再読み込みしてください。')
  l.last=performance.now()
  if(p.type==='play')return receive(l,p)
  if(host){
   if(p.type==='join'&&!l.profile){
    if(!inLobby||proposal||round||connected().length>=3){post(l,{type:'closed'});return}
    l.profile=cleanMember(p.profile)
    if(!l.profile)return
    l.ready=false;note='';panel.close()
    if(connected().length===3){finishRoom?.();clearTimeout(timeout)}
    publish()
   }else if(p.type==='member'&&l.profile&&p.round===round){
    const profile=cleanMember(p.profile)
    if(!profile)return
    if(proposal)cancelStart()
    l.profile=profile;l.ready=p.revision===revision&&p.ready===true
    note='';if(inLobby)publish()
   }else if(p.type==='accept'&&proposal&&proposal.serial===p.serial&&l.profile){
    if(profileKey!==profileSignature()){syncProfile();return}
    if(!p.ok){
     cancelStart();l.ready=false;note=l.profile.name+' の準備を確認してください。';publish();return
    }
    l.accepted=true
    const peers=connected()
    if(peers.every(q=>q.accepted)){
     const ids=[hero(),...peers.map(q=>q.profile.id)],c=proposal
     for(const [i,q] of peers.entries()){
      q.slot=i+1
      post(q,{type:'start',ids,seat:q.slot,serial:c.serial})
     }
     for(const q of [...links.values()])if(!q.profile)drop(q)
     launch(c,ids,0)
    }
   }
  }else if(p.type==='lobby'&&p.round===round&&inLobby){
   if(!Array.isArray(p.roster)||p.roster.length>4||!stages.includes(p.config?.boss)||![0,1,2].includes(p.config.mode))return
   const rows=p.roster.map(cleanMember)
   if(rows.some(m=>!m)||!rows[p.mine])return
   if(p.revision!==revision){ready=false;note='討伐先が変わりました。'}
   roster=rows;mine=p.mine;revision=p.revision;config=p.config
   roomCode=String(p.roomCode||'').slice(0,6)
   ready=rows[mine].ready;clearTimeout(timeout);render()
  }else if(p.type==='offer'&&p.round===round+1&&p.revision===revision&&p.boss===config.boss&&p.mode===config.mode){
   const ok=!!(inLobby&&ready&&profileKey===profileSignature()&&!check(config))
   if(ok){proposal=p;note='';render()}
   else ready=false
   post(l,{type:'accept',serial:p.serial,ok})
  }else if(p.type==='cancel'){proposal=null;render()}
  else if(p.type==='closed')fail('募集が終了しました。')
  else if(p.type==='start'&&proposal&&p.serial===proposal.serial&&Number.isInteger(p.seat)&&p.seat>0){
   launch(proposal,p.ids,p.seat)
  }
 }
 function drop(l){
  if(!links.delete(l.i))return
  l.ch?.close();l.bus?.close();l.pc?.close()
 }
 function disconnected(l){
  if(ended||links.get(l.i)!==l)return
  if(host&&inLobby){
   drop(l)
   
   if(proposal)cancelStart()
   note='仲間が退出しました。';publish()
  }else fail('仲間が退出したか、通信が切れました。')
 }
 function link(i){
  const l={i}
  links.set(i,l)
  l.attach=ch=>{
   if(l.ch||ch.label!=='coop1'){ch.close();return}
   l.ch=ch
   ch.onclose=()=>disconnected(l)
   ch.onerror=()=>disconnected(l)
   ch.onmessage=e=>{
    if(ended||!links.has(l.i)||typeof e.data!=='string'||e.data.length>65536)return
    let p
    try{p=JSON.parse(e.data)}catch{return}
    message(l,p)
   }
   ch.onopen=()=>{
    l.last=l.ping=performance.now();l.open=true
    if(host)post(l,{type:'welcome'})
    else post(l,{type:'join',profile:member()})
   }
  }
  return l
 }
 function rtc(i){
  if(!window.RTCPeerConnection)throw 'WebRTCが使えません。'
  const l=link(i),pc=l.pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]})
  pc.onconnectionstatechange=()=>{if(['failed','closed'].includes(pc.connectionState))disconnected(l)}
  if(host)l.attach(pc.createDataChannel('coop1'))
  else pc.ondatachannel=e=>l.attach(e.channel)
  return pc
 }
 async function signal(pc){
  await pc.setLocalDescription(host?await pc.createOffer():await pc.createAnswer())
  if(pc.iceGatheringState!=='complete')await new Promise(resolve=>{
   const handle=setTimeout(resolve,5000)
   pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete'){clearTimeout(handle);resolve()}}
  })
  if(!pc.localDescription.sdp.includes('a=candidate:'))throw '接続に使えるネットワークが見つかりません。'
  return pc.localDescription.toJSON()
 }
 async function joinRoom(owner){
  begin(owner)
  const {matching}=await import('./coop-rooms.js')
  if(ended)return
  if(host)for(let i=1;i<size;i++)rtc(i)
  else rtc(0)
  finishRoom=matching({owner,count:size,code:$('number').value,say,fail,
   signal:i=>signal(links.get(i).pc),remote:(desc,i)=>links.get(i).pc.setRemoteDescription(desc),
   show:code=>{roomCode=code;publish()}
  })
 }
 $('createRoom').onclick=run(()=>joinRoom(true))
 $('roomForm').onsubmit=e=>{e.preventDefault();run(()=>joinRoom(false))()}
})()
