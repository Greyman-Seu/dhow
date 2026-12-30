'use strict'
let fps=20,span=4,cyl,showObject=true
const groups={ppo:'PPO 微调 · 验证',warp:'UniLab · 验证',scalar:'FlexPhysics',sim:'DexJoCo2',world:'DexSuite',real:'SharpaDex 真机'}
const $=id=>document.getElementById(id),data=JSON.parse($('data').textContent)
const names=['拇指','食指','中指','无名指','小指'],digits=['thumb','index','middle','ring','pinky']
const colors=['#007f85','#cd641c','#7156bc'],rgb=[[16,30,50],[34,81,147],[11,201,199],[255,224,105],[255,116,75]]
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x)),dec=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))

async function bytes(file){
 const r=await fetch(file)
 if(!r.ok)throw Error('读取示范失败 ('+r.status+')')
 return new Uint8Array(await r.arrayBuffer())
}
async function gunzip(input){
 const stream=new Blob([input]).stream().pipeThrough(new DecompressionStream('gzip'))
 return new Uint8Array(await new Response(stream).arrayBuffer())
}
async function loadEpisode(e){
 const raw=await bytes('episodes/'+e.key+'.bin')
 const start=4+e.n*158*4
 const end=start+new DataView(raw.buffer).getUint32(0,true)
 if(end>raw.length)throw Error('示范数据不完整')
 const extra=JSON.parse(new TextDecoder().decode(raw.subarray(start,end)))
 if(e.tex)e.buf=await gunzip(raw.subarray(end))
 e.d=new Float32Array(raw.buffer,4,e.n*158)
 Object.assign(e,extra)
}
const inline=new URLSearchParams(location.search).has('inline')&&window.parent!==window
if(inline){
 document.documentElement.classList.add('inline')
 $('save').target='_blank';$('save').rel='noopener'
}
function fit(){
 if(inline)parent.postMessage({kind:'d05-replay',height:Math.ceil(document.body.getBoundingClientRect().height),key:ep?.key},location.origin)
}

