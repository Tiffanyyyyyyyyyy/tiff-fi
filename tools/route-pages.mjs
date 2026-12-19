import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {headMetadata,pages} from '../dist/js/metadata.js'

const home=readFileSync('dist/index.html','utf8')
const block=/<title>[\s\S]*?<link rel="(?:apple-touch-icon|icon)"[^>]*>(?:\s*<link rel="apple-touch-icon"[^>]*>)?/
if(!block.test(home))throw new Error('Route metadata block not found')
for(const route of Object.keys(pages)){
 const folder=route==='/'?'dist':'dist'+route
 mkdirSync(folder,{recursive:true})
 writeFileSync(folder+'/index.html',home.replace(block,headMetadata(route)))
}
