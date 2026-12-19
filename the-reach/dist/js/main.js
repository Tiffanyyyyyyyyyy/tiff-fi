import {invite,track} from './entry.js'
import {updateMetadata} from './metadata.js'
import {span,galleryStop,materialAt,cues,placement,tiltAge} from './journeys/ocean/cues.js'
import {advance} from './scroll.js'
import {Director} from './director.js'
import {clamp,smooth,defaults,settingsSpec} from './camera.js'
import {Sound,getMuted,saveMuted} from './audio.js'
import {Orbit,layout} from './orbit.js'
import {fromDepth,preparePalm} from './ending.js'
import {buffer} from './light.js'
import {cvExhibits} from './journeys/cv/exhibits.js'
import {cvLength,cvScrollRange,cvScrollDepth,cvScrollOffset} from './journeys/cv/scroll-map.js'
import {drawArrivalCube} from './journeys/cv/cube-journey.js'

const $=id=>document.getElementById(id)
const stage=$('stage'),intro=document.querySelector('.intro')

const params=new URLSearchParams(location.search)
const preference=matchMedia('(prefers-reduced-motion: reduce)')
const settings={...defaults},sound=new Sound()
let muted=getMuted(),proofTimer
let reduced=preference.matches||params.has('reduce'),progress=0,clock=0,playing=true
let last=0,frameRequest=0,dirty=true,ready=false,average=0,quality=1,samples=0
let cvControls,orbit,content,mode='intro',time=0,selected=-1,journey=null,serial=0,skipFlight=false
let frozen=null,fadeTime=0,fadeDuration=0,routePending=0
const pointer={x:0,y:0}
const images=['./assets/hand/reach.webp','./assets/veil.webp','./assets/hand/day.webp'].map(url=>{
 const img=new Image();img.src=url;return img
})
const scene=new Director($('scene'),images,settings)
const cache=new Map()
function get(key){try{return sessionStorage.getItem('reach:v3:'+key)}catch{return null}}
function remember(key){try{sessionStorage.setItem('reach:v3:'+key,'1')}catch{}}
const slots=$('slots')
const descent={level:0,age:0}
let scrollRange=1,focusAfterJump=null
const cvOverflow=()=>journey?.pages?.overflow||0
const depth=()=>mode==='cv'?cvScrollDepth(scrollY,scene.frame.h,cvOverflow()):clamp(scrollY/scrollRange)*span
function schedule(){
 if(!frameRequest&&!document.hidden&&ready)frameRequest=requestAnimationFrame(tick)
}
function refresh(){dirty=true;schedule()}
function sliderFill(input){
 const f=(+input.value-Number(input.min))/(+input.max-Number(input.min))
 input.style.setProperty('--fill',f*100+'%')
}
function labels(){
 const state=progress>=1?'Replay':playing?'Pause':'Play'
 if($('play').getAttribute('aria-label')!==state){
   $('play').setAttribute('aria-label',state);$('play').title=state
 }
 $('skip').hidden=progress>=1
 const t=$('timeline'),value=Math.round(progress*1000)
 if(+t.value!==value){t.value=value;sliderFill(t);t.setAttribute('aria-valuetext',Math.round(value/10)+'%')}
}
function crossfade(duration){
 if(duration&&scene.frame&&scene.canvas.classList.contains('live')){
   frozen=buffer(scene.canvas.width,scene.canvas.height)
   frozen.drawImage(scene.canvas,0,0);fadeTime=0;fadeDuration=duration
 }else frozen=null
}
function change(next,duration=0){
 crossfade(duration)
 focusAfterJump=null
 descent.level=descent.age=0
 stage.classList.remove('leaving','onCoast')
 stage.classList.toggle('paper',next==='cv'&&!duration)
 document.querySelector('.wordmark').style.opacity=''
 $('tune').style.opacity=''
 $('tune').inert=false
 mode=stage.dataset.mode=next
 const hub=next==='intro'||next==='orbit'||next==='travel'
 for(const link of $('siteMenu').querySelectorAll('[data-destination]')){
   link.hidden=hub||link.dataset.destination===next
   link.removeAttribute('aria-current')
 }
 for(const id of ['menuEmail','menuLinkedIn','copyEmail'])$(id).hidden=!hub
 setMenu(false)
 clearTimeout(proofTimer)
 if(next==='intro')stage.classList.remove('proofReady')
 if((next==='intro'||next==='orbit')&&!stage.classList.contains('proofReady'))
   proofTimer=setTimeout(()=>stage.classList.add('proofReady'),850)
 $('transport').hidden=next!=='intro'
 $('destinations').hidden=$('orbits').hidden=next!=='orbit'
 $('coast').hidden=next!=='ocean'
 $('zones').hidden=next!=='ocean'&&next!=='cv'
 $('contact').hidden=next!=='hello'
 if(next==='ocean'){
   $('coastTitle').hidden=$('gallery').hidden=$('depthLink').hidden=$('dive').hidden=true
 }
 $('return').style.opacity=''
 $('return').hidden=$('bottomFade').hidden=!['cv','ocean','hello'].includes(next)
 cvControls?.close()
 $('cvPage').hidden=next!=='cv'
 $('cvProfileLink').hidden=true
 $('land').hidden=next!=='travel'
 $('sound').hidden=!(window.AudioContext||window.webkitAudioContext)
 intro.style.transform=''
 intro.style.opacity=''
 time=0;last=0
 if(next!=='intro')playing=false;
 if(next==='orbit'||next==='intro')$('announce').textContent=''
 if(next!=='travel')selected=-1
 if(scrollY>0)window.scrollTo(0,0)
 placeZones()
 const name={cv:'CV',ocean:'Projects',hello:'Say hi'}[next]
 stage.setAttribute('aria-label',name||(next==='orbit'?'Orbit':'The Reach'))
 updateMetadata({cv:'/cv',ocean:'/projects',hello:'/hello'}[next]||'/')
 if(name)$('announce').textContent=name
 placeButtons();refresh()
}
function enterOrbit(instant=false){
 progress=1;playing=false
 remember('complete')
 change('orbit',reduced||instant?.47:0)
 if(instant||reduced)time=1.25
 orbit.over=-1
 if(navigator.connection?.saveData!==true)
   for(const p of content.planets)if(p.state==='glowing')prepare(p.journey).catch(()=>{})
}
function replay(){
 serial++
 progress=clock=0;playing=true
 if(location.pathname!=='/')history.pushState({},'','/')
 change('intro')
}
function toggle(){
 if(progress>=1){replay();return}
 playing=!playing;last=0;refresh()
}
let resizePending=false
function queueResize(){resizePending=true;refresh()}
function resize(){
 scene.resize(stage.clientWidth,stage.clientHeight);samples=average=0;quality=1
 if(mode==='cv'&&journey?.frame!==scene.frame)journey?.resize(scene.frame)
 if(content){placeButtons();placeZones()}
 refresh()
}
function setMotion(value){
 reduced=value;$('motion').checked=value
 stage.classList.toggle('still',value)
 scene.rest=null
 if(reduced&&progress>0&&progress<1&&playing)progress=0
 if(!reduced&&progress<1)clock=progress*settings.duration
 if(reduced){
    Object.assign(scene.pointer,{x:0,y:0})
    if(mode==='travel')skipFlight=true
    if(mode==='orbit')time=1.25
 }
 last=0;refresh()
}
function panel(open){
 $('settings').hidden=!open
 $('tune').setAttribute('aria-expanded',String(open))
 if(open){
   $('settings').scrollTop=0
   $('close').focus({preventScroll:true})
   const key=mode==='ocean'?(depth()<.4?'tilt':depth()>1.52?'settle':'depth'):mode==='cv'?'gather':mode==='orbit'?'orbit':mode==='hello'?'settle':'duration'
   const scroll=$('set-'+key).parentElement.offsetTop-97
   $('settings').scrollTop=Math.max(0,scroll)
 }else $('tune').focus({preventScroll:true})
}
function placeButtons(){
 if(!orbit||!scene.frame)return
 orbit.planets.forEach((planet,i)=>{
    const el=planet.node,{x,y,r}=layout(scene.frame,i,settings.orbit)
    el.style.setProperty('--size',2*r+'px');el.style.left=x+'px';el.style.top=y+'px'
    el.classList.toggle('visited',!!get('seen-'+planet.id))
 })
}
function placeZones(){
 scrollRange=mode==='cv'?cvScrollRange(scene.frame.h,cvOverflow()):Math.round(span*settings.depth*scene.frame.h)
 $('zones').style.height=scrollRange+'px'
}
function anchor(parent,name,url,css=''){
 const a=document.createElement('a')
 a.textContent=name;a.href=url;a.className=css
 parent.append(a)
 return a
}
function bindContent(data){
 content=data
 cvControls=cvExhibits(data.journeys.cv)
 const {identity,planets,contact}=content
 for(const [id,text] of [['name',identity.name],['identity',identity.line],['proof',identity.proof]]){
   if(text)$(id).textContent=text
 }
 if(identity.brand)document.querySelector('.wordmark').lastChild.textContent=identity.brand
 scene.orbit=orbit=new Orbit(planets)
 orbit.planets.forEach((p,i)=>{
    const node=p.node=document.createElement('button')
    const active=p.state==='glowing'
    node.className='world'+(active?'':' asleep')
    node.setAttribute('aria-label',p.name+(active?'':' · Not yet'))
    const name=document.createElement('span')
    name.textContent=active?p.name:'Not yet'
    if(active){
      const arrow=document.createElement('b');arrow.setAttribute('aria-hidden','true')
      arrow.textContent='↗';name.append(arrow)
    }
    node.append(name)
    const hint=()=>{orbit.over=i;refresh()}
    const leave=()=>{if(orbit.over===i)orbit.over=-1;refresh()}
    node.onfocus=node.onpointerenter=hint;node.onblur=node.onpointerleave=leave
    node.onclick=()=>{
      if(active)launch(i)
      else{
        $('announce').textContent=p.name+' · Not yet'
        node.classList.add('peek');setTimeout(()=>node.classList.remove('peek'),1600)
      }
    }
    $('orbits').append(node)

 })
 if(contact.email){
   $('menuEmail').href='mailto:'+contact.email
   $('menuEmail').textContent=contact.email
   $('copyEmail').querySelector('span').textContent=contact.email
   anchor($('addresses'),contact.email,'mailto:'+contact.email)
 }
 else{
    const note=document.createElement('small');note.textContent='Email coming soon'
    $('addresses').append(note)
 }
 if(contact.linkedin){
   $('menuLinkedIn').href=contact.linkedin
   const linked=anchor($('addresses'),'LinkedIn',contact.linkedin)
   linked.target='_blank';linked.rel='noopener noreferrer'
 }
 $('cvProfileLink').href=data.journeys.cv.profile.linkedin
 if(contact.booking)anchor($('addresses'),'Book 20 min ↗',contact.booking,'book')
 $('review').textContent=contact.review||''
 const dialog=document.createElement('dialog')
 dialog.id='projectDetail'
 dialog.setAttribute('aria-labelledby','projectTitle')
 dialog.innerHTML='<button aria-label="Close project">×</button><small></small><h2 id="projectTitle"></h2><p></p><a target="_blank" rel="noopener noreferrer">Open project</a>'
 document.body.append(dialog)
 dialog.querySelector('button').onclick=()=>dialog.close()
 dialog.onclick=e=>{
   const r=dialog.getBoundingClientRect()
   if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close()
 }
 for(const [i,project] of content.journeys.ocean.slots.entries()){
   const item=document.createElement('li'),button=document.createElement('button')
   button.setAttribute('aria-haspopup','dialog')
   button.textContent=project.title
   if(!project.url)button.classList.add('noProjectLink')
   button.onclick=()=>{
     dialog.querySelector('small').textContent='0'+(i+1)+' / '+project.note
     $('projectTitle').textContent=project.title
     dialog.querySelector('p').textContent=project.description
     const link=dialog.querySelector('a')
     link.hidden=!project.url
     if(project.url)link.href=project.url
     else link.removeAttribute('href')
     dialog.showModal()
   }
   item.append(button)
   slots.append(item)
 }
}
function prepare(key){
 if(!cache.has(key)){
    const request=key==='hello'?preparePalm():
         import('./journeys/'+key+'/arrival.js').then(module=>module.prepare(content.journeys[key])).then(view=>{
           if(view.resize&&scene.frame&&view.frame!==scene.frame)view.resize(scene.frame)
           return view
         })
    cache.set(key,request)
    request.catch(()=>cache.delete(key))
 }
 return cache.get(key)
}
function fail(error){
 console.error(error)
 enterOrbit(true)
 $('announce').textContent='This journey could not load. Select the planet to try again.'
 $('announce').classList.add('message')
 setTimeout(()=>$('announce').classList.remove('message'),5200)
}
function launch(i){
 const p=content.planets[i]
 const token=++serial
 selected=i;journey=null;skipFlight=reduced
 const pose=intro.style.transform
 change('travel')
 if(!reduced&&!skipFlight){
   intro.style.transform=pose
   stage.classList.add('leaving')
 }
 $('land').focus({preventScroll:true})
 prepare(p.journey).then(view=>{
    if(token!==serial)return
    journey=view;refresh()
 }).catch(error=>{if(token===serial)fail(error)})
}
function landing(){
 const p=content.planets[selected]
 history.pushState({},'',content.journeys[p.journey].path)
 remember('seen-'+p.id)
 const immediate=skipFlight
 const actualTime=time,prevFrame=last
 change(journey.id,immediate?.48:journey.approach?0:.34)
 if(immediate)time=5*settings.tilt
 else if(journey.id==='ocean'){
   // Preserve the camera's phase, including any fraction past the boundary.
   time=tiltAge(1,settings)+Math.max(0,actualTime-settings.travel)
   last=prevFrame
 }
 $('return').focus({preventScroll:true})
}
async function route(){
 const token=++serial
 const url=new URL(location.href)
 const path=url.pathname.replace(/\/index\.html$/,'').replace(/\/$/,'')
 const planet=content.planets.find(p=>p.journey&&content.journeys[p.journey].path===path)
 if(planet||path==='/hello'){
    routePending=token
    try{
      const j=await prepare(planet?.journey||'hello')
      if(token!==serial)return
      journey=j
      if(planet)remember('seen-'+planet.id)
      change(j.id,scene.canvas.classList.contains('live')?.48:0)
      if(j.id==='ocean')time=3*settings.tilt
    }finally{if(routePending===token)routePending=0}
    return
 }
 if(url.searchParams.has('at')){
   progress=clamp(+url.searchParams.get('at')||0)
   clock=progress*settings.duration;playing=false
   change('intro')
 }else if(url.searchParams.has('orbit')||get('complete')&&!url.searchParams.has('replay'))enterOrbit(true)
 else replay()
}
function setOpacity(el,alpha){
 const hide=alpha<=.001
 if(el.hidden!==hide)el.hidden=hide
 if(!hide)el.style.opacity=alpha
}
function showContact(alpha){
 setOpacity($('contact'),alpha)
 $('contact').inert=alpha<.45
}
function drawOcean(dt){
 const target=!reduced&&time<settings.tilt*.915?0:depth()
 const {level,age,material}=advance(descent,target,dt,false,reduced,settings)
 const stageCues=cues(level,reduced)
 const {title,captions,bed}=stageCues
 const coast=reduced?1:smooth(.8,1.18,time/settings.tilt)
 setOpacity($('coastTitle'),title*coast)
 walkButton.inert=title*coast<.5
 const down=coast*(1-smooth(0,.12,depth()))
 setOpacity($('dive'),down)
 $('dive').inert=down<.35
 setOpacity($('gallery'),captions)
 slots.inert=captions<.45
 if(captions>0){
   for(let i=0;i<slots.children.length;i++){
      const {labelX,labelY,x,y,scale}=placement(scene.frame,i,stageCues,settings.drift)
      const item=slots.children[i]
      const ceiling=scene.frame.h-76-item.offsetHeight/2
      // Only the caption moves when it nears the protected bottom bar.
      const safeY=Math.min(labelY,scene.frame.portrait?ceiling:ceiling-item.offsetHeight/2)
      item.style.left=labelX+'px';item.style.top=safeY+'px'
      item.style.setProperty('--art-x',x-labelX+'px')
      item.style.setProperty('--art-y',y-safeY+'px')
      item.style.setProperty('--art-size',Math.max(44,scale*500)+'px')
   }
 }
 stage.classList.toggle('onCoast',level<.32)

 showContact(bed*(reduced?1:smooth(.52,.95,material)))
 const link=$('depthLink')
 const up=bed*(reduced?1:smooth(.52,.95,material))
 setOpacity(link,up)
 link.inert=up<.45
 journey.draw(scene,reduced?6:time,level,reduced,stageCues,material,age)
 restoreFocus(level,material)
}
function restoreFocus(level,material){
 if(!focusAfterJump||Math.abs(focusAfterJump.to-level)>=.04)return
 if(focusAfterJump.to===span&&material<.9)return
 if(document.activeElement===document.body||document.activeElement===focusAfterJump.trigger)
    $(focusAfterJump.id).focus({preventScroll:true})
 focusAfterJump=null
}
function jump(to,trigger){
 focusAfterJump={to,trigger,id:to===span?'contactTitle':mode==='cv'?'cvHeading':'galleryTitle'}
 if(reduced){crossfade(.38);last=0}
 const destination=mode==='cv'?(to===span?scrollRange:scene.frame.h):scrollRange*to/span
 window.scrollTo({top:destination,behavior:reduced?'instant':'smooth'})
 refresh()
}
const mark=document.querySelector('.wordmark')
function drawCv(dt){
 // Re-establish text resolution in the frame that paints the document.
 // Resizing a canvas during the route change would flash a blank frame.
 if(quality<1){
    quality=1;average=samples=0
    scene.adjustQuality(1)
 }
 // The last part of the document commits to the full gather. Even a
 // short final scroll leaves a complete hand, never half a field of dots.
 const y=depth()
 const target=reduced?(y<=1?y:1+(y-1)/(cvLength-1)):y>=1.25?span:Math.min(y,1.18)
 const {level,page,gather,age,material}=advance(descent,target,dt,true,reduced,settings)
 const offset=cvScrollOffset(scrollY,scene.frame.h,cvOverflow())
 journey.draw(scene,time,page,gather,material,reduced,age,offset,clock)
 const {cubePose,pages:{link}}=journey
 cvControls.draw(journey.pages,page>=.999&&gather===0,offset,scene.frame)
 const pinButton=$('cvCube'),cta=$('cvTimeline')
 const paper=gather<.35
 stage.classList.toggle('paper',paper)
 const shade=reduced?1:1-smooth(.18,.32,gather)+smooth(.407,.551,gather)
 mark.style.opacity=shade

 const free=reduced?1:1-smooth(.18,.32,gather)+smooth(.648,.74,gather)
 $('tune').style.opacity=free
 $('tune').inert=free<.2
 const down=(1-smooth(0,.12,y))*(1-gather)
 setOpacity(cta,down)
 cta.inert=down<.35
 const profile=$('cvProfileLink'),py=link.y-(reduced?0:page*scene.frame.h)
 profile.hidden=gather>0||page>.86||py<journey.pages.topBand||py+link.h>scene.frame.h-64
 Object.assign(profile.style,{left:link.x+'px',top:py+'px',width:link.w+'px',height:link.h+'px'})
 pinButton.hidden=gather>.01||page<.999||offset<Math.max(0,cvOverflow()-30)
 if(cubePose){pinButton.style.top=cubePose.y+'px';pinButton.style.left=cubePose.x+'px'}
 const contact=reduced?gather:smooth(.52,.95,material)
 showContact(contact)
 setOpacity($('cvBack'),contact)
 $('cvBack').inert=contact<.5
 restoreFocus(level,material)
}
function drawIntro(dt){
 if(playing){
   progress=clamp(progress+dt/(reduced&&!sound.on?1.55:settings.duration))
   if(!reduced)clock+=dt
 }
 scene.draw(progress,clock,reduced);labels()
 if(playing&&progress>=1){track('intro_completed');enterOrbit()}
}
function tick(timestamp){
 if(walkView.open){frameRequest=0;return}
 frameRequest=0
 if(resizePending){resizePending=false;resize()}
 const moving=mode==='intro'?playing:mode==='travel'?!skipFlight:!reduced
 if(!dirty&&!moving&&!frozen)return
 const path=mode==='cv'||mode==='ocean'
 if(!dirty&&!frozen&&!(path&&timestamp-lastScroll<250)&&mode!=='travel'&&mode!=='intro'&&!(mode==='ocean'&&time<settings.tilt*1.21)&&timestamp-last<31){schedule();return}
 // Reset the clock in hidden tabs and bound very long gaps between frames.
 const elapsed=last?Math.max(0,(timestamp-last)*.001):0
 const dt=Math.min(elapsed,.32)
 last=timestamp
 if(!scene.frame.portrait&&!reduced&&dt>0&&elapsed<.25&&((playing&&progress>.13&&progress<.82)||mode==='travel'||mode==='ocean'&&!frozen)){
   average+=dt;samples++
   if(samples===18){
     if(average/samples>(mode==='ocean'?.042:.032)&&quality>.56){
       quality*=.76;scene.adjustQuality(quality)
     }
     samples=average=0
   }
 }
 time+=dt
 if(mode!=='intro'&&!reduced)clock+=dt
 const blend=1-Math.exp(-dt*5.7)
 if(!reduced){
   scene.pointer.x+=(pointer.x-scene.pointer.x)*blend
   scene.pointer.y+=(pointer.y-scene.pointer.y)*blend
 }
 const t=reduced?3:clock
 switch(mode){
  case 'intro': drawIntro(dt);break
  case 'orbit': {
    const u=clamp(time/1.18),k=smooth(.21,1,u)
    intro.style.transform='translateY('+(scene.frame.portrait?0:-50)+'%) scale('+(1-k*(scene.frame.portrait?.09:.264))+')'
    $('destinations').style.opacity=$('orbits').style.opacity=smooth(.53,.95,u)
    orbit.draw(scene,t,u,-1,0,reduced);break
  }
  case 'travel':{
    const ocean=content.planets[selected].journey==='ocean'
    const duration=ocean?settings.travel:settings.travel*.934
    if(!journey)time=Math.min(time,duration*(ocean?.163:.23))
    const trip=clamp(time/duration)
    if(!skipFlight){
      if(stage.classList.contains('leaving')){
        intro.style.opacity=1-smooth(0,.065,trip)
        if(trip>=.065)stage.classList.remove('leaving')
      }
      if(ocean){
        if(trip<.476)orbit.draw(scene,t,1,selected,trip,false,journey)
        else journey?.approach(scene,trip,orbit.lock)
      }else{
        const approach=()=>{
          journey?.approach(scene,trip)
          drawArrivalCube(scene,trip,t)
        }
        if(trip<.782)orbit.draw(scene,t,1,selected,trip,false,null,approach)
        else approach()
        stage.classList.toggle('paper',trip>.635)
        mark.style.opacity=1-smooth(.477,.566,trip)+smooth(.65,.835,trip)
        $('tune').style.opacity=mark.style.opacity
      }
    }
    if((skipFlight||trip>=1)&&journey&&!routePending){
      const resolvedCv=!skipFlight&&journey.id==='cv'
      landing()
      // Commit the cover, cube and controls in the same paint as the route.
      if(resolvedCv){drawCv(0);last=timestamp}
      else {schedule();return}
    }
    break
  }
  case 'hello': {
    const q=reduced?1:materialAt(time,settings.settle)
    showContact(smooth(.52,.95,q))
    fromDepth(scene,journey.bed,t,1,journey.neon,q,reduced)
    break
  }
  case 'ocean': drawOcean(dt);break
  case 'cv': drawCv(dt);break
  default: journey.draw(scene,time)
 }
 const {w,h}=scene.frame
 if(frozen){
   fadeTime+=dt
   scene.ctx.globalAlpha=1-smooth(0,fadeDuration,fadeTime)
   scene.ctx.drawImage(frozen.canvas,0,0,w,h);scene.ctx.globalAlpha=1
   if(fadeTime>=fadeDuration)frozen=null
 }
 if(!scene.canvas.classList.contains('live')){
   scene.canvas.classList.add('live')
   stage.querySelector('.plate')?.remove()
   document.documentElement.classList.remove('loadingRoute')
 }
 const flightSeconds=mode==='travel'&&content.planets[selected]?.journey==='cv'?settings.travel*.934:settings.travel
 sound.update(mode,descent.level,progress*settings.duration,playing,flightSeconds)
 dirty=false
 if(moving||frozen)schedule()
}
const controls=[]
for(const [key,name,initial,min,max,step,unit] of settingsSpec){
 const heading={duration:'Opening',orbit:'Planet hub',tilt:'Coast',surf:'Ocean',gather:'Receiving hand'}[key]
 if(heading){const h=document.createElement('h3');h.textContent=heading;$('sliders').append(h)}
 const group=document.createElement('div')
 const label=document.createElement('label'),value=document.createElement('output')
 const input=document.createElement('input')
 input.type='range';input.id='set-'+key;input.min=min;input.max=max;input.step=step
 input.value=initial;label.htmlFor=input.id
 label.textContent=name;value.setAttribute('for',input.id)
 label.append(value);group.append(label,input);$('sliders').append(group)
 const display=()=>{value.textContent=key==='hold'?(input.value*100).toFixed(1)+'%':input.value+unit;sliderFill(input)}
 controls.push(()=>{input.value=initial;display()})
 display()
 input.addEventListener('input',()=>{
   settings[key]=Number(input.value);display()
   if(key==='grain')scene.regrid()
   if(key==='orbit')placeButtons()
   if(key==='depth')placeZones()
   scene.rest=null;refresh()
 })
}
$('play').onclick=toggle
$('skip').onclick=()=>{enterOrbit(true);$('replayOrbit').focus({preventScroll:true})}
$('replayOrbit').onclick=replay
$('timeline').addEventListener('input',e=>{
 progress=Number(e.target.value)/1000;clock=progress*settings.duration
 playing=false;sliderFill(e.target);refresh()
})
sound.onState=soundLabel
function soundLabel(){
 const active=sound.on&&sound.ac?.state==='running'
 if(active&&$('sound').getAttribute('aria-pressed')!=='true')track('sound_activated')
 $('sound').setAttribute('aria-pressed',String(active))
 $('soundText').textContent=active?'Sound on':'Sound off'
}
function activateSound(){
 if(!(window.AudioContext||window.webkitAudioContext))return
 try{sound.set(true);soundLabel();refresh()}catch(err){console.warn('Sound could not initialize.',err)}
}
$('sound').onclick=()=>{
 muted=sound.on&&sound.ac?.state==='running'
 saveMuted(muted)
 if(muted){sound.set(false);soundLabel();refresh()}
 else activateSound()
}
function onGesture(e){
 if(document.documentElement.classList.contains('inviting')||!e.isTrusted||muted||e.target.closest?.('#sound'))return
 if(!sound.on||sound.ac?.state!=='running')activateSound()
}
// iOS Safari permits touchend/click; keyboard and mouse use keydown/click.
// All listeners are synchronous so resume retains the transient user activation.
for(const type of ['click','pointerup','touchend','keydown'])
 addEventListener(type,onGesture,{capture:true,passive:true})
