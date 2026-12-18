import {buffer,glow,hash} from '../../light.js'
import {mix,clamp,smooth} from '../../camera.js'

// Accumulate each light strand in one small additive image. Rasterizing
// short spans avoids repeatedly blending a screen-sized gradient path.
function filament(data,W,H,k,colors,x0,y0,x1,y1,width,alpha){
 const dx=x1-x0,dy=y1-y0
 const steep=Math.abs(dy)>Math.abs(dx)
 const start=k*(steep?y0:x0),end=k*(steep?y1:x1)
 const length=end-start
 if(Math.abs(length)<.001)return
 const a=steep?x0:y0,b=steep?x1:y1
 const across=k*(b-a)/length
 const rad=width*k*Math.sqrt(1+across*across)*.5
 const u=Math.max(0,Math.ceil(Math.min(start,end)))
 const v=Math.min(steep?H:W,Math.ceil(Math.max(start,end)))
 for(let p=u;p<v;p++){
   const center=a*k+across*(p-start)
   const from=Math.max(0,Math.floor(center-rad)),to=Math.min(steep?W:H,Math.ceil(center+rad))
   const f=clamp((steep?center:p)/W)*3.9999,ix=f|0
   const one=colors[ix],two=colors[ix+1]
   const r=alpha*mix(one[0],two[0],f-ix),g=alpha*mix(one[1],two[1],f-ix),b=alpha*mix(one[2],two[2],f-ix)
   for(let j=from;j<to;j++){
     const amount=Math.min(j+1,center+rad)-Math.max(j,center-rad)
     const index=(steep?p*W+j:j*W+p)*4
     data[index]+=r*amount;data[index+1]+=g*amount;data[index+2]+=b*amount
   }
 }
}

