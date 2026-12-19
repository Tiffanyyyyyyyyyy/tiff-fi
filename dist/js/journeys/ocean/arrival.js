import {buffer,glow} from '../../light.js'
import {smooth} from '../../camera.js'
import {fromDepth,loadImage} from '../../ending.js'
import {Planet} from '../../planet.js'
import {Receiver} from '../../receiver.js'
import {sinkLight} from './beacon.js'
import {gallery} from './gallery.js'
import {approach} from './approach.js'
import {Aurora} from './aurora.js'
import {Surface,under,trace,split,meniscus} from './sea.js'
import {tiltAge,flightPhase} from './cues.js'
import {Headland,cameraAt} from './terrain.js'
import {lighthouse} from './tower.js'

// The original sky contains a second, static ribbon in its upper left.
// Blend in a neighbouring patch of clear sky before lighting and reflection.
function clearCorner(image){
 const w=image.width,h=image.height
 const sky=buffer(w,h),patch=buffer(w*.28,h*.31)
 sky.drawImage(image,0,0)
 patch.drawImage(image,-Math.round(w*.33),0)
 const mask=patch.createLinearGradient(0,0,w*.14,h*.155)
 mask.addColorStop(0,'#000')
 mask.addColorStop(.89,'#000')
 mask.addColorStop(1,'#0000')
 patch.globalCompositeOperation='destination-in'
 patch.fillStyle=mask
 patch.fillRect(0,0,patch.canvas.width,patch.canvas.height)
 sky.drawImage(patch.canvas,0,0)
 return sky.canvas
}

export async function prepare(){
 const grid=fetch(new URL('../../../assets/coast/headland.bin',import.meta.url)).then(r=>r.arrayBuffer())
 const images=['horizon','below','seabed','palm-neon','deep'].map(id=>loadImage(id+'.webp'))
 const assets=await Promise.all([...images,grid,loadImage("projects.png")])
 assets[0]=clearCorner(assets[0])
 return new Ocean(...assets)
}

