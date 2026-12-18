import {glow,hash} from '../../light.js'
import {placement} from './cues.js'
import {dust} from './sea.js'

const lights=['25,255,205','99,155,255','200,75,248','248,161,58']
const inks=['#aaffec','#b2d7ff','#ebc0ff','#ffda86']


function current(c,frame,t,level,drift,opacity,near){
 const {w,h,unit,portrait}=frame
 const count=portrait?56:107
 c.save();c.globalCompositeOperation='lighter'
 for(let i=1;i<=count;i++){
   const seed=hash(i*367),d=hash(i+31)
   const phase=hash(i*258)-level*(near?1.6:.45)*drift-t*(.002+seed*.006)
   const f=phase-Math.floor(phase)
   const x=w*(hash(i*47)+.026*Math.cos(t*.24+i)),y=h*f
   const size=unit*(near?1.7+13*d**5:.65+d*3)
   c.globalAlpha=opacity*(.24+.57*seed)*Math.sin(f*Math.PI)**.54
   const color=i%5?'50,191,251':'228,174,255'
   if(near&&i%7===0){
      const angle=t*.15+i*3
      c.save();c.translate(x,y);c.rotate(angle)
      c.beginPath();c.moveTo(-size*1.5,-size*.4);c.lineTo(size*1.9,-size*.31)
      c.lineTo(size*.12,size);c.closePath()
      c.fillStyle='#68c2ee46';c.fill();c.strokeStyle='#9ccffe66';c.lineWidth=.6;c.stroke();c.restore()
   }
   glow(c,x,y,size*(near?3.8:6),color,near?.38:.56)
   if(d<.86){
     c.fillStyle=i%5?'#bdfff8':'#ffe5f7';c.fillRect(x,y,size*.48,size*.45)
   }
 }
 c.restore()
}

// A sparse current curves around an installation. Its near and far sections
// pass on opposite sides of the sculpture, at different scroll speeds.
function eddy(c,rgb,ink,t,offset,front){
 c.save();c.globalCompositeOperation='lighter'
 for(let i=0;i<244;i++){
    const k=hash(i*311),a=i*2.4+t*(.048+k*.065)
    if((Math.sin(a)>0)!==front)continue
    const radius=202+k*123
    const v=Math.sin(a)*radius*.325+Math.cos(a*2+t*.18)*17+offset
    const x=Math.cos(a)*radius
    const y=v+(hash(i+42)-.5)*86
    const size=.7+2.8*hash(i*238)**4
    c.save()
    c.globalAlpha*=.25+.67*hash(i*141)
    if(size>1.83)glow(c,x,y,size*5.6,rgb,.74)
    c.fillStyle=ink;c.fillRect(x,y,size,size)
    c.restore()
 }
 c.restore()
}

function backdrop(c,scene,deep,t,q){
 const {frame,config}=scene,{w,h,portrait}=frame
 const height=h*(portrait?1.25:1.79)
 const width=Math.max(w,height*deep.width/deep.height)
 c.save()
 c.fillStyle='#010819';c.fillRect(0,0,w,h)
 c.drawImage(deep,(w-width)*.5,-height*((portrait?.025:.044)+.016*q),width,height)
 const fade=c.createLinearGradient(0,0,0,h)
 fade.addColorStop(0,'#010c1b48');fade.addColorStop(.25,'#000a2032')
 fade.addColorStop(.53,'#0a06376e');fade.addColorStop(.87,'#03011ab7');fade.addColorStop(1,'#010418ea')
 c.fillStyle=fade;c.fillRect(0,0,w,h)
 c.globalCompositeOperation='lighter'
 const g=c.createLinearGradient(0,-.05*h,0,h*.84)
 g.addColorStop(0,'#65dbda');g.addColorStop(1,'#55bab900')
 c.fillStyle=g
 for(let i=0;i<30;i++){
   const x=w*(.08+.84*hash(18+i)),dx=(x-w*.51)*.72+h*Math.sin(.22*t+i)*.044
   const size=h*(.005+.065*hash(62*i+128))
   c.globalAlpha=(.007+.037*hash(i*120+2))*(.74+.22*Math.sin(.23*t+i))*config.beams
   c.beginPath();c.moveTo(x,-h*.05);c.lineTo(x+.4*size,-h*.05)
   c.lineTo(x+dx+size*1.7,h*.89);c.lineTo(x+dx,h*.89);c.fill()
 }
 c.restore()
 dust(c,scene,t,1.7+q*.12,.32)
 current(c,frame,t,1.7+q*.32,1,.61*config.motes,false)
}