// A string of springs transports each gust along the curtains. Pointer events
// apply impulses in screen space. Nothing captures drags or scroll gestures.
export class Aurora{
 constructor(w,h,phone){
   this.steps=phone?66:92
   this.pos=new Float32Array(this.steps+1)
   this.vel=this.pos.slice()

   this.delta=this.pos.slice()
   // Broad scattered light needs very few samples. Keep the filaments on
   // their own, sharper surface and composite both without a blur pass.
   const k=Math.min(1,Math.sqrt((phone?180000:420000)/(w*h)))
   this.ctx=buffer(w*k,h*k);this.canvas=this.ctx.canvas
   this.ctx.scale(k,k)
   this.k=k;this.rays=this.ctx.createImageData(this.canvas.width,this.canvas.height)
   this.black=new Uint32Array(this.rays.data.buffer)
   this.haze=buffer(w*k*.24,h*k*.24)
   this.haze.scale(this.haze.canvas.width/w,this.haze.canvas.height/h)
   this.phone=phone
   this.h=h;this.w=w

 }
 stir(x,y,dx,dy,gain){
   if(y>.78)return
   const {pos,vel,steps}=this
   for(let i=1;i<steps;i++){
     const dist=(i/steps-x)
     const strength=Math.exp(-dist*dist*172)
     const push=clamp(.5+dy*6+dx*dist*37)-.5
     const attract=clamp(.5+(y-.26-pos[i])*.54)-.5
     vel[i]+=gain*strength*(push*.09+attract*.11)
   }
 }
 step(dt){
   const {pos,vel,steps,delta}=this
   const n=Math.max(1,Math.ceil(dt*90))
   const step=dt*60/n
   for(let j=0;j<n;j++){
     for(let i=1;i<steps;i++)
       delta[i]=((pos[i-1]+pos[i+1]-2*pos[i])*.72-.007*pos[i]-.052*vel[i])*step
     for(let i=1;i<steps;i++){
       vel[i]+=delta[i]
       pos[i]=clamp(.5+(pos[i]+vel[i]*step)*1.55)/1.55-.5/1.55
     }
   }
 }
 draw(time,q,planet,still){
   const {steps:n,pos,w,h,ctx,haze,k:ratio,rays}=this
   if(still){this.vel.fill(0);pos.fill(0)}
   else this.step(clamp(time-(this.previous??time))*.95)
   this.previous=time
   ctx.clearRect(0,0,w,h);haze.clearRect(-1,-1,w+24,h+24)
   if(q<=0)return
   this.black.fill(0xff000000)
   ctx.save();ctx.globalCompositeOperation='lighter'
   haze.save();haze.globalCompositeOperation='lighter'
   const t=time*.345, amt=smooth(.28,1,q)
   const pen=this.phone?.8:1
   const head=1.08-1.22*smooth(0,.63,q)
   const colors=[
    ['#f52b9b','#ff2080','#ff126f','#fa1888','#982356'],
    ['#0086bb','#1ddbc4','#1ad9f2','#a1fff4','#02c8e6'],
    ['#ff802c','#ffe950','#ffbb33','#fc6965','#ed1760']
   ]
   const columns=Array(n+1)
   for(let i=0;i<=n;i++){
     const f=i/n*1.1-.05
     const start=planet.y+planet.r*.22+h*.121*(Math.sin(9.8*f+.4)-Math.sin(9.8*planet.x/w+.4))
     const a=5.8*f-t*.41+Math.sin(11*f+t)*.54
     const peak=.268+.064*Math.sin(a+.22)+.051*Math.cos(11*f+t*.57)+.031*Math.sin(17*f+t*.84)+.019*Math.sin(f*8-t*.42)
     const neck=Math.sin(f*9+t*.86+.42),twist=Math.sin(a*2-f*2+t*.7)
     const upper=mix(start,peak*h,amt)+pos[i]*h
     columns[i]={base:upper,x:w*f,twist,neck,weight:.32+Math.abs(neck)*.68,off:.02*Math.sin(8*f-t)}
   }
   for(let band=0;band<3;band++){
     const spectrum=colors[band].map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)))
     const ink=ctx.createLinearGradient(0,0,w,0)
     colors[band].forEach((color,i)=>ink.addColorStop(i/4,color))
     ctx.strokeStyle=ink;ctx.lineCap='round'
     const count=this.phone?20:29
     const span=band===1?.14:band===0?.068:.041
     const intensity=band===1?.75:band===0?1.35:.66
     const first=Math.max(0,Math.floor(head*n))
     const end=Math.floor(n*mix(planet.x/w,1,smooth(.28,.7,q)))
     if(first>=end)continue
     const point=(i,u,seed)=>{
       const {x,base,twist,neck,weight,off}=columns[i]
       const f=i/n
       const width=span*weight*(.44+.76*amt)
       const wave=band===0?.011*twist:band===1?-.102-.083*neck:.064*twist+.027
       const bend=band===1?-.081*u*neck:.067*u*twist
       const curl=width*(u+.24*Math.cos(f*16+t+u*4+seed))
       const d=(wave+bend)*(.24+.76*amt)
       const swirl=Math.exp(-((f-.459)**2)*88)
       const loop=f*13+t*1.12+.26*u+.57*neck
       const side=(.077+.032*u)*swirl*Math.sin(loop)
       const rise=(.062+.022*u)*swirl*Math.cos(loop)
       return [x+w*(side+off+.035*neck*u)*amt,base+h*(d+curl+rise*amt)]
     }
     const trace=(u,seed,width,alpha,layer,stride=1)=>{
       let [px,py]=point(first,u,seed)
       if(layer===haze){
         haze.globalAlpha=alpha*intensity
         haze.lineWidth=width;haze.beginPath();haze.moveTo(px,py)
       }
       for(let i=first+stride;i<=end;i+=stride){
         const [x,y]=point(i,u,seed)
         if(layer===haze)haze.lineTo(x,y)
         else filament(rays.data,rays.width,rays.height,ratio,spectrum,px,py,x,y,width,alpha*intensity)
         px=x;py=y
       }
       if(layer===haze)haze.stroke()
     }
     haze.strokeStyle=ink;haze.lineJoin='round';haze.lineCap='round'
     for(let j=0;j<9;j++)trace((j-4)*.2,j*.04,h*(.192-j*.019),.023,haze,3)
     for(let j=0;j<count;j++){
       const z=j/(count-1)*2-1
       const u=Math.sign(z)*z*z
       const width=(.0013+.0033*hash(j*13))*h
       trace(u,.079*j,width,(.024+.115*(1-Math.abs(z))**2)*49/count,ctx)
       if(j%6===1)trace(u,.079*j,Math.max(.52,pen*1.03),.29,ctx)
     }
     for(let j=0;j<(this.phone?106:241);j++){
       const i=Math.floor(hash(j+136*band)*n)
       if(i<first||i>=end)continue
       const k=hash(j*311+174)
       const [x,y]=point(i,(k-.5)*2.8,1.7)
       const px=x+Math.sin(j+t*.53)*w*.014
       const py=y+h*.029*Math.cos(j+t*.7)
       const s=pen*(.66+1.95*hash(j*7))
       haze.globalAlpha=(.32+.32*Math.cos(j*8-t*2))*(1-.68*amt)
       haze.fillStyle=colors[band][j%5];haze.fillRect(px,py,s,s)
       if(j%19===0)glow(haze,px,py,s*5,band===1?'15,228,245':'255,61,97',.62)
     }
     if(band!==1){
       for(let j=0;j<(this.phone?129:330);j++){
         const f=hash(j+459*band)
         const i=Math.floor(f*n)
         if(i<first||i>=end)continue
         const [x,y]=point(i,.3*hash(j),.7)
         const len=h*(.04+.14*hash(j*373))*columns[i].weight
         filament(rays.data,rays.width,rays.height,ratio,spectrum,x,y,x+len*(.22+.07*columns[i].neck),y-len,(1+hash(j*37)*2)*pen,.015+.032*Math.sin(j*1364+t)**2)
       }
     }
   }
   ctx.putImageData(rays,0,0)
   ctx.globalAlpha=1;ctx.drawImage(haze.canvas,0,0,w,h)
   haze.restore();ctx.restore()
 }
}
