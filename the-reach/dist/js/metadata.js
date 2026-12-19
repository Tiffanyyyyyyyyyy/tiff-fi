const base='https://tiff.fi'
export const pages={
 '/':{title:'Tiff.fi — Tiffany Wong',description:'Tiffany Wong. I build products. Just for fun.'},
 '/cv':{title:'CV · Tiff.fi — Tiffany Wong',description:'Tiffany Wong’s CV: product owner, builder, reader, asker of too many questions.'},
 '/projects':{title:'Projects · Tiff.fi — Tiffany Wong',description:'Projects by Tiffany Wong: small experiments and prototypes.'},
 '/hello':{title:'Say hi · Tiff.fi — Tiffany Wong',description:'Say hi to Tiffany Wong.'}
}
export function metadata(path){
 const page=pages[path]||pages['/']
 return {...page,url:base+(pages[path]?path:'/'),image:base+'/assets/social-card.png'}
}
export function headMetadata(path){
 const m=metadata(path)
 return `<title>${m.title}</title>
  <meta name="description" content="${m.description}">
  <meta property="og:title" content="${m.title}">
  <meta property="og:description" content="${m.description}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${m.url}">
  <meta property="og:image" content="${m.image}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="canonical" href="${m.url}">
  <link rel="icon" type="image/png" href="./assets/favicon.png">
  <link rel="apple-touch-icon" href="./assets/apple-touch-icon.png">`
}
export function updateMetadata(path){
 const m=metadata(path)
 document.title=m.title
 for(const [selector,value] of [
  ['meta[name="description"]',m.description],
  ['meta[property="og:title"]',m.title],
  ['meta[property="og:description"]',m.description],
  ['meta[property="og:url"]',m.url],
  ['meta[property="og:image"]',m.image]
 ])document.querySelector(selector)?.setAttribute('content',value)
 document.querySelector('link[rel="canonical"]')?.setAttribute('href',m.url)
}
