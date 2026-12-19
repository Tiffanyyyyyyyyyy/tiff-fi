import test from 'node:test'
import assert from 'node:assert/strict'
import {mix} from '../dist/js/audio.js'
test('waves recede through the gallery and overlap the catch',()=>{
 const coast=mix('ocean',0),gallery=mix('ocean',.82),catching=mix('ocean',1.75)
 assert.ok(coast.tide>gallery.tide&&gallery.tide>catching.tide&&catching.tide>0)
 assert.ok(catching.hand&&!gallery.hand)
 assert.equal(mix('ocean',2).tide,0)
})
test('the CV is quiet before the hand and direct contact has the low swell',()=>{
 assert.deepEqual(mix('cv',1),{tide:0,hand:false})
 assert.ok(mix('cv',1.91).hand&&mix('hello',0).hand)
})
import {Sound} from '../dist/js/audio.js'
test('space persists through orbit, comet plays once and fades on arrival or skip',()=>{
 const sound=new Sound(),events=[]
 sound.on=true
 sound.play=(key,volume,attack,offset,duration)=>{events.push([key,duration]);sound.channels.set(key,{})}
 sound.update('intro',0,0,true)
 sound.update('intro',0,5,true)
 sound.update('orbit',0,7,false)
 assert.deepEqual([...sound.channels.keys()],['orbit'])
 sound.update('travel',0,7,false,3.6)
 sound.update('travel',0,7,false,3.6)
 assert.deepEqual([...sound.channels.keys()],['flight'])
 sound.update('cv',0,7,false)
 sound.update('cv',.1,7,false)
 assert.deepEqual([...sound.channels.keys()],[])
 assert.deepEqual(events.map(e=>e[0]),['tiffany','orbit','flight'])
 assert.equal(events[2][1],3.6)
 sound.update('orbit',0,7,false)
 sound.update('travel',0,7,false)
 sound.update('ocean',0,7,false)
 assert.deepEqual([...sound.channels.keys()],['tide'])
})
import {getMuted,saveMuted} from '../dist/js/audio.js'
test('mute choice persists and storage denial is harmless',()=>{
 const values=new Map()
 const storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)}
 assert.equal(getMuted(storage),false)
 saveMuted(true,storage);assert.equal(getMuted(storage),true)
 saveMuted(false,storage);assert.equal(getMuted(storage),false)
 const denied={getItem(){throw Error('denied')},setItem(){throw Error('denied')}}
 assert.equal(getMuted(denied),false)
 assert.doesNotThrow(()=>saveMuted(true,denied))
})
