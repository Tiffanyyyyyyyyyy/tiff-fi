// The sun and cube share one trajectory. The original paper and hand
// animations remain independent of this foreground object.
import {clamp,mix,smooth,shot} from '../../camera.js'
import {solar} from '../../sun.js'
import {cube} from '../../receiver.js'

import {cvMargin} from './palette.js'
export function coverLayout(frame){
 const {w,h}=frame,tall=w/h<=.91,margin=cvMargin(frame)
 const font=Math.min(tall?w*.214:w*.135,tall?h*.133:h*.252)
 const first=tall?.174*h+.36*font:.456*h
 const left=margin-font*.06
 const globe=tall?{x:.591*w,y:.575*h,size:Math.min(w*.368,h*.181)}:{x:.809*w,y:.514*h,size:Math.min(w*.194,h*.351)}
 return {margin,font,first,left,tall,globe}
}
const radius=({w,h})=>Math.max(8,Math.min(15,w*.025,h*.028))
const railRadius=frame=>Math.min(radius(frame)*.74,cvMargin(frame)*.235)
const railX=frame=>cvMargin(frame)*.50
// A rounded rectangular orbit runs around, rather than over, the large
// two-line name. Straight segments and corners share the same arc-length clock.
export function coverOrbit(frame,clock,still=false){
 const {w,h}=frame,{font,first,left}=coverLayout(frame)
 const size=radius(frame)
 const xl=Math.max(size*1.65+3,left-size*1.35)
 const xr=Math.min(w-size*1.75-3,left+font*3.58+size*1.7)
 const yt=Math.max(h*.12,first-font*.83-size*1.4)
 const yb=Math.min(h*.78,first+.86*font+font*.19+size*1.35)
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
 return {x:railX(frame),y:mix(top,Math.max(top,h*.40),progress),size:railRadius(frame),progress}
}
export function pageCube(frame,pages,page,offset,clock,still=false){
 const a=coverOrbit(frame,clock,still),b=readingPose(frame,pages,offset)
 const f=smooth(.06,.94,page)
 return {x:mix(a.x,b.x,f),y:mix(a.y,b.y,f)+Math.sin(Math.PI*f)*Math.min(45,frame.h*.05),size:mix(a.size,b.size,f),progress:b.progress}
}
export function arrivalPose(frame,state,trip,clock){
 const target=coverOrbit(frame,clock)
 const u=smooth(.015,.88,trip)
 return {x:mix(state.starX,target.x,u),
   y:mix(state.starY,target.y,u)-Math.sin(Math.PI*u)*frame.h*.085,
   size:mix(state.sunRadius*.64,target.size,u),
   sunRadius:mix(state.sunRadius,target.size*1.3,u),
   morph:smooth(.10,.53,trip)}
}
export function drawArrivalCube(scene,trip,clock){
 const {ctx,frame,config}=scene
 const state=shot(frame,1,clock,config,scene.pointer)
 const p=arrivalPose(frame,state,trip,clock)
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
 ctx.globalAlpha=.65*smooth(.88,1,page)
 ctx.strokeStyle='#ae812a';ctx.lineWidth=1
 ctx.beginPath();ctx.moveTo(pose.x,y0);ctx.lineTo(pose.x,y1);ctx.stroke()
 ctx.restore()
}
// Same original drop timing and end pose; the origin is now the reading rail.
export function fallPose(origin,end,q){
 const fall=clamp((q-.482)/.518),arc=Math.sin(Math.PI*fall)
 return {x:mix(origin.x,end.x,1-(1-fall)**1.53),
   y:mix(origin.y,end.y,fall*fall)-arc*12,
   size:mix(origin.size,58.4*end.unit,smooth(0,1,fall)),fall,arc}
}
