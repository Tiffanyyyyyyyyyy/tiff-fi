// Use a short time window so the wake follows actual motion, including reverse scroll.
const histories=new WeakMap()
export function wake(scene,p,clock,gain){
 const {ctx,frame}=scene
 let points=histories.get(scene)||[]
 if(points.length && (points[0].frame!==frame||clock<=points[0].clock))points=[]
 points=points.filter(a=>clock-a.clock<.19)
 points.unshift({...p,clock,frame})
 histories.set(scene,points)
 if(!gain||points.length<2)return
 ctx.save()
 ctx.lineCap='round'
 for(let i=1;i<points.length;i++){
   const a=points[i],b=points[i-1],k=1-(clock-a.clock)/.19
   if(Math.hypot(b.x-a.x,b.y-a.y)>.32*Math.max(frame.w,frame.h))break
   ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y)
   ctx.lineWidth=Math.max(1,p.size*.87*k)
   ctx.strokeStyle='rgba(255,148,17,'+.22*k*gain+')';ctx.stroke()
   ctx.lineWidth=Math.max(.6,p.size*.19*k)
   ctx.strokeStyle='rgba(255,225,122,'+.85*k*gain+')';ctx.stroke()
 }
 ctx.restore()
}
import {clamp,mix,smooth,shot} from '../../camera.js'
import {solar} from '../../sun.js'
import {cube} from '../../receiver.js'

