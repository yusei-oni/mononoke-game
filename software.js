function renderer(){
let canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{antialias:true,alpha:true})||canvas.getContext('webgl',{antialias:true,alpha:true})
if(gl)return new THREE.WebGLRenderer({canvas,context:gl,antialias:true,alpha:true})
const ctx=canvas.getContext('2d'),M=new THREE.Matrix4(),vp=M.clone(),normal=new THREE.Matrix3(),V=THREE.Vector3,A=new V,B=new V,D=new V,L=new V(5,8,6).normalize(),cache=new WeakMap()
let iceAlpha=0,imageData,uv,wired=false;let w,h,im,pixels,depth,transparent=[]
function setSize(x,y){let k=Math.min(1,1560/x,1140/y);w=canvas.width=0|x*k;h=canvas.height=0|y*k;im=ctx.createImageData(w,h);pixels=new Uint32Array(im.data.buffer);depth=new Float32Array(w*h)}
function tri(ax,ay,az,bx,by,bz,cx,cy,cz,col,i,j,k,skip){
let x1=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x2=Math.min(w-1,Math.max(ax,bx,cx)|0),y1=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y2=Math.min(h-1,Math.max(ay,by,cy)|0)
if(x1>x2||y1>y2)return
let u=bx-ax,v=by-ay,r=cx-ax,s=cy-ay,d=u*s-v*r
if(d>=-.00001)return
let da=s/d,db=-v/d
for(let y=y1;y<=y2;y++){
let a=((x1-ax)*s-(y-ay)*r)/d,b=((y-ay)*u-(x1-ax)*v)/d,idx=y*w+x1
for(let x=x1;x<=x2;x++,idx++,a+=da,b+=db){
if(a<-.00001||b<-.00001||a+b>1.00001)continue
let z=az+(bz-az)*a+(cz-az)*b
if(z>depth[idx]){let c=1-a-b
let grain=0;if(wired){let edge=Math.min(skip===j?99:a*Math.abs(d)/Math.hypot(s,r),skip===k?99:b*Math.abs(d)/Math.hypot(v,u),c*Math.abs(d)/Math.hypot(s-v,r-u));pixels[idx]=edge<.42?0xfff6dcbb:0xff452730;depth[idx]=z;continue}
let red=col[i]*c+col[j]*a+col[k]*b+grain,g=col[i+1]*c+col[j+1]*a+col[k+1]*b+grain,t=col[i+2]*c+col[j+2]*a+col[k+2]*b+grain
if(imageData){
 let p=i/3*2,q=j/3*2,r0=k/3*2
 let X=((uv[p]*c*az+uv[q]*a*bz+uv[r0]*b*cz)/z)*(imageData.width-1)
 let Y=((uv[p+1]*c*az+uv[q+1]*a*bz+uv[r0+1]*b*cz)/z)*(imageData.height-1)
 let id=((X+.5|0)+(Y+.5|0)*imageData.width)*4,buf=imageData.data
 red*=buf[id]/255;g*=buf[id+1]/255;t*=buf[id+2]/255
}
if(iceAlpha){
 const bg=pixels[idx],inv=1-iceAlpha
 red=red*iceAlpha+(bg&255)*inv;g=g*iceAlpha+((bg>>>8)&255)*inv;t=t*iceAlpha+((bg>>>16)&255)*inv
}
pixels[idx]=0xff000000|(Math.max(0,Math.min(255,red))|0)|(Math.max(0,Math.min(255,g))<<8)|(Math.max(0,Math.min(255,t))<<16);depth[idx]=z}
}}
}
function draw(o){
if(!o.isMesh||o.userData.edge)return;wired=o.material.userData.wire
let geo=o.geometry,mat=o.material;iceAlpha=mat.userData.iceAlpha||0;imageData=mat.userData.img;uv=geo.attributes.uv?.array
let info=cache.get(geo)
if(!info){
let a=geo.attributes.position.array,I=geo.index?.array||Uint32Array.from({length:a.length/3},(_,i)=>i)
info={a,I,n:geo.attributes.normal?.array||new Float32Array(a.length),col:new Float32Array(a.length),pts:new Float32Array(a.length)};cache.set(geo,info)}
let {a,I,n,col,pts}=info
// The canvas renderer has no vertex shader. Skin into scratch space only.
if(o.isSkinnedMesh&&mat.vertexColors){
 a=info.deformed||(info.deformed=new Float32Array(a.length))
 for(let j=0;j<a.length;j+=3){
  A.fromArray(info.a,j);o.applyBoneTransform(j/3,A).toArray(a,j)
 }
}
M.multiplyMatrices(vp,o.matrixWorld);let e=M.elements,mask=63
for(let i=0;i<a.length;i+=3){
let x=a[i],y=a[i+1],z=a[i+2],t=e[3]*x+e[7]*y+e[11]*z+e[15],u=e[0]*x+e[4]*y+e[8]*z+e[12],v=e[1]*x+e[5]*y+e[9]*z+e[13]
mask&=(u<-t?1:0)|(u>t?2:0)|(v<-t?4:0)|(v>t?8:0)|(t<.06?16:0)
pts[i]=u;pts[i+1]=v;pts[i+2]=t}
if(mask)return
normal.getNormalMatrix(o.matrixWorld)
let color=mat.color,lit=!mat.isMeshBasicMaterial,metal=mat.shininess>20
let cr=Math.sqrt(color.r)*255,cg=Math.sqrt(color.g)*255,cb=Math.sqrt(color.b)*255
for(let i=0;i<a.length;i+=3){
 if(mat.vertexColors){
 let rgb=geo.attributes.color.array
 for(let k=i;k<i+3;k++)col[k]=Math.sqrt(Math.max(0,rgb[k]))*255
 continue
 }
 A.fromArray(n,i).applyMatrix3(normal).normalize()
 let d=A.dot(L),key=Math.max(0,d),rim=Math.max(0,-A.x*.54+A.y*.69-A.z*.48)
 let spec=Math.max(0,A.x*.29+A.y*.71+A.z*.64)
 let value=lit?.37+.64*key+.13*A.y+.26*rim:1
 let fill=mat.userData.fill||0;value=value*(1-fill)+fill*1.02;let light=lit?rim**4*(metal?165:97)+spec**(metal?31:15)*(metal?110:28):0
 light*=1-fill;col[i]=cr*value+light*.8
 col[i+1]=cg*value+light*.91
 col[i+2]=cb*value+light+5
}
for(let i=0;i<Math.min(I.length,geo.drawRange.count);i+=3){
let a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,ta=pts[a+2],tb=pts[b+2],tc=pts[c+2]
if(Math.min(ta,tb,tc)<.06)continue
if(mat.side===THREE.DoubleSide && (pts[b]/tb-pts[a]/ta)*(pts[c+1]/tc-pts[a+1]/ta)<(pts[c]/tc-pts[a]/ta)*(pts[b+1]/tb-pts[a+1]/ta)){
 let swap=b;b=c;c=swap;swap=tb;tb=tc;tc=swap
}
tri((1+pts[a]/ta)*w*.5,(1-pts[a+1]/ta)*h*.5,1/ta,(1+pts[b]/tb)*w*.5,(1-pts[b+1]/tb)*h*.5,1/tb,(1+pts[c]/tc)*w*.5,(1-pts[c+1]/tc)*h*.5,1/tc,col,a,b,c,3*I[i+(i%6?2:1)])
}}
return {domElement:canvas,setSize,setPixelRatio(){},render(scene,camera){pixels.fill(0);depth.fill(0);scene.updateMatrixWorld();vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);scene.traverseVisible(o=>{if(o.material?.userData?.iceAlpha)transparent.push(o);else draw(o)});transparent.forEach(draw);transparent.length=0;ctx.putImageData(im,0,0)}}}
