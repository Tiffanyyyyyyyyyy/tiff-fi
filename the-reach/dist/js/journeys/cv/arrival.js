import {paper,paintCoverMotion} from './paper.js'
import {paintCvSlice} from './document.js'
import {Receiver,cube} from '../../receiver.js'
import {loadImage,fromDepth} from '../../ending.js'
import {buffer,glow,hash} from '../../light.js'
import {wake,pageCube,drawRail,fallPose} from './cube-journey.js'
import {clamp,mix,smooth} from '../../camera.js'

export async function prepare(data){
 const [sky,skin,neon]=await Promise.all([
   loadImage('../cv/dunes.webp'),loadImage('../cv/rose.webp'),loadImage('palm-neon.webp'),
   document.fonts.load('500 80px Grotesk'),document.fonts.load('16px Plex')
 ])
 return new Resume(sky,skin,neon,data)
}

export function pin({w,h}){
 const mobile=w/h<=1.1
 const margin=mobile?.06*w:Math.min(84,Math.max(24,.04*w))
 const x=w-margin-18,y=(h<540?13:mobile?.036*h:Math.min(66,Math.max(20,.046*h)))+16
 return {x,y,size:mobile||h<540?11.3:Math.min(20,Math.max(14,w*.01265))}
}

function raster(canvas,nx,ny,blur=true){
 const c=buffer(nx,ny,true)
 c.imageSmoothingEnabled=blur
 if(blur)c.imageSmoothingQuality='high'
 c.drawImage(canvas,0,0,nx,ny)
 return c
}

// Assign each paper cell to a nearby region of the hand. Recursively
// partitioning both point clouds preserves local shapes during the pull.
function pair(src,dst){
 if(src.length===1){
   src[0].dest=dst[0]
   return
 }
 let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity
 for(const {x,y} of dst){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y)}
 const compare=r-l>b-t?(a,b)=>a.x-b.x:(a,b)=>a.y-b.y
 src.sort(compare);dst.sort(compare)
 const n=src.length>>1
 pair(src.slice(0,n),dst.slice(0,n))
 pair(src.slice(n),dst.slice(n))
}

