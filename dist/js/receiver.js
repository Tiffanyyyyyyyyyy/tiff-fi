import * as T from '../lib/three.core.min.js'
import {smooth} from './camera.js'
import {glow,hash,buffer} from './light.js'
import {palmLayout,fromDepth} from './ending.js'

function poly(c,points,col){c.beginPath();for(let p of points)c.lineTo(...p);c.closePath();c.fillStyle=col;c.fill()}
function grad(c,x,y,x1,y1,colors){const g=c.createLinearGradient(x,y,x1,y1);for(let [p,v] of colors)g.addColorStop(p,v);return g}
const block=new T.BoxGeometry(2,2,2),point=new T.Vector3(),normal=new T.Vector3()

export function cube(c,x,y,scale,theta,pitch,light=1){
   const r=new T.Matrix4().makeRotationX(pitch).multiply(new T.Matrix4().makeRotationY(theta))
   c.save();c.translate(x,y)
   c.globalCompositeOperation='lighter'
   glow(c,0,0,scale*6,'255,118,6',.12+.27*light)
   glow(c,0,0,scale*2.5,'255,187,35',.37*light)
   c.globalCompositeOperation='source-over'
   for(let i=0;i<24;i+=4){
     normal.fromBufferAttribute(block.attributes.normal,i).transformDirection(r)
     if(normal.z<.001)continue
     let path=[]
     for(let j of [0,1,3,2]){
       point.fromBufferAttribute(block.attributes.position,i+j).applyMatrix4(r).multiplyScalar(scale)
       path.push([point.x,-point.y])
     }
     const up=normal.y>.75
     const col=up?grad(c,0,-scale*1.65,0,-scale*.57,[[0,'#fff079'],[1,'#fffccd']]):
     normal.x<0?grad(c,-scale,-scale*.43,0,scale,[[0,'#fda400'],[1,'#ffda27']]):
       grad(c,scale*.1,-scale*.63,scale*1.3,scale,[[0,'#ffad04'],[.5,'#bf6101'],[1,'#ffb70a']])
     poly(c,path,col);c.strokeStyle=up?'#fff5a5':'#ffdc49';c.lineWidth=1.1;c.stroke()
   }
   c.restore()
 }

const outline=('M674 387 Q684 356 728 365 Q750 346 798 377 L823 405 L871 435 Q922 473 982 479 L1081 481 Q1150 473 1170 451 Q1151 423 1112 406 C1069 380 1048 349 1064 315 Q1076 292 1098 307 L1161 354 C1199 387 1214 394 1268 416 C1309 440 1354 465 1362 520 C1382 540 1432 565 1495 589 Q1583 634 1672 659 L1672 816 Q1513 805 1446 771 Q1355 709 1260 675 Q1205 655 1060 639 Q948 640 841 575 L784 517 L694 423 L701 415 Z')

// Build one sample per visible prism, with the light source removed. The
// incoming object stays independent until it reaches the skin photograph.
const side=10,ox=660,oy=290,cols=102,rows=54
const color=(r,g,b)=>'rgb('+Math.round(r)+' '+Math.round(g)+' '+Math.round(b)+')'
function makePalm(neon){
 const mask=buffer(cols,rows,true),face=buffer(cols*side,rows*side)
 const path=new Path2D(outline)
 mask.save();mask.scale(1/side,1/side);mask.translate(-ox,-oy)
 mask.clip(path)
 mask.drawImage(neon,1.8,-3.1)
 mask.restore()
 const data=mask.getImageData(0,0,cols,rows).data,cells=[]
 const center=new T.Vector3(1063,537,35)
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const p=4*(j*cols+i)
   if(data[p+3]<94)continue
   const x=ox+(i+.5)*side,y=oy+(j+.5)*side
   const seed=hash(p+731),jitter=hash(p*317)
   const position=new T.Vector3(x,y,39+29*Math.cos(y*.036)+18*Math.cos(x*.037))
   const phase=(position.distanceTo(center)+Math.sin(y*.032+x*.003)*16+(seed-.5)*88)/616
   let r=data[p],g=data[p+1],b=data[p+2]
   if((x>974&&x<1153&&y<572)||(r>190&&g>85&&b<112)){
     r=143+89*seed;g=12+26*jitter;b=64+78*jitter
   }
   const k=.86+.52*seed
   r=Math.min(255,r*k+14);g=Math.min(255,g*k);b=Math.min(255,b*k+23)
   cells.push({x,y,seed,jitter,phase,p,r,g,b,z:position.z})
   const left=i*side,top=j*side
   face.fillStyle=color(r*.51,g*.51,b*.47);face.fillRect(left,top,side,side)
   face.fillStyle=color(r,g,b);face.fillRect(left+.6,top+1.9,8.7,7.6)
   face.fillStyle=color(r*1.28+18,g*1.16+9,b*1.27+14)
   face.fillRect(left+1,top,8.5,1.8)
   if(data[p-cols*4+3]<64){
     face.fillStyle='#75ffff';face.fillRect(left,top,side,2.5)
   }
 }
 cells.sort((a,b)=>a.z-b.z)
 return {cells,face:face.canvas,mask}
}