function filament(c,frame,t,q,gain){
 const {w,h,portrait:m,unit}=frame
 c.save();c.globalCompositeOperation='lighter'
 for(let i=0;i<300;i++){
    const z=hash(i*139),j=hash(i*81),u=(i/300+t*.016+.125*q+2)%1
    const d=.048*(2*j-1)*(.5+1.5*z)
    const y=m?h*(.285+u*.51+d*.43):h*(.43-.097*Math.sin((u-.25)*6.2+t*.14)+d-.056*q)
    const x=m?w*(.5-.271*Math.cos(u*6.26)+d):w*(.05+.9*u)
    const r=(.3+1.9*hash(i*255+25)**5)*unit
    c.globalAlpha=Math.min(1,(.2+.47*j)*Math.sin(Math.PI*u)**.6*gain)
    c.fillStyle=u<.35?'#65fff8':u<.6?'#8ed7ff':'#d3afef'
    c.fillRect(x,y,r,r)
    if(r>1.5*unit)glow(c,x,y,r*8,lights[Math.floor(3*u)],.58)
 }
 c.restore()
}

function objects(c,scene,t,stage,still,projects){
 const {frame,config,pointer}=scene
 const q=stage.drift*config.drift
 const mx=still?0:pointer.x*config.parallax
 const my=still?0:pointer.y*config.parallax
 filament(c,frame,t,q+stage.exit*3,config.motes)
 for(let i=0;i<lights.length;i++){
   const {x,y,k,scale}=placement(frame,i,stage,config.drift)
   const bx=still?0:(Math.cos(.37*t+1.97*i)*(frame.portrait?2:7)+mx*(8-3*i))*k
   const by=still?0:(Math.sin(t*.7+1.76*i)*(frame.portrait?3:7)+my*(8-3*i))*k
   const rgb=lights[i]
   c.save();c.translate(x+bx,y+by);c.scale(scale,scale)
   c.globalCompositeOperation='lighter'
   glow(c,0,-92,512,rgb,.26*config.beams,1.24);glow(c,0,25,352,rgb,.32)
   for(let j=0;j<6;j++){
     const width=18+hash(89*j)*72
     glow(c,-142+58*j+22*Math.sin(.22*t+j),-210,width,rgb,.064*config.beams,559/width)
   }
   c.globalCompositeOperation='source-over'
   c.save();c.rotate(-.22+i*.153);eddy(c,rgb,inks[i],t,q*42,false);c.restore()
   // Each quadrant is an approved miniature. Sample directly from the transparent sheet.
   const sw=projects.naturalWidth/2,sh=projects.naturalHeight/2
   c.imageSmoothingEnabled=true
   c.drawImage(projects,(i%2)*sw,Math.floor(i/2)*sh,sw,sh,-250,-250,500,500)
   c.save();c.globalAlpha*=.5;c.rotate(-.22+i*.153);eddy(c,rgb,inks[i],t,-q*44,true);c.restore()
   c.restore()
 }
 current(c,frame,t,1.7+.12*q+.6*stage.exit,1,.46*config.motes,true)
}

// Render directly when settled. Intermediate composites use a bounded layer
// only while crossing the waterline or leaving the installations.
export function gallery(c,scene,deep,t,stage,still,layer,projects){
 const {w,h}=scene.frame
 const q=stage.drift*scene.config.drift
 const alpha=1-stage.water
 if(alpha<=0)return
 const target=alpha<1?layer:c
 backdrop(target,scene,deep,t,q)
 if(still||stage.visible>=1)objects(target,scene,t,stage,still,projects)
 if(alpha<1){
   c.save();c.globalAlpha=alpha;c.drawImage(layer.canvas,0,0,w,h);c.restore()
 }
 if(!still&&stage.visible>0&&stage.visible<1){
   layer.clearRect(0,0,w,h)
   objects(layer,scene,t,stage,still,projects)
   c.save();c.globalAlpha=stage.visible;c.drawImage(layer.canvas,0,0,w,h);c.restore()
 }
}
