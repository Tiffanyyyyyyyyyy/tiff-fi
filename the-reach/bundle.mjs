import {copyFileSync, mkdirSync} from 'node:fs'
mkdirSync('dist/lib',{recursive:true})
for (const [source,name] of Object.entries({
  'three/build/three.core.min.js':'three.core.min.js',
  'three/LICENSE':'three-LICENSE.txt',
  '@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2':'grotesk.woff2',
  '@fontsource-variable/space-grotesk/LICENSE':'space-grotesk-OFL.txt',
  '@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2':'plex.woff2',
  '@fontsource/ibm-plex-mono/LICENSE':'plex-OFL.txt'
})) copyFileSync('node_modules/'+source,'dist/lib/'+name)
for (const route of ['projects','hello','cv']) {
 mkdirSync('dist/'+route,{recursive:true})
 copyFileSync('dist/index.html','dist/'+route+'/index.html')
}
