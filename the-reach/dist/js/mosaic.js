import {clamp, mix, smooth} from './camera.js'
import {buffer,hash,glow,sprite} from './light.js'

export function photographicPlate(frame,source,dpr){
 const {w,h,photoX,photoY,fit}=frame
 const photo=buffer(w*dpr,h*dpr)
 photo.scale(dpr,dpr)
 // Extend the top row into a dark sky on portrait displays. No second horizon.
 if(photoY>0){
   photo.drawImage(source,0,0,source.width,2,photoX,0,source.width*fit,photoY+2)
   const sky=photo.createLinearGradient(0,0,0,photoY+85*fit)
   sky.addColorStop(0,'#07121ef2');sky.addColorStop(1,'#09152200')
   photo.fillStyle=sky
   photo.fillRect(0,0,w,photoY+1)
 }
 photo.drawImage(source,photoX,photoY,source.width*fit+.6,source.height*fit+.6)
 if(photoY>0){
   const fade=photo.createLinearGradient(0,photoY-2,0,photoY+85*fit)
   fade.addColorStop(0,'#0915223e');fade.addColorStop(1,'#09152200')
   photo.fillStyle=fade;photo.fillRect(0,photoY-1,w,85*fit+2)
 }
 return photo.canvas
}

export function plateAt(ctx,plate,frame,zoom){
 const {w,h,sunX,sunY}=frame
 ctx.drawImage(plate,sunX*(1-zoom),sunY*(1-zoom),w*zoom,h*zoom)
}

// Same aligned lattice can dissolve a photograph or reassemble a landscape.
// The wave field sets per-cell order. No full-size pixel reads per frame.
export function mosaic(frame,grid,plate,day){
 const {w,h,cell}=grid
 const {unit,sunX,sunY}=frame
 const image=buffer(w,h,true)
 image.scale(1/cell,1/cell)
 plateAt(image,plate,frame,1.035)
 image.resetTransform()
 const data=image.getImageData(0,0,w,h)
 const out=image.createImageData(w,h)
 const cells=[]
 for(let i=0;i<w*h;i++){
   const x=(i%w+.5)*cell,y=(Math.floor(i/w)+.5)*cell
   const dx=x-sunX,dy=y-sunY
   const r=Math.hypot(dx,dy),a=Math.atan2(dy,dx)
   const v=hash(i*71),dither=hash(i*19+92)
   const k=i*4
   const R=data.data[k],G=data.data[k+1],B=data.data[k+2]
   const onHand=grid.depth[i]>-Infinity
   const d=clamp(r/(unit*900))
   const crinkle=.55*Math.cos(a*4+d*11)+.25*Math.sin(a*9+d*7)+.2*Math.cos(a*19-d*25)
   const delay=onHand? .165+.095*d+.038*v : .23+.104*d+.032*v+.015*crinkle
   const protect=frame.portrait?smooth(.27,.48,y/frame.h):smooth(.38,.63,x/frame.w)
   const drift=onHand?dither>.785:dither>.962
   out.data[k]=R;out.data[k+1]=G;out.data[k+2]=B

   cells.push({x,y,a,v,r,dither,delay,onHand,protect,drift,rgb:'rgb('+R+','+G+','+B+')'})
 }
 return function paint(ctx,shot){
   const {p,zoom,config}=shot
   if(p<.154){
     if(shot.daylight<1)plateAt(ctx,plate,frame,zoom)
     if(shot.daylight>0){ctx.globalAlpha=shot.daylight;plateAt(ctx,day,frame,zoom);ctx.globalAlpha=1}
     return
   }
   if(p>=.48)return
   if(p<.437){
     // Composite the alpha field on the grid, not at the display's pixel ratio.
     for(let i=0,k=3;i<cells.length;i++,k+=4){
       const tile=cells[i],f=p-tile.delay
       const cut=tile.onHand?smooth(-.006,.011,f):smooth(-.063,.046,f+(tile.v-.5)*.023)
       out.data[k]=255*(1-cut)
     }
     image.putImageData(out,0,0)
     ctx.imageSmoothingEnabled=false
     ctx.drawImage(image.canvas,0,0,w*cell,h*cell)
     ctx.imageSmoothingEnabled=true
     if(p<.221){
       ctx.globalAlpha=1-smooth(.154,.221,p)
       plateAt(ctx,plate,frame,zoom)
       ctx.globalAlpha=1
     }
   }
   for(let i=0;i<cells.length;i++){
     const c=cells[i], local=p-c.delay
     if(!c.drift||local<-.02)continue
     const t=(local+.02)/(c.onHand?.115+c.v*.073:.053+c.v*.061)
     if(t>=1||c.protect<.01)continue
     const f=t*t,rad=(c.onHand?91:182)*f*unit*config.scatter
     const phi=c.a+(c.v-.5)*2.2+t*.65
     const x=c.x+Math.cos(phi)*rad,y=c.y+Math.sin(phi)*rad-f*unit*(c.onHand?212:57)
     const size=cell*(1-t)**.83*(c.onHand?.4+.5*c.v:.24+.43*c.v)
     ctx.globalAlpha=clamp(1-f)*smooth(0,.24,t)*c.protect*(c.onHand?.96:.71)
     ctx.fillStyle=c.v<.28?c.rgb:c.onHand?(c.v>.35?'#ff6695':'#fff6bb'):(c.v>.6?'#ffd282':'#ffa59b')
     ctx.fillRect(x-size*.5,y-size*.5,size,size)
     if(c.v>.8&&c.onHand)glow(ctx,x,y,size*3.6,'255,123,57',.32)
   }
   ctx.globalAlpha=1
 }
}

