import {buffer,hash} from '../../light.js'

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

 function art(c,id,width,height){
   const h=147,w=147*width/height
   c.scale(height/h,height/h)
   const colors=[black,coral,pale,'#efa6be',black,coral]
   rect(c,0,0,w,h,colors[id])
   c.save();c.beginPath();c.rect(0,0,w,h);c.clip()
   if(id===0){
     c.translate(w*.5,h*.5);c.rotate(-.5)
     for(let i=-6;i<7;i++)rect(c,i*18-6,-h*.32,9,h*.63,red)
     c.beginPath();c.arc(0,0,h*.34,0,Math.PI*2);c.clip()
     rect(c,-w*.5,-h*.5,w,h,rose)
     for(let i=-6;i<7;i++)rect(c,i*18-6,-h*.32,9,h*.63,ink)
   }
   if(id===1){
     c.translate(w*.5,h*.51);c.rotate(.2)
     circle(c,0,0,h*.335,ink)
     for(let i=0;i<7;i++){
       c.beginPath();c.ellipse(0,0,w*(.34+.019*i),h*(.053+.023*i),0,0,2*Math.PI)
       c.strokeStyle=rose;c.lineWidth=1.7;c.stroke()
     }
   }
   if(id===2){
      c.translate(w*.5,h*.5)
      const size=h*.179
      for(let i=0;i<4;i++)for(let j=0;j<4;j++){
       let x=(i-2)*size,y=(j-2)*size
       if(i+j>4||i===0&&j===0||j===0&&i===3)continue
       rect(c,x,y,size+.15,size+.15,[red,ink,'#e799b3',red][(i+3*j)%4])
      }
   }
   if(id===3){
     c.translate(w*.54,h*.494)
     for(let i=0;i<14;i++){
       c.rotate(Math.PI/7);poly(c,[[2,1],[h*.392,-4],[h*.267,h*.108]],i%2===0?ink:red)
     }
   }
   if(id===4){
     c.translate(w*.5,h*.53);c.rotate(.18)
     for(let j=0;j<16;j++){
        c.beginPath();c.ellipse(0,0,Math.min(w*.253,h*.45),h*.319,j*.17,.34,4.846);c.lineWidth=1.7;c.strokeStyle=j<8?pale:red;c.stroke()
     }
   }
   if(id===5){
     c.translate(w*.5,h*.5)
     for(let i=0;i<5;i++){
       c.save();c.translate((i-2)*Math.min(w*.139,32),11-i*5)
       c.beginPath();c.arc(0,0,49,Math.PI*.68,Math.PI*1.68);c.fillStyle=i%2?ink:rose;c.fill();c.restore()
     }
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

export function paper(frame){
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
 const tight=tall&&w/h<.605
 const title=Math.min(tall?.123*w:.057*w,(tight?.067:compact?.076:.103)*h)
 const top=Math.max(compact?53:tall?78:82,(tight?.119:.127)*h)
 if(tight){
   text(body,'Curriculum',margin,top+title*.74,title,-.06)
   text(body,'vitae',margin,top+title*1.62,title,-.06)
 }else text(body,'Curriculum vitae',margin,top+title*.78,title,-.06)
 const start=top+title*(tight?2.21:1.28)
 line(body,margin,start,w-margin,start,ink,1.35)
 const rowY=start+Math.min(compact?24:42,Math.max(26,h*.055))
 const ex=margin+(tall?.282:.249)*w
 const label=Math.max(16,Math.min(26,h*.032,tall?w*.045:w*.026))
 text(body,'Timeline',margin,rowY,label)
 text(body,'Exhibits',ex,rowY,label)
 const base=rowY+Math.max(11,h*.023)
 const bottom=h-Math.max(compact?54:69,h*.124)
 const depth=bottom-base
 const r=Math.max(14,Math.min(19,w*.0146,h*.025))
 const role=Math.max(17,Math.min(31,tall?w*.056:w*.022,h*.04))
 const rise=(depth-role-16)/3
 const tx=margin+(tall?4:8),offset=tall?15:24
 const dot=tall?4.4:Math.min(8,r*.44)
 line(body,tx,base+10,tx,base+10+3*rise,'#281622af',1)
 for(let i=0;i<4;i++){
   const y=base+10+i*rise
   circle(body,tx,y,i?dot*.68:dot,i?ink:red)
   text(body,'YEAR',tx+offset,y+4,Math.min(16,r),.01,400,'Plex')
   text(body,'Role',tx+offset,y+5+role,role,-.034)
   if(i<3)line(body,tx+offset,y+rise*.69,ex-(tall?13:w*.056),y+rise*.69,'#1a0f182a',1)
 }
 const cols=tall?2:3,rows=6/cols,gap=tall?w*.022:w*.0125
 const cw=(w-margin-ex-gap*(cols-1))/cols
 const ch=(depth-(rows-1)*Math.min(.032*h,24))/rows
 const imageH=ch-r-9
 for(let i=0;i<6;i++){
   const px=ex+(i%cols)*(cw+gap),py=base+Math.floor(i/cols)*(ch+Math.min(.032*h,24))
   body.save();body.translate(px,py);art(body,i,cw,imageH);body.restore()
   text(body,'Exhibit 0'+(i+1),px,py+imageH+r+5,r,-.024)
 }
 texture(cover,w,h);texture(body,w,h)
 return {cover:cover.canvas,body:body.canvas,link}
}
