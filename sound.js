window.battleAudio=(()=>{
 const Engine=window.AudioContext||window.webkitAudioContext
 const samples={},failed=new Set(),voices=new Set()
 let audio,master,enabled=true,unavailable=!Engine
 function loadEffects(names){
  if(!audio)return
  for(const name of names){
   if(name in samples)return
   samples[name]=null
   fetch(name+'.wav').then(r=>r.arrayBuffer()).then(data=>audio.decodeAudioData(data))
    .then(buffer=>samples[name]=buffer).catch(()=>failed.add(name))
  }
 }
 function unlock(){
  if(!enabled||unavailable)return
  try{
   if(!audio){
    audio=new Engine({latencyHint:'interactive'})
    master=audio.createGain();master.gain.value=.78;master.connect(audio.destination)
    loadEffects(['critical','swish','slam','slice','just','fire'])
   }
   if(audio.state!=='running')audio.resume().catch(()=>{})
  }catch{unavailable=true}
 }
 // Short filtered air bursts, swept downward as each serpent opens its jaw.
 let breathNoise
 function serpentNoise(gain,rate,rush){
  if(!enabled||audio?.state!=='running')return
  if(!breathNoise){
   breathNoise=audio.createBuffer(1,audio.sampleRate,audio.sampleRate)
   const data=breathNoise.getChannelData(0)
   for(let j=0;j<data.length;j++)data[j]=Math.random()*2-1
  }
  const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),env=audio.createGain()
  const now=audio.currentTime,len=(rush?.76:.59)/rate
  source.buffer=breathNoise;filter.type='bandpass';filter.Q.value=rush?.86:2.3
  filter.frequency.setValueAtTime((rush?430:2100)*rate,now)
  filter.frequency.linearRampToValueAtTime((rush?1450:4900)*rate,now+(rush?.21:.09))
  filter.frequency.exponentialRampToValueAtTime((rush?320:1250)*rate,now+len)
  env.gain.setValueAtTime(.001,now)
  env.gain.linearRampToValueAtTime(gain*.69,now+(rush?.16:.07))
  env.gain.exponentialRampToValueAtTime(.001,now+len)
  source.connect(filter);filter.connect(env);env.connect(master)
  voices.add(source);source.onended=()=>{voices.delete(source);env.disconnect()}
  source.start(now);source.stop(now+len)
 }
 // A single cached burst with a brittle initial crack, glass resonances
 // and scattered high-frequency impacts as fragments hit the floor.
 let paneBuffer
 function paneBreak(gain){
  if(!enabled||audio?.state!=='running')return
  if(!paneBuffer){
   const rate=audio.sampleRate
   paneBuffer=audio.createBuffer(1,Math.ceil(rate*1.42),rate)
   const samples=paneBuffer.getChannelData(0)
   function ping(start,hz,volume,decay){
    const begin=Math.floor(rate*start),end=Math.min(samples.length,begin+Math.ceil(rate*decay*6))
    const step=2*Math.PI*hz/rate
    for(let i=begin;i<end;i++){
     const t=(i-begin)/rate
     samples[i]+=volume*Math.min(1,t*950)*Math.exp(-t/decay)*Math.sin(step*(i-begin))
    }
   }
   let prev=0
   for(let i=0;i<rate*.23;i++){
    const noise=2*Math.random()-1,t=i/rate
    samples[i]=(noise-prev)*(.24*Math.exp(-t*57)+.095*Math.exp(-t*14))
    prev=noise
   }
   for(const [i,hz] of [741,1327,2171,2894,3703,4817].entries())
    ping(.002*i,hz,.16-i*.015,i<2?.09:.18)
   for(let i=0;i<34;i++){
    const at=.035+Math.random()**2*.89,hz=1850+Math.random()*5550
    ping(at,hz,.078*(1-at*.74),.029+Math.random()*.067)
    ping(at+.012,hz*.627,.035,.037)
   }
   let peak=.01
   for(const value of samples)peak=Math.max(peak,Math.abs(value))
   for(let i=0;i<samples.length;i++)samples[i]*=.91/peak
  }
  const source=audio.createBufferSource(),level=audio.createGain()
  source.buffer=paneBuffer;level.gain.value=gain
  source.connect(level);level.connect(master)
  voices.add(source);source.onended=()=>{voices.delete(source);level.disconnect()}
  source.start()
 }
 function play(name,gain,rate){
  if(name==='paneBreak')return paneBreak(gain)
  if(name==='glass'||name==='umbra'||name==='fracture'){
   if(!enabled||audio?.state!=='running')return
   const shatter=name==='fracture',low=name==='umbra'
   for(let i=0;i<(shatter?12:5);i++){
    const o=audio.createOscillator(),g=audio.createGain(),at=audio.currentTime+(shatter?.014:.034)*i
    const f=(low?118:shatter?800:523)*rate*(shatter?1+Math.random()*3:[1,1.5,2.03,2.68,3.99][i])
    o.type=low?'triangle':'sine';o.frequency.setValueAtTime(f,at)
    o.frequency.exponentialRampToValueAtTime(f*(low?.42:shatter?.51:1.02),at+.31)
    g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(gain*(shatter?.09:.22)/(1+i*.32),at+.006)
    g.gain.exponentialRampToValueAtTime(.0001,at+(shatter?.28:1))
    o.connect(g);g.connect(master);voices.add(o);o.onended=()=>{voices.delete(o);g.disconnect()}
    o.start(at);o.stop(at+1.01)
   }
   return
  }
  if(name==='hiss'||name==='scaleRush')return serpentNoise(gain,rate,name==='scaleRush')
  if(name==='bloom'&&enabled&&audio?.state==='running'){
   const at=audio.currentTime
   for(const [hz,end,amp,len] of [[195,102,.49,.19],[386,307,.32,.155],[795,1360,.24,.135],[1820,1850,.145,.21]]){
    const osc=audio.createOscillator(),env=audio.createGain()
    osc.type=hz<200?'triangle':'sine'
    osc.frequency.setValueAtTime(hz*rate,at)
    osc.frequency.exponentialRampToValueAtTime(end*rate,at+len)
    env.gain.setValueAtTime(.001,at)
    env.gain.linearRampToValueAtTime(gain*amp,at+.009)
    env.gain.exponentialRampToValueAtTime(.0001,at+len)
    osc.connect(env);env.connect(master);voices.add(osc)
    osc.onended=()=>{voices.delete(osc);env.disconnect()}
    osc.start(at);osc.stop(at+len+.01)
   }
   return
  }
  if(name==='wound'&&enabled&&audio?.state==='running'){
   const at=audio.currentTime
   for(const [type,hz,end,amp,len] of [['triangle',295,51,.66,.24],['sawtooth',907,105,.16,.095],['sine',126,43,.43,.32]]){
    const osc=audio.createOscillator(),env=audio.createGain()
    osc.type=type;osc.frequency.setValueAtTime(hz,at);osc.frequency.exponentialRampToValueAtTime(end,at+len)
    env.gain.setValueAtTime(.001,at);env.gain.linearRampToValueAtTime(gain*amp,at+.003);env.gain.exponentialRampToValueAtTime(.0001,at+len)
    osc.connect(env);env.connect(master);voices.add(osc)
    osc.onended=()=>{voices.delete(osc);env.disconnect()}
    osc.start(at);osc.stop(at+len+.01)
   }
   return
  }
  if(!enabled||audio?.state!=='running'||!samples[name])return
  const source=audio.createBufferSource(),volume=audio.createGain()
  source.buffer=samples[name];source.playbackRate.value=rate;volume.gain.value=name==='roar'?gain*1.75:gain
  source.connect(volume);volume.connect(master);voices.add(source)
  source.onended=()=>voices.delete(source);source.start()
 }
 function stop(){for(const source of voices)source.stop();voices.clear()}
 function status(names){
  if(unavailable||!enabled)return 'off'
  if(audio?.state!=='running')return 'blocked'
  return names.every(n=>samples[n]||failed.has(n))?'ready':'loading'
 }
 // Start the second download only after the first track has started.
 // Keep playing the current score until its replacement can actually start.
 const scores=new Map()
 let track,current,wanted=false,musicOn=true
 try{musicOn=localStorage.getItem('duel.bgm')!=='off'}catch{}
 function prepare(name){
  if(!audio||!name||scores.has(name)||!musicOn)return
  scores.set(name,null)
  fetch(name+'-battle.mp3').then(r=>{
   if(!r.ok)throw Error('score')
   return r.arrayBuffer()
  }).then(data=>audio.decodeAudioData(data)).then(b=>{
   if(track!==name&&!(name==='meisa'&&track==='serpents')){scores.delete(name);return}
   scores.set(name,b)
   if(track===name&&wanted)startMusic()
  }).catch(()=>scores.delete(name))
 }
 function serpentPhase(queen){
  track=queen?'meisa':'serpents'
  if(wanted)startMusic()
 }
 function startMusic(){
  wanted=true
  if(!audio||!musicOn||!track||current?.name===track)return
  const buffer=scores.get(track)
  if(!buffer){prepare(track);return}
  if(current){stopMusic(.65);wanted=true}
  if(track==='meisa')scores.delete('serpents')
  const source=audio.createBufferSource(),level=audio.createGain()
  source.buffer=buffer;source.loop=true
  level.gain.value=0
  source.connect(level);level.connect(master)
  source.start()
  level.gain.setTargetAtTime(document.hidden?0:.54,audio.currentTime,.08)
  current={source,level,name:track}
  if(track==='serpents')prepare('meisa')
 }
 function stopMusic(time=.42){
  wanted=false
  if(!current)return
  const {source,level}=current
  current=null
  level.gain.setTargetAtTime(0,audio.currentTime,time/4)
  source.stop(audio.currentTime+time)
 }
 function musicControls(stage){
  const toggle=document.getElementById('bgm')
  if(!toggle||!window.location)return
  track=stage||new URLSearchParams(window.location.search).get('boss')
  if(track==='medusa')track='serpents'
  if(!['oni','train','wolf','serpents','kagerou'].includes(track))track='dragon'
  prepare(track)
  function label(){
   toggle.setAttribute('aria-pressed',String(musicOn))
   toggle.setAttribute('aria-label',musicOn?'BGMを切る':'BGMを入れる')
  }
  label()
  toggle.onclick=()=>{
   musicOn=!musicOn
   try{localStorage.setItem('duel.bgm',musicOn?'on':'off')}catch{}
   label()
   if(musicOn){
    if(!enabled)document.getElementById('sfx').click()
    if(wanted)startMusic()
   }else{
    const resume=wanted
    stopMusic(.14);wanted=resume
   }
  }
  document.addEventListener('visibilitychange',()=>{
   if(current)current.level.gain.setTargetAtTime(document.hidden?0:.54,audio.currentTime,.05)
  })
  window.addEventListener('pagehide',()=>{if(current)current.level.gain.value=0})
 }
 function bind(stage){
  unlock()
  // The home screen unlocks audio before launch.js switches the URL to battle.
  const boss=stage||new URLSearchParams(window.location?.search).get('boss')
  if(boss==='train')loadEffects(['whistle','door'])
  if(!['train','kagerou','oni'].includes(boss))loadEffects(['roar'])
  if(boss==='medusa')loadEffects(['meisaRise','meisaCurse','meisaFall'])
  if(stage==='oni'||typeof isKasumi!=='undefined'&&isKasumi)loadEffects(['warpOut','warpIn'])
  musicControls(stage)
  const button=document.getElementById('sfx')
  function label(){
   button.textContent=enabled?'音入':'音切';button.setAttribute('aria-pressed',String(enabled))
  }
  label()
  button.onclick=()=>{
   enabled=!enabled;unlock()
   if(master)master.gain.setTargetAtTime(enabled?.78:0,audio.currentTime,.008)
   label()
   if(enabled)play('swish',.56,1.1)
  }
  for(const ev of ['pointerdown','keydown','touchend','click'])window.addEventListener(ev,unlock,true)
 }
 // Short non-musical effects. Schedule directly so a first tap needs no sample download.
 function reward(forge,trait=false){
  unlock()
  if(!enabled||!audio||!master)return
  const start=audio.currentTime+.012
  function soundPart(freq,end,delay,duration,level){
   const osc=audio.createOscillator(),gain=audio.createGain(),at=start+delay
   osc.frequency.setValueAtTime(freq,at)
   osc.frequency.exponentialRampToValueAtTime(end,at+duration)
   gain.gain.setValueAtTime(0,at)
   gain.gain.linearRampToValueAtTime(level,at+.005)
   gain.gain.exponentialRampToValueAtTime(.0001,at+duration)
   osc.connect(gain);gain.connect(master)
   osc.onended=()=>{voices.delete(osc);gain.disconnect()}
   voices.add(osc);osc.start(at);osc.stop(at+duration+.01)
  }
  if(trait){
   // Low impact, a rising shimmer and the ringing overtones of a struck bell.
   soundPart(185,44,0,.38,.35)
   soundPart(330,2100,.018,.35,.105)
   for(const [hz,amp] of [[726,.19],[1454,.1],[2045,.07],[3060,.038]]){
    soundPart(hz,hz*.997,.26,1.64,amp)
   }
   soundPart(2395,3760,.42,.55,.034)
  }else if(forge){
   soundPart(235,53,0,.22,.42)
   for(const [i,hz] of [967,1742,2793,4112].entries())
    soundPart(hz,hz*.996,.008,.98-i*.135,.15/(i+1))
   soundPart(2120,3190,.17,.42,.06)
  }else{
   soundPart(435,1630,0,.37,.18)
   soundPart(872,3230,.015,.38,.06)
   soundPart(1670,1680,.21,.89,.12)
   soundPart(2512,2520,.22,.7,.045)
  }
 }
 // Temple bells with inharmonic partials and a long, beating tail.
 function summon(phase,hero=false){
  unlock()
  if(!enabled||!audio||!master)return
  const now=audio.currentTime+.01
  const reveal=phase==='result',rare=hero&&reveal
  const root={charge:780,gate:615,flash:1190,result:hero?880:810}[phase]
  const bells=rare?[[0,root,.82],[.105,1108.73,.86],[.21,1318.51,1],[.38,1760,2.1]]
   :[[0,root,reveal?1.55:phase==='flash'?.68:1.25]]
  const volume=rare?.11:reveal?.135:.095
  for(const [delay,hz,length] of bells){
   const at=now+delay
   for(const [ratio,strength,decay] of [[1,1,1],[1.004,.53,.92],[2.014,.42,.79],[2.72,.17,.45],[3.99,.15,.49],[5.36,.065,.24]]){
    const tone=audio.createOscillator(),env=audio.createGain()
    const end=at+decay*length
    tone.frequency.setValueAtTime(hz*ratio,at)
    env.gain.setValueAtTime(0,at)
    env.gain.linearRampToValueAtTime(volume*strength,at+.025)
    env.gain.exponentialRampToValueAtTime(.0001,end)
    tone.connect(env);env.connect(master);voices.add(tone)
    tone.onended=()=>{voices.delete(tone);env.disconnect()}
    tone.start(at);tone.stop(end+.01)
   }
  }
  if(rare||phase==='gate'){
   for(let i=0;i<9;i++){
    const shimmer=audio.createOscillator(),env=audio.createGain()
    const at=now+.035*i,f=1350+((i*137)%509)*2
    shimmer.frequency.setValueAtTime(f,at)
    shimmer.frequency.exponentialRampToValueAtTime(f*1.42,at+.68)
    env.gain.setValueAtTime(0,at)
    env.gain.linearRampToValueAtTime(rare?.018:.009,at+.14)
    env.gain.exponentialRampToValueAtTime(.0001,at+.88)
    shimmer.connect(env);env.connect(master);voices.add(shimmer)
    shimmer.onended=()=>{voices.delete(shimmer);env.disconnect()}
    shimmer.start(at);shimmer.stop(at+.9)
   }
  }
 }
 window.duelSound=play
 return {serpentPhase,reward,summon,unlock,bind,status,stop,startMusic,stopMusic}
})()
