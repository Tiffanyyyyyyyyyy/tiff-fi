import {PerspectiveCamera, Scene, BufferGeometry, BufferAttribute, Points, PointsMaterial} from '../lib/three.core.min.js'
import {clamp, mix, smooth} from './camera.js'
import {glow,sprite,randomGenerator,buffer} from './light.js'

const colors=['#fbf6ec','#c6e5ff','#fcf6ea','#ff5abd','#5ff4ff','#ffdc5d','#8b98ff']
const lights=['255,224,182','89,172,255','255,245,231','255,35,154','0,229,239','255,176,22','99,85,255']
export function spaceFlight(frame,sky){
 const {w,h,portrait,unit}=frame
 const rng=randomGenerator(211)
 // Cache the distant gas and atmospheric scattering together, at a fixed focal depth.
 const cover=Math.max(w/sky.width,h/sky.height)
 const sw=sky.width*cover,sh=sky.height*cover
 const space=buffer(w,h)
 space.drawImage(sky,(w-sw)*(portrait?.772:.5),(h-sh)*.5,sw,sh)
 space.globalCompositeOperation='lighter'
 glow(space,w*(portrait?.49:.64),h*.444,830*unit,'8,55,68',.43)
 glow(space,w*.75,h*.77,494*unit,'118,8,116',.18)
 glow(space,w,h*.75,544*unit,'20,61,95',.22)
 const dome=space.canvas
 const count=portrait?820:1590
 const field=new Scene(),camera=new PerspectiveCamera(70,w/h,.1,4000)
 camera.updateProjectionMatrix()
 const lens=.5*h*camera.projectionMatrix.elements[5]
 const pos=new Float32Array(3*count),stars=[]
 for(let i=0;i<count;i++){
   const angle=rng()*6.283185,dist=(.027+.77*rng()**.77)*Math.max(.85,w/h)
   pos[i*3]=Math.cos(angle)*dist*1000
   pos[i*3+1]=Math.sin(angle)*dist*1000
   pos[i*3+2]=-rng()*1400
   stars.push({c:Math.floor(rng()*colors.length),m:rng()**3,s:rng()})
 }
 const g=new BufferGeometry()
 g.setAttribute('position',new BufferAttribute(pos,3))
 const dust=new Points(g,new PointsMaterial({size:2}))
 field.add(dust)
 return function render(ctx,shot){
   const {starX,starY,surge,clock,flow,lift,space,config,mx,my,turn}=shot
   const size=1.05+flow*.089
   ctx.drawImage(dome,w*(1-size)*.56+mx*unit*6,h*(1-size)*.5+my*unit*5,w*size,h*size)
   ctx.globalCompositeOperation='lighter'
   if(surge>.02)glow(ctx,starX,starY,440*unit,'15,45,62',.39*surge)
   const speed=surge*config.speed
   const distance=(flow*4850*config.speed+clock*4.7)
   camera.position.set(-mx*turn*13,my*turn*13,-distance)
   camera.rotation.z=.069*flow+.002*clock
   camera.updateMatrixWorld()
   const co=Math.cos(camera.rotation.z),si=Math.sin(camera.rotation.z)
   const focusX=mix(starX,w*.593,turn),focusY=mix(starY,h*.51,turn)
   const starAlpha=smooth(0,.65,space)
   for(let i=0;i<count;i++){
     const k=i*3,s=stars[i]
     const dz=1400-((1400+pos[k+2]-camera.position.z)%1400)
     const d=lens/Math.max(1,dz)
     const vx=pos[k]-camera.position.x,vy=pos[k+1]-camera.position.y
     const xx=d*(co*vx+si*vy),yy=d*(si*vx-co*vy),x=focusX+xx,y=focusY+yy
     const stretch=speed*config.trails*(.42+s.s*.61)
     const t=stretch*450/(dz+stretch*450)
     if(x-xx*t<-15||x-xx*t>w+15||y-yy*t<-15||y-yy*t>h+15)continue
     const radius=Math.hypot(xx,yy)
     const intensity=starAlpha*smooth(1400,1170,dz)*smooth(21*unit,112*unit,radius)
     const weight=portrait?.13+.87*smooth(.275,.444,y/h):smooth(.313,.527,x/w)*.86+.14
     const opacity=intensity*weight*clamp((.28+.84*s.s)*(.76+.24*Math.sin(clock*1.6+i*9)))
     if(opacity<.016)continue
     const side=Math.min(shot.cell*1.2,Math.max(1,(.56+3.15*s.m)*Math.min(3.2,d)*unit))
     if(t*radius>1.5){
       const x0=x-xx*t,y0=y-yy*t
       ctx.globalAlpha=opacity*.84
       ctx.strokeStyle=colors[s.c]
       ctx.lineWidth=Math.max(.64,side*.41)
       ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x,y);ctx.stroke()
       if(s.m>.47){
         ctx.lineWidth=Math.max(1,side*.95)
         ctx.globalAlpha=opacity*.24
         ctx.stroke()
       }
     }
     ctx.globalAlpha=opacity
     ctx.fillStyle=colors[s.c]
     ctx.fillRect(x-side*.5,y-side*.5,side,side)
     if(side>1.7&&s.m>.43)glow(ctx,x,y,side*4.75,lights[s.c],.42)
     if(s.m>.91&&s.s>.62&&speed<.5)sprite(ctx,x,y,side*1.47,colors[s.c])
   }
   ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'
 }
}
