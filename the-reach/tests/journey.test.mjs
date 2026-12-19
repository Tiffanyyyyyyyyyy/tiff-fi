import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {split} from '../dist/js/journeys/ocean/sea.js'
import {framing} from '../dist/js/camera.js'

test('the waterline spans each viewport and can be sampled in reverse',()=>{
 for(const [w,h] of [[1366,768],[390,844],[320,568],[1920,800]]){
   const frame=framing(w,h)
   const frames=[1.11,.78,.48,.09,-.15].map(y=>split(frame,y*h,8.7,1))
   for(const points of frames){
     assert.ok(points[0][0]<0&&points.at(-1)[0]>w)
     assert.ok(points.flat().every(Number.isFinite))
   }
   assert.ok(frames[0].every(([,y])=>y>h))
   assert.ok(frames[4].every(([,y])=>y<0))
   assert.deepEqual(split(frame,h*.48,8.7,1),frames[2])
 }
})
test('glowing planets have landing modules and deep links',()=>{
 const config=JSON.parse(readFileSync('dist/content.json'))
 assert.equal(config.planets.length,5)
 for(const p of config.planets.filter(item=>item.state==='glowing')){
    assert.ok(existsSync('dist/js/journeys/'+p.journey+'/arrival.js'))
    assert.ok(existsSync('dist'+config.journeys[p.journey].path+'/index.html'))
 }
 assert.ok(existsSync('dist/hello/index.html'))
})
test('no wheel, touch interception or scrolling library',()=>{
 const main=readFileSync('dist/js/main.js','utf8')
 assert.doesNotMatch(main,/addEventListener\(['"](wheel|touchmove|touchstart)/)
 assert.match(main,/addEventListener\('scroll'.+passive:true/)
})
import {defaults,shot} from '../dist/js/camera.js'
import {layout} from '../dist/js/orbit.js'
import {cameraAt,Headland} from '../dist/js/journeys/ocean/terrain.js'
import {pathFor} from '../dist/js/journeys/ocean/beacon.js'
import {advance,cvCatch} from '../dist/js/scroll.js'
import {pin} from '../dist/js/journeys/cv/arrival.js'
test('orbit has separate controls, a free solar disc and no cargo on the hand',()=>{
 for(const [w,h] of [[1366,768],[390,844],[320,568],[1024,768],[1024,1024],[1920,800],[844,390]]){
   const frame=framing(w,h),s=shot(frame,1,9,defaults,{x:0,y:0})
   const planets=Array.from({length:5},(_,i)=>layout(frame,i))
   assert.ok(planets[1].r>planets[0].r)
   for(const [index,{x,y,r}] of planets.entries()){
     assert.ok(x-r>=0&&x+r<=w&&y-r>=0&&y+r<=h)
     assert.ok(Math.hypot(s.starX-x,s.starY-y)>r+s.sunRadius)
     for(let j=0;j<index;j++){
       const p=planets[j]
       assert.ok(Math.hypot(p.x-x,p.y-y)>Math.max(22,r)+Math.max(22,p.r))
     }
   }
 }
})
import {Ocean} from '../dist/js/journeys/ocean/arrival.js'
import {cues,materialAt,placement,galleryStop,span,tiltAge,flightPhase,handStart} from '../dist/js/journeys/ocean/cues.js'
import {palmLayout} from '../dist/js/ending.js'

const screens=[[1366,768],[1440,810],[390,844],[320,568],[844,390],[768,1024],[1024,768],[1920,800]]
const grid=readFileSync('dist/assets/coast/headland.bin')
test('the lighthouse is planted on the same headland from orbit to sea level',()=>{
 const land=new Headland(grid.buffer.slice(grid.byteOffset,grid.byteOffset+grid.byteLength))
 assert.ok(Math.abs(land.height[144*289+144]-13.45)<.1)
 for(const [w,h] of screens){
   const frame=framing(w,h)
   let previous=null
   for(let step=0;step<=400;step++){
     const camera=cameraAt(frame,step/400),[x,y,k]=camera.project(-10,29.51,99)
     assert.ok(x>.19*w&&x<.51*w&&y>.4*h&&y<.64*h&&k>0)
     if(previous){
       assert.ok(previous.alt>=camera.alt)
       assert.ok(Math.abs(x-previous.x)<.01*w)
       assert.ok(Math.abs(y-previous.y)<.012*h)
     }
     previous={x,y,alt:camera.alt}
   }
   const {horizon}=cameraAt(frame,1)
   assert.ok(horizon>.61*h&&horizon<.68*h)
 }
})
test('the flight and the coast have identical projection and clock across route changes',()=>{
 for(const [w,h] of screens){
   const frame=framing(w,h)
   for(const travel of [2.5,defaults.travel,8])for(const tilt of [1,defaults.tilt,4]){
     const cfg={travel,tilt},t0=tiltAge(1,cfg),q=flightPhase(t0,cfg)
     assert.ok(t0>0&&t0<tilt&&q>0&&q<1)
     assert.ok(Math.abs(tiltAge(1.001,cfg)-t0-travel*.001)<1e-8)
     assert.equal(flightPhase(tilt,cfg),1)
     const pre=cameraAt(frame,flightPhase(tiltAge(1-1e-6,cfg),cfg))
     const post=cameraAt(frame,flightPhase(t0+1e-6*travel,cfg))
     assert.ok(Math.abs(pre.horizon-post.horizon)<.10)
   }
   const world=new Ocean(null,null,null,null,null,grid.buffer.slice(grid.byteOffset,grid.byteOffset+grid.byteLength))
   world.frame=frame
   world.lamp=[.39*w,.57*h]
   const calls=[],ctx={save(){},restore(){},drawImage(...args){calls.push(args)}}
   const scene={ctx,frame,config:defaults}
   world.coast=(s,time,level,still)=>({time,level,still,width:w,height:h})
   world.approach(scene,1,null)
   world.draw(scene,tiltAge(1,defaults),0,false,cues(0),0)
   assert.deepEqual(calls[0],calls[1])
   assert.equal(ctx.globalAlpha,1)
 }
})
test('the curved path connects the real lamp aperture to the photographed cube',()=>{
 for(const [w,h] of screens){
   const frame=framing(w,h),end=palmLayout(frame)
   const lamp=cameraAt(frame,1).project(-10,29.51,99).slice(0,2)
   const path=pathFor(frame,lamp,end)
   assert.deepEqual(path.getPoint(0).toArray().slice(0,2),lamp)
   assert.ok(Math.hypot(path.getPoint(1).x-end.x,path.getPoint(1).y-end.y)<1e-5)
   const {x,y,size}=pin(frame)
   assert.ok(x+1.5*size<w&&y-1.5*size>0)
   for(let i=0;i<=120;i++){
     const p=path.getPoint(i/120)
     assert.ok(p.x>0&&p.x<w&&p.y>0&&p.y<h)
   }
 }
})
test('a fling cannot skip the catch or reveal skin before gathering the pixels',()=>{
 for(const cv of [true,false]){
   const state={age:0,level:0},stop=cv?cvCatch:handStart
   let seenPage=false,seenCloud=false,seenPalm=false
   for(let i=0;i<360;i++){
     const step=advance(state,span,1/60,cv,false,defaults)
     if(step.level<stop)assert.equal(step.material,0)
     if(step.page===1&&step.gather===0)seenPage=true
     if(step.gather>.4&&step.gather<.73)seenCloud=true
     if(step.level>=stop&&step.material===0)seenPalm=true
   }
   assert.ok(seenPalm)
   if(cv)assert.ok(seenPage&&seenCloud)
   assert.equal(advance(state,span,1/60,cv,false,defaults).material,1)
   for(let i=0;i<170;i++)advance(state,0,1/60,cv,false,defaults)
   assert.deepEqual(state,{age:0,level:0})
   const still=advance(state,2,0,cv,true,defaults)
   assert.equal(still.material,1)
   assert.equal(still.gather,1)
 }
})
test('the four projects have three live demos and one work in progress',()=>{
 const {slots}=JSON.parse(readFileSync('dist/content.json')).journeys.ocean
 assert.equal(slots.length,4)
 assert.ok(slots.slice(0,3).every(p=>new URL(p.url).protocol==='https:'))
 assert.equal(slots[3].url,null)
 assert.ok(existsSync('dist/assets/coast/projects.png'))
 assert.equal(existsSync('dist/js/exhibits.js'),false)
 for(const asset of ['horizon','below','deep','orbital','seabed','palm-neon'])
   assert.ok(existsSync('dist/assets/coast/'+asset+'.webp'))
})
test('all four projects fit by 0.6 screen heights and stay visible past one screen',()=>{
 assert.ok(.6<galleryStop&&galleryStop<1)
 for(const [w,h] of screens){
   const frame=framing(w,h)
   for(const depth of [.6,galleryStop,1,1.2])for(const still of [true,false]){
     const stage=cues(depth,still)
     assert.equal(stage.captions,1)
     assert.equal(stage.visible,1)
     assert.equal(stage.bed,0)
     assert.equal(stage.water,0)
     for(let i=0;i<4;i++){
       const {x,y,scale,labelX,labelY}=placement(frame,i,stage)
       assert.ok(x>0&&x<w&&y>0&&y<h&&scale>0)
       assert.ok(labelX>.08*w&&labelX<.92*w&&labelY>.16*h&&labelY<h-.125*h)
     }
   }
 }
})
test('reduced motion keeps framing fixed and uses only crossfades between still scenes',()=>{
 const frame=framing(390,844)
 for(const d of [0,.23,.58,1,1.4,1.78,span]){
   const stage=cues(d,true)
   assert.deepEqual(placement(frame,1,stage),placement(frame,1,cues(1,true)))
   assert.equal(stage.water+stage.captions+stage.bed,1)
 }
})
test('the seabed reveal includes a neon hold and resolves fully into skin',()=>{
 assert.ok(handStart>galleryStop&&handStart<span)
 assert.equal(cues(span).bed,1)
 assert.equal(cues(span).captions,0)
 assert.equal(materialAt(.47,defaults.settle),0)
 assert.equal(materialAt(.47+defaults.settle,defaults.settle),1)
 assert.ok(Math.abs(materialAt(.47+defaults.settle*.5,defaults.settle)-.5)<1e-8)
 for(const [w,h] of screens){
   const {left,top,unit,x,y,width,height}=palmLayout(framing(w,h))
   assert.ok(x>0&&x<w&&y>0&&y<h)
   assert.ok(left+675*unit>0&&top+303*unit>=0)
   assert.ok(width+left>=w-.001&&height+top>=h-.001)
 }
})
test('all deep links serve the shared scene and route-specific metadata',()=>{
 const root=readFileSync('dist/index.html','utf8')
 for(const route of ['projects','cv','hello']){
   const html=readFileSync('dist/'+route+'/index.html','utf8')
   assert.equal(html.split('</head>')[1],root.split('</head>')[1])
   assert.match(html,new RegExp('rel="canonical" href="https://tiff.fi/'+route+'"'))
   assert.match(html,new RegExp('property="og:url" content="https://tiff.fi/'+route+'"'))
   assert.notEqual(html.match(/<meta name="description"[^>]*>/)[0],root.match(/<meta name="description"[^>]*>/)[0])
   for(const name of ['og:title','og:description','og:type','og:image'])assert.ok(html.includes('property="'+name+'"'))
   assert.match(html,/name="twitter:card" content="summary_large_image"/)
 }
})

import {arrivalPose,coverOrbit,pageCube,readingPose,fallPose} from '../dist/js/journeys/cv/cube-journey.js'
import {cvMargin} from '../dist/js/journeys/cv/palette.js'

test('CV sun, cover orbit, reading rail and receiving hand share continuous endpoints',()=>{
 const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7)
 for(const [w,h] of screens){
   const frame=framing(w,h),clock=9.37
   const s=shot(frame,1,clock,defaults,{x:0,y:0})
   const start=arrivalPose(frame,s,0,clock),land=arrivalPose(frame,s,1,clock)
   near(start.x,s.starX);near(start.y,s.starY);near(start.sunRadius,s.sunRadius)
   assert.equal(start.morph,0);assert.equal(land.morph,1)
   const orbit=coverOrbit(frame,clock)
   near(land.x,orbit.x);near(land.y,orbit.y);near(land.size,orbit.size)
   for(let t=0;t<=10;t+=.02){
     const {x,y,size}=coverOrbit(frame,t)
     assert.ok([x,y,size].every(Number.isFinite))
     assert.ok(x-size*1.5>=0&&x+size*1.5<=w&&y-size*1.5>=0&&y+size*1.5<=h)
   }
   const pages={topBand:65,bottomBand:32,overflow:h*2}
   const from=pageCube(frame,pages,0,0,clock)
   near(from.x,orbit.x);near(from.y,orbit.y);near(from.size,orbit.size)
   let prevY=0
   for(let i=0;i<=100;i++){
     const pose=readingPose(frame,pages,pages.overflow*i/100)
     assert.ok(pose.y>=prevY)
     assert.ok(pose.x+pose.size*1.5<cvMargin(frame))
     near(pose.progress,i/100)
     prevY=pose.y
   }
   const rail=pageCube(frame,pages,1,pages.overflow,clock)
   const end=palmLayout(frame)
   const hold=fallPose(rail,end,.085),catchPose=fallPose(rail,end,1)
   assert.ok(fallPose(rail,end,.35).x>rail.x)
   for(let i=1;i<=200;i++){
     const p=fallPose(rail,end,i/200),before=fallPose(rail,end,(i-1)/200)
     assert.ok(Math.hypot(p.x-before.x,p.y-before.y)<Math.max(w,h)*.018)
     assert.ok(p.y>0&&p.y<h)
   }
   near(hold.x,rail.x);near(hold.y,rail.y);near(hold.size,rail.size)
   near(catchPose.x,end.x);near(catchPose.y,end.y);near(catchPose.size,58.4*end.unit)
 }
})
