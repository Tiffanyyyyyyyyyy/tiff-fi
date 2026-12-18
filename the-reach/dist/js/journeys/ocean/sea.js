import {hash,glow,buffer} from '../../light.js'
import {smooth,clamp,mix} from '../../camera.js'
import {PerspectiveCamera,Vector3} from '../../../lib/three.core.min.js'
import {noise} from '../../planet.js'

// Rays through the lower part of the camera intersect the ocean at different
// distances. Fresnel and the slope of the swell determine which part of the
// luminous sky each sample sees. A small reflection buffer bounds fill cost.
export class Surface {
 constructor(frame){
   const {w,h,portrait}=frame
   this.reflection=buffer(206,100,true)
   this.camera=new PerspectiveCamera(67,w/h,.02,4000)
   this.camAxis=new Vector3()
   this.m=portrait?178:354;this.n=portrait?149:140
   this.water=buffer(this.m,this.n)
   this.pixels=this.water.createImageData(this.m,this.n)
 }
 draw(ctx,frame,sky,t,tilt,sink,height,planet,mirror){
   const {w,h}=frame
   const {m,n,reflection:ref,camera,camAxis,pixels}=this,a=pixels.data
   camera.position.y=.12+1.32*(1-sink)+4.2*(1-tilt)**2.5
   const lens=h*.5*camera.projectionMatrix.elements[5]
   camera.rotation.x=Math.atan2(height-h*.5,lens)
   camera.updateMatrixWorld();camera.getWorldDirection(camAxis)
   const top=Math.max(0,height)
   const size=h-top
   const reflected=smooth(0,.37,height/h)
   if(reflected>0){
     ref.drawImage(sky,0,0,206,100)
     this.image=ref.getImageData(0,0,206,100).data
   }
   const image=this.image
   for(let j=0,k=0;j<n;j++){
     const v=(j+.5)/n,y=top+v*size
     const depth=Math.min(175,lens*camera.position.y/Math.max(1,y-height))
     const worldZ=depth*(-camAxis.z)
     const z=Math.log(1+worldZ)*20-t*.83
     const scale=depth*.014
     const crest=Math.sin(z*1.7+t*1.45)
     const reflectedY=height/h-(y-height)*1.68/h
     const ripples=Math.sqrt(v)*(.58+Math.max(0,height/h))
     for(let i=0;i<m;i++,k+=4){
       const u=i/m,x=(u-.5)*w*scale
       const wave=noise(x*.44+t*.37,z+1.6*noise(x*.18,z*.44+t))
       const chop=noise(x*1.6+t*.4,z*4.5+3.4*wave-t*.57)
       const slope=(wave-.5)*1.58+(chop-.5)*.69+crest*.15
       const sy0=reflectedY*100+slope*(15+31*ripples)
       const sy=Math.max(0,Math.min(height/h*100-1,sy0))
       const sx=clamp(u+(chop-.5)*.064*ripples)
       const l=((sy|0)*206+(sx*205|0))*4
       const sparkle=Math.max(0,chop*.91+.1*crest+wave*.51-.91)**2
       const f=reflected>0?(.18+.75*chop+.3*slope)*(.95-.18*v)*reflected*smooth(0,9,sy0)*(1+Math.max(0,(image[l]-image[l+1]*.6)/82)):0
       const silver=sparkle*141+wave*10
       a[k]=3+(f?image[l]*f:0)+silver*.38
       a[k+1]=17+(1-v)*19+(1-tilt)*34+(f?image[l+1]*f:0)+silver*1.75
       a[k+2]=27+(1-v)*18+(1-tilt)*78+(f?image[l+2]*f:0)+silver*1.89
       a[k+3]=255
     }
   }
   this.water.putImageData(pixels,0,0)
   ctx.save()
   if(mirror>0&&height>0)this.mirror(ctx,sky,frame,t,height,planet,mirror*smooth(.4,.97,tilt))
   ctx.globalAlpha=mix(.18,.46,tilt)
   ctx.globalCompositeOperation='screen'
   ctx.drawImage(this.water.canvas,0,top,w,size)
   ctx.restore()
 }
 mirror(ctx,sky,frame,t,height,planet,amount){
   const {w,h,unit}=frame,{x,r}=planet
   const span=Math.min(h-height,r*1.72)
   if(amount<.01||span<3)return
   // A second, coherent part of the reflection preserves the inverted limb.
   // Sample the actual sky and compress it toward the vanishing point.
   ctx.save()
   const step=Math.max(1,Math.round(h/396))
   ctx.beginPath();ctx.rect(0,height,w,h-height);ctx.clip()
   for(let j=0;j<span;j+=step){
      const d=j/span
      const roll=noise(j*.088-t*.62,t*.46)-.5
      const fine=noise(j*.71+t*.65,t*.43)-.5
      const bend=(roll*.75+fine*.27)*(.06+.211*d)
      const sample=height-j*1.47-bend*r*.84
      const sx=0
      const off=(roll+fine)*r*(.033+.204*d)
      if(sample<2*step) continue
      const fresnel=smooth(.0,14,sample)*(.76-.34*d+.72*fine)*smooth(0,.057,d)*(1-smooth(.79,1,d))
      ctx.globalAlpha=clamp(fresnel*amount)
      ctx.drawImage(sky,sx,sample-2*step,w,step*2,off+sx,height+j,w,step+.49)
      if(fine>.32){
        ctx.globalAlpha=clamp(.23*amount*(1-d))
        ctx.fillStyle='#70f6ff';ctx.fillRect(x-r*.85+roll*r,height+j,1.19*r,Math.max(.7,unit))
      }
   }
   ctx.restore()
 }
}