export function sunlight(ctx,shot){
 const {p,clock,frame,config}=shot
 const {sunX:x,sunY:y,unit,w,h}=frame
 const fade=(1-smooth(.18,.31,p))*(1-shot.daylight)
 if(fade<=0)return
 const strength=fade*(.85+.15*Math.sin(clock*2.2))
 ctx.globalCompositeOperation='lighter'
 glow(ctx,x,y,238*unit,'255,98,18',strength*.28*config.glow)
 glow(ctx,x,y,367*unit,'255,140,51',strength*.19*config.glow,.031)
 glow(ctx,x,y,52*unit,'255,172,52',strength*.86*config.glow)
 for(let i=0;i<65;i++){
   const x1=w*(.21+hash(5*i)*.82)+Math.sin(clock*.32+i)*unit*6
   const y1=h*((hash(i*73+7)-clock*.018*hash(i+11)+100)%1)
   const a=fade*clamp(.32+.55*Math.sin(clock*(.39+hash(i+62))+i))*(frame.portrait?smooth(.28,.41,y1/h):smooth(.4,.56,x1/w))
   const s=(1.15+hash(i*141)*2.9)*unit
   if(a>0){
     ctx.globalAlpha=a*.7
     ctx.fillStyle=i%3?'#ffd190':'#ffb191'
     ctx.fillRect(x1,y1,s,s)
     if(i%7===0){glow(ctx,x1,y1,s*5,'255,126,37',.47);sprite(ctx,x1,y1,s*1.5,'#ffe598')}
   }
 }
 ctx.globalAlpha=1
 ctx.globalCompositeOperation='source-over'
}

// Resolve an incoming view on the same grid as the hand. Sampling the
// current camera view lets it keep moving while the cells break apart.
export function resolveView(ctx,source,frame,cell,t,scratch){
 const {w,h}=frame
 if(t<1){
   const side=1+(cell*4-1)*(1-t)**1.32
   const columns=Math.ceil(w/side),rows=Math.ceil(h/side)
   scratch.drawImage(source,0,0,columns,rows)
   ctx.imageSmoothingEnabled=false
   ctx.drawImage(scratch.canvas,0,0,columns,rows,0,0,w,h)
   ctx.imageSmoothingEnabled=true
   ctx.globalAlpha*=smooth(.58,1,t)
 }
 if(t>.58)ctx.drawImage(source,0,0,w,h)
}
