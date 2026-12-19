import {buffer} from '../../light.js'
import {mix,clamp,smooth} from '../../camera.js'

// A string of springs transports each gust along the curtains. Pointer events
// apply impulses in screen space. Nothing captures drags or scroll gestures.
export class Aurora{
 constructor(w,h,phone){
   this.steps=phone?66:92
   this.pos=new Float32Array(this.steps+1)
   this.vel=this.pos.slice()

   this.delta=this.pos.slice()
   this.ctx=buffer(phone?160:320,phone?240:180)
   this.canvas=this.ctx.canvas
   this.light=this.ctx.createImageData(this.canvas.width,this.canvas.height)
   this.w=w;this.h=h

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
   const {steps:n,pos,w,h,ctx,light}=this
   if(still){this.vel.fill(0);pos.fill(0)}
   else this.step(clamp(time-(this.previous??time))*.95)
   this.previous=time
   const {width:W,height:H,data}=light
   const t=time*.52, spread=smooth(.22,1,q), focus=planet.x/w
   const left=1.08-1.24*smooth(0,.63,q)
   const right=mix(focus,1.2,smooth(.25,.7,q))
   // Cross two drifting, slanted gradients with a soft envelope above the coast.
   for(let i=0;i<W;i++){
     const x=i/W, u=x*n, j=Math.floor(u)
     const lift=mix(pos[j],pos[j+1],u-j)
     const center=mix((planet.y+.22*planet.r)/h+.11*(Math.sin(9*x)-Math.sin(9*focus)),
        .187+.049*Math.sin(6*x-t*.53)+.031*Math.sin(11*x+t*.68),spread)+lift
     const reveal=smooth(left-.1,left+.1,x)*(1-smooth(right-.08,right+.08,x))
     const height=.038+.115*spread
     for(let y=0;y<H;y++){
       const v=y/H, k=(y*W+i)*4
       const a=x+v*.54+.038*Math.sin(8*x+4*v+t)
       const b=x+v*.81-.046*Math.sin(6*x-t*.7+3*v)
       const green=.5+.5*Math.sin(23*a-t*1.6+1.1*Math.sin(11*a+t))
       const blue=.5+.5*Math.sin(17*b+t*1.23)
       const d=(v-center)/height
       const glow=reveal*Math.exp(-d*d*.76)*(1-smooth(.33,.54,v))
       const g=glow*(.09+.91*green*green)*(.68+.32*Math.cos(36*b+t))
       const c=glow*(.08+.92*blue*blue)*(.65+.35*Math.sin(31*a-t))
       // A narrow pink glint follows a few folds of the curtain.
       const fold=Math.cos(18*a-t*.72+.6*Math.sin(9*b))
       const pink=glow*smooth(.91,1,fold)*(.52+.48*Math.sin(8*a+t*.33)**2)
       data[k]=11*g+3*c+112*pink
       data[k+1]=(144*g+93*c)*(1-.72*pink)+6*pink
       data[k+2]=(72*g+139*c)*(1-.64*pink)+41*pink
       data[k+3]=255
     }
   }
   ctx.putImageData(light,0,0)
 }
}