export function split(frame,y,time,gain){
 const {w,h}=frame
 const amp=h*.033*gain
 const wave=x=>y+amp*(.65*Math.cos(x*.011+time*1.46)+.88*Math.sin(x*.005-time*1.15)+.29*Math.sin(x*.032+time*1.51)+.11*Math.cos(x*.091-time))
 const points=[]
 for(let x=-4;x<w+8;x+=4)points.push([x,wave(x)])
 return points
}

export function trace(ctx,points){
 ctx.beginPath()
 for(const [x,y] of points)ctx.lineTo(x,y)
}

export function meniscus(ctx,frame,points,source,t){
 const {w,h,unit}=frame
 const band=Math.max(10,unit*28)
 const sx=source.width/w,sy=source.height/h
 // Narrow columns show only reflected and refracted light at the air/water
 // boundary. The rest of the frame is untouched by the lens effect.
 ctx.save()
 for(let i=1;i<points.length-1;i++){
   const [x,y]=points[i]
   if(y>h+band||y<-band)continue
   const slope=(points[i+1][1]-points[i-1][1])/8
   const x0=Math.max(0,Math.min(w-5,x+slope*18))
   const size=band*(.68+.3*Math.cos(.02*x+t))
   ctx.globalAlpha=.64
   ctx.drawImage(source,x0*sx,Math.max(0,Math.min(h-band*3,y-2.8*band))*sy,5*sx,band*3*sy,x,y-size*.38,4.4,size)
 }
 for(const [thickness,alpha,color,dy] of [[34,.26,'#01242f',7],[16,.48,'#00141d',4],[7,.53,'#39b8be',-3],[2,.73,'#b9fffa',-5],[1,.35,'#02dedc',5]]){
   ctx.save();ctx.translate(0,dy*unit)
   ctx.globalAlpha=alpha;ctx.lineWidth=Math.max(1,thickness*unit)
   ctx.strokeStyle=color;ctx.lineJoin='round';trace(ctx,points);ctx.stroke()
   ctx.restore()
 }
 ctx.restore()
}