export class Resume{
 constructor(sky,skin,neon,data){
   this.data=data
   this.id='cv'
   this.receiver=new Receiver(neon,skin,sky)
 }
 resize(frame){
   this.frame=frame;this.receiver.resize(frame)
   this.pages=paper(frame,this.data);this.pin=pin(frame)
   this.raster=null;this.pixels=null;this.motion=null
 }
 // Match the colour of the incoming planet first, then resolve groups of
 // progressively smaller tiles across the page from left to right.
 approach(scene,trip){
   if(trip<.435)return
   if(this.frame!==scene.frame)this.resize(scene.frame)
   const {ctx,frame:{w,h},canvas}=scene
   // Once all tiles resolve, use the same single cover draw as the resting page.
   if(trip>=.98){
     this.compose(scene,0,false)
     return
   }
   const nx=Math.max(12,Math.round(w/Math.min(w/16,h/15,56))),ny=Math.round(nx*h/w)
   if(!this.raster){
     this.raster=[1,2,4,8,16].map(k=>raster(this.pages.cover,nx*k,ny*k,false).canvas)
     this.raster.push(this.pages.cover)
     this.landing=raster(canvas,nx,ny,false)
   }
   ctx.save()
   ctx.imageSmoothingEnabled=false
   if(trip<.78){
     this.landing.drawImage(canvas,0,0,nx,ny)
     ctx.globalAlpha=smooth(.435,.56,trip)
     ctx.drawImage(this.landing.canvas,0,0,w,h)
   }
   const sharp=new Path2D()
   let resolving=false
   for(let x=0;x<nx;x++)for(let y=0;y<ny;y++){
     const d=.71*x/nx+.29*hash(71*x+y*381)
     const opacity=smooth(.478+d*.158,.597+d*.18,trip)
     if(!opacity)continue
     const k=Math.floor(5*smooth(.552+d*.19,.779+d*.2,trip))
     if(k===5){
       sharp.rect(x*w/nx,y*h/ny,w/nx+.6,h/ny+.6)
       resolving=true;continue
     }
     const image=this.raster[k],dx=image.width/nx,dy=image.height/ny
     ctx.globalAlpha=opacity
     ctx.drawImage(image,x*dx,y*dy,dx,dy,x*w/nx,y*h/ny,w/nx+.34,h/ny+.34)
   }
   ctx.imageSmoothingEnabled=true
   if(resolving){
     ctx.save()
     ctx.clip(sharp)
     ctx.globalAlpha=1
     ctx.drawImage(this.pages.cover,0,0,w,h)
     ctx.restore()
   }
   ctx.restore()
 }
 compose(scene,page,still,offset=0){
   const {ctx,frame:{w,h}}=scene
   const {cover,document}=this.pages
   ctx.save()
   if(page<1){
     if(still||page<=.001)ctx.drawImage(cover,0,still?0:-Math.floor(page*h),w,h)
     else paintCoverMotion(ctx,this.pages,scene.frame,page)
   }
   if(page>0){
     if(still)ctx.globalAlpha=page
     paintCvSlice(ctx,document,scene.frame,offset,still?0:Math.floor(h*(1-page)))
   }
   ctx.restore()
 }
 plan(){
   this.receiver.init()
   const {w,h}=this.frame,{cells,end}=this.receiver
   const targets=cells.filter(cell=>end.left+cell.x*end.unit<w+5&&end.top+cell.y*end.unit<h+5)
   const nx=Math.max(1,Math.floor(Math.sqrt(targets.length*w/h))),ny=Math.floor(targets.length/nx)
   const read=raster(this.pages.body,nx,ny)
   const pixels=read.getImageData(0,0,nx,ny).data
   const items=[],dest=[]
   for(let i=0;i<nx*ny;i++){
     const x=(i%nx+.5)*w/nx,y=(Math.floor(i/nx)+.5)*h/ny,k=hash(i*761+14)
     const seed=hash(i*313+17)
     const delay=.075*(1-x/w)+.084*seed
     items.push({x,y,delay,k,seed,r:pixels[4*i],g:pixels[4*i+1],b:pixels[4*i+2]})
     const cell=targets[Math.floor(i*targets.length/(nx*ny))]
     dest.push({x:end.left+cell.x*end.unit,y:end.top+cell.y*end.unit,cell})
   }
   pair(items.slice(),dest)
   items.sort((a,b)=>a.dest.cell.z-b.dest.cell.z)
   this.pixels={nx,ny,items,sample:read.canvas,
     levels:[4,2].map(f=>raster(this.pages.body,nx*f,ny*f,false).canvas)}
 }
 gather(scene,q){
   const {receiver:hand}=this
   const {ctx,frame:{w,h}}=scene
   if(!this.pixels)this.plan()
   const {items,nx,ny,sample,levels}=this.pixels
   const {left,top,unit}=hand.end
   hand.background(scene)
   ctx.save()
   if(q<.22){
     const source=this.pages.body
     ctx.imageSmoothingEnabled=false
     ctx.drawImage(source,0,0,w,h)
     for(const [i,level] of [...levels,sample].entries()){
       ctx.globalAlpha=smooth(.009+i*.052,.068+i*.052,q)*(1-smooth(.198,.22,q))
       ctx.drawImage(level,0,0,w,h)
     }
   }
   if(q>.174&&q<.807){
     ctx.imageSmoothingEnabled=true
     const side=w/nx
     const light=smooth(.21,.49,q)*(1-smooth(.54,.8,q))
     glow(ctx,hand.end.x,hand.end.y,w*.46,'244,12,141',.34*light)
     const fade=1-smooth(.72,.807,q)
     ctx.globalAlpha=fade*smooth(.174,.202,q)
     for(const a of items){
       const {dest,k,seed,delay}=a,c=dest.cell
       const p=clamp((q-.191-delay)/.432),pull=smooth(0,1,p)
       const arc=Math.sin(Math.PI*pull)
       // In each band particles fan out slightly in depth, arc past their
       // common focus and fall into the silhouette without rotating the hand.
       const spread=arc*(.21+.79*k)
       const x=mix(a.x,dest.x,pull)+w*spread*(.118*Math.sin(seed*6.28)-.079*Math.cos(a.y/h*6))
       const y=mix(a.y,dest.y,pull)+h*spread*(.153*Math.cos(k*6.28)-.16+.143*Math.sin(a.x/w*5.7))
       const sz=mix(side+1.1,10*unit,pull)*(1-arc*(.26+.56*seed))
       const tone=smooth(.05,.825,pull)
       const blue=47*arc*seed
       ctx.fillStyle='rgb('+Math.floor(mix(a.r,c.r,tone))+','+Math.floor(mix(a.g,c.g,tone))+','+Math.floor(mix(a.b,c.b,tone)+blue)+')'
       ctx.fillRect(x-.5*sz,y-.5*sz,sz,sz)
       if(k>.88&&arc>.2)glow(ctx,x,y,sz*3.85,'255,68,145',.56*arc)
     }
   }
   ctx.restore()
 }
 draw(scene,t,page,q,material,still,contact=0,offset=0,clock=t){
   if(this.frame!==scene.frame)this.resize(scene.frame)
   const {ctx}=scene,hand=this.receiver
   // Smooth wheel steps for the light only. Native document scrolling stays precise.
   const prev=this.motion,dt=prev?clock-prev.clock:1
   const filter=still||dt<=0||dt>.4?1:1-Math.exp(-dt*9)
   const phase=mix(prev?.phase??page,page,filter)
   const read=mix(prev?.read??offset,offset,filter)
   this.motion={phase,read,clock}
   const pose=this.cubePose=pageCube(this.frame,this.pages,phase,read,clock,still)
   if(still){
     if(q<1)this.compose(scene,page,true,offset)
     if(q>0)fromDepth(scene,hand.skin,3,q,undefined,1,true)
     if(q<1){
       ctx.save();ctx.globalAlpha=1-q;drawRail(ctx,this.frame,this.pages,pose,page);cube(ctx,pose.x,pose.y,pose.size,.79,.285,.25);ctx.restore()
     }
     return
   }
   if(!this.pixels&&page===1&&q===0)this.plan()
   if(q===1){
     if(material<1)hand.background(scene)
     hand.finish(scene,t,material,contact)
     return
   }
   if(!q){this.compose(scene,page,false,offset);drawRail(ctx,this.frame,this.pages,pose,page)}
   else {
     this.gather(scene,q)
     if(q<.18){
       ctx.save();ctx.globalAlpha=1-smooth(0,.18,q)
       drawRail(ctx,this.frame,this.pages,pose,1)
       ctx.restore()
     }
     if(q>.61)hand.foreground(ctx,smooth(.61,.805,q))
   }
   const {x,y,size,fall,arc}=fallPose(pose,hand.end,q)
   wake(scene,{x,y,size},clock,q?1-smooth(.77,1,fall):.26+.74*Math.sin(Math.PI*phase))
   cube(ctx,x,y,size,.79+.14*Math.sin(clock*1.28)*(1-smooth(0,.74,fall))+.39*arc,.285+.18*arc,.25+.75*fall)

 }
}
