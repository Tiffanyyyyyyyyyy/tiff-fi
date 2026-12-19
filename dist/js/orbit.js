import {Planet} from './planet.js'
import {mix,smooth,shot} from './camera.js'
import {solar} from './sun.js'
import {glow} from './light.js'

const wide=[[.826,.455,131],[.47,.285,82],[.519,.708,45],[.691,.129,39],[.941,.743,29]]
const narrow=[[.691,.598,110],[.203,.403,68],[.182,.697,36],[.806,.371,34],[.437,.741,25]]
export function layout(frame,index,magnitude=1){
 const {portrait,w,h,unit}=frame,slots=portrait?narrow:wide
 const [x,y,r]=slots[index<2?1-index:index]||[.34+.07*(index-5),.83,26]
 return {x:x*w,y:y*h,r:r*unit*magnitude}
}
function placeHand(scene,pose){
 scene.hand.pose(pose)
 scene.hand.project(scene.grid,pose)
 scene.voxels(scene.ctx,pose)
}
export class Orbit{
 constructor(planets){
    this.planets=planets.map((p,i)=>({...p,index:i,art:new Planet(p.surface,p.state==='glowing'?139:47),focus:0}))
    this.over=-1
 }
 system(scene,s,chosen=-1,trip=0,reduced=false){
   const {ctx,frame,config}=scene,{w,h,unit,portrait}=frame
   const {starX,starY,arrival,clock}=s
   const opacity=arrival*(1-smooth(0,.255,trip))
   if(opacity>0){
     ctx.save()
     ctx.globalAlpha=opacity*.74
     ctx.strokeStyle='#c5eff64b';ctx.lineWidth=.8
     for(let i=0;i<3;i++){
        ctx.beginPath()
        const size=unit*(portrait?184+i*102:264+i*166)*(.4+.6*arrival)
        ctx.ellipse(starX,starY,size,size*(portrait?.63:.50),-.46,0,Math.PI*2)
        ctx.stroke()
     }
     ctx.restore()
   }
   for(const planet of this.planets){
     if(planet.index===chosen||opacity<=0)continue
     const {x,y,r}=layout(frame,planet.index,config.orbit)
     planet.focus=mix(planet.focus,Number(this.over===planet.index),reduced?1:.17)
     const depth=.54+.46*arrival+.4*trip
     const px=mix(starX,x,depth)+unit*Math.sin(planet.index*15+clock*.16)*6
     const py=mix(starY,y,depth)+unit*Math.cos(planet.index*27+clock*.29)*7
     ctx.save()
     ctx.globalAlpha=opacity
     planet.art.draw(ctx,px,py,arrival*r*(1+planet.focus*.087),clock,
        {focus:planet.focus,lit:planet.state==='glowing'})
     ctx.restore()
   }
 }
 draw(scene,clock,incoming,chosen=-1,trip=0,reduced=false,terrain,beforeHand){
   const {ctx,frame,config}=scene,{w,h,unit,portrait}=frame
   const state=shot(frame,1,clock,config,scene.pointer)
   const target=this.planets[chosen]
   const earth=target?.surface==='earth'
   const ease=smooth(0,1,incoming)
   const approach=earth?trip/.56:target?Math.min(1,trip/.565):trip
   const align=smooth(0,.72,approach)
   const waiting=1-smooth(.012,.25,approach)
   const pos=target?layout(frame,chosen,config.orbit):{x:state.starX,y:state.starY,r:0}
   const speed=smooth(.02,.56,approach)*(1-smooth(.55,.99,approach))
   const cx=mix(pos.x+unit*Math.sin(chosen*15+clock*.16)*6,w*.5,align)
   const cy=mix(pos.y+unit*Math.cos(chosen*27+clock*.29)*7,h*.5,align)
   const close=smooth(.02,1,approach**1.4)
   const radius=mix(pos.r*(1+(target?.focus||0)*.087),Math.hypot(w,h)*(earth?1.16:.89),close)
   // Hold a single geographical point in the lens as its surroundings grow.
   const aim=earth?smooth(.12,.94,approach):0
   const x=cx+.245*radius*aim,y=cy-.332*radius*aim
   scene.space(ctx,{...state,surge:speed*1.27,flow:1+.024*ease+.68*close,
      starX:mix(state.starX,cx,align),starY:mix(state.starY,cy,align)})
   if(waiting>.001){
     // During the CV flight the same sun is drawn as the moving foreground cube.
     if(target?.journey!=='cv')solar(ctx,{...state,starX:state.starX-(1-waiting)*w*.22,attenuation:waiting})
     this.system(scene,state,chosen,approach,reduced)
   }
   if(target){
     const phase=.29+clock*.053
     const angle=phase+Math.atan2(Math.sin(-.31-phase),Math.cos(-.31-phase))*smooth(0,.41,approach)-clock*.053
     target.art.draw(ctx,x,y,radius,clock,{rings:1-smooth(.12,.48,approach),zoom:close,focus:1,angle,lit:true})
     if(earth){
       this.lock={x,y,radius,spotX:x-.245*radius,spotY:y+.332*radius}
       const {spotX,spotY}=this.lock
       const strength=smooth(.13,.225,trip)*(1-smooth(.36,.507,trip))
       ctx.save();ctx.globalAlpha=strength
       ctx.globalCompositeOperation='lighter'
       glow(ctx,spotX,spotY,unit*49,'255,176,45',1)
       ctx.fillStyle='#ffeca2';ctx.strokeStyle='#fffac5';ctx.lineWidth=1.1
       ctx.beginPath();ctx.arc(spotX,spotY,unit*5,0,Math.PI*2);ctx.fill()
       for(let i=0;i<2;i++){
         const p=(trip*5+i*.5)%1
         ctx.globalAlpha=strength*(1-p)
         ctx.beginPath();ctx.arc(spotX,spotY,unit*(12+p*39),0,Math.PI*2);ctx.stroke()
       }
       ctx.restore()
     }
   }
   if(earth&&terrain)terrain.approach(scene,trip,this.lock)
   beforeHand?.()
   // A final foreground pass keeps even the closest planet behind the fingers.
   if(approach<.84){
     const focus=this.planets[this.over]
     const mark=focus?layout(frame,this.over):null
     const lean=mark?focus.focus*.089*ease:0
     const lunge=smooth(0,.42,approach),pass=smooth(.412,.77,approach)
     const scale=state.scale*(1+.56*lunge)
     const sx=mix(state.originX,mark?.x||0,lean),sy=mix(state.originY,mark?.y||0,lean)
     const ox=mix(sx,cx+scale*48,lunge)+w*.27*pass
     const oy=mix(sy,cy+scale*93,lunge)+pass*(h+420*unit)
     placeHand(scene,{...state,scale,originX:ox,originY:oy,
        starX:target?cx:state.starX,starY:target?cy:state.starY,
        earth,sunRadius:target?radius:state.sunRadius,backlight:target?lunge:1})
   }
 }
}
