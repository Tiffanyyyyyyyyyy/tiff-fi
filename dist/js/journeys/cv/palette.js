import {buffer,hash} from '../../light.js'
export const rose='#fac6d5'
export const cvMargin=({w,h})=>Math.max(30,Math.min(64,w*(w/h<=.91?.075:.039)))
let film
export function paperTexture(ctx,x,y,w,h){
 if(!film){
   const canvas=buffer(144,144),data=canvas.createImageData(144,144)
   for(let i=0;i<data.data.length;i+=4){
     const a=hash(i*47)
     data.data[i]=data.data[i+1]=data.data[i+2]=a>.5?255:0
     data.data[i+3]=Math.abs(a-.5)*19
   }
   canvas.putImageData(data,0,0);film=canvas.canvas
 }
 ctx.fillStyle=ctx.createPattern(film,'repeat')
 ctx.fillRect(x,y,w,h)
}
export function paperFill(ctx,x,y,w,h){
 ctx.fillStyle=rose;ctx.fillRect(x,y,w,h)
 paperTexture(ctx,x,y,w,h)
}