let ep,frame=594,hand=1,finger=1,dual=false,vectors=false,anim=0,startT,first,scale,geometry,render,cam,scene,hands=[],angle=-.52,elev=.32,zoom=1,webgl=true
const norm=(i,j)=>ep.mode==='scalar'?peak(i,j):Math.hypot(wrench(i,j,0),wrench(i,j,1),wrench(i,j,2))
const mapped=()=>ep.mode==='real'||ep.mode==='sim'
function unit(){return {ppo:'N',warp:'N',real:'灰度',sim:'mm',world:'N',scalar:'相对值'}[ep.mode]}
const pos=i=>i*158,tip=()=>hand*5+finger,wrench=(i,j,k)=>ep.d[pos(i)+88+j*6+k],peak=(i,j)=>ep.d[pos(i)+148+j],sel=()=>['左','右'][hand]+'手'+names[finger]
let palettes=Array.from({length:256},(_,i)=>{const x=i*4/255,j=Math.min(3,Math.floor(x));return rgb[j].map((a,k)=>Math.round(a+(rgb[j+1][k]-a)*(x-j)))})
let pads=Array.from({length:5},(_,j)=>{
 let b=document.createElement('button')
 b.className='tip';b.innerHTML='<canvas width="240" height="240"></canvas><strong>'+names[j]+'</strong><span></span>'
 b.onclick=()=>{finger=j;redraw(true)}
 $('fingers').appendChild(b);return b
})
function texture(c,j){
 if(!mapped())return mini(c,j)
 let size=ep.mode==='real'?120:240
 if(c.width!==size)c.width=c.height=size
 let ctx=c.getContext('2d'),im=ctx.createImageData(size,size),a=im.data
 new Uint32Array(a.buffer).fill(0xff321e10)
 let i=frame*10+j,l=ep.offsets[i],r=ep.offsets[i+1],buf=ep.buf
 if(r>l){
   let u=buf[l++],v=buf[l++],w=buf[l++],h=buf[l++],ratio=ep.mode==='real'?1:peak(frame,j)/scale
   for(let y=0;y<h;y++){
     let val=0
     for(let x=0;x<w;x++){
        val=(val+buf[l++])&255
        let o=((v+y)*size+u+x)*4,col=palettes[Math.min(255,Math.round(val*ratio))]
        a[o]=col[0];a[o+1]=col[1];a[o+2]=col[2]
     }
   }
 }
 ctx.putImageData(im,0,0)
}
function mini(c,j){
 if(c.width!==240)c.width=c.height=240
 const a=c.getContext('2d'),d=ep.peakMax[j]||1,x=i=>12+i*216/(ep.n-1),y=v=>201-146*v/d
 a.fillStyle='#102237';a.fillRect(0,0,240,240)
 a.fillStyle='#8eaabe';a.font='21px Segoe UI'
 a.fillText(d===1&&ep.peakMax[j]===0?'0':String(+d.toPrecision(3)),13,31)
 for(let v of [0,.5,1])line(a,12,y(v*d),228,y(v*d),'#354960',1.5)
 const selected=j===tip()
 a.beginPath()
 for(let i=0;i<ep.n;i++)a.lineTo(x(i),y(peak(i,j)))
 a.strokeStyle=selected?'#ffca74':'#50e2cc';a.lineWidth=3;a.stroke()
 a.lineTo(228,201);a.lineTo(12,201);a.fillStyle=selected?'#ffbb4726':'#33debc32';a.fill()
 let xx=x(frame),yy=y(peak(frame,j));line(a,xx,42,xx,210,'#ebf6fb',2)
 a.beginPath();a.arc(xx,yy,6,0,Math.PI*2);a.fillStyle='#fff';a.fill()
}
function zoomTip(){
 $('zoomTitle').textContent=sel()+' · 第 '+frame+' 帧'
 $('zval').textContent='峰值 '+peak(frame,tip()).toFixed(ep.mode==='real'?0:4)+' '+unit()
 texture($('large'),tip())
}
$('openmap').onclick=()=>{zoomTip();$('zoom').showModal()}
$('close').onclick=()=>$('zoom').close()
const T=THREE,M=()=>new T.Matrix4(),V=(...a)=>new T.Vector3(...a)
function model(items,s){
 const g=new T.Group(),parts={},motors=[],tips=[],vec=[]
 scene.add(g)
 for(let [key,it] of Object.entries(items)){
    let obj=parts[key]=new T.Group()
    obj.name=key
    obj.matrixAutoUpdate=false
    if(it.parent){
      let a=M().set(...it.A),b=M().set(...it.B)
      if(it.channel>=0){
        let axis=V(0,0,0);axis[it.axis.toLowerCase()]=1
        motors.push({obj,a,b,axis,c:it.channel})
      }else obj.matrix.multiplyMatrices(a,b)
    }
    if(!it.p)continue
    let geo=new T.BufferGeometry(),xyz=Float32Array.from(new Int16Array(dec(it.p).buffer),x=>x/100)
    geo.setAttribute('position',new T.BufferAttribute(xyz,3))
    geo.setIndex(new T.BufferAttribute(new Uint16Array(dec(it.f).buffer),1))
    geo.computeVertexNormals()
    const pad=key.endsWith('_elastomer'),dark=/VL|_wrist|_flange|_DP$/.test(key)
    let mat=new T.MeshStandardMaterial({color:dark?0x405165:0xe5e9ef,roughness:dark?.49:.42,metalness:dark?.33:.14,side:T.DoubleSide})
    const mesh=new T.Mesh(geo,mat);obj.add(mesh)
    if(pad){
      let j=digits.findIndex(d=>key.includes('_'+d+'_'))
      tips[j]=mesh
      let arr=new T.ArrowHelper(V(1,0,0),V(0,0,0),1,0xffce70)
      for(let part of [arr.line,arr.cone]){part.material.depthTest=false;part.material.transparent=true;part.renderOrder=6}
      vec[j]=arr;obj.add(arr)
    }
 }
 for(let [key,it] of Object.entries(items))(it.parent?parts[it.parent]:g).add(parts[key])
 const rot=M()
 return {g,parts,tips,update(){
   g.visible=dual||s===hand
   if(!g.visible)return
   g.position.set(0,dual?(s===0?-106:106):0,0)
   for(let m of motors)m.obj.matrix.copy(m.a).multiply(rot.makeRotationAxis(m.axis,ep.d[pos(frame)+Number($('pose').value)+m.c])).multiply(m.b)
   tips.forEach((tipMesh,j)=>{
     let idx=s*5+j,mat=tipMesh.material,p=peak(frame,idx),chosen=s===hand&&j===finger
     mat.color.set(p>0?0x23bfa8:0x697b8c)
     if(chosen)mat.color.set(0xffb348)
     mat.emissive.set(chosen?0x6a3308:p>0?0x063b35:0x000000)
     let ar=vec[j],d=V(...[0,1,2].map(k=>wrench(frame,idx,k))),n=d.length()
     ar.visible=mapped()&&vectors&&n>.001
     if(ar.visible){ar.setDirection(d.normalize());ar.setLength(Math.min(72,n*10),Math.min(6,n*3),Math.min(4,n*2))}
   })
 }}
}
function cylinder(){
 const g=new T.Group()
 const mat=(c)=>new T.MeshStandardMaterial({color:c,metalness:.12,roughness:.55,side:T.DoubleSide})
 function add(shape,col,x,y,z){let m=new T.Mesh(shape,mat(col));m.position.set(x,y,z);g.add(m);return m}
 const body=add(new T.CylinderGeometry(1,1,1,64),0x2775bb,0,0,0)
 body.rotation.x=Math.PI/2
 for(let z of [-.5,.5]){
    add(new T.TorusGeometry(.93,.024,8,64),0xb6ddff,0,0,z)
    add(new T.BoxGeometry(.86,.13,.035),0xffdc7c,.49,0,z)
    add(new T.BoxGeometry(.17,.24,.035),0xffad40,.78,0,z)
 }
 add(new T.BoxGeometry(.04,.14,1),0xffdc7c,1,0,0)
 add(new T.BoxGeometry(.08,.08,1),0x84c7ff,-1,0,0)
 scene.add(g);return g
}
$('object').onclick=()=>{showObject=!showObject;paint()}
let halo
function init3(rig){
 let box=$('viewport')
 scene=new T.Scene();cam=new T.OrthographicCamera(-150,150,150,-150,1,3500)
 cam.up.set(0,0,1)
 try{
  render=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
  render.setPixelRatio(Math.min(2,devicePixelRatio))
  box.appendChild(render.domElement)
 }catch(e){webgl=false;render=cpuView(box)}
 scene.add(new T.HemisphereLight(0xf2f7ff,0xa3b6ce,1.55))
 for(let [x,y,z,val,c] of [[240,-280,490,2.2,0xfff6e6],[-260,120,240,2.4,0xb6daff],[140,470,-100,1.1,0xe2efff]]){
   let light=new T.DirectionalLight(c,val);light.position.set(x,y,z);scene.add(light)
 }
 hands=rig.map(model);cyl=cylinder()
 halo=document.createElement('div')
 halo.style.cssText='position:absolute;transform:translate(-50%,-50%);border:1.6px solid #ffc46d;width:23px;height:23px;border-radius:50%;box-shadow:0 0 0 4px #ffc46d29;pointer-events:none'
 box.appendChild(halo)
 let last=null
 box.onpointerdown=e=>{box.setPointerCapture(e.pointerId);last=[e.clientX,e.clientY]}
 box.onpointermove=e=>{if(!last)return;angle-=(e.clientX-last[0])*.01;elev=clamp(elev+(e.clientY-last[1])*.01,-1.48,1.48);last=[e.clientX,e.clientY];paint()}
 box.onlostpointercapture=()=>last=null
 box.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.6,3.4);paint()}
}
function paint(){
 if(!ep||!hands.length)return
 const w=$('viewport').clientWidth,h=$('viewport').clientHeight
 let ht=Math.max(365, (dual?516:247)*h/w)/zoom,wd=ht*w/h
 if(render.w!==w||render.h!==h){render.setSize(w,h,false);render.w=w;render.h=h}
 Object.assign(cam,{left:-wd/2,right:wd/2,top:ht/2,bottom:-ht/2});cam.updateProjectionMatrix()
 const focus=V(dual?23:ep.object?47:26,dual?0:ep.object?0:hand?13:-13,104)
 cam.position.set(Math.cos(angle)*Math.cos(elev),Math.sin(angle)*Math.cos(elev),Math.sin(elev)).multiplyScalar(700).add(focus)
 cam.lookAt(focus);cam.updateMatrixWorld()
 hands.forEach(o=>o.update())
 cyl.visible=!!ep.object&&showObject
 $('object').setAttribute('aria-pressed',cyl.visible)
 if(cyl.visible){
   const ob=ep.object,pose=ob.pose[frame]
   cyl.scale.set(ob.radius,ob.radius,ob.height)
   cyl.position.fromArray(pose)
   cyl.quaternion.fromArray(pose,3).normalize()
 }
 scene.updateMatrixWorld()
 if(ep.object&&view!=="render")angleView(w,h)
 render.render(scene,cam)
 let mesh=hands[hand].tips[finger];if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere()
 let v=mesh.geometry.boundingSphere.center.clone().applyMatrix4(mesh.matrixWorld).project(cam)
 halo.style.left=(v.x+1)*w/2+'px';halo.style.top=(1-v.y)*h/2+'px'
}
function home(back=false){angle=(back?Math.PI:0)+(dual?-.18:ep.object?.39:(hand?-.56:.56));elev=ep.object?.6:.34;zoom=ep.object?1.15:1;paint()}
$('reset').onclick=()=>home()
$('back').onclick=()=>home(true)
$('dual').onclick=()=>{dual=!dual;home();redraw()}
$('pose').onchange=paint
$('arrows').onclick=()=>{vectors=!vectors;$('arrows').setAttribute('aria-pressed',vectors);paint()}
// Rasterize the actual triangles if no WebGL context is available.
function cpuView(box){
 let c=document.createElement('canvas'),ctx=c.getContext('2d');box.appendChild(c)
 $('arrows').hidden=true
 return {setSize(w,h){c.width=w;c.height=h},render(sc,ca){
   const w=c.width,h=c.height,im=ctx.createImageData(w,h),z=new Float32Array(w*h).fill(9),pv=M().multiplyMatrices(ca.projectionMatrix,ca.matrixWorldInverse)
   sc.traverseVisible(obj=>{
    if(!obj.isMesh||!obj.geometry?.index||obj.parent.isArrowHelper)return
    let geom=obj.geometry,p=geom.attributes.position.array,idx=geom.index.array
    let m=M().multiplyMatrices(pv,obj.matrixWorld).elements,v=new Float32Array(p.length)
    for(let i=0;i<p.length;i+=3){
     let a=p[i],b=p[i+1],d=p[i+2]
     v[i]=(1+m[0]*a+m[4]*b+m[8]*d+m[12])*w/2
     v[i+1]=(1-m[1]*a-m[5]*b-m[9]*d-m[13])*h/2
     v[i+2]=m[2]*a+m[6]*b+m[10]*d+m[14]
    }
    let col=obj.material.color.clone().convertLinearToSRGB()
    for(let l=0;l<idx.length;l+=3){
     let a=idx[l]*3,b=idx[l+1]*3,d=idx[l+2]*3,x=v[a],y=v[a+1],u=v[b]-x,t=v[b+1]-y,r=v[d]-x,s=v[d+1]-y,det=u*s-r*t
     if(Math.abs(det)<.001)continue
     let xmin=Math.max(0,Math.floor(x+Math.min(0,u,r))),xmax=Math.min(w-1,Math.ceil(x+Math.max(0,u,r))),ymin=Math.max(0,Math.floor(y+Math.min(0,t,s))),ymax=Math.min(h-1,Math.ceil(y+Math.max(0,t,s)))
     let za=v[a+2],zb=v[b+2]-za,zd=v[d+2]-za,nx=(zb*s-zd*t)*1750*w/(ca.right-ca.left),ny=(zd*u-zb*r)*1750*w/(ca.right-ca.left)
     let lum=255*(.54+.59*Math.abs(.79*det-.38*nx-.48*ny)/Math.hypot(nx,ny,det))
     for(let j=ymin;j<=ymax;j++)for(let i=xmin;i<=xmax;i++){
      let f=((i-x)*s-(j-y)*r)/det,g=((j-y)*u-(i-x)*t)/det
      if(f<0||g<0||f+g>1)continue
      let o=j*w+i,zz=za+f*zb+g*zd
      if(zz>=z[o])continue
      z[o]=zz;im.data.set([col.r*lum,col.g*lum,col.b*lum,255],o*4)
     }
    }
   });ctx.putImageData(im,0,0)
 }}
}
const cameraNames={render:"原渲染",head:'头部',ego:'主视',front:'正面',left:'左腕',right:'右腕',wrist:'腕部',side:'侧向',axis:'轴向'}
let view='',movie=$('rgb'),camTicket=0,url='',activeVideo=false
const offsetFor=i=>(i+.24)/fps
function cameraTime(){
 $('camTime').textContent=(ep.object&&view!=='render'?'轨迹渲染':'观测 '+(frame+1))+'  ·  '+((frame+1)/fps).toFixed(2)+' s'
 if(movie.hidden||activeVideo||videoFailed||movie.readyState<1)return
 if(Math.abs(movie.currentTime-offsetFor(frame))>.003)movie.currentTime=offsetFor(frame)
}
function cameras(){
 $('camViews').replaceChildren()
 $('camTitle').textContent=ep.object?'圆柱近景 · 渲染':ep.mode==='real'?'真机画面':'仿真画面'
 const keys=ep.object?[...Object.keys(ep.views||{}),'side','axis']:Object.keys(ep.views)
 for(let k of keys){
  let b=document.createElement('button')
  b.textContent=cameraNames[k];b.dataset.cam=k
  b.onclick=()=>{if(k!==view||videoFailed){stop();openCamera(k);redraw()}}
  $('camViews').appendChild(b)
 }
 openCamera(keys[0])
}
let videoFailed=false
async function openCamera(k){
 videoFailed=false
 let id=++camTicket
 view=k
 for(let b of $('camViews').children)b.setAttribute('aria-pressed',b.dataset.cam===k)
 movie.pause()
 movie.onloadedmetadata=movie.onerror=movie.onseeked=movie.onended=null
 movie.removeAttribute('src');movie.load()
 if(url){URL.revokeObjectURL(url);url=''}
 movie.hidden=k==='side'||k==='axis';$('alt').hidden=!movie.hidden
 $('camLoading').hidden=movie.hidden
 if(movie.hidden)return
 $('camLoading').textContent='正在同步画面…'
 movie.onloadedmetadata=()=>{if(id===camTicket)movie.currentTime=offsetFor(frame)}
 movie.onseeked=()=>{if(id===camTicket){$('camLoading').hidden=true;if(!activeVideo&&Math.floor(movie.currentTime*fps)!==frame)cameraTime()}}
 movie.onerror=()=>{if(id===camTicket&&!videoFailed){
   videoFailed=true
   $('camLoading').hidden=false;$('camLoading').textContent='相机未加载，点视角重试。手势和触觉可播放。'
   if(activeVideo){stop();play()}
 }}
 movie.onended=()=>{if(id===camTicket&&activeVideo)go(ep.n-1)}
 const name=ep.views[k]
 try{
   const blob=new Blob([await bytes('cameras/'+name)],{type:'video/webm'})
   if(camTicket!==id)return
   movie.src=url=URL.createObjectURL(blob)
   if(activeVideo)movie.play().catch(e=>{if(id===camTicket&&e.name!=='AbortError')movie.onerror()})
 }catch(e){if(id===camTicket)movie.onerror()}
}
function playCamera(){
 activeVideo=true
 movie.muted=true
 movie.playbackRate=+$('speed').value
 if(movie.readyState>=1)movie.currentTime=offsetFor(frame)
 const id=camTicket
 function tick(){
  if(!activeVideo||id!==camTicket)return
  if(movie.readyState>=2&&!movie.seeking){
    const i=clamp(Math.floor((movie.currentTime+.0005)*fps),0,ep.n-1)
    if(i!==frame){frame=i;redraw()}
    if(frame>=ep.n-1){go(ep.n-1);return}
  }
  anim=requestAnimationFrame(tick)
 }
 anim=requestAnimationFrame(tick)
 const started=frame
 setTimeout(()=>{if(id===camTicket&&activeVideo&&frame===started&&movie.paused)movie.onerror()},1600)
 if(movie.hasAttribute("src"))movie.play().catch(e=>{if(id===camTicket&&e.name!=='AbortError')movie.onerror()})
}
function angleView(w,h){
 const out=$('alt'),ctx=out.getContext('2d'),src=$('viewport').querySelector('canvas')
 let v=cam.clone(),size=90,ratio=w/h
 Object.assign(v,{left:-size*Math.max(1,ratio),right:size*Math.max(1,ratio),top:size*Math.max(1,1/ratio),bottom:-size*Math.max(1,1/ratio)})
 let at=cyl.position.clone()
 v.position.copy(at).add(view==='axis'?V(0,0,690).applyQuaternion(cyl.quaternion):V(220,-670,95))
 v.lookAt(at);v.updateProjectionMatrix();v.updateMatrixWorld()
 render.render(scene,v)
 let m=Math.min(src.width,src.height)
 ctx.clearRect(0,0,out.width,out.height)
 ctx.drawImage(src,(src.width-m)/2,(src.height-m)/2,m,m,0,0,out.width,out.height)
}
function enlarge(){
 const open=$('camera').classList.toggle('expanded')
 $('enlarge').textContent=open?'缩小画面 ↙':'放大画面 ↗'
 requestAnimationFrame(redraw)
}
$('enlarge').onclick=$('camBox').ondblclick=enlarge
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('camera').classList.contains('expanded'))enlarge()})
function chart(c){
 const w=c.clientWidth,h=c.clientHeight,ratio=Math.min(devicePixelRatio,2)
 if(c.width!==Math.round(w*ratio)||c.height!==Math.round(h*ratio)){c.width=Math.round(w*ratio);c.height=Math.round(h*ratio)}
 const a=c.getContext('2d');a.setTransform(ratio,0,0,ratio,0,0);a.clearRect(0,0,w,h)
 a.font='11px Segoe UI, sans-serif';a.textBaseline='middle'
 return [a,w,h]
}
function line(a,x,y,x1,y1,color,width=1){
 a.beginPath();a.moveTo(x,y);a.lineTo(x1,y1);a.lineWidth=width;a.strokeStyle=color;a.stroke()
}

