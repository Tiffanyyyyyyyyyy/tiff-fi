import {smooth,clamp} from './camera.js'
import {glow,hash,buffer} from './light.js'
import {Vector3,BoxGeometry,Matrix4,OrthographicCamera} from '../lib/three.core.min.js'

export const loadImage=async url=>{
 const img=new Image()
 img.src=new URL('../assets/coast/'+url,import.meta.url)
 await img.decode()
 return img
}

export async function preparePalm(){
 const [bed,neon]=await Promise.all(['seabed.webp','palm-neon.webp'].map(loadImage))
 return {id:'hello',bed,neon}
}

export function palmLayout(frame){
 const {w,h,portrait}=frame
 // Both materials share a single frame of reference. Keep the fingertips
 // inside the narrowest screen and leave room for the contact heading.
 const width=portrait?Math.min(w*2.04,Math.max(w*1.06,h*.944)):Math.max(w,h*1.51)
 const height=width*941/1672
 const x=w*(portrait?.522:.674)
 const top=portrait||height<h?h-height:Math.min(0,Math.max(h-height,h*.516-height*.511))
 const left=Math.min(0,Math.max(w-width,x-width*.636))
 return {left,top,width,height,x:left+width*.636,y:top+height*.511,unit:width/1672}
}

function photograph(frame,bed){
 const {w,h}=frame
 const rect=palmLayout(frame)
 const {width,height,left,top}=rect
 const r=Math.min(1,Math.sqrt(1350000/(w*h)))
 const plate=buffer(w*r,h*r)
 plate.scale(r,r)
 const margin=plate.createLinearGradient(0,0,0,h)
 margin.addColorStop(0,'#000611');margin.addColorStop(1,'#00030a')
 plate.fillStyle=margin;plate.fillRect(0,0,w,h)
 plate.drawImage(bed,left,top,width,height)
 if(top>0){
    const blend=plate.createLinearGradient(0,top-1,0,top+h*.12)
    blend.addColorStop(0,'#000611');blend.addColorStop(1,'#00061100')
    plate.fillStyle=blend;plate.fillRect(0,0,w,top+h*.12)
 }
 return {frame,bed,plate:plate.canvas,...rect}
}

