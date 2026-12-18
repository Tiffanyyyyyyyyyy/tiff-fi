export const mix=(x,y,t)=>x+(y-x)*t
export const clamp=x=>Math.max(0,Math.min(x,1))
export function smooth(a,b,x){
 const t=clamp((x-a)/(b-a))
 return t*t*(3-2*t)
}
export const settingsSpec=[
 ['duration','Duration',7.4,4,16,.1,' s'],
 ['hold','Sky transition',.154,.035,.28,.001,''],
 ['grain','Pixel size',8,6,16,.5,''],
 ['scatter','Pixel drift',1,0,2.4,.05,'×'],
 ['accel','Reach acceleration',3.6,1.6,5.8,.1,''],
 ['speed','Star speed',1,.2,1.8,.05,'×'],
 ['trails','Star trails',1.65,.1,2.8,.05,'×'],
 ['sun','Sun size',1,.55,1.5,.05,'×'],
 ['glow','Light spill',1,0,1.7,.05,'×'],
 ['color','Cyan rim',1,0,2,.05,'×'],
 ['scale','Hand scale',1,.78,1.2,.02,'×'],
 ['parallax','Pointer response',1,0,2,.1,'×'],
 ['orbit','Planet size',1,.8,1.14,.02,'×'],
 ['travel','Planet flight',3.85,2.5,8,.05,' s'],
 ['tilt','Coast reveal',1.95,1,4,.1,' s'],
 ['wind','Aurora flow',1,.2,2,.05,'×'],
 ['stir','Aurora response',1,0,2,.05,'×'],
 ['mirror','Earth reflection',1,0,1.25,.05,'×'],
 ['surf','Wave height',1,.1,2,.05,'×'],
 ['depth','Dive length',1,.66,1.6,.01,'×'],
 ['beams','Light shafts',1,0,2,.05,'×'],
 ['motes','Ocean particles',1,.1,1.5,.05,'×'],
 ['drift','Gallery parallax',1,0,1.5,.05,'×'],
 ['beacon','Beacon trail',1,0,2,.05,'×'],
 ['gather','CV gather',2.15,1.1,4,.05,' s'],
 ['settle','Hand transition',1.8,.65,4,.05,' s'],
 ['ember','Palm light',1,0,1.7,.05,'×']
]
export const defaults=Object.fromEntries(settingsSpec.map(([key,,v])=>[key,v]))

export function framing(w,h){
 const portrait=w/h<=1.1
 const fit=portrait?Math.max(w/1672,Math.min(w*.798/456,h*.758/941)):Math.max(w/1672,h/941)
 const sx=portrait?Math.max(w*.53,w-fit*489):Math.min(Math.max(w*.707,w-fit*490),fit*1182)
 const sy=portrait?h-fit*569:Math.min(h*.46,Math.max(h*.395,h-fit*569))
 const photoY=portrait?h-fit*941:Math.min(0,Math.max(h-fit*941,sy-372*fit))
 const photoX=Math.min(0,Math.max(w-fit*1672,sx-fit*1182))
 const sunX=photoX+1182*fit, sunY=photoY+372*fit
 const unit=portrait?Math.min(w/644,h/1100):Math.min(w/1550,h/885)
 return {w,h,portrait,fit,unit,sunX,sunY,photoX,photoY}
}

// Integrate a rising velocity, then a very short linear deceleration. The
// final 8% of travel time arrests the wrist without a position or speed jump.
export function thrust(t,n,brake=.92){
 t=clamp(t)
 const vmax=1/(brake/n+(1-brake)*.5)
 const u=t/brake, v=(1-t)/(1-brake)
 return t<brake
   ?{distance:vmax*(brake/n)*u**n,speed:u**(n-1)}
   :{distance:1-vmax*(1-t)*v*.5,speed:v}
}

export function shot(frame,p,clock,config,mouse){
 const {w,h,sunX,sunY,fit,portrait,unit}=frame
 p=p<config.hold?p*.154/config.hold:.154+(p-config.hold)*.846/(1-config.hold)
 const daylight=1-smooth(.038,.143,p)
 const zoom=1+.035*smooth(0,.255,p)
 const lift=smooth(.267,.43,p)
 const {distance:fly,speed}=thrust((p-.377)/.405,config.accel)
 const surge=.19*smooth(.31,.54,p)*(1-smooth(.745,.81,p))+.85*speed
 const flow=.115*smooth(.28,.825,p)+.885*fly
 const arrival=smooth(.662,.982,p)
 const end=smooth(.804,1,p)
 const flash=.42*Math.exp(-(((p-.805)*34)**2))
 const pulse=Math.sin(clock*1.54)
 const mx=mouse.x*config.parallax,my=mouse.y*config.parallax
 const float=Math.sin(clock*1.15)
 const vanX=w*(portrait?.364:.612),vanY=h*(portrait?.447:.319)
 // Keep the photographic wrist fixed. The light passes between the first
 // two fingers, then the arm drops away to reveal the other worlds.
 const size=unit*config.scale
 const scale=mix(fit*zoom,size*(.82+.45*fly-(portrait?.713:.63)*end),lift)
 const catchX=w*(portrait?.478:.629)
 const catchY=h*(portrait?.468:.392)
 const starX=mix(sunX,mix(vanX,catchX,fly),lift)
 const starY=mix(sunY,mix(vanY,catchY,fly),lift)
 const startX=w*(portrait?.723:.815),startY=h*(portrait?.824:.814)
 const restX=w*(portrait?.798:.83)+mx*17*unit
 const restY=h*(portrait?.862:.854)+(my*12+float*4)*unit
 const originX=mix(sunX,mix(startX,mix(catchX+39*scale,restX,end),fly),lift)
 const originY=mix(sunY,mix(startY,mix(catchY+107*scale,restY,end),fly),lift)
 const sunRadius=mix(16*fit*zoom,(22+56*fly+(portrait?3:26)*arrival)*config.sun*unit,smooth(.275,.496,p))
 return {p,clock,zoom,daylight,lift,reach:0,turn:0,arrival,end,surge,flash,pulse,mx,my,starX,starY,
       originX,originY,scale,tiltX:0,tiltY:0,breath:float*end*.41,sunRadius,grip:0,backlight:smooth(.53,.77,p),
       space:smooth(.183,.393,p),flow,
       cell:Math.max(3,unit*config.grain),config,frame}
}
