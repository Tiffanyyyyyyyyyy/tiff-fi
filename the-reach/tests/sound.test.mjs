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