// A low resolution mask carries the wave through the skin. Classify only
// once per pair of materials. The cube and seabed stay on the original plate.
const materialCache=new WeakMap()
function materialFor(bed,neon){
 if(materialCache.has(bed))return materialCache.get(bed)
 const x0=637,y0=278,cols=115,rows=63,side=9
 const width=cols*side,height=rows*side
 const mask=buffer(cols,rows,true)
 function sample(image,dx=0,dy=0){
   mask.drawImage(image,x0-dx,y0-dy,width,height,0,0,cols,rows)
   return mask.getImageData(0,0,cols,rows).data
 }
 const a=sample(bed),b=sample(neon,2.3,-2.95)
 const alpha=mask.createImageData(cols,rows)
 const layer=buffer(width,height)
 const center=new Vector3(1064,539,35),cells=[]
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const p=4*(j*cols+i)
    const x=x0+(i+.5)*side,y=y0+(j+.5)*side
    if(y>827||y>710&&x<1346)continue
    const diff=Math.max(Math.abs(b[p]-a[p]),Math.abs(b[p+1]-a[p+1]),Math.abs(b[p+2]-a[p+2]))
    if(diff<7)continue
    const seed=hash(i*723+j*43)
    const position=new Vector3(x,y,35+45*Math.sin(x*.007+y*.005)+6*Math.cos(y*.045))
    const d=position.distanceTo(center)
    const phase=(d*.88+Math.sin(y*.028+x*.004)*9+(seed-.5)*87+Math.cos(y*.04)*17)/594
    cells.push({p,position,phase,seed,strength:clamp((diff-6)/18)})
 }
 const camera=new OrthographicCamera(x0,x0+width,y0,y0+height,1,1500)
 camera.position.z=920;camera.updateMatrixWorld()
 const box=new BoxGeometry(8.4,8.4,8.4)
 const light=new Vector3(-.21,-.67,.79).normalize()
 const spot=new Vector3(),normal=new Vector3(),r=new Matrix4(),s=new Matrix4()
 function spark(cell,f){
    const {position,seed,strength}=cell
    const wave=Math.sin(f*Math.PI)
    r.makeRotationY(.69*wave*(seed-.5)).multiply(s.makeRotationX(.57*wave))
    const size=(.75+.25*seed)*wave**.6
    if(seed>.77)glow(layer,position.x-x0,position.y-y0,12+17*seed,'255,118,38',.46*wave*strength)
    for(let face=0;face<24;face+=4){
      normal.fromBufferAttribute(box.attributes.normal,face).transformDirection(r)
      if(normal.z<.06)continue
      const brightness=.3+.65*Math.max(0,normal.dot(light))
      layer.fillStyle='rgba(255,'+Math.floor(102+brightness*142)+','+Math.floor(53+brightness*90)+','+wave*strength*brightness*.64+')'
      layer.beginPath()
      for(const v of [0,1,3,2]){
        spot.fromBufferAttribute(box.attributes.position,face+v).applyMatrix4(r).multiplyScalar(size).add(position).project(camera)
        layer.lineTo((spot.x+1)*width*.5,(1-spot.y)*height*.5)
      }
      layer.closePath();layer.fill()
    }
 }
 let previous=-1
 function paint(ctx,end,q,opacity){
   if(q>=1)return
   if(q!==previous){
     previous=q
     const speed=.012+q*1.24
     const sparks=[]
     for(const cell of cells){
       const distance=speed-cell.phase
       alpha.data[cell.p+3]=255*cell.strength*(1-smooth(-.057,.085,distance))
       if(Math.abs(distance)<.086&&cell.seed>.45&&q>.014&&q<.98)sparks.push([cell,(distance+.086)/.172])
     }
     mask.putImageData(alpha,0,0)
     layer.clearRect(0,0,width,height)
     layer.save()
     layer.drawImage(neon,2.3-x0,-2.95-y0)
     layer.globalCompositeOperation='destination-in'
     layer.imageSmoothingEnabled=false
     layer.drawImage(mask.canvas,0,0,width,height)
     layer.globalCompositeOperation='lighter'
     for(const [cell,f] of sparks)spark(cell,f)
     layer.globalCompositeOperation='destination-out'
     layer.translate(-x0,-y0)
     layer.fillStyle='#fff'
     layer.beginPath()
     for(const [x,y] of [[979,429],[1060,404],[1149,424],[1149,529],[1068,561],[979,535]])layer.lineTo(x,y)
     layer.closePath();layer.fill()
     layer.restore()
   }
   ctx.save();ctx.globalAlpha=opacity
   ctx.translate(end.left,end.top);ctx.scale(end.unit,end.unit)
   ctx.drawImage(layer.canvas,x0,y0);ctx.restore()
 }
 materialCache.set(bed,paint)
 return paint
}

export function fromDepth(scene,bed,clock,entry=1,neon,material=1,still=false){
 const {ctx,frame,config}=scene,{w,h}=frame
 if(scene.ending?.frame!==frame||scene.ending.bed!==bed)scene.ending=photograph(frame,bed)
 const end=scene.ending,{x,y,unit}=end
 ctx.save()
 if(!still&&entry<1){
   ctx.translate(0,h*.37*(1-entry))
   ctx.fillStyle='#000611';ctx.globalAlpha=entry;ctx.fillRect(0,-h,w,h)
 }
 ctx.globalAlpha=entry
 ctx.drawImage(end.plate,0,0,w,h)
 if(!still&&neon&&material<1)materialFor(bed,neon)(ctx,end,material,entry)
 ctx.globalCompositeOperation='lighter'
 ctx.globalAlpha=entry*clamp(config.ember)
 glow(ctx,x,y,374*unit,'255,104,11',(.095+.062*Math.sin(clock*1.08)+.103*Math.sin(Math.PI*material))*config.ember)
 glow(ctx,x,y+273*unit,257*unit,'255,160,47',.17*config.ember,.092)
 for(let i=0;i<140;i++){
   const d=hash(i*77+6),a=i*2.4
   const dx=Math.sin(a)*(68+584*d)+11*Math.cos(clock*.19+i)
   const dy=Math.cos(a)*(70+341*d)-14*Math.sin(clock*.17+i)
   const size=unit*(.8+hash(i+19)*2.5)
   ctx.globalAlpha=clamp((1-d)*(.45+.41*Math.sin(clock*.56+i))*entry*config.ember)
   ctx.fillStyle='#ffb146'
   ctx.fillRect(x+dx*unit,y+dy*unit,size,size)
   if(i%5===0)glow(ctx,x+dx*unit,y+dy*unit,7*unit,'255,143,61',.82)
 }
 ctx.restore()
}
