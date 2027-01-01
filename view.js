const $=id=>document.getElementById(id),T=THREE,scene=new T.Scene(),camera=new T.PerspectiveCamera(12,1,.015,40),r=renderer(),canvas=r.domElement
$('stage').append(canvas)
const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
let model
async function load(){
 await dojoReady
 if(dojo?.mountAlly)await dojo.mountAlly()
 if(new URLSearchParams(location.search).get('boss')==='kagerou')await prepareHall(T,r)
 if(typeof isKongo!=='undefined'&&isKongo)return loadKongo()
 if(typeof isHigan!=='undefined'&&isHigan)return loadHigan()
 if(isKasumi)return loadKasumi()
 if(isAka||isPirate)return loadAka()
 const rig=await loadKatana(T,isSui,r,material,null)
 model=rig.model;scene.add(model)
 $('msg').hidden=true
 prepare(rig);resize();requestAnimationFrame(frame)
}
function resize(){
 let w=innerWidth,h=innerHeight
 camera.aspect=w/h
 let ratio=Math.min(2,devicePixelRatio)
 fx.width=w*ratio;fx.height=h*ratio;ctx.setTransform(ratio,0,0,ratio,0,0)
 r.setPixelRatio(Math.min(2,devicePixelRatio));r.setSize(w,h,false)
}
window.onresize=resize
// Background time is not play time. Allow ordinary stalls to catch up
// without attempting unbounded work on resume.
let last=null
if(inDojo)document.addEventListener('visibilitychange',()=>{last=null})
function frame(now){
 const dt=last===null?0:Math.min(.5,Math.max(0,now-last)/1000)
 last=document.hidden?null:now
 dojo.frame(dt);requestAnimationFrame(frame)
}
