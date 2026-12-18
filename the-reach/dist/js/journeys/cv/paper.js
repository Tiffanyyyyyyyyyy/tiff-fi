import {buffer} from '../../light.js'
import {paperTexture,paperFill,rose} from './palette.js'
import {coverLayout} from './cube-journey.js'
import {smooth,mix} from '../../camera.js'
import {cvDocument,paintCvSlice} from './document.js'

const ink='#171317',red='#fb362f',pale='#ffdee4',black=ink,coral=red

function rect(c,x,y,width,height,col){c.fillStyle=col;c.fillRect(x,y,width,height)}
function circle(c,x,y,r,col){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.fill()}
function poly(c,points,col){c.beginPath();for(let p of points)c.lineTo(...p);c.closePath();c.fillStyle=col;c.fill()}
function line(c,x,y,x2,y2,col,width=1){c.lineWidth=width;c.strokeStyle=col;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke()}

function text(c,s,x,y,px,track=-.04,weight=500,font='Grotesk'){
 c.fillStyle=ink;c.font=weight+' '+px+'px '+font+', Arial, sans-serif'
 c.letterSpacing=(track*px)+'px'
 c.fillText(s,x,y)
 return c.measureText(s).width
}

function globe(c,x,y,size){
 c.save();c.translate(x,y);c.rotate(.263);c.scale(size/248,size/248)
   // Two split discs and the same equatorial band as the pearl planet.
   const r=248
   c.save()
   circle(c,0,0,r,black)
   c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.clip()
   rect(c,-r*1.1,-r*1.1,r*2.2,r*1.08,red)
   poly(c,[[0,0],[-24,-r-2],[r*1.03,-r-2],[r*1.03,0]],black)
   poly(c,[[0,0],[128,-r-12],[r*1.05,-r-12],[r*1.05,0]],pale)
   for(let i=0;i<24;i++){
      const len=290-i*5.8
      line(c,-len*.59,4+i*5,268,4+i*5,rose,2.85-i*.096)
   }
   rect(c,-r,-5,r*2,16,rose)
   c.restore()
   for(let i=0;i<4;i++){
      c.strokeStyle=i===3?black:red;c.lineWidth=i===0?10:1.56
      c.beginPath();c.ellipse(0,0,390+i*9,39+i*5.6,0,0,Math.PI);c.stroke()
      c.beginPath();c.ellipse(0,0,390+i*9,39+i*5.6,0,Math.PI,Math.PI+1.012);c.stroke()
   }
   for(let j=0;j<5;j++)for(let i=0;i<5;i++){
     if(i+j>4||(i===2&&j===0))continue
     rect(c,-311+25*i,-181+25*j,25,25,[red,black,pale,red][(j*7+i)%4])
   }
   c.restore()
}

export function paper(frame,data){
 const {w,h}=frame,{tall,margin,font,first,left,width,eyebrow,globe:graphic}=coverLayout(frame)
 const dpr=Math.min(window.devicePixelRatio||1,Math.sqrt(2150000/(w*h)))
 const make=()=>{
   const c=buffer(w*dpr,h*dpr)
   c.scale(dpr,dpr);rect(c,0,0,w,h,rose)
   return c
 }
 const cover=make(),base=make(),body=make()
 const size=Math.max(11,Math.min(14,w*.026)),tight=h<650
 function arrowText(c,value,x,y,px,track=-.02,weight=500,face='Grotesk'){
   let pos=x
   for(const s of value.split(/(→|↗)/)){
     if(s==='→'||s==='↗'){
       const a=pos+px*.10,b=y-px*.35,len=px*.55
       const ex=a+len,ey=s==='↗'?b-len*.55:b
       line(c,a,b,ex,ey,ink,Math.max(1,px*.075))
       if(s==='→'){line(c,ex,ey,ex-len*.30,ey-len*.30,ink,1.25);line(c,ex,ey,ex-len*.30,ey+len*.30,ink,1.25)}
       else{line(c,ex,ey,ex-len*.42,ey,ink,1.25);line(c,ex,ey,ex,ey+len*.42,ink,1.25)}
       pos+=px*.82
     }else if(s)pos+=text(c,s,pos,y,px,track,weight,face)
   }
   return pos-x
 }
 // Use the canvas's measured width for the one-line name.
 base.font='500 '+font+'px Grotesk, Arial, sans-serif'
 base.letterSpacing=(-.058*font)+'px'
 const fitted=Math.min(font,font*width/Math.max(1,base.measureText(data.profile.name).width))
 arrowText(base,data.profile.eyebrow,left,eyebrow,size,0,400,'Plex')
 text(base,data.profile.name,left,first,fitted,-.058,500)
 const tagSize=Math.max(15,Math.min(tall?19:26,h*(tall?.026:.038),w*.049))
 const tagY=first+Math.min(32,h*.05)+tagSize*.72
 function wrap(value,px,max,weight=400){
   base.font=weight+' '+px+'px Grotesk, Arial, sans-serif';base.letterSpacing='0px'
   const out=[];let line=''
   for(const word of value.split(' ')){
     const next=line?line+' '+word:word
     if(line&&base.measureText(next).width>max){out.push(line);line=word}else line=next
   }
   if(line)out.push(line)
   return out
 }
 const tags=wrap(data.profile.tagline,tagSize,width,500)
 tags.forEach((row,i)=>text(base,row,left,tagY+i*tagSize*1.24,tagSize,-.023,500))
 const linkY=tagY+(tags.length-1)*tagSize*1.24+(tight?24:30)
 const linkSize=Math.max(14,Math.min(17,w*.043))
 const len=arrowText(base,'LinkedIn ↗',left,linkY,linkSize,0,500)
 line(base,left,linkY+3,left+len,linkY+3,ink,1)
 cover.drawImage(base.canvas,0,0,w,h)
 globe(cover,graphic.x,graphic.y,graphic.size)
 paperTexture(cover,0,0,w,h);paperTexture(base,0,0,w,h)
 const link={x:margin-4,y:linkY-linkSize-8,w:len+12,h:35}
 const document=cvDocument(frame,data)
 // The closing frame is a crop of exactly what the visitor sees at the
 // bottom of the editorial document. The pixel sampler receives it unchanged.
 paintCvSlice(body,document,frame,document.overflow)
 return {cover:cover.canvas,coverBase:base.canvas,body:body.canvas,link,graphic,document,...document}
}

// During the page scroll, the graphic compresses toward the editorial rule.
// The unscrolled cover (also used by the planet's tile resolve) is unchanged.
export function paintCoverMotion(ctx,pages,frame,page){
 const {w,h}=frame,{graphic:g}=pages
 const shift=-Math.floor(page*h),seam=h+shift,f=smooth(0,.94,page)
 ctx.drawImage(pages.coverBase,0,shift,w,h)
 ctx.save()
 ctx.beginPath();ctx.rect(0,0,w,Math.max(0,seam));ctx.clip()
 const x=mix(g.x,w*.84,f),y=mix(g.y+shift,seam-10,f)
 const size=g.size*(1-.96*f)
 ctx.globalAlpha=1-smooth(.84,1,page)
 globe(ctx,x,y,size)
 ctx.restore()
 // Keep the scrolling cover copy behind the fixed masthead.
 if(shift<0&&seam>0)paperFill(ctx,0,0,w,Math.min(seam,pages.topBand))
}
