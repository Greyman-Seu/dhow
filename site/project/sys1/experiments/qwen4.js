(() => {
  const $ = id => document.getElementById(id)
  const sidebar=document.querySelector('.side')
  if (matchMedia('(max-width:760px)').matches) sidebar.open=false
  const links=[...sidebar.querySelectorAll('.toc a')]
  const mark=()=>{
    let last
    for(const a of links) if($(a.hash.slice(1)).getBoundingClientRect().top<=135) last=a
    links.forEach(a=>a.classList.toggle('active',last===a))
  }
  addEventListener('scroll',mark,{passive:true});mark()
  const z=$('zoom')
  for(const b of document.querySelectorAll('.expand')) b.addEventListener('click',()=>{
    const svg=b.parentElement.querySelector('svg').cloneNode(true)
    const marker=svg.querySelector('marker')
    marker.id='largeMarker'
    svg.querySelectorAll('[marker-end]').forEach(n=>n.setAttribute('marker-end','url(#largeMarker)'))
    z.querySelector('div').replaceChildren(svg)
    z.showModal();z.scrollTop=0
  })
  z.addEventListener('close',()=>z.querySelector('div').replaceChildren())
  z.addEventListener('click',e=>{if(e.target===z)z.close()})
  function scale(){
    const k=Number($('scale').value), e=24-30*k
    $('rate').textContent=k.toFixed(1)
    document.querySelector('.rail em').style.left=(50+e/2)+'%'
    $('scale-reading').textContent='灰点是起始偏差。旧尺度 0.8 px/mm 预测偏差归零。按新尺度，目标左移 '+(30*k).toFixed(1)+' px，橙点所示偏差为 '+e.toFixed(1)+' px。'+(e<-.01?'已经越过中心。':e>.01?'还未对齐。':'恰好对齐。')
  }
  $('scale').oninput=scale;scale()
  const rows=JSON.parse($('data').textContent)
  const buttons=[...$('steps').querySelectorAll('button')]
  const fmt=v=>v?'['+v.join(', ')+']':'不可见'
  const plot=(id,cam,c)=>{
    const g=c.current,old=c.reference?.pixels
    let out='<rect width="256" height="256" fill="white"/>'
    for(let n=0;n<=256;n+=32) out+='<path stroke="#e5eef5" d="M0 '+n+'h256M'+n+' 0v256"/>'
    out+='<text x="7" y="14" font-size="10" fill="#5b7187">u →</text><text x="7" y="29" font-size="10" fill="#5b7187">v ↓</text>'
    for(const [key,col] of [['basket','#ba592b'],['cap','#08775d'],['tip','#2655ac']]){
      const k=cam+'_'+key, cur=g[k], prev=old?.[k]
      if(prev){
        out+='<circle cx="'+prev[0]+'" cy="'+prev[1]+'" r="7" stroke="'+col+'" stroke-opacity=".48" fill="none" stroke-dasharray="2 2" stroke-width="1.6"/>'
        if(cur) out+='<path d="M'+prev.join(' ')+'L'+cur.join(' ')+'" fill="none" stroke="'+col+'" stroke-width="1.4" stroke-dasharray="3 2"/>'
      }
      if(!cur)continue
      const [x,y]=cur
      out+='<g transform="translate('+x+' '+y+')">'
      if(key==='tip')out+='<path d="M-9 0H9M0 -9V9" stroke="white" stroke-width="4"/><path d="M-9 0H9M0 -9V9" stroke="'+col+'" stroke-width="2"/>'
      if(key==='cap')out+='<circle r="5.5" fill="'+col+'"/>'
      if(key==='basket')out+='<rect x="-10" y="-10" width="20" height="20" fill="none" stroke="'+col+'" stroke-width="2"/>'
      out+='</g>'
    }
    if(cam==='w'&&!g.w_cap)out+='<text x="128" y="219" font-size="12" text-anchor="middle" fill="#586b7c">瓶盖不可见</text>'
    $(id).innerHTML=out
    const label='指尖 '+fmt(g[cam+'_tip'])+' · 瓶盖 '+fmt(g[cam+'_cap'])+' · 篮口 '+fmt(g[cam+'_basket'])
    $(id+'-readout').textContent=label;$(id).setAttribute('aria-label',label)
  }
  let i=9
  function draw(n){
    if(n<0||n>=rows.length)return
    i=n
    const {c,a,note}=rows[i],ref=c.reference?.t,d=c.fixed_pixel_changes
    buttons.forEach((b,t)=>b.setAttribute('aria-pressed',String(i===t)))
    $('prev').disabled=i===0;$('next').disabled=i===rows.length-1
    $('now').textContent='t = '+i+'　/　'+(ref===undefined?'初始观测':'参照 t = '+ref)+'　·　开度 '+c.gap_mm+' mm'
    $('question').textContent=c.question
    plot('fixed','f',c);plot('wrist','w',c)
    $('evidence').textContent=d?'同次闭爪前后，手指中点变化 '+fmt(d.f_tip)+' px，瓶盖变化 '+fmt(d.f_cap)+' px。':c.align?.wrist_cap_minus_tip?'腕图中瓶盖减指尖的偏差为 '+fmt(c.align.wrist_cap_minus_tip)+' px。':'当前腕图没有可靠的瓶盖偏差。'
    $('cmd').textContent=JSON.stringify(a)
    $('note').textContent='读图解说（不输入模型）　'+note
    $('pts').textContent=JSON.stringify(c.current,null,2)
    $('ctx').textContent=JSON.stringify(c,null,2)
    $('img-order').textContent=(ref===undefined?'':'t='+ref+' 固定图、腕图，再接 ')+ 't='+i+' 固定图、腕图。定位调用只用当前图。'
  }
  function choose(n){
    if(n<0||n>=rows.length)return
    history.replaceState(null,'','#turn-'+n);draw(n)
  }
  function gotoHash(){
    const m=location.hash.match(/^#turn-(\d{1,2})$/)
    if(m&&+m[1]<rows.length){
      draw(+m[1]);$('reader').scrollIntoView({block:'start'})
    }
  }
  buttons.forEach((b,n)=>b.addEventListener('click',()=>choose(n)))
  $('prev').onclick=()=>choose(i-1)
  $('next').onclick=()=>choose(i+1)
  $('reader').addEventListener('keydown',e=>{
    if(e.target.closest('pre')||e.altKey||e.metaKey||e.ctrlKey)return
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();choose(i+(e.key==='ArrowLeft'?-1:1))}
  })
  draw(9)
  addEventListener('hashchange',gotoHash)
  document.querySelectorAll('a[href^="#turn-"]').forEach(el=>el.onclick=()=>{
    if(el.hash===location.hash)gotoHash()
  })
  gotoHash()
})()
