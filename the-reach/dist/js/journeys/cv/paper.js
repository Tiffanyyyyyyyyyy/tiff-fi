import {buffer,hash} from '../../light.js'
import {cvDocument,paintCvSlice} from './document.js'

const ink='#171317',red='#fb362f',rose='#fac6d5',pale='#ffdee4',black=ink,coral=red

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

function texture(ctx,w,h){
 const film=buffer(144,144),data=film.createImageData(144,144)
 for(let i=0;i<data.data.length;i+=4){
    const a=hash(i*47)
    data.data[i]=data.data[i+1]=data.data[i+2]=a>.5?255:0
    data.data[i+3]=Math.abs(a-.5)*19
 }
 film.putImageData(data,0,0)
 ctx.fillStyle=ctx.createPattern(film.canvas,'repeat');ctx.fillRect(0,0,w,h)
}

export function paper(frame,data){
 const {w,h}=frame,tall=w/h<=.91,compact=h<=530
 const margin=tall?w*.052:w*.039
 const dpr=Math.min(window.devicePixelRatio||1,Math.sqrt(2150000/(w*h)))
 const make=()=>{
   const c=buffer(w*dpr,h*dpr)
   c.scale(dpr,dpr);rect(c,0,0,w,h,rose)
   return c
 }
 const cover=make(),body=make()
 const font=Math.min(tall?w*.214:w*.135,tall?h*.133:h*.252)
 const first=tall?.174*h+.36*font:.456*h
 const left=margin-font*.06
 text(cover,'Tiffany',left,first,font,-.064,500)
 text(cover,'Wong',left,first+.86*font,font,-.064,500)
 if(tall)globe(cover,.591*w,.575*h,Math.min(w*.368,h*.181))
 else globe(cover,.809*w,.514*h,Math.min(w*.194,h*.351))
 const linkY=tall?h*.848:Math.min(h*.831,h-76),size=Math.max(18,Math.min(.044*h,w*(tall?.054:.025)))
 const len=text(cover,'Curriculum vitae',margin,linkY,size,-.043)
 const x=margin+len+size*.84
 line(cover,x,linkY-size*.71,x,linkY,ink,1.55)
 for(const sign of [-1,1])line(cover,x+sign*size*.26,linkY-size*.26,x,linkY,ink,1.55)
 const link={x:margin,y:linkY-size*.35-23,w:len+size*1.44}
 const document=cvDocument(frame,data)
 // The closing frame is a crop of exactly what the visitor sees at the
 // bottom of the editorial document. The pixel sampler receives it unchanged.
 paintCvSlice(body,document,frame,document.overflow)
 texture(cover,w,h)
 return {cover:cover.canvas,body:body.canvas,link,document,...document}
}
