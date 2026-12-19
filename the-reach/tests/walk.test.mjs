import test from 'node:test'
import assert from 'node:assert/strict'
import {ground} from '../dist/js/journeys/ocean/walk.js'
test('the coast trail stays above water from the southern end to the lighthouse',()=>{
 let previous
 for(let i=-400;i<=340;i++){
   const z=i/10,x=2.4*Math.sin(.18*z)+1.3*Math.sin(.36*z)
   const height=ground(x,z)
   assert.ok(height>.15)
   if(previous!==undefined)assert.ok(Math.abs(previous-height)<.1)
   previous=height
 }
})
test('the spawn is dry and the outer shore falls below sea level',()=>{
 assert.ok(ground(.9,-2)>.15)
 for(let z=-51;z<=51;z++)assert.ok(ground(19,z)<0)
})