import {cvMargin} from './palette.js'
export function coverLayout(frame){
 const {w,h}=frame,tall=w/h<=.91,margin=cvMargin(frame)
 const width=tall?w-2*margin:w*.52
 const font=Math.min(width/5.9,h*(tall?.085:.125))
 const eyebrow=Math.max(tall?75:63,h*(tall?.133:.19))
 const first=eyebrow+Math.min(31,h*.048)+font
 const left=margin
 const globe=tall?{x:.591*w,y:.70*h,size:Math.min(w*.305,h*.152)}:{x:.809*w,y:.514*h,size:Math.min(w*.194,h*.351)}
 return {margin,font,first,left,tall,width,eyebrow,globe}
}
const radius=({w,h})=>Math.max(8,Math.min(15,w*.025,h*.028))
const railRadius=frame=>Math.min(radius(frame)*.74,cvMargin(frame)*.235)
const railX=frame=>cvMargin(frame)*.50
// A rounded rectangular orbit runs around, rather than over, the large
// single-line name. Straight segments and corners share the same arc-length clock.
export function coverOrbit(frame,clock,still=false){
 const {w,h}=frame,{font,first,left,width}=coverLayout(frame)
 const size=radius(frame)
 const xl=Math.max(size*1.65+3,left-size*1.35)
 const xr=Math.min(w-size*1.75-3,left+Math.min(width,font*5.82)+size*1.7)
 const yt=Math.max(h*.12,first-font*.83-size*1.4)
 const yb=Math.min(h*.78,first+font*.12+size*1.15)
 const cr=Math.min((xr-xl)*.18,(yb-yt)*.25,42)
 const sw=Math.max(0,xr-xl-2*cr),sh=Math.max(0,yb-yt-2*cr),arc=Math.PI*cr/2
 const segments=[
   [sw,u=>[xl+cr+sw*u,yt]],
   [arc,u=>[xr-cr+cr*Math.cos(-Math.PI/2+u*Math.PI/2),yt+cr+cr*Math.sin(-Math.PI/2+u*Math.PI/2)]],
   [sh,u=>[xr,yt+cr+sh*u]],
   [arc,u=>[xr-cr+cr*Math.cos(u*Math.PI/2),yb-cr+cr*Math.sin(u*Math.PI/2)]],
   [sw,u=>[xr-cr-sw*u,yb]],
   [arc,u=>[xl+cr+cr*Math.cos(Math.PI/2+u*Math.PI/2),yb-cr+cr*Math.sin(Math.PI/2+u*Math.PI/2)]],
   [sh,u=>[xl,yb-cr-sh*u]],
   [arc,u=>[xl+cr+cr*Math.cos(Math.PI+u*Math.PI/2),yt+cr+cr*Math.sin(Math.PI+u*Math.PI/2)]]
 ]
 const len=2*sw+2*sh+4*arc
 let distance=((still?.22:.22+clock*.105)%1+1)%1*len
 for(const [length,point] of segments){
   if(distance<=length&&length>0){const [x,y]=point(distance/length);return {x,y,size}}
   distance-=length
 }
 return {x:xl+cr,y:yt,size}
}
export function readingPose(frame,pages,offset){
 const {h}=frame,progress=pages.overflow?clamp(offset/pages.overflow):1
 const top=Math.max(pages.topBand+22,h*.26)
 const drift=Math.sin(progress*2*Math.PI)*cvMargin(frame)*.095
 return {x:railX(frame)+drift,y:mix(top,Math.max(top,h*.55),smooth(0,1,progress)),size:railRadius(frame),progress}
}
export function pageCube(frame,pages,page,offset,clock,still=false){
 const a=coverOrbit(frame,clock,still),b=readingPose(frame,pages,offset)
 // Dip toward the advancing paper edge, then turn down along the margin.
 const f=smooth(0,1,page),u=1-f
 const bob=still?0:Math.sin(clock*1.75)*Math.min(5,frame.h*.006)
 const x=mix(a.x,b.x,f)+3*u*u*f*Math.min(frame.w*.108,(frame.w-a.x)*.6)
 const y=mix(a.y,b.y,f)+3*u*u*f*Math.min(frame.h*.29,(frame.h-a.y)*.63)-3*u*f*f*frame.h*.105+f*bob
 return {x,y,size:mix(a.size,b.size,f)*(1-.64*u*f),progress:b.progress}
}
export function arrivalPose(frame,state,trip,clock){
 const target=coverOrbit(frame,clock)
 const u=smooth(0,.96,trip)
 return {x:mix(state.starX,target.x,u),
   y:mix(state.starY,target.y,u)-Math.sin(Math.PI*u)*frame.h*.105,
   size:mix(state.sunRadius*.64,target.size,u),
   sunRadius:mix(state.sunRadius,target.size*1.3,u),
   morph:smooth(.24,.69,trip)}
}
export function drawArrivalCube(scene,trip,clock){
 const {ctx,frame,config}=scene
 const state=shot(frame,1,clock,config,scene.pointer)
 const p=arrivalPose(frame,state,trip,clock)
 wake(scene,p,clock,smooth(.08,.33,trip)*(1-.74*smooth(.68,1,trip)))
 if(p.morph<.999)solar(ctx,{...state,starX:p.x,starY:p.y,sunRadius:p.sunRadius,attenuation:1-p.morph})
 if(p.morph>0){
   ctx.save();ctx.globalAlpha=p.morph
   cube(ctx,p.x,p.y,p.size,.79+.14*Math.sin(clock*1.28),.285,.25)
   ctx.restore()
 }
}
export function drawRail(ctx,frame,pages,pose,page){
 if(page<.88)return
 const y0=pages.topBand+7,y1=Math.min(pose.y-3,frame.h-pages.bottomBand-4)
 if(y1<=y0)return
 ctx.save()
 ctx.globalAlpha*=.65*smooth(.88,1,page)
 ctx.strokeStyle='#ae812a';ctx.lineWidth=1
 ctx.beginPath();ctx.moveTo(railX(frame),y0);ctx.bezierCurveTo(railX(frame),y0+36,pose.x,y1-32,pose.x,y1);ctx.stroke()
 ctx.restore()
}
// Sweep above the fingertips and turn almost vertically into the palm.
export function fallPose(origin,end,q){
 const fall=smooth(.085,1,q),u=1-fall,arc=Math.sin(Math.PI*fall)
 const dx=end.x-origin.x
 const lift=Math.min(origin.y*.66,270*end.unit)
 // Leave the margin on a rising tangent, then lower the cube into the open palm.
 const x=origin.x+dx*(3*u*u*fall*.19+3*u*fall*fall*.97+fall**3)
 const crest=Math.min(origin.y-lift,end.y-238*end.unit)
 const y=origin.y*u**3+3*u*u*fall*(origin.y-lift)+3*u*fall*fall*crest+fall**3*end.y
 return {x,y,size:mix(origin.size,58.4*end.unit,smooth(.29,1,fall)),fall,arc}
}
