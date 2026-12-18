// The long editorial CV is painted from the same content model as its
// accessible controls. A viewport slice becomes the existing pixel gather.
import {buffer} from '../../light.js'
import {cvMargin,paperFill} from './palette.js'
const ink='#171317',muted='#5b4347',accent='#a82c29',rule='#bfa0a1',paper='#fcf1ef',white='#fffdfb'
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export function cvDocument(frame,data){
 const {w,h}=frame,mobile=w<760,margin=cvMargin(frame),width=w-2*margin
 const fs=clamp(w*.0126,15,18),small=clamp(w*.0098,11.5,13),heading=clamp(w*.02,22,30),gap=clamp(w*.03,22,46)
 const topBand=Math.min(h*.16,Math.max(55,h*.092)),bottomBand=Math.min(h*.13,Math.max(45,h*.082))
 const ops=[],roles=[],tiles=[],links=[]
 const measure=buffer(1,1)
 function setFont(c,size,weight=400,font='Grotesk',track=0){
   c.font=weight+' '+size+'px '+font+', Arial, sans-serif'
   c.letterSpacing=(track*size)+'px'
 }
 // The supplied Latin webfont does not guarantee arrow glyphs. Draw these
 // two symbols in the same ink rather than permit a missing-glyph square.
 function parts(value){return String(value).split(/([→↗])/)}
 function measureWidth(c,value,sz){return parts(value).reduce((n,p)=>n+((p==='→'||p==='↗')?sz*.88:c.measureText(p).width),0)}
 function drawLine(c,value,x,y,sz,color){
   for(const p of parts(value)){
     if(p==='→'||p==='↗'){
       const a=sz*.55,start=x+sz*.12,end=start+a,base=y-sz*.34
       c.save();c.strokeStyle=color;c.lineWidth=Math.max(1,sz*.075);c.lineCap='square';c.beginPath()
       if(p==='→'){c.moveTo(start,base);c.lineTo(end,base);c.moveTo(end-a*.38,base-a*.34);c.lineTo(end,base);c.lineTo(end-a*.38,base+a*.34)}
       else {c.moveTo(start,base+a*.36);c.lineTo(end,base-a*.64);c.moveTo(end-a*.48,base-a*.64);c.lineTo(end,base-a*.64);c.lineTo(end,base-a*.16)}
       c.stroke();c.restore();x+=sz*.88
     }else if(p){c.fillText(p,x,y);x+=c.measureText(p).width}
   }
 }
 function lines(value,max,sz,weight=400,font='Grotesk',track=0){
   setFont(measure,sz,weight,font,track)
   const result=[]
   for(const paragraph of String(value).split('\n')){
     let line=''
     for(let word of paragraph.split(' ')){
       const candidate=line?line+' '+word:word
       if(line&&measureWidth(measure,candidate,sz)>max){result.push(line);line=word}
       else line=candidate
     }
     result.push(line)
   }
   return result
 }
 function txt(value,x,y,sz,max,opts={}){
   const {weight=400,font='Grotesk',color=ink,track=-.012,leading=1.38}=opts
   const rows=lines(value,max,sz,weight,font,track)
   ops.push(c=>{setFont(c,sz,weight,font,track);c.fillStyle=color;for(const [i,r] of rows.entries())drawLine(c,r,x,y+sz+i*sz*leading,sz,color)})
   return rows.length*sz*leading
 }
 function box(x,y,ww,hh,col,border){
   ops.push(c=>{c.fillStyle=col;c.fillRect(x,y,ww,hh);if(border){c.strokeStyle=border;c.lineWidth=1;c.strokeRect(x+.5,y+.5,ww-1,hh-1)}})
 }
 function line(x,y,xx,col=rule,weight=1){ops.push(c=>{c.fillStyle=col;c.fillRect(x,y,xx-x,weight)})}
 function arrowLink(value,x,y,sz,max,color=accent){
   const height=txt(value,x,y,sz,max,{weight:500,color,track:0})
   setFont(measure,sz,500,'Grotesk',0)
   const ww=Math.min(max,measureWidth(measure,value,sz)+2)
   line(x,y+sz+3,x+ww,color,1)
   return {h:height,w:ww}
 }
 const heroY=topBand+Math.max(12,h*.012)
 let y=heroY
 y+=txt(data.profile.eyebrow,margin,y,small,width,{font:'Plex',color:muted,track:.035})+12
 y+=txt(data.profile.tagline,margin,y,clamp(w*.024,21,32),width,{weight:500,track:-.036})+14
 if(data.profile.linkedin){
   const r=arrowLink('LinkedIn ↗',margin,y,small+1,width,ink)
   links.push({id:'linkedin',x:margin,y:y-4,w:r.w+16,h:r.h+12,url:data.profile.linkedin})
   y+=r.h
 }
 y+=Math.max(19,w*.019)
 line(margin,y,w-margin,ink,2);y+=22
 const statCols=mobile?2:4,statGap=mobile?18:gap*.55,statW=(width-(statCols-1)*statGap)/statCols
 const statFont=clamp(w*.031,27,mobile?33:44)
 for(let start=0;start<data.stats.length;start+=statCols){
   let maxH=0
   for(let i=start;i<Math.min(start+statCols,data.stats.length);i++){
     const e=data.stats[i],x=margin+(i-start)*(statW+statGap)
     const a=txt(e.value,x,y,statFont,statW,{weight:700,track:-.055,leading:1.12})
     const b=txt(e.description,x,y+a+7,fs*.91,statW,{leading:1.45})
     maxH=Math.max(maxH,a+7+b)
   }
   y+=maxH+20
 }
 y+=mobile?14:25
 const timelineW=mobile?width:Math.round((width-gap)*.427),caseX=mobile?margin:margin+timelineW+gap,caseW=mobile?width:width-timelineW-gap
 const sectionY=y
 const timelineY=sectionY+txt('Timeline',margin,sectionY,heading,timelineW,{weight:700,leading:1.1})+9
 let ty=timelineY
 const dateW=mobile?Math.min(77,timelineW*.24):Math.min(130,timelineW*.235),itemPad=mobile?10:12
 for(const [i,e] of data.timeline.entries()){
   if(e.group){ty+=18;ty+=txt(e.group,margin,ty,heading*.73,timelineW,{weight:600})+9}
   const sx=margin+itemPad,bx=margin+dateW+itemPad,bw=timelineW-dateW-itemPad*2
   let dateH=small*1.3*(1+(e.company?lines(e.company,dateW-itemPad,small,400,'Plex',.01).length:0))
   const titleH=lines(e.title,bw,fs,600,'Grotesk',-.012).length*fs*1.24
   const descH=lines(e.description,bw,fs*.9,400,'Grotesk',-.012).length*fs*.9*1.45
   const caseRef=e.caseId?data.cases.find(c=>c.id===e.caseId)?.number:null
   const rowH=Math.max(dateH,titleH+descH+6+(caseRef?small*1.4+6:0))+itemPad*2
   if(i===0||i===1)box(margin,ty,timelineW,rowH,'#f8e7e5','#d9afaf')
   else line(margin+itemPad,ty+rowH,margin+timelineW-itemPad,rule)
   txt(e.when,sx,ty+itemPad,small,dateW-itemPad,{font:'Plex',color:muted,leading:1.25,track:.01})
   if(e.company)txt(e.company,sx,ty+itemPad+small*1.3,small,dateW-itemPad,{font:'Plex',color:muted,leading:1.25,track:.01})
   let yy=ty+itemPad
   yy+=txt(e.title,bx,yy,fs,bw,{weight:600,leading:1.24})+4
   yy+=txt(e.description,bx,yy,fs*.9,bw,{leading:1.45})
   if(caseRef){
     txt('LINKED: CASE '+caseRef,bx,yy+5,small*.92,bw,{font:'Plex',color:accent,track:.055})
     roles.push({x:margin,y:ty,w:timelineW,h:rowH,id:e.id,caseId:e.caseId})
   }
   ty+=rowH+(i<2?2:0)
 }
 // Credentials and research stay below the chronology.
 ty+=24
 ty+=txt('Credentials & research',margin,ty,heading*.73,timelineW,{weight:600})+7
 for(const e of data.credentials){
   line(margin,ty,margin+timelineW,rule);ty+=12
   ty+=txt(e.label,margin,ty,small,timelineW,{font:'Plex',color:muted})
   ty+=txt(e.text,margin,ty+4,fs*.91,timelineW,{weight:500,leading:1.35})+4
   if(e.description)ty+=txt(e.description,margin,ty+4,fs*.9,timelineW,{leading:1.45})+4
   if(e.url&&e.linkLabel){
     const r=arrowLink(e.linkLabel,margin,ty+5,small+1,timelineW)
     links.push({id:e.id,x:margin,y:ty+3,w:Math.min(timelineW,r.w+4),h:r.h+6,url:e.url})
     ty+=r.h+7
   }
   ty+=12
 }
 const cy=mobile?ty+28:sectionY
 let sy=cy+txt('Selected work',caseX,cy,heading,caseW,{weight:700,leading:1.1})+12
 for(const [index,e] of data.cases.entries()){
   const pad=mobile?18:24,x=caseX+pad,cw=caseW-pad*2
   const ctx=e.number+' · '+e.context
   const titleSize=clamp(w*.0235,24,34)
   const ctxH=lines(ctx,cw,small,400,'Plex',.04).length*small*1.38
   const titleH=lines(e.title,cw,titleSize,700,'Grotesk',-.045).length*titleSize*1.12
   const cols=mobile?1:e.sections.length,colGap=mobile?0:16,colW=(cw-(cols-1)*colGap)/cols
   let secH=0
   for(let n=0;n<e.sections.length;n+=cols){
      let tallest=0
      for(let i=n;i<Math.min(n+cols,e.sections.length);i++){
        const s=e.sections[i]
        const lh=lines(s.label,colW,small,400,'Plex',.015).length*small*1.38
        const th=lines(s.text,colW,fs*.91,400).length*fs*.91*1.36
        tallest=Math.max(tallest,lh+5+th)
      }
      secH+=tallest+(mobile&&n+1<e.sections.length?11:0)
   }
   const cardH=pad*2+ctxH+12+titleH+15+secH+20+fs*1.38
   box(caseX,sy,caseW,cardH,index===0?white:paper,index===0?'#b94136':'#d9b7b6')
   let yy=sy+pad
   yy+=txt(ctx,x,yy,small,cw,{font:'Plex',color:accent,track:.04})+12
   yy+=txt(e.title,x,yy,titleSize,cw,{weight:700,track:-.045,leading:1.12})+15
   for(let n=0;n<e.sections.length;n+=cols){
      let maxH=0
      for(let i=n;i<Math.min(n+cols,e.sections.length);i++){
        const s=e.sections[i],xx=x+(i-n)*(colW+colGap)
        const a=txt(s.label,xx,yy,small,colW,{font:'Plex',color:muted,track:.025})
        const b=txt(s.text,xx,yy+a+5,fs*.91,colW,{leading:1.36})
        maxH=Math.max(maxH,a+5+b)
      }
      yy+=maxH+(mobile&&n+1<e.sections.length?11:0)
   }
   arrowLink('Read the case →',x,yy+17,fs*.92,cw)
   tiles.push({x:caseX,y:sy,w:caseW,h:cardH,id:e.id,caseId:e.id})
   sy+=cardH+16
 }
 const height=Math.max(h,Math.ceil(Math.max(ty,sy)+bottomBand+20))
 // Keep the text at display resolution without a phone-sized document
 // exceeding the maximum canvas dimension. Render only nearby strips.
 const dpr=mobile?Math.min(window.devicePixelRatio||1,2,Math.sqrt(1650000/(w*h))):
    Math.min(window.devicePixelRatio||1,1.75,Math.sqrt(5000000/(w*height)))
 const strips=new Map(),rows=mobile?Math.ceil(h*dpr):Math.ceil(height*dpr)
 function strip(index){
   if(!strips.has(index)){
     if(strips.size>=3){
       const oldest=strips.keys().next().value
       strips.get(oldest).width=0
       strips.delete(oldest)
     }
     const c=buffer(w*dpr,rows)
     c.scale(dpr,dpr);c.translate(0,-index*rows/dpr)
     paperFill(c,0,0,w,height)
     for(const op of ops)op(c)
     strips.set(index,c.canvas)
   }
   return strips.get(index)
 }
 return {strip,rows,dpr,height,overflow:height-h,roles,tiles,links,topBand,bottomBand}
}
// Render a scroll slice. Fixed masthead and navigation sit above an opaque strip,
// so text never collides with the logo or the gold cube during scrolling.
export function paintCvSlice(c,doc,frame,offset=0,y=0){
 const {w,h}=frame,{strip,rows,dpr,overflow,topBand,bottomBand}=doc
 const z=clamp(offset,0,overflow)
 const start=Math.round(z*dpr),end=start+Math.round(h*dpr)
 for(let pos=start;pos<end;){
   const local=pos%rows,n=Math.min(end-pos,rows-local)
   c.drawImage(strip(Math.floor(pos/rows)),0,local,w*dpr,n,0,y+(pos-start)/dpr,w,n/dpr)
   pos+=n
 }
 if(z>0)paperFill(c,0,y,w,topBand)
 paperFill(c,0,y+h-bottomBand,w,bottomBand)
}
