import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const main=readFileSync('dist/js/main.js','utf8'),css=readFileSync('dist/style.css','utf8')
test('daylight fallback only exists during initial loading',()=>{
 assert.match(css,/#stage\[data-mode=intro\] \.plate\{background:.*day.webp/)
 assert.match(css,/#stage:not\(\[data-mode=intro\]\) \.plate\{display:none/)
 assert.ok(main.includes("stage.querySelector('.plate')?.remove()"))
})
test('mobile toolbar resize waits for scrolling and redraws in tick',()=>{
 assert.ok(main.includes('performance.now()-lastScroll<145'))
 assert.ok(main.includes('if(resizePending){resizePending=false;resize()}'))
 assert.doesNotMatch(main.split('new ResizeObserver')[1],/\bresize\(\)/)
})
