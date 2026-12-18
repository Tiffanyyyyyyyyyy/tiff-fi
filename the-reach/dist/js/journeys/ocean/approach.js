import {smooth,clamp,mix} from '../../camera.js'
import {buffer,hash} from '../../light.js'
import {noise} from '../../planet.js'

let cloud
function highClouds(ctx,w,h,u){
 const a=smooth(.16,.335,u)*(1-smooth(.37,.627,u))
 if(!a)return
 if(!cloud){
   const tex=buffer(256,192)
   const pixels=tex.createImageData(256,192)
   for(let j=0,k=0;j<192;j++)for(let i=0;i<256;i++,k+=4){
     let n=0
     for(let f=1;f<=32;f*=2)n+=(noise(i*.034*f,j*.03*f)-.455)/Math.sqrt(f)
     const fall=1-smooth(.26,1,Math.hypot(i/128-1,j/96-1))
     pixels.data.set([207,233,255,clamp(.28+.91*n)*fall*139],k)
   }
   tex.putImageData(pixels,0,0);cloud=tex.canvas
 }
 ctx.save()
 ctx.globalCompositeOperation='screen';ctx.globalAlpha=a
 for(let i=0;i<15;i++){
   const k=hash(i+74),angle=i*2.399
   const dist=(.19+.57*k)*(.23+Math.exp((u-.393)*10))
   const x=w*(.5+Math.cos(angle)*dist),y=h*(.5+Math.sin(angle)*dist)
   const r=(.28+k*.43)*h*(.26+dist)
   if(x+r<0||x-r>w||y+r<0||y-r>h)continue
   ctx.save();ctx.translate(x,y);ctx.rotate(angle)
   ctx.drawImage(cloud,-r,-r*.63,r*2,r*1.26);ctx.restore()
 }
 ctx.restore()
}

// Match the visible world point to the lamp. The cloud layer is in front
// of the transition from the sphere to the higher-resolution local mesh.
export function approach(scene,u,lock,image,lamp){
 const {ctx,frame:{w,h}}=scene
 const alpha=smooth(.17,.413,u)
 if(!alpha)return
 const track=1-smooth(.306,.627,u),zoom=1+track*.37
 const x=lamp[0]*w/image.width,y=lamp[1]*h/image.height
 const tx=mix(x,mix(lock?.spotX??w*.5,w*.5,smooth(.32,.416,u)),track)
 const ty=mix(y,mix(lock?.spotY??h*.5,h*.5,smooth(.32,.416,u)),track)
 ctx.save()
 if(alpha<1&&lock){
   ctx.beginPath();ctx.arc(lock.x,lock.y,lock.radius,0,Math.PI*2);ctx.clip()
 }
 ctx.globalAlpha=alpha
 ctx.drawImage(image,tx-zoom*x,ty-zoom*y,w*zoom,h*zoom)
 if(track){
    ctx.globalAlpha=alpha*track
    ctx.globalCompositeOperation='screen'
    const haze=ctx.createLinearGradient(0,0,0,h)
    haze.addColorStop(0,'#6998cc9a');haze.addColorStop(1,'#206e793a')
    ctx.fillStyle=haze;ctx.fillRect(0,0,w,h)
 }
 ctx.restore()
 highClouds(ctx,w,h,u)
}
