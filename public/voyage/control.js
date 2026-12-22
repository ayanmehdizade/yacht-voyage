(()=>{
 const root=document.getElementById('voyage')
 const $=s=>root.querySelector(s),deck=$('#deck'),canvas=$('canvas'),intro=$('.opening'),menu=$('nav'),toggle=$('.hamb')
 const steps=[...root.querySelectorAll('[data-spot]')]
 function close(focus=false){menu.classList.remove('shown');toggle.setAttribute('aria-expanded','false');if(focus)toggle.focus()}
 toggle.onclick=()=>{toggle.setAttribute('aria-expanded',String(menu.classList.toggle('shown')))}
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.classList.contains('shown'))close(true)})
 document.addEventListener('click',e=>{if(!toggle.contains(e.target)&&!menu.contains(e.target))close()})
 menu.onclick=()=>close(true)
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 let progress=0,target=0,draw,active=true,tick=0,prev=-1,last=0,dirty=true
 const clamp=p=>Math.min(1,Math.max(0,p))
 const span=()=>root.offsetHeight-deck.offsetHeight
 function navigate(p){
   scrollTo({top:root.getBoundingClientRect().top+scrollY+span()*p,behavior:motion.matches?'instant':'smooth'})
 }
 steps.forEach(btn=>btn.onclick=()=>navigate(+btn.dataset.spot))
 $('.descend').onclick=()=>{if(progress<.47)navigate(.54);else if(progress<.78)navigate(.814);else document.querySelector('#plan').scrollIntoView()}
 function update(){
   dirty=true
   const rect=root.getBoundingClientRect()
   active=rect.bottom>0&&rect.top<innerHeight&&!document.hidden
   root.classList.toggle('sailing',rect.bottom>innerHeight*.92)
   target=span()>0?clamp(-rect.top/span()):0
   if(draw&&active&&!tick)tick=requestAnimationFrame(frame)
 }
 function fallback(){
   const showPlan=root.getBoundingClientRect().bottom<innerHeight
   draw=null;root.classList.remove('ready');intro.removeAttribute('style');intro.inert=false;root.removeAttribute('style')
   if(showPlan)document.getElementById('plan').scrollIntoView()
 }
 function frame(time){
   tick=0
   if(!active||!draw)return
   const dt=Math.min(120,time-last)
   const moving=Math.abs(target-progress)>.00015
   if(moving||dirty||dt>39||prev<0){
    dirty=false
    last=time
    progress=moving?progress+(target-progress)*(1-Math.exp(-dt/66)):target
    const p=progress
    try{draw(p,time/1000)}catch(err){console.warn(err);fallback();return}
    if(prev!==p){
      if(p>=.78!== (prev>=.78))$('.descend b').textContent=p>=.78?(document.documentElement.lang==='tr'?'Seyahatinizi planlayın':'Plan your voyage'):(document.documentElement.lang==='tr'?'Yatı gezmek için kaydırın':'Scroll to step aboard')
      prev=p
      const opacity=clamp(1-p*7)
      intro.style.opacity=opacity;intro.style.marginTop=(-60*(1-opacity))+'px';intro.inert=opacity<.2
      root.style.setProperty('--shade',opacity*.74)
      root.style.setProperty('--progress',(p*100)+'%')
      steps.forEach((btn,i)=>btn.setAttribute('aria-current',String(i===(p<.38?0:p<.74?1:2))))
    }
   }
   if(progress<.57||progress!==target)tick=requestAnimationFrame(frame)
 }
 for(const event of ['resize','scroll','pageshow'])window.addEventListener(event,update,{passive:true})
 document.addEventListener('visibilitychange',update)
 update()
 if(motion.matches||navigator.connection?.saveData||!canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance'}))return
 const script=document.createElement('script')
 script.src='/voyage/tour.js'
 script.onload=async()=>{
   try{
     const render=await Voyage.embark(canvas,'/voyage/coast.webp')
     if(scrollY>10||motion.matches)return
     draw=render
     draw(0,0);root.classList.add('ready')
     update()
   }catch(err){console.warn(err);fallback()}
 }
 canvas.addEventListener('webglcontextlost',fallback)
 motion.addEventListener('change',()=>{if(motion.matches)fallback()})
 document.head.append(script)
})()
