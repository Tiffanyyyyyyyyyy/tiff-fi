import {createHand,createGrid} from './hand.js'
import {shot,framing,smooth} from './camera.js'
import {solar} from './sun.js'
import {illuminate} from './voxels.js'
import {photographicPlate,plateAt,mosaic,sunlight} from './mosaic.js'
import {buffer} from './light.js'
import {spaceFlight} from './flight.js'

// The art direction calls for cells shared by a photo, a moving hand and the sun.
// Render Three's geometry on that small grid first, then resolve lit tiles, thin
// stars and bloom at screen resolution. No WebGL context or postprocessing chain
// is required, including on devices where hardware acceleration is unavailable.
export class Director {
 constructor(canvas,images,config){
   this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false})
   this.images=images;this.config=config
   this.hand=createHand()
   this.pointer={x:0,y:0}
   this.rest=null
 }
 resize(w,h){
   if(w<1||h<1)return
   const frame=this.frame=framing(w,h)
   const cap=frame.portrait?1650000:1470000
   const res=this.dpr=Math.min(window.devicePixelRatio||1,Math.sqrt(cap/(w*h)),frame.portrait?2:1.65)
   this.canvas.width=Math.ceil(w*res);this.canvas.height=Math.ceil(h*res)
   this.ctx.setTransform(res,0,0,res,0,0)
   this.baseDpr=res
   this.plate=photographicPlate(frame,this.images[0],res)
   this.day=photographicPlate(frame,this.images[2],res)
   this.space=spaceFlight(frame,this.images[1])
   this.regrid()
 }
 adjustQuality(ratio){
   // Text remains native resolution. Only change the canvas on sustained slow frames.
   const {w,h}=this.frame
   const res=this.dpr=Math.max(Math.min(1,this.baseDpr),this.baseDpr*ratio)
   const pixels=Math.round(w*h*res*res)
   if(pixels>880000&&ratio<1)this.dpr=Math.max(.54,Math.sqrt(Math.max(621000,pixels*ratio)/(w*h)))
   this.canvas.width=Math.ceil(w*this.dpr);this.canvas.height=Math.ceil(h*this.dpr)
   this.ctx.setTransform(this.dpr,0,0,this.dpr,0,0)
   this.rest=null
 }
 regrid(){
   const {frame,config}=this
   const pose=shot(frame,.26,0,{...config,hold:.154},{x:0,y:0})
   this.grid=createGrid(frame.w,frame.h,pose.cell)
   this.hand.pose(pose)
   this.hand.project(this.grid,pose)
   this.dissolve=mosaic(frame,this.grid,this.plate,this.day)
   this.voxels=illuminate(this.grid)
   this.rest=null
 }
 render(ctx,s){
   const {p}=s
   if(p>=.154){
      this.space(ctx,s)
      solar(ctx,s)
      if(s.arrival>0)this.orbit?.system(this,s)
      this.hand.pose(s)
      this.hand.project(this.grid,s)
      this.voxels(ctx,s)
   }
   if(p<.48)this.dissolve(ctx,s)
   if(p<.32)sunlight(ctx,s)
 }
 draw(p,clock,reduced){
   const {ctx,frame,dpr,config}=this
   if(!frame)return
   if(!reduced){
     this.render(ctx,shot(frame,p,clock,config,this.pointer))
     return
   }
   // No camera travel, particle drift or idle movement with reduced motion.
   const alpha=smooth(.22,.86,p)
   if(alpha<1)plateAt(ctx,this.day,frame,1)
   if(alpha>0){
     if(!this.rest){
       this.rest=buffer(frame.w*dpr,frame.h*dpr)
       this.rest.scale(dpr,dpr)
       this.render(this.rest,shot(frame,1,2.6,config,{x:0,y:0}))
     }
     ctx.globalAlpha=alpha
     ctx.drawImage(this.rest.canvas,0,0,frame.w,frame.h)
     ctx.globalAlpha=1
   }
 }
}
