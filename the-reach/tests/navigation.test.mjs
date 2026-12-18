import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const data=JSON.parse(readFileSync('dist/content.json','utf8'))
const html=readFileSync('dist/index.html','utf8')
const script=readFileSync('dist/js/main.js','utf8')
test('intro proof includes eight million plus and configured email',()=>{
 assert.equal(data.identity.proof,'Helped scale Revolut Kids & Teens from 500k to 8m+ users.')
 assert.match(html,/from 500k to 8m\+ users\./)
 assert.equal(data.contact.email,'hello@tiff.fi')
})
test('site-wide navigation and direct email links appear in every route',()=>{
 for(const path of ['', 'cv/', 'projects/', 'hello/']){
   const route=readFileSync('dist/'+path+'index.html','utf8')
   const menu=route.match(/<nav id="siteMenu"[\s\S]+?<\/nav>/)[0]
   assert.match(route,/id="menuToggle"[^>]+aria-controls="siteMenu"[^>]+aria-expanded="false"/)
   assert.match(menu,/href="\/cv"[^>]*>CV/)
   assert.match(menu,/href="\/projects"[^>]*>Projects/)
   assert.match(menu,/href="mailto:hello@tiff\.fi"[^>]*>Say hi/)
   assert.match(route,/href="mailto:hello@tiff\.fi" id="hello"/)
   assert.match(route,/id="contactHello" href="mailto:hello@tiff\.fi"/)
   assert.match(menu,/id="copyEmail"/)
   assert.match(route,/id="tune"/)
 }
 assert.match(script,/\$\('tune'\)\.hidden=!params\.has\('tune'\)/)
 assert.match(script,/navigator\.clipboard\.writeText\(address\)/)
 assert.match(script,/\$\('cvCube'\)\.onclick=e=>jump\(span,e\.currentTarget\)/)
})
