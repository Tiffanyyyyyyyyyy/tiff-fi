import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {paper} from '../dist/js/journeys/cv/paper.js'
import {cvExhibits} from '../dist/js/journeys/cv/exhibits.js'
import {cvLength,cvScrollRange,cvScrollDepth,cvScrollOffset} from '../dist/js/journeys/cv/scroll-map.js'
const {identity,journeys:{cv}}=JSON.parse(readFileSync('dist/content.json'))
test('approved intro, ten timeline entries, four impact stats and three linked cases are preserved',()=>{
 assert.equal(identity.name,'Tiffany Wong')
 assert.equal(identity.line,'I build products.')
 assert.equal(cv.timeline.length,10)
 assert.ok(!cv.timeline.some(e=>e.id==='ai-book'))
 const publication=cv.credentials.find(e=>e.id==='ai-book')
 assert.equal(publication.text,'AI and Business Ethics in Financial Markets')
 assert.equal(publication.label,'Wiley · The AI Book · 2020')
 assert.match(publication.description,/Daniel Liebau/)
 assert.equal(publication.url,'https://doi.org/10.1002/9781119551966.ch50')
 assert.equal(cv.stats.length,4)
 assert.equal(cv.cases.length,3)
 assert.equal(cv.timeline.at(-1).when,'Age 3')
 assert.equal(cv.profile.linkedin,'https://www.linkedin.com/in/tiffany-hy-wong/')
 assert.ok(cv.timeline.every(e=>!e.caseId||cv.cases.some(c=>c.id===e.caseId)))
 assert.doesNotMatch(JSON.stringify(cv),/\[ONE|\[DEGREE|\[X\]|7\.5M|placeholder|Download PDF/)
 assert.deepEqual(cv.stats.map(x=>x.value),['500k → 8M+','45','+59%','+19%'])
 assert.deepEqual(cv.cases[0].metrics.map(x=>x.value),['~77%','+3pp'])
 assert.deepEqual(cv.cases[1].metrics.map(x=>x.value),['+59%','+19%','+11%'])
 assert.ok(!cv.timeline.find(e=>e.id==='fincrime').caseId)
 assert.equal(cv.timeline.find(e=>e.id==='school').group,'Personal beginnings')
})
test('the cover and hand use original transition levels; extra scroll holds the document at level 1',()=>{
 for(const h of [390,768,844])for(const overflow of [0,381,2205]){
   assert.equal(cvScrollDepth(0,h,overflow),0)
   assert.equal(cvScrollDepth(h/2,h,overflow),.5)
   assert.equal(cvScrollDepth(h,h,overflow),1)
   assert.equal(cvScrollDepth(h+overflow/2,h,overflow),1)
   assert.equal(cvScrollOffset(h+overflow,h,overflow),overflow)
   assert.ok(Math.abs(cvScrollDepth(h+overflow+h*.25,h,overflow)-1.25)<.001)
   assert.ok(Math.abs(cvScrollDepth(cvScrollRange(h,overflow),h,overflow)-cvLength)<.003)
 }
})
test('long paper layout and hit regions fit desktop, tablet and mobile',()=>{
 const oldDoc=globalThis.document,oldWindow=globalThis.window
 globalThis.window={devicePixelRatio:1}
 globalThis.document={createElement(){
   const canvas={}
   const ctx=new Proxy({canvas,font:'500 16px Grotesk',measureText(s){return {width:s.length*(parseFloat(this.font.split(' ')[1])||16)*.51}},createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}}},{get(target,key){return key in target?target[key]:()=>{}}})
   canvas.getContext=()=>ctx
   return canvas
 }}
 try{
   for(const [w,h] of [[1366,768],[390,844],[320,568],[844,390],[768,1024],[1920,1080]]){
     const pages=paper({w,h},cv)
     assert.equal(pages.roles.length,4);assert.equal(pages.tiles.length,3);assert.equal(pages.links.length,2)
     assert.ok(pages.overflow>0)
     const regions=[...pages.roles,...pages.tiles,...pages.links]
     for(const [i,r] of regions.entries()){
       assert.ok(r.x>=0&&r.y>=0&&r.w>0&&r.h>0&&r.x+r.w<=w+.01&&r.y+r.h<=pages.height+.01,JSON.stringify({w,h,r}))
       for(const o of regions.slice(i+1))assert.ok(r.x+r.w<=o.x+.01||o.x+o.w<=r.x+.01||r.y+r.h<=o.y+.01||o.y+o.h<=r.y+.01,'overlap')
     }
   }
 }finally{globalThis.document=oldDoc;globalThis.window=oldWindow}
})
test('linked timeline and work entries open the right case and browse all three',()=>{
 const oldDoc=globalThis.document
 class Node{
   constructor(){this.children=[];this.style={};this.hidden=false;this.open=false;this.dataset={};this.attrs={};this.events={};this.classList={toggle(){}}}
   append(...nodes){this.children.push(...nodes)}
   replaceChildren(){this.children=[]}
   setAttribute(k,v){this.attrs[k]=v}
   addEventListener(k,f){this.events[k]=f}
   showModal(){this.open=true}
   close(){this.open=false;this.events.close?.()}
   focus(){globalThis.document.activeElement=this}
 }
 const nodes={},$=id=>nodes[id]??=new Node()
 globalThis.document={getElementById:$,createElement:()=>new Node(),activeElement:new Node()}
 try{
   const ctrl=cvExhibits(cv)
   assert.equal($('cvRoles').children.length,4);assert.equal($('cvExhibits').children.length,3);assert.equal($('cvLinks').children.length,2)
   assert.equal($('cvLinks').children[1].href,'https://doi.org/10.1002/9781119551966.ch50')
   $('cvRoles').children[0].onclick()
   assert.equal($('cvDetailTitle').textContent,'Growth through product design')
   assert.equal($('cvDetailBody').children.find(x=>x.className==='cvMetrics').children.length,3)
   $('cvPrev').onclick();assert.equal($('cvDetailTitle').textContent,'Building Revolut for teenagers')
   $('cvNext').onclick();assert.equal($('cvDetailTitle').textContent,'Growth through product design')
   $('cvNext').onclick();assert.equal($('cvDetailTitle').textContent,'AI governance, before LLMs')
   assert.equal($('cvNext').disabled,true)
   assert.equal($('cvDetailBody').children.find(x=>x.className==='cvPublicationLink').href,'https://doi.org/10.1002/9781119551966.ch50')
   $('cvDetailClose').onclick();assert.equal($('cvDetail').open,false)
   $('cvExhibits').children[1].onclick()
   assert.equal($('cvDetailTitle').textContent,'Growth through product design')
   ctrl.close();assert.equal($('cvDetail').open,false)
 }finally{globalThis.document=oldDoc}
})