export function under(ctx,scene,below,t,level,dark,seam){
 const {w,h,portrait,unit}=scene.frame
 const {config}=scene
 ctx.fillStyle='#010410';ctx.fillRect(0,0,w,h)
 const surface=1-smooth(1.04,2.37,level)
 const shaft=(1-smooth(1.35,3.56,level))*.8
 const scale=Math.max(w/below.width,h/below.height*(portrait?.82:1))
 const tx=(w-scale*below.width)*.5
 const ty=Math.max(0,seam)-h*(.042+.57*smooth(.92,2.26,level))
 const lower=h*(.82+.48*surface)
 const sea=ctx.createLinearGradient(0,0,0,lower)
 const fade=clamp(1-dark)*(.29+.71*smooth(1,2.6,level))
 const a=v=>Math.round(v*fade)
 sea.addColorStop(0,'rgb(1,'+a(95)+','+a(136)+')')
 sea.addColorStop(.43,'rgb(0,'+a(33)+','+a(68)+')')
 sea.addColorStop(1,'#010410')
 ctx.fillStyle=sea;ctx.fillRect(0,0,w,h)
 if(surface>0){
   ctx.save()
   ctx.globalAlpha=surface
   ctx.globalCompositeOperation='screen'
   ctx.drawImage(below,tx,ty,below.width*scale,below.height*scale)
   ctx.restore()
 }
 if(shaft>0){
    ctx.save()
    ctx.globalCompositeOperation='lighter'
    const source=Math.max(-h*.27,ty+.044*h),origin=w*.46
    const g=ctx.createLinearGradient(0,source,0,source+h*.9)
    g.addColorStop(0,'#34edfc');g.addColorStop(.54,'#06a2ce65');g.addColorStop(1,'#006f9800')
    ctx.fillStyle=g
    for(let i=0;i<41;i++){
      const f=hash(i*71+9),d=hash(i*311+9)
      const start=origin+(f-.5)*w*.85+17*Math.cos(t*.17+i)
      const end=origin+(start-origin)*2.47-h*(.21+.063*Math.sin(i+t*.43))
      const size=w*(.006+d*.089)
      ctx.globalAlpha=shaft*config.beams*(.01+.058*d)*(.64+.36*Math.sin(t*.47+i*3.2))
      ctx.beginPath();ctx.moveTo(start,source);ctx.lineTo(start+.37*size,source)
      ctx.lineTo(end+size*1.55,source+h);ctx.lineTo(end,source+h);ctx.fill()
    }
    ctx.restore()
 }
 if(dark>0){
    ctx.save()
    ctx.globalCompositeOperation='lighter'
    const g=smooth(0,.21,dark)*(1-smooth(.62,1,dark))
    glow(ctx,w*(.53+.23*Math.sin(level)),h*(.48-.49*dark),h*.69,'0,69,148',g*.57,1.3)
    glow(ctx,w*.17,h*(.84-.49*dark),h*.65,'35,11,86',g*.46)
    ctx.restore()
 }
 dust(ctx,scene,t,level,dark)
}

export function dust(ctx,scene,t,level,dark){
 const {w,h,portrait,unit}=scene.frame
 const {motes}=scene.config
 const count=(portrait?294:731)*motes
 ctx.save()
 ctx.globalCompositeOperation='lighter'
 for(let i=1;i<count;i++){
   const f=hash(i+14),size=hash(i*461)
   const bright=hash(i*314+227)
   if(bright<dark*.35)continue
   const u=(hash(i*29)+Math.cos(i*4+t*.19)*.012+1)%1
   const v=(hash(i*111)-t*(.002+.011*f)-level*(.18+1.12*size**3)+73)%1
   const x=u*w,y=v*h
   const r=(.47+3.82*size**4)*unit
   ctx.globalAlpha=(.12+.58*bright)*(.73+.24*Math.cos(i+t*.74))*(1-.64*dark)
   ctx.fillStyle=f>.32?'#99eeee':'#87aaef'
   if(size>.96){glow(ctx,x,y,r*3.5,'77,204,244',.99);ctx.fillRect(x,y,r*.5,r*.5)}
   else if(size>.84&&f>.84){
      ctx.strokeStyle='#a1eaf4';ctx.lineWidth=.66
      ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke()
   }else ctx.fillRect(x,y,r,r)
 }
 ctx.restore()
}
