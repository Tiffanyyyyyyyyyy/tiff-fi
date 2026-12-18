import test from 'node:test'
import assert from 'node:assert/strict'
import {defaults,framing,shot,settingsSpec} from '../dist/js/camera.js'
import {createHand,createGrid} from '../dist/js/hand.js'

const sizes=[[1366,768],[390,844],[320,568],[1024,768],[1024,1024],[1920,800],[844,390]]
const sample=(frame,p,options=defaults)=>shot(frame,p,defaults.duration*p,options,{x:0,y:0})
test('camera tracks the photographed sun and can seek backwards to the planetary system',()=>{
 for (const [w,h] of sizes){
  const frame=framing(w,h)
  const first=sample(frame,0)
  assert.equal(frame.photoX+frame.fit*1182,first.starX)
  assert.equal(frame.photoY+frame.fit*372,first.starY)
  const poses=Array.from({length:101},(_,i)=>sample(frame,i/100))
  for(let i=100;i>=0;i--){
    const a=sample(frame,i/100)
    assert.deepEqual(a,poses[i])
    assert.ok(a.starX>0&&a.starX<w&&a.starY>0&&a.starY<h)
    if(i>0)assert.ok(Math.hypot(a.starX-poses[i-1].starX,a.starY-poses[i-1].starY)<.032*Math.max(w,h))
  }
  assert.equal(poses[100].arrival,1)
  assert.equal(poses[100].turn,0)
 }
})
test('hand stays in shot and all projected surface normals remain finite',()=>{
 const hand=createHand()
 for(const [w,h] of sizes){
   const frame=framing(w,h),grid=createGrid(w,h,sample(frame,0).cell)
   for(let i=15;i<=100;i+=2){
     const s=sample(frame,i/100)
     hand.pose(s);hand.project(grid,s)
     const cells=grid.depth.reduce((n,z)=>n+Number(isFinite(z)),0)
     assert.ok(cells>130,'visible voxels at '+[w,h,i,cells])
     assert.ok(grid.normals.every(Number.isFinite))
   }
 }
})
test('art controls preserve the endpoints',()=>{
 const frame=framing(390,844)
 for(const [key,,,min,max] of settingsSpec)for(const value of [min,max]){
   const config={...defaults,[key]:value}
   for(const p of [0,.15,.42,.65,.82,1]){
     const s=sample(frame,p,config)
     for(const n of ['cell','scale','sunRadius'])assert.ok(s[n]>0)
     if(p===1)assert.equal(s.arrival,1)
     if(p===0)assert.equal(s.space,0)
   }
 }
})
test('the sky warms quickly, the wrist stays fixed, and closing speed rises to contact',()=>{
 for(const size of sizes){
   const frame=framing(...size)
   const poses=Array.from({length:101},(_,i)=>sample(frame,i/100))
   assert.equal(poses[0].daylight,1)
   assert.equal(poses[15].daylight,0)
   assert.ok(poses[27].space>0)
   assert.equal(poses[40].space,1)
   assert.ok(poses.every(s=>s.turn===0&&s.reach===0&&s.tiltX===0&&s.tiltY===0))
   function gap(p){
     const s=sample(frame,p)
     return Math.hypot(s.originX-39*s.scale-s.starX,s.originY-107*s.scale-s.starY)
   }
   const speeds=[.49,.56,.63,.70].map(p=>(gap(p)-gap(p+.04))/.04)
   assert.ok(speeds.every((v,i)=>i===0||v>speeds[i-1]))
   assert.ok(speeds[3]>speeds[0]*5)
   assert.ok(gap(.784)<.01)
   assert.ok(poses[78].arrival>0&&poses[78].arrival<1)
   assert.ok(poses[99].sunRadius>poses[80].sunRadius)
   assert.ok(poses.every(p=>p.grip===0&&!('cubeEdge' in p)))
   assert.ok(poses[100].originY>poses[100].starY+frame.h*.28)
 }
})
