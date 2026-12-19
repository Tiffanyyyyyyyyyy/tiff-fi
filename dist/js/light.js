import {clamp} from './camera.js'

export function buffer(w,h,read=false){
 const surface=document.createElement('canvas')
 surface.width=Math.ceil(w);surface.height=Math.ceil(h)
 return surface.getContext('2d',{willReadFrequently:read})
}

export function randomGenerator(key){
 return ()=>{key=(Math.imul(1664525,key)+1013904223)>>>0;return key/4294967296}
}
export function hash(n){
 let x=Math.imul(n^0x68bc21eb,0x7feb352d)
 x^=x>>>15;x=Math.imul(x,0x846ca68b)
 return ((x^(x>>>16))>>>0)/4294967296
}

const haloes=new Map()
export function glow(ctx,x,y,r,rgb,intensity,aspect=1){
 if(r<.05||intensity<.001)return
 let texture=haloes.get(rgb)
 if(!texture){
   const c=buffer(192,192),grad=c.createRadialGradient(96,96,0,96,96,96)
   for(const [v,amount] of [[0,1],[.07,.89],[.18,.65],[.33,.37],[.51,.16],[.75,.045],[1,0]])
      grad.addColorStop(v,'rgba('+rgb+','+amount+')')
   c.fillStyle=grad;c.fillRect(0,0,192,192)
   texture=c.canvas;haloes.set(rgb,texture)
 }
 const old=ctx.globalAlpha
 ctx.globalAlpha=clamp(intensity)*old
 ctx.drawImage(texture,x-r,y-r*aspect,r*2,r*2*aspect)
 ctx.globalAlpha=old
}

export function sprite(ctx,x,y,s,color,weight=1){
 ctx.fillStyle=color
 const a=Math.max(1,Math.round(s*.23*weight)),cx=Math.round(x),cy=Math.round(y)
 ctx.fillRect(cx-a*.5,cy-s,a,s*2)
 ctx.fillRect(cx-s,cy-a*.5,s*2,a)
 ctx.fillRect(cx-a,cy-a,a*2,a*2)
}