function bounds(){
 const n=Math.min(ep.n-1,span*fps||ep.n-1),start=clamp(frame-Math.round(n/2),0,ep.n-1-n)
 return [start,start+n]
}
$('span').onchange=e=>{span=+e.target.value;redraw()}
const jointNames=[['CMC FE','CMC AA','MCP FE','MCP AA','IP'],['MCP FE','MCP AA','PIP','DIP'],['MCP FE','MCP AA','PIP','DIP'],['MCP FE','MCP AA','PIP','DIP'],['CMC','MCP FE','MCP AA','PIP','DIP']]
function series(b){
 let j=tip(),digits=3
 if($('chartMode').value==='joint'){
   let offset=hand*22+[0,5,9,13,17][finger]
   let start=b?Math.ceil(jointNames[finger].length/2):0
   let names=jointNames[finger].slice(start,b?undefined:Math.ceil(jointNames[finger].length/2))
   let base=Number($('pose').value)+offset+start
   return [names,(i,k)=>ep.d[pos(i)+base+k],(Number($('pose').value)?'实测':'目标')+' · rad',3,false]
 }
 if(ep.available&&!ep.available[finger]&&!b)return [[],()=>0,'该指无有效受力通道',3,false]
 if(ep.mode==='warp'&&b)return [['ωz'],i=>ep.object.wz[i],'圆柱角速度 · 世界系 rad/s',2,false]
 if(ep.mode==='scalar'){
   if(!b)return [['模长'],i=>peak(i,j),'平滑力模长 · 相对值',3,true]
   return [['ωz'],i=>ep.object.wz[i],'圆柱角速度 · 世界系 rad/s',2,false]
 }
 if(ep.mode==='world'&&b)return [['合力'],i=>peak(i,j),'整指合力模长 · N',3,true]
 return [['x','y','z'].map(s=>(b?'T':'F')+s),(i,k)=>wrench(i,j,k+b),b?'力矩 · N·m':ep.mode==='world'?'整指力 · 世界系 N':'力 · 局部系 N',b?5:3,false]
}
function traces(id,b){
 let [lo,hi]=bounds()
 let [labels,value,title,precision,positive]=series(b)
 let [a,w,h]=chart($(id)),x=i=>46+(w-64)*(i-lo)/(hi-lo)
 let limit=0
 for(let i=lo;i<=hi;i++)for(let k=0;k<labels.length;k++)limit=Math.max(limit,Math.abs(value(i,k)))
 let d=Math.max(Number((limit*1.1).toPrecision(2)),precision===5?.001:.1)
 let y=v=>8+(h-32)*(positive?1-v/d:.5-.5*v/d)
 $(b?'bottomAxis':'topAxis').textContent=title
 $(id).setAttribute('aria-label',title)
 a.fillStyle='#60748a';a.textAlign='right'
 for(let k of positive?[0,.5,1]:[-1,0,1]){
  line(a,46,y(d*k),w-18,y(d*k),k?'#e6ebf0':'#b5c2cd');a.fillText(String(+(d*k).toPrecision(3)),40,y(d*k))
 }
 a.textAlign='center'
 const step=span||hi/fps<8?(w<410?2:1):(w<410?10:5)
 for(let s=Math.ceil(lo/fps/step)*step;s<hi/fps-.6*step;s+=step){
   let px=x(s*fps);line(a,px,8,px,h-24,'#edf1f5');a.fillText(s+' s',px,h-10)
 }
 a.textAlign='right';a.fillText((hi/fps).toFixed(1)+' s',w-2,h-10)
 let xx=x(frame)
 line(a,xx,3,xx,h-21,'#163348',1.3)
 let target=$(b?'tt':'ff')
 for(let k=0;k<3;k++){
  let item=target.children[k];item.style.display=k<labels.length?'flex':'none'
  if(k>=labels.length)continue
  a.strokeStyle=colors[k];a.lineWidth=1.6;a.beginPath()
  for(let i=lo;i<=hi;i++)a.lineTo(x(i),y(value(i,k)))
  a.stroke()
  let yy=y(value(frame,k))
  a.beginPath();a.arc(xx,yy,3.6,0,Math.PI*2);a.fillStyle=colors[k];a.fill();a.strokeStyle='#fff';a.lineWidth=1;a.stroke()
  item.lastChild.textContent=labels[k]+' '+value(frame,k).toFixed(precision)
 }
}
for(let id of ['ff','tt'])$(id).innerHTML=colors.map(col=>'<span><i style="--c:'+col+'"></i><b></b></span>').join('')
function overview(){
 let [a,w,h]=chart($('spark')),values=ep.total[hand],d=ep.high[hand]||1
 if(span){let [lo,hi]=bounds();a.fillStyle='#e4f4f3';a.fillRect(lo*w/(ep.n-1),0,(hi-lo)*w/(ep.n-1),h)}
 a.fillStyle='#b6e6dd'
 a.beginPath();a.moveTo(0,h-5)
 for(let i=0;i<ep.n;i++)a.lineTo(i*w/(ep.n-1),h-5-values[i]/d*(h-12))
 a.lineTo(w,h-5);a.fill();a.strokeStyle='#328e86';a.stroke()
 const x=frame*w/(ep.n-1)
 line(a,x,2,x,h-2,'#005f56',2);a.fillStyle='#005f56';a.beginPath();a.arc(x,5,4,0,Math.PI*2);a.fill()
}
function redraw(){
 if(!ep||!ep.ready)return
 $('frame').value=$('seek').value=frame
 $('clock').textContent=(frame/fps).toFixed(2)+' / '+((ep.n-1)/fps).toFixed(2)+' s'
 $('prev').disabled=frame===0;$('next').disabled=frame===ep.n-1
 $('left').setAttribute('aria-pressed',hand===0);$('right').setAttribute('aria-pressed',hand===1)
 for(let key of ['motion','shift','peak']){
   const i=jumpFrame(key),btn=$(key)
   btn.disabled=i<0
   btn.title=i<0?'当前信号无可用变化':'跳至第 '+i+' 帧 · '+(i/fps).toFixed(2)+' s'
 }
 $('dual').setAttribute('aria-pressed',dual)
 $('sceneTitle').textContent=(dual?'双手':hand?'右手':'左手')+' · '+names[finger]+(dual?' ('+(hand?'右':'左')+')':'')
 $('which').textContent=sel()+' · '+($('chartMode').value==='joint'?'关节变化':ep.mode==='scalar'?'模长与转速':ep.mode==='world'?'整指外力':ep.mode==='warp'?'局部力与转速':'六轴曲线')
 $('pair').textContent='动作 '+frame+'　→　观测 '+(frame+1)+'　·　'+ep.index.episode_id
 pads.forEach((b,k)=>{
   b.setAttribute('aria-pressed',k===finger)
   b.querySelector('span').textContent=peak(frame,hand*5+k).toFixed(ep.mode==='real'?0:2)+(ep.mode==='scalar'?'':ep.mode==='real'?' / 255':' '+unit())
   if(ep.available&&!ep.available[k]){
     b.querySelector('span').textContent='无有效力'
     let c=b.firstChild,ctx=c.getContext('2d')
     ctx.fillStyle='#102237';ctx.fillRect(0,0,c.width,c.height)
     ctx.fillStyle='#a8b8c6';ctx.font='42px sans-serif';ctx.textAlign='center';ctx.fillText('—',c.width/2,c.height/2);ctx.textAlign='start'
   }else texture(b.firstChild,hand*5+k)
 })
 if($('zoom').open)zoomTip()
 if(inline)$('save').href='index.html?frame='+frame+'&side='+hand+'&digit='+finger+'&dual='+Number(dual)+'#'+ep.key
 cameraTime();paint();overview();traces('force',0);traces('torque',3)
}
function stop(){
 activeVideo=false;movie.pause();cancelAnimationFrame(anim);anim=0;$('play').textContent='▶';$('play').setAttribute('aria-label','播放')
}
function go(i){stop();frame=clamp(Math.round(i),0,ep.n-1);redraw()}
function play(){
 if(anim)return stop()
 if(frame===ep.n-1)frame=0
 first=frame;startT=performance.now()
 $('play').textContent='Ⅱ';$('play').setAttribute('aria-label','暂停')
 if(!movie.hidden&&movie.hasAttribute('src')&&!movie.error&&!videoFailed)return playCamera()
 function tick(t){
  let i=Math.min(ep.n-1,first+Math.floor(Math.max(0,t-startT)*fps/1000*Number($('speed').value)))
  if(i!==frame){frame=i;redraw()}
  if(frame===ep.n-1)return stop()
  anim=requestAnimationFrame(tick)
 }
 anim=requestAnimationFrame(tick)
}
$('speed').onchange=()=>{if(anim){stop();play()}}
$('play').onclick=play;$('prev').onclick=()=>go(frame-1);$('next').onclick=()=>go(frame+1)
$('seek').oninput=e=>go(+e.target.value);$('frame').onchange=e=>go(+e.target.value)
$('frame').onkeydown=e=>{if(e.key==='Enter')e.target.blur()}
for(let id of ['force','torque']){
 let c=$(id),start,end
 function seek(e){go(start+clamp((e.clientX-c.getBoundingClientRect().left-46)/(c.clientWidth-64),0,1)*(end-start))}
 c.onpointerdown=e=>{[start,end]=bounds();c.setPointerCapture(e.pointerId);seek(e)}
 c.onpointermove=e=>{if(c.hasPointerCapture(e.pointerId))seek(e)}
}
document.addEventListener('keydown',e=>{
 if(!ep?.ready||['INPUT','SELECT'].includes(e.target.tagName)||e.ctrlKey||e.metaKey||e.altKey)return
 let f={ArrowLeft:()=>go(frame-1),ArrowRight:()=>go(frame+1),Home:()=>go(0),End:()=>go(ep.n-1),' ':play}[e.key]
 if(f){e.preventDefault();f()}
})
for(let s of [0,1])$(s?'right':'left').onclick=()=>{
 if(s===hand)return
 hand=s;finger=activeFinger(frame);if(!dual)home();redraw()
}
const how={ppo:'右手 PPO · 预热 3 步已剔除。实测姿态，指尖局部六轴。仅供验证。',warp:'UniLab 右手 · 远端指骨局部三维力，无力矩。仅供验证。',
 scalar:'仅记录五指平滑力模长，没有形变图、方向或力矩。圆柱按记录位姿显示，腕部配准为近似值。',
 real:'形变图颜色对应原视频灰度。力和力矩为传感器局部读数。',
 sim:'形变图不含手指自接触，局部六轴读数包含自接触。时间按动作帧计。',
 world:'显示世界系的整指外力，未截断峰值。不含手指自接触，没有指尖力矩或形变图。'
}
function activeFinger(i){
 let f=0
 for(let j=1;j<5;j++)if(norm(i,hand*5+j)>norm(i,hand*5+f))f=j
 return f
}
function jumpFrame(type){
 const cache=ep.jumps??={}
 const key=hand+type+(type==='peak'?finger:'')
 if(key in cache)return cache[key]
 let best=-1,where=0,gap=type==='peak'?0:Math.round(fps*.2)
 for(let i=gap;i<ep.n-gap;i++){
  let v=0,l=i-gap,r=i+gap
  if(type==='peak')v=norm(i,tip())
  else if(type==='motion'){
   let base=44+hand*22
   for(let k=base;k<base+22;k++)v+=(ep.d[pos(r)+k]-ep.d[pos(l)+k])**2
  }else{
   let a=ep.total[hand][l],b=ep.total[hand][r]
   if(Math.min(a,b)<=.03*ep.high[hand])continue
   for(let j=5*hand;j<5*hand+5;j++)v+=Math.abs(norm(l,j)/a-norm(r,j)/b)
  }
  if(v>best){best=v;where=i}
 }
 return cache[key]=best>0?where:-1
}
function jump(type){
 const where=jumpFrame(type)
 if(where<0)return
 if(type!=='peak')finger=activeFinger(where)
 go(where)
}
for(let key of ['motion','shift','peak'])$(key).onclick=()=>jump(key)
$('chartMode').onchange=()=>redraw()
$('pose').onchange=()=>redraw()
let token=0
async function select(){
 const ticket=++token
 stop()
 let e=data.episodes[+$('episode').value];++camTicket;movie.pause()
 $('status').textContent='正在载入 '+e.label+'…';$('status').hidden=false
 $('layout').inert=$('bar').inert=true
 if(!e.ready){
   try{await loadEpisode(e)}catch(err){if(ticket===token)throw err;return}
   if(ticket!==token)return
   if(e.d.length!==e.n*158||(e.tex&&e.buf.length!==e.offsets.at(-1)))throw Error('数据长度异常')
   e.scale=0;e.total=[new Float32Array(e.n),new Float32Array(e.n)]
   e.peakMax=new Float32Array(10)
   for(let j=0;j<10;j++){
    for(let i=0;i<e.n;i++){
      let o=pos(i),start=o+88+j*6
      e.scale=Math.max(e.scale,Math.ceil(e.d[o+148+j]))
      let v=e.mode==='scalar'?e.d[o+148+j]:Math.hypot(e.d[start],e.d[start+1],e.d[start+2])
      e.total[j<5?0:1][i]+=v
      e.peakMax[j]=Math.max(e.peakMax[j],v)
    }
   }
   e.high=e.total.map(v=>Math.max(...v));e.ready=true
 }
 if(ticket!==token)return
 ep=e;fps=ep.index.fps
 frame=ep.initial;hand=1;finger=ep.finger;dual=false;showObject=true;vectors=false
 if(!inline&&ticket===1){
   const requested=new URLSearchParams(location.search)
   if(requested.has('frame')&&/^\d+$/.test(requested.get('frame')))frame=clamp(+requested.get('frame'),0,ep.n-1)
   if(requested.get('side')==='0'&&!ep.single)hand=0
   if(/^[0-4]$/.test(requested.get('digit')||''))finger=+requested.get('digit')
   dual=!ep.single&&requested.get('dual')==='1'
 }
 $('pose').value='44';$('pose').options[1].disabled=!!ep.noTarget
 $('pose').options[1].textContent=ep.noTarget?'目标部分缺失':'动作目标'
 $('dual').hidden=ep.single;$('left').disabled=ep.single
 $('object').hidden=!ep.object;$('arrows').hidden=!mapped()||!webgl
 $('arrows').setAttribute('aria-pressed','false')
 $('source').textContent=groups[ep.mode]+'　/　'+fps+' Hz　/　'+ep.n+' 帧'
 $('sourceNote').textContent=how[ep.mode]
 $('touchTitle').textContent={ppo:'指尖合力模长 · N',warp:'远端指骨合力模长 · N',sim:'指尖形变 · 峰值 mm',real:'真机形变 · 灰度峰值',world:'五指合力模长 · N',scalar:'五指平滑力模长 · 相对值'}[ep.mode]
 $('openmap').hidden=!mapped()
 $('key').innerHTML=mapped()?'0 <div class="scale"></div>'+(ep.mode==='real'?'255 灰度':ep.scale+' mm'):'每指独立纵轴 · 整条示范'
 $('seek').max=$('frame').max=ep.n-1
 $('end').textContent='/ '+(ep.n-1)
 $('uuid').textContent='Episode　'+ep.index.episode_id+'　·　'+ep.n+' 个配对帧，编号 0–'+(ep.n-1)
 scale=ep.mode==='real'?255:ep.scale
 $('status').hidden=true;$('layout').inert=$('bar').inert=false
 cameras();home();redraw()
 if(!inline&&location.hash!=='#credits')history.replaceState(null,'',location.pathname+'#'+e.key)
 $('save').href=inline?'index.html#'+e.key:'../training.html#data-review'
 $('save').textContent=inline?'大屏回放 ↗':'返回 3.5'
 fit()
}
function source(k,key){
 for(let b of $('sources').children)b.setAttribute('aria-pressed',b.dataset.type===k)
 $('episode').replaceChildren()
 data.episodes.forEach((e,i)=>{
   if(e.mode===k)$('episode').add(new Option(e.label+(e.single?'':' · 双手'),String(i)))
 })
 const match=data.episodes.findIndex(e=>e.key===key&&e.mode===k)
 if(match>=0)$('episode').value=String(match)
 return select()
}
async function init(){
 new ResizeObserver(fit).observe(document.body)
 $('bar').inert=$('layout').inert=$('sources').inert=true
 let rig=JSON.parse(new TextDecoder().decode(await gunzip(await bytes('assets/rig.bin'))))
 init3(rig)
 $('sources').inert=false
 for(let b of $('sources').children)b.onclick=()=>source(b.dataset.type).catch(problem)
 $('episode').onchange=()=>select().catch(problem)
 for(let b of $('sources').children)b.hidden=!data.episodes.some(x=>x.mode===b.dataset.type)
 const key=location.hash.slice(1)
 const picked=data.episodes.find(e=>e.key===key||e.mode===key||e.key.split('-')[0]===key)
 await source(picked?.mode||'real',key)
 if(key==='credits'){$('credits').open=true;requestAnimationFrame(()=>$('credits').scrollIntoView())}
 new ResizeObserver(()=>redraw()).observe($('layout'))
 document.body.dataset.ready='1'
}
function problem(e){$('status').hidden=false;$('status').textContent='无法加载回放：'+e.message;console.error(e)}
init().catch(problem)
