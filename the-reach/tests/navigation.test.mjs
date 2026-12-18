import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const data=JSON.parse(readFileSync('dist/content.json','utf8'))
const html=readFileSync('dist/index.html','utf8')
const script=readFileSync('dist/js/main.js','utf8')
test('the four exact intro lines and configured email are preserved on every route',()=>{
 const expected=["Tiffany Wong", "I build products", "Building this for fun - Animation and transition mainly Astra 6.3 (It's gonna age quickly, isn't it)", "Check my CV and things I vibecoded if you wish"]
 assert.deepEqual([data.identity.name,data.identity.line,data.identity.proof,data.identity.invitation],expected)
 for(const path of ['', 'cv/', 'projects/', 'hello/']){
   const route=readFileSync('dist/'+path+'index.html','utf8')
   for(const text of expected) assert.ok(route.includes('>'+text+'<'))
 }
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

test('LinkedIn is configured for the global menu and both receiving-hand endings',()=>{
 const expected='https://www.linkedin.com/in/tiffany-hy-wong/'
 assert.equal(data.contact.linkedin,expected)
 assert.equal(data.contact.linkedin,data.journeys.cv.profile.linkedin)
 for(const path of ['', 'cv/', 'projects/', 'hello/']){
   const route=readFileSync('dist/'+path+'index.html','utf8')
   assert.ok(route.includes('href="'+expected+'" id="menuLinkedin" target="_blank" rel="noopener noreferrer"'))
 }
 assert.match(script,/menuLinkedin\.href=contact\.linkedin/)
 assert.match(script,/anchor\(contactLinks,'LinkedIn',contact\.linkedin\)/)
 assert.match(script,/linkedin\.target='_blank';linkedin\.rel='noopener noreferrer'/)
})
