(() => {
 const side=document.querySelector('.side'), mobile=matchMedia('(max-width:760px)');
 const local=document.querySelector('.chapters'), wide=matchMedia('(min-width:1200px)');
 const slot=document.createComment('本页目录');
 local.before(slot);
 function arrange(){
   if(wide.matches) document.querySelector('.layout').append(local);
   else slot.after(local);
 }
 function menu(){
   side.open=!mobile.matches;
   const selected=side.querySelector('[aria-current]');
   if(side.open && selected && selected.offsetTop+selected.offsetHeight>side.clientHeight)
     side.scrollTop=selected.offsetTop-side.clientHeight/2;
 }
 menu(); arrange();
 mobile.addEventListener('change',menu);
 wide.addEventListener('change',arrange);
 document.addEventListener('click',e=>{
   if(mobile.matches && side.open && (!side.contains(e.target)||e.target.closest('a'))) side.open=false;
 });
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape' && mobile.matches && side.open){side.open=false; side.querySelector('summary').focus();}
 });
 const anchors=[...local.querySelectorAll('a')].map(a=>[a,document.getElementById(a.hash.slice(1))]).filter(pair=>pair[1]);
 let current,queued=false;
 function mark(){
    queued=false;
    let next=null;
    for(const [a,h] of anchors) if(h.getBoundingClientRect().top<115) next=a;
    if(anchors.length && scrollY>0 && Math.ceil(scrollY+innerHeight)>=document.documentElement.scrollHeight-1) next=anchors[anchors.length-1][0];
    if(next===current)return;
    if(current) current.removeAttribute('aria-current');
    if(next){
      next.setAttribute('aria-current','location');
      if(wide.matches && (next.offsetTop<local.scrollTop || next.offsetTop+next.offsetHeight>local.scrollTop+local.clientHeight))
        local.scrollTop=next.offsetTop-local.clientHeight/2;
    }
    current=next;
 }
 function schedule(){if(!queued){queued=true;requestAnimationFrame(mark)}}
 addEventListener('scroll',schedule,{passive:true});
 addEventListener('resize',schedule);
 addEventListener('pageshow',schedule);
 mark();
})();