$('tune').onclick=()=>panel($('settings').hidden)
$('close').onclick=()=>panel(false)
$('again').onclick=()=>{panel(false);replay()}
$('reset').onclick=()=>{
 Object.assign(settings,defaults);controls.forEach(reset=>reset())
 scene.regrid();placeButtons();placeZones();setMotion(preference.matches)
}
$('motion').onchange=e=>setMotion(e.target.checked)
preference.addEventListener('change',e=>setMotion(e.matches))
$('cvTimeline').onclick=e=>jump(1,e.currentTarget)
function backToTop(){window.scrollTo({top:0,behavior:reduced?'instant':'smooth'});refresh()}
$('cvBack').onclick=backToTop
$('cvCube').onclick=e=>jump(span,e.currentTarget)
$('dive').onclick=e=>jump(galleryStop,e.currentTarget)
$('depthLink').onclick=backToTop
for(const link of [$('return'),document.querySelector('.wordmark')]){
 link.onclick=e=>{
   if(e.ctrlKey||e.shiftKey||e.metaKey)return
   e.preventDefault()
   if(mode==='travel'){skipFlight=true;refresh();return}
   history.pushState({},'',link===document.querySelector('.wordmark')&&get('complete')?'/?orbit':link.href)
   route().catch(fail)
 }
}
function setMenu(open,restoreFocus=false){
 $('siteMenu').hidden=!open
 $('menuToggle').setAttribute('aria-expanded',String(open))
 $('menuToggle').setAttribute('aria-label',open?'Close navigation':'Open navigation')
 if(restoreFocus)$('menuToggle').focus({preventScroll:true})
}
$('menuToggle').onclick=()=>setMenu($('siteMenu').hidden)
for(const link of [...$('siteMenu').querySelectorAll('[data-destination]'),$('hello'),$('contactHello')]){
 link.onclick=e=>{
   if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||!ready)return
   e.preventDefault()
   setMenu(false,true)
   history.pushState({},'',link.href)
   route().catch(fail)
 }
}
$('copyEmail').onclick=async()=>{
 const address=content?.contact?.email||'hello@tiff.fi'
 const status=$('copyStatus'),label=$('copyEmail').querySelector('span')
 try{
   await navigator.clipboard.writeText(address)
   status.textContent='Email address copied'
   label.textContent='Email copied'
   setTimeout(()=>{label.textContent=address},1800)
 }catch{
   // The address remains visible and selectable if clipboard access is denied.
   status.textContent='Select and copy '+address
   const selection=window.getSelection(),range=document.createRange()
   range.selectNodeContents(label);selection.removeAllRanges();selection.addRange(range)
 }
}
function skip(){if(mode==='travel'){skipFlight=true;refresh()}}
addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!$('siteMenu').hidden){e.preventDefault();setMenu(false,true)}
 else if(e.key==='Escape'&&!$('settings').hidden)panel(false)
 else if(!e.repeat&&e.key!=='Tab'&&!e.target.closest('#settings,#siteMenu,#menuToggle,#sound'))skip()
})
addEventListener('pointerdown',e=>{
 if(!$('settings').hidden&&!$('settings').contains(e.target)&&!$('tune').contains(e.target))panel(false)
 if(!$('siteMenu').hidden&&!$('siteMenu').contains(e.target)&&!$('menuToggle').contains(e.target))setMenu(false)
},{passive:true})
$('land').onclick=skip
stage.addEventListener('click',e=>{
 if(e.target.closest('button,a,aside,nav'))return
 skip()
})
let prev
addEventListener('pointermove',e=>{
 if(reduced||e.target.closest('aside,#siteMenu,#menuToggle'))return
 const x=e.clientX/innerWidth,y=e.clientY/innerHeight
 if(mode==='ocean'&&depth()<.43&&prev)journey?.stir(x,y,x-prev.x,y-prev.y,settings.stir)
 prev={x,y}
 if(e.pointerType!=='mouse')return
 pointer.x=x*2-1;pointer.y=y*2-1
},{passive:true})
document.documentElement.addEventListener('pointerleave',()=>{pointer.x=pointer.y=0;prev=null},{passive:true})
let lastScroll=-Infinity
addEventListener('scroll',()=>{lastScroll=performance.now();if(mode==='ocean'||mode==='cv')refresh()},{passive:true})
addEventListener('popstate',()=>route().catch(fail))
document.addEventListener('visibilitychange',()=>{
 last=0
 if(document.hidden){cancelAnimationFrame(frameRequest);frameRequest=0;sound.visibility(true)}
 else {sound.visibility(false);refresh()}
})
async function init(){
 const [data]=await Promise.all([fetch('./content.json').then(r=>r.json()),...images.map(img=>img.decode())])
 bindContent(data);resize();setMotion(reduced)
 await route().catch(fail)
 if(mode==='intro'&&document.documentElement.classList.contains('inviting')){
   playing=false
   invite({sound,activate:activateSound,reduced:()=>reduced,start(silent){
     muted=silent??getMuted()
     playing=true;last=0;soundLabel();refresh()
   }})
 }else document.documentElement.classList.remove('inviting')
 ready=true;labels();$('tune').hidden=!params.has('tune')
 let settleResize
 new ResizeObserver(entries=>{
   const {width,height}=entries[0].contentRect
   clearTimeout(settleResize)
   if(Math.round(width)!==scene.frame.w)return queueResize()
   if(Math.round(height)===scene.frame.h)return
   // Mobile toolbar animations report many intermediate viewport heights.
   // Keep drawing the existing buffers until the viewport is stable.
   if(!matchMedia('(pointer: coarse)').matches)return queueResize()
   function settle(){
     if(performance.now()-lastScroll<145){settleResize=setTimeout(settle,150);return}
     if(stage.clientHeight!==scene.frame.h)queueResize()
   }
   settleResize=setTimeout(settle,180)
 }).observe(stage)
 refresh()
}
init().catch(error=>console.error('Tiff.fi could not start the scene.',error))

const walkButton=document.createElement('button')
walkButton.id='walkCoast'
walkButton.innerHTML='Walk the coast <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M6 5h13v13"/></svg>'
$('coastTitle').append(walkButton)
const walkView=document.createElement('dialog')
walkView.id='walkView'
walkView.setAttribute('aria-label','Coast walk')
walkView.innerHTML='<canvas></canvas><button><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12H3m7-7-7 7 7 7"/></svg>Back to Projects</button><p><span>WASD to walk · Drag to look around</span><em>Move with the joystick<br>Drag to look around</em></p><div class="stick"><i></i></div>'
document.body.append(walkView)
walkView.querySelector('button').onclick=()=>walkView.close()
walkView.onclose=()=>{last=0;refresh()}
walkButton.onclick=async()=>{
 try{
   const {explore}=await import('./journeys/ocean/walk.js')
   if(mode==='ocean'&&!walkButton.inert)explore(walkView,reduced)
 }catch(err){
   console.error(err)
   walkView.close()
   walkButton.textContent='Retry coast walk'
 }
}
