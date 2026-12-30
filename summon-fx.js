// Decorative light, orbiting talismans and particles. No reward decisions are made here.
function SummonFX(canvas){
 const g=canvas.getContext('2d'),TAU=Math.PI*2
 let raf=0,started=0,mode='idle',rare=false
 const seeds=Array.from({length:128},(_,i)=>({a:i*2.399963,r:(i*71%127)/127,s:1+(i%9)/5,p:i*.37}))
 function stop(){cancelAnimationFrame(raf);raf=0;if(g)g.clearRect(0,0,canvas.width,canvas.height)}
 function start(m,h=false){
  stop();if(!g)return
  mode=m;rare=h;started=performance.now();raf=requestAnimationFrame(draw)
 }
 // A second, petal-shaped halo opens only for a new companion.
 function blossom(t,R,result){
  const open=result?1:Math.min(1,(t-1.25)/1.1)
  const bloom=1-(1-open)**3
  const radius=R*(.36+.64*bloom)*(result?1+.3*Math.exp(-t*5):1)
  g.save()
  g.scale(radius,radius)
  g.globalAlpha=bloom
  for(let layer=0;layer<2;layer++){
   g.save()
   g.rotate((layer?-1:1)*t*.15+layer*Math.PI/12)
   const glow=g.createLinearGradient(0,0,0,-1.4)
   glow.addColorStop(0,'#7a194600');glow.addColorStop(.67,layer?'#ff824b44':'#ffce6238');glow.addColorStop(1,'#fff9cc09')
   g.fillStyle=glow;g.strokeStyle=layer?'#fff1adbb':'#e7a04d99';g.lineWidth=.009
   for(let i=0;i<12;i++){
    g.rotate(TAU/12)
    const end=layer?1.23:1.49
    g.beginPath();g.moveTo(0,-.45)
    for(const s of [-1,1]){
     if(s===1)g.moveTo(0,-.45)
     g.bezierCurveTo(s*.37,-.82,s*.18,-end+.29,0,-end)
    }
    g.stroke()
    g.lineTo(0,-.45);g.fill()
    g.fillStyle='#fff1b8';g.beginPath()
    g.moveTo(0,-end-.07);g.lineTo(.029,-end);g.lineTo(0,-end+.07);g.lineTo(-.029,-end);g.fill()
    g.fillStyle=glow
   }
   g.restore()
  }
  if(result){
   for(let i=0;i<56;i++){
    const p=seeds[i],u=(p.r+t*(.22+p.s*.045))%1
    const x=2.45*Math.sin(p.a)+.13*Math.cos(t*2+p.p)
    const y=-1.55+3.25*u
    g.save();g.translate(x,y);g.rotate(p.p+t*1.63)
    g.scale(.026*p.s*(.62+.38*Math.sin(4*t+p.a)),.051*p.s)
    g.globalAlpha=.84*Math.sin(Math.PI*u)
    g.fillStyle=i%3?'#ffd685':'#ff9699'
    g.beginPath();g.moveTo(0,1);g.quadraticCurveTo(-1.25,-.14,-.28,-1)
    g.lineTo(0,-.65);g.lineTo(.28,-1);g.quadraticCurveTo(1.25,-.14,0,1);g.fill();g.restore()
   }
  }
  g.restore()
 }
 function draw(now){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h){raf=requestAnimationFrame(draw);return}
  const px=Math.min(2,devicePixelRatio||1)
  if(canvas.width!==Math.round(w*px)||canvas.height!==Math.round(h*px)){canvas.width=Math.round(w*px);canvas.height=Math.round(h*px)}
  g.setTransform(px,0,0,px,0,0);g.clearRect(0,0,w,h)
  const t=(now-started)/1000,cx=w/2,cy=h*.44,R=Math.min(w,h)*.32
  const live=mode==='play',result=mode==='burst',energy=live?Math.min(1,t/2.4):result?Math.max(.15,1-t*.48):.12
  const warm=rare&&(result||t>1.25),rgb=warm?'255,205,107':'113,222,255',light=warm?'#fff2ad':'#e0faff'
  g.save();g.translate(cx,cy);g.globalCompositeOperation='lighter'
  const aura=g.createRadialGradient(0,0,3,0,0,R*1.65)
  aura.addColorStop(0,'rgba('+rgb+','+(.10+.24*energy)+')');aura.addColorStop(.45,'rgba('+rgb+','+(.06+.13*energy)+')');aura.addColorStop(1,'transparent')
  g.fillStyle=aura;g.fillRect(-w,-h,w*2,h*2)
  if(warm)blossom(t,R,result)
  for(let j=0;j<3;j++){
   const radius=R*(.62+j*.2),rotation=t*(j%2?-1:1)*(.12+energy*.9)
   g.save();g.rotate(rotation);g.strokeStyle='rgba('+rgb+','+(.22+energy*.45)+')';g.lineWidth=j===2?1.7:.8
   g.beginPath();g.arc(0,0,radius,0,TAU);g.stroke()
   for(let i=0;i<48;i++){const a=i*TAU/48;g.beginPath();g.moveTo(Math.cos(a)*radius,Math.sin(a)*radius);g.lineTo(Math.cos(a)*(radius-(i%4===0?9:3)),Math.sin(a)*(radius-(i%4===0?9:3)));g.stroke()}
   if(j===2)for(let i=0;i<8;i++){
    g.save();g.rotate(i*TAU/8);g.translate(radius+5,0);g.rotate(Math.PI/4);g.strokeRect(-4,-4,8,8);g.restore()
   }
   g.restore()
  }
  if(live&&t>1.25||result){
   const a=result?Math.max(0,1-t*.55):Math.min(1,(t-1.25)*1.3)
   for(let i=0;i<12;i++){
    const angle=i*TAU/12+t*.08,spread=.026+(i%3)*.014
    g.fillStyle='rgba('+rgb+','+(.055*a)+')'
    g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(angle-spread)*w,Math.sin(angle-spread)*w);g.lineTo(Math.cos(angle+spread)*w,Math.sin(angle+spread)*w);g.fill()
   }
  }
  for(let i=0;i<seeds.length;i++){
   if(mode==='idle'&&i>43)break
   const p=seeds[i],angle=p.a+t*(.12+energy*2.1)*(i%2?1:-1)
   const f=(p.r+t*(result?.62:live?-.48:.035)+100)%1
   const radius=result?R*(.3+f*2.4):R*(.26+f*1.65)
   const x=Math.cos(angle)*radius,y=Math.sin(angle)*radius*.94,alpha=.13+.82*Math.sin(f*Math.PI)**2
   const size=p.s*(.6+energy*1.2)
   g.globalAlpha=alpha*(result?Math.max(0,1-t*.45):1)
   g.fillStyle=i%4?light:'#f9cd7a'
   g.save();g.translate(x,y);g.rotate(angle)
   g.fillRect(-size*1.7,-size*.36,size*3.4,size*.72)
   if(i%6===0)g.fillRect(-size*.36,-size*2,size*.72,size*4)
   g.restore()
  }
  g.restore()
  if(result&&t>(rare?4:2)){raf=0;return}
  raf=requestAnimationFrame(draw)
 }
 return {stop,idle:()=>{if(!matchMedia('(prefers-reduced-motion: reduce)').matches)start('idle')},play:h=>start('play',h),burst:h=>{if(!matchMedia('(prefers-reduced-motion: reduce)').matches)start('burst',h);else stop()}}
}