export class Receiver {
 constructor(neon,skin,sky){
   this.neon=neon;this.skin=skin;this.sky=sky
 }
 resize(frame){
   this.frame=frame;this.end=palmLayout(frame)
 }
 init(){
   if(this.cells)return
   Object.assign(this,makePalm(this.neon))
   this.masked=buffer(cols*side,rows*side)
   this.alpha=this.mask.createImageData(cols,rows)
 }
 background(scene,opacity=1){
   const {ctx,frame:{w,h}}=scene
   const {left,top,width,height}=this.end
   ctx.save()
   ctx.globalAlpha=opacity
   if(this.sky)this.back=this.sky
   if(!this.back){
     // The seabed remains dark until the beacon is close to the sand.
     const back=buffer(1008,567)
     back.fillStyle='#000711';back.fillRect(0,0,1008,567)
     back.drawImage(this.skin,0,0,590,941,0,0,1008,567)
     back.drawImage(this.skin,0,724,1332,217,0,436,1008,131)
     this.back=back.canvas
   }
   if(top>0){
     ctx.fillStyle='#000611';ctx.fillRect(0,0,w,top+1)
   }
   ctx.drawImage(this.back,left,top,width,height)
   if(top>0){
     ctx.fillStyle=grad(ctx,0,top,0,top+.12*h,[[0,'#000611'],[1,'#00061100']])
     ctx.fillRect(0,top,w,.12*h)
   }
   ctx.restore()
 }
 // Use a low-resolution alpha field to peel the cells away from the point
 // of contact. Draw the face of the cube last, always at the same anchor.
 foreground(ctx,alpha){
   const {left,top,unit}=this.end
   ctx.save();ctx.globalAlpha=alpha
   ctx.drawImage(this.face,left+ox*unit,top+oy*unit,cols*side*unit,rows*side*unit)
   ctx.restore()
 }
 finish(scene,t,material,contact){
   const {ctx}=scene,{left,top,unit,x,y}=this.end
   if(material>=1){fromDepth(scene,this.skin,t,1,undefined,1);return}
   this.init()
   const landed=contact>=0,resolve=material>0?1:smooth(0,.21,contact)
   if(resolve>0)fromDepth(scene,this.skin,t,resolve,undefined,1,true)
   ctx.save();ctx.translate(left,top);ctx.scale(unit,unit)
   if(material<=0)ctx.drawImage(this.face,ox,oy)
   else{
     const {mask,alpha,masked}=this,edge=material*1.23
     for(const cell of this.cells)alpha.data[cell.p+3]=255*(1-smooth(-.052,.088,edge-cell.phase))
     mask.putImageData(alpha,0,0)
     masked.globalCompositeOperation='copy';masked.drawImage(this.face,0,0)
     masked.globalCompositeOperation='destination-in'
     masked.imageSmoothingEnabled=false
     masked.drawImage(mask.canvas,0,0,cols*side,rows*side)
     ctx.drawImage(masked.canvas,ox,oy)
     ctx.save();ctx.globalCompositeOperation='lighter'
     for(const cell of this.cells){
       const d=(edge-cell.phase)/.089
       if(Math.abs(d)>=1||cell.seed<.43)continue
       const strength=Math.cos(d*1.57)**2
       ctx.globalAlpha=strength
       ctx.fillStyle='#ffa340'
       const s=cell.jitter*7+2
       ctx.fillRect(cell.x-s*.5,cell.y-s*.5,s,s)
       if(cell.jitter>.73)glow(ctx,cell.x,cell.y,18,'255,93,24',.86)
     }
     ctx.restore()
   }
   if(landed){
     ctx.clip(new Path2D('M980 429 L1060 404 L1147 424 L1147 530 L1067 558 L980 536 Z'))
     ctx.globalAlpha=resolve;ctx.drawImage(this.skin,0,0)
   }
   ctx.restore()
   if(landed&&contact<.4){
     ctx.save();ctx.globalAlpha=1-smooth(.02,.29,contact)
     cube(ctx,x,y,58.4*unit,.79,.285)
     ctx.restore()
   }
   if(landed&&contact<1.2){
     ctx.save();ctx.globalCompositeOperation='lighter'
     glow(ctx,x,y+64*unit,302*unit,'255,144,20',.83*Math.exp(-contact*4),.52)
     for(let i=0;i<96;i++){
       const a=hash(i*45)*Math.PI*2,d=hash(i*391)
       const u=x+unit*Math.cos(a)*(36+(115+222*d)*contact)
       const v=y+unit*(60-Math.abs(Math.sin(a))*(113+217*d)*contact+140*contact*contact)
       ctx.globalAlpha=.78*(1-smooth(.05,.49+.55*d,contact))
       ctx.fillStyle='#ffcf64';ctx.fillRect(u,v,(3*d+1)*unit,(3*d+1)*unit)
       if(i%4===0)glow(ctx,u,v,10*unit,'255,111,5',.9)
     }
     ctx.restore()
   }
 }
}