export class Ocean{
 constructor(horizon,below,bed,neon,deep,grid,projects){
   Object.assign(this,{horizon,below,bed,neon,deep,projects,id:'ocean',label:'Projects'})
   this.land=new Headland(grid)
   this.receiver=new Receiver(neon,bed)
 }
 approach(scene,trip,lock){
   if(trip<=.17)return
   if(this.frame!==scene.frame)this.resize(scene.frame)
   const view=this.coast(scene,tiltAge(trip,scene.config),0,false)
   approach(scene,trip,lock,view,this.lamp)
 }
 resize(frame){
   const {w,h,portrait}=frame
   this.frame=frame;this.camera=null
   this.receiver.resize(frame)
   // Dissolve the bottom of the underwater light into the live gradient.
   const plate=buffer(this.below.width,this.below.height)
   const fog=plate.createLinearGradient(0,0,0,this.below.height)
   fog.addColorStop(0,'#fff');fog.addColorStop(.42,'#fff');fog.addColorStop(.98,'#fff0')
   plate.drawImage(this.below,0,0)
   plate.globalCompositeOperation='destination-in';plate.fillStyle=fog
   plate.fillRect(0,0,this.below.width,this.below.height)
   this.light=plate.canvas
   if(!this.planet||this.planet.n!==(portrait?183:275))this.planet=new Planet('earth',portrait?183:275)
   // Bound the number of pixels re-lit and reflected on every frame.
   const scale=Math.min(1,Math.sqrt(649000/(w*h)))
   const sw=Math.round(w*scale),sh=Math.round(h*scale)
   this.landscape={...frame,w:sw,h:sh,unit:frame.unit*scale}
   this.sky=buffer(sw,sh,true)
   this.view=buffer(sw,sh)
   const detail=frame.portrait?Math.min(window.devicePixelRatio||1,2,Math.sqrt(1650000/(w*h))):scale
   this.cells=buffer(w*detail,h*detail)
   this.cells.scale(detail,detail)
   this.water=new Surface(this.landscape)
   this.lastAurora=null
   this.aurora=new Aurora(sw,sh,portrait)
 }
 stir(x,y,dx,dy,response){this.aurora?.stir(x,y,dx,dy,response)}
 coast(scene,seconds,level,still){
   const {config}=scene,frame=this.landscape,{portrait,w,h}=frame
   const ctx=this.sky
   const tilt=still?1:flightPhase(seconds,config)
   const sink=smooth(0,.48,level)
   if(!this.camera||this.camera.q!==tilt||this.camera.sink!==sink){
     this.camera=cameraAt(frame,tilt,sink)
     this.camera.sink=sink
   }
   const camera=this.camera,horizon=camera.horizon
   const t=still?3:(seconds+3.2)*config.wind*.63
   const unfurl=still?1:smooth(.77,1.91,seconds/config.tilt)
   const focus=portrait?.664:.693
   ctx.globalAlpha=1
   ctx.fillStyle='#012932';ctx.fillRect(0,0,w,h)
   const r=(portrait?Math.min(w*.281,h*.19):Math.min(.134*w,.235*h))*(1+.13*sink)
   const planet={x:w*focus,y:horizon-r*.78,r}
   if(horizon>0.01){
      ctx.save()
      ctx.beginPath();ctx.rect(0,0,w,horizon);ctx.clip()
      const width=portrait?w*1.35:w
      const height=h*(1+.18*sink)
      ctx.drawImage(this.horizon,0,horizon-height*.66,width,height)
      if(unfurl>0){
        // While the waterline moves, give its geometry priority over
        // far-away light strands. The pitch and reflection still update.
        if(this.lastAurora==null||Math.abs(seconds-this.lastAurora)>(sink?.066:.031)||still){
          this.aurora.draw(t,unfurl,planet,still)
          this.lastAurora=seconds
        }
        ctx.save()
        ctx.globalAlpha=smooth(0,.18,unfurl)
        ctx.globalCompositeOperation='lighter'
        ctx.drawImage(this.aurora.canvas,0,-h*.092*sink,w,h)
        ctx.restore()
      }
      this.planet.draw(ctx,planet.x,planet.y,r,t,{coast:true,rings:.87*(1-smooth(0,.33,unfurl)),angle:.31})
      const fog=ctx.createLinearGradient(0,horizon-r*.83,0,horizon)
      fog.addColorStop(0,'#14696d00');fog.addColorStop(.74,'#07737f59')
      fog.addColorStop(.98,'#118c8fcb');fog.addColorStop(1,'#5decdccc')
      ctx.fillStyle=fog;ctx.fillRect(0,horizon-.84*r,w,r)
      glow(ctx,planet.x,horizon,2.1*r,'90,244,212',.33,.138)
      if(unfurl>0&&unfurl<.82){
        ctx.globalAlpha=smooth(0,.18,unfurl)*(1-smooth(.24,.82,unfurl))
        ctx.globalCompositeOperation='lighter'
        ctx.drawImage(this.aurora.canvas,0,-h*.092*sink,w,h)
      }
      ctx.restore()
   }
   const view=this.view
   // The horizon and its mirror are drawn behind the same headland at every altitude.
   const surfaceY=Math.max(0,horizon)
   const tint=smooth(.12,.84,tilt)
   const sea=view.createLinearGradient(0,surfaceY,0,h)
   sea.addColorStop(0,'rgb(3,'+Math.round(30+84*smooth(-.15,.14,horizon/h))+',77)')
   sea.addColorStop(.23,'#042c3e');sea.addColorStop(1,'#00121e')
   view.fillStyle=sea;view.fillRect(0,0,w,h)
   if(horizon>0)view.drawImage(ctx.canvas,0,0,w,horizon,0,0,w,horizon)
   // Carry visible texture through the bank, gradually picking up the sky.
   const waterTop=Math.max(horizon,-1.24*h)
   const mask=smooth(-.2,.175,horizon/h)
   view.save()
   view.globalAlpha=.33*mask
   if(mask>0)view.drawImage(this.horizon,742,623,930,318,0,surfaceY,w,h-surfaceY)
   view.restore()
   this.water.draw(view,frame,ctx.canvas,t,tint,sink,waterTop,planet,config.mirror*.95)
   view.drawImage(this.land.render(camera),0,0,w,h)
   this.lamp=lighthouse(view,camera,seconds,level<=.016||still)
   return view.canvas
 }
 draw(scene,seconds,level,still,stage,material,contact=0){
   if(this.frame!==scene.frame)this.resize(scene.frame)
   const {ctx,frame,config}=scene,{w,h}=frame
   const {line,water,bed}=stage
   if(water>0){
     const wave=still?0:config.surf
     const skyVisible=still||line>-.083*wave
     if(skyVisible){
       const surface=this.coast(scene,seconds,still?0:level,still)
       ctx.drawImage(surface,0,0,w,h)
     }
     if(!still&&line<1+.083*wave){
       if(skyVisible){
         const points=split(frame,line*h,seconds,wave)
         ctx.save();trace(ctx,points);ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.closePath();ctx.clip()
         under(ctx,scene,this.light,seconds,smooth(0,.48,level)*.92,.15,line*h)
         ctx.restore()
         meniscus(ctx,frame,points,this.view.canvas,seconds)
       }else under(ctx,scene,this.light,seconds,.95,.15,0)
     }
   }
   if(bed<1)gallery(ctx,scene,this.deep,still?3.51:seconds,stage,still,this.cells,this.projects)
   if(still){
     if(bed>0)fromDepth(scene,this.bed,3,bed,this.neon,1,true)
   }else if(level>.016){
     const lamp=this.lamp||cameraAt(this.landscape,1).project(-10,29.51,99)
     sinkLight(scene,this.receiver,level,seconds,[lamp[0]*w/this.landscape.w,lamp[1]*h/this.landscape.h],contact,material)
   }
 }
}
