// Only the rendezvous uses Firebase. No analytics, game progress or input events.
const config={
 apiKey:'AIzaSyBoWf4J8Jl3mN2Xe5ESJnnMRyxsaaNNbCM',
 authDomain:'mononoke-toubatsutai.firebaseapp.com',
 projectId:'mononoke-toubatsutai',
 appId:'1:836063793521:web:06f9d83dc3700c9454e6d0',
 databaseURL:'https://mononoke-toubatsutai-default-rtdb.asia-southeast1.firebasedatabase.app'
}
async function connect(){
 const base='https://www.gstatic.com/firebasejs/11.10.0/firebase-'
 const [app,auth,db]=await Promise.all(['app','auth','database'].map(x=>import(base+x+'.js')))
 const instance=app.initializeApp(config,'coop')
 const session=auth.initializeAuth(instance,{persistence:auth.inMemoryPersistence})
 const {user}=await auth.signInAnonymously(session)
 return {db,store:db.getDatabase(instance),uid:user.uid}
}
function roomError(e,owner){
 if(typeof e==='string')return e
 if(e.code?.startsWith('auth/'))return '匿名認証に失敗しました。Firebase のログイン方法と通信環境を確認してください。'
 if(/permission.denied/i.test(e.code||e.message))return owner?
 '部屋を作成できません。Firebase のルールを確認してから再度お試しください。':
 '部屋が見つからないか、満員・期限切れです。番号とルールを確認してください。'
 return '通信に失敗しました。ネットワークと WebRTC の設定を確認してください。'
}
// Public codes and their private signaling paths occupy disjoint ranges.
// Each path remains a single-use offer under the existing coopV1 rules.
function slots(code){
 const n=Number(code)
 if(n>=100000&&n<400000)return [code]
 if(n>=400000&&n<550000)return [code,String(n+150000)]
 if(n>=700000&&n<800000)return [code,String(n+100000),String(n+200000)]
 return []
}
export function matching({owner,code,signal,remote,say,show,fail,count=2},open=connect){
 let db,closed=false
 const rooms=[],unsub=[]
 function remove(){for(const room of rooms.splice(0))db.remove(room).catch(()=>{})}
 function finish(){
  closed=true
  for(const stop of unsub.splice(0))stop()
  remove()
 }
 function abort(e){if(!closed){finish();fail(roomError(e,owner))}}
 const denied=e=>/permission.denied/i.test(e.code||e.message)
 async function start(){
  say('匿名で接続中…')
  const session=await open()
  if(closed)return
  db=session.db
  const ref=n=>db.ref(session.store,'coopV1/'+n)
  if(owner){
   say('部屋を準備中…')
   const offers=await Promise.all(Array.from({length:count-1},(_,i)=>signal(i+1)))
   if(closed)return
   for(let n=0;n<4;n++){
    const [base,span]=count===4?[700000,100000]:count===3?[400000,150000]:[100000,300000]
    code=String(base+crypto.getRandomValues(new Uint32Array(1))[0]%span)
    const keys=slots(code),updates={}
    keys.forEach((k,i)=>updates[k]={host:session.uid,created:db.serverTimestamp(),offer:offers[i].sdp})
    try{
     if(count===2)await db.set(ref(code),updates[code])
     else await db.update(db.ref(session.store,'coopV1'),updates)
     rooms.push(...keys.map(ref));break
    }catch(e){if(closed||n===3||!denied(e))throw e}
   }
   if(closed)return remove()
   await Promise.all(rooms.map(room=>db.onDisconnect(room).remove()))
   if(closed)return
   rooms.forEach((room,i)=>{
    let answered=false
    const stop=db.onValue(db.child(room,'answer'),snap=>{
     if(closed||answered||!snap.exists())return
     answered=true
     remote({type:'answer',sdp:snap.val()},i+1).catch(abort)
    },abort)
    unsub.push(stop)
   })
   show(code)
   say('全員に同じ部屋番号を伝えてください。有効時間は5分です。')
  }else{
   say('部屋を確認中…')
   let room
   for(const key of slots(code)){
    if(closed)return
    const candidate=ref(key)
    try{await db.set(db.child(candidate,'guest'),session.uid);room=candidate;break}
    catch(e){if(!denied(e))throw e}
   }
   if(closed)return
   if(!room)throw '部屋が見つからないか、満員・期限切れです。'
   const offer=await db.get(db.child(room,'offer'))
   if(closed)return
   if(!offer.exists())throw '部屋が閉じられました。'
   say('端末間で接続中…')
   await remote({type:'offer',sdp:offer.val()},0)
   const answer=await signal(0)
   if(!closed)await db.set(db.child(room,'answer'),answer.sdp)
  }
 }
 start().catch(abort)
 return finish
}
