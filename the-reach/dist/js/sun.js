import {smooth,clamp} from './camera.js'
import {hash,glow,sprite} from './light.js'

const heat=['#fb681a','#ff8e0f','#ffb914','#ffd621','#ffed49','#fffa85','#ffffd2']
function pixelSun(ctx,s){
 const {starX:x,starY:y,cell,clock}=s
 const radius=s.sunRadius
 const step=cell*(.62+.38*smooth(25,54,radius))
 const span=1.08*radius
 const left=Math.floor((x-span)/step),right=Math.ceil((x+span)/step)
 const top=Math.floor((y-span)/step),bottom=Math.ceil((y+span)/step)
 for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
   const dx=(i+.5)*step-x,dy=(j+.5)*step-y
   const r=Math.hypot(dx,dy)/radius
   const f=hash(i*521-j*131)
   if(r>1.022+f*.032)continue
   const line=dy/radius
   const ripple=Math.sin(13*r+2*clock+Math.sin(line*10+clock)*2+dx/radius*6)*.084
   const k=clamp(1.06-.73*(r**2)-line*.25+ripple+(f-.5)*.31)
   ctx.fillStyle=heat[Math.min(6,Math.floor(k*6))]
   const size=step+.44
   ctx.fillRect(i*step-.5,j*step-.5,size,size)
 }
}

export function solar(ctx,s){
 const {p,clock,starX:x,starY:y,sunRadius,config,flash,frame,cell}=s
 const {unit}=frame,fade=smooth(.145,.223,p)*(s.attenuation??1),beam=config.glow*fade
 if(fade<=0)return
 const rad=sunRadius
 ctx.globalCompositeOperation='lighter'
 const amount=(.5+.12*s.pulse+flash*.47)*beam
 glow(ctx,x,y,rad*5.7,'255,83,7',amount*.36)
 glow(ctx,x,y,rad*3.04,'255,154,0',amount*.76)
 glow(ctx,x,y,rad*1.92,'255,173,7',beam*.77)
 glow(ctx,x,y,rad*6.7,'255,138,16',beam*(.25+flash*.5),.037)
 if(flash>.01)glow(ctx,x,y,rad*4,'255,225,73',beam*flash*.55)
 for(let i=0;i<145;i++){
   const v=hash(i),seed=hash(i*67+44),phase=(clock*(.08+seed*.32)+v)%1
   const a=i*2.4+clock*.1*v
   const dist=rad*(.97+phase*(.23+seed*1.24)+flash*.68)
   const dx=Math.cos(a)*dist,dy=Math.sin(a)*dist
   ctx.globalAlpha=clamp((.46+v)*Math.sin(phase*Math.PI)*fade)
   const sz=(.14+.58*v)*cell*(1-.66*phase)
   ctx.fillStyle=seed>.42?'#ffe258':'#ff9f27'
   ctx.fillRect(x+dx,y+dy,sz,sz)
   if(i%8===0)glow(ctx,x+dx,y+dy,sz*4,'255,192,30',.45)
   if(i%23===0)sprite(ctx,x+dx,y+dy,sz*1.4,'#fff5b2')
 }
 ctx.globalCompositeOperation='source-over'
 ctx.globalAlpha=fade
 pixelSun(ctx,s)
 ctx.globalAlpha=1
 ctx.globalCompositeOperation='lighter'
 glow(ctx,x,y,rad*1.26,'255,205,51',beam*(.17+.43*flash))
 glow(ctx,x-rad*.3,y-rad*.72,rad*.36,'255,236,99',.39*beam)
 ctx.globalCompositeOperation='source-over'
}
