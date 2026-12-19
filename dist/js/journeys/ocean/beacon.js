import {Vector3,CatmullRomCurve3} from '../../../lib/three.core.min.js'
import {mix,clamp,smooth} from '../../camera.js'
import {glow,hash} from '../../light.js'
import {cube} from '../../receiver.js'
import {handStart} from './cues.js'

// These control points keep the beam in the channels between the three
// sculptures. The final two are relative to the actual receiving palm.
const desktop=[[.485,.693],[.653,.553],[.603,.292],[.396,.238],[.329,.488],[.46,.743],[.643,.54],[.666,.264],[.451,.191],[.402,.39]]
const phone=[[.466,.659],[.7,.586],[.644,.352],[.395,.37],[.535,.529],[.719,.639],[.462,.685],[.344,.481],[.586,.309],[.702,.385]]
export function pathFor(frame,lamp,end){
 const {w,h,portrait}=frame
 const path=(portrait?phone:desktop).map(([x,y])=>new Vector3(x*w,y*h,0))
 path.unshift(new Vector3(...lamp,0))
 path.push(new Vector3(end.x-w*(portrait?.15:.11),end.y-h*.238,0),new Vector3(end.x,end.y,0))
 return new CatmullRomCurve3(path,false,'centripetal')
}
export function sinkLight(scene,receiver,level,clock,lamp,contact,material){
 const {frame:{w,h,unit},ctx,config}=scene
 const {end}=receiver
 const at=clamp((level-.016)/(handStart-.016))
 if(at<=0)return
 if(at>=1){
   if(material<1)receiver.background(scene)
   receiver.finish(scene,clock,material,contact)
   return
 }
 const rise=smooth(1.26,1.665,level)
 if(rise>0){
   receiver.background(scene,rise)
   ctx.save()
   ctx.globalAlpha=rise;ctx.translate(0,(1-rise)*.382*h)
   receiver.init()
   ctx.drawImage(receiver.face,end.left+660*end.unit,end.top+290*end.unit,1020*end.unit,540*end.unit)
   ctx.restore()
 }
 const curve=pathFor(scene.frame,lamp,end)
 const {x,y}=curve.getPoint(at)
 const square=smooth(.77,.997,at)
 const radius=mix(4.6*unit,11*unit,smooth(0,.194,at))
 const gain=config.beacon
 const strand=.113*gain*(1-smooth(.904,1,at))
 ctx.save();ctx.globalCompositeOperation='lighter'
 if(strand>0){
   const trail=[]
   for(let i=0;i<=36;i++)trail.push(curve.getPoint(Math.max(0,at-strand*i/36)))
   ctx.lineCap='round'
   for(let i=1;i<trail.length;i++){
     const a=trail[i-1],b=trail[i],k=1-i/37
     ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y)
     ctx.globalAlpha=.175*k*k;ctx.strokeStyle='#fc6714';ctx.lineWidth=radius*1.46*k;ctx.stroke()
     ctx.globalAlpha=.93*k*k;ctx.strokeStyle='#ffca52';ctx.lineWidth=Math.max(.5,radius*.31*k);ctx.stroke()
     const scatter=unit*(2+30*(1-k))
     ctx.fillStyle='#ffdd86';ctx.globalAlpha=k*.87
     ctx.fillRect(a.x+scatter*Math.sin(i*35+clock),a.y+scatter*Math.cos(clock*.7+i*57),1+2*hash(i),1+2*hash(i))
   }
 }
 ctx.globalAlpha=1
 glow(ctx,x,y,radius*(13+3*Math.sin(clock*2)),'252,120,23',.52)
 glow(ctx,x,y,radius*5,'255,151,26',.94)
 glow(ctx,x,y,radius*9,'255,196,59',.49,.112)
 ctx.globalAlpha=1-smooth(.0,.4,square)
 ctx.fillStyle='#fffde1';ctx.beginPath();ctx.arc(x,y,radius,0,2*Math.PI);ctx.fill()
 ctx.restore()
 if(square>0)cube(ctx,x,y,mix(radius*.63,58.4*end.unit,square),.79+.53*(1-square),.285+.41*(1-square))
}
