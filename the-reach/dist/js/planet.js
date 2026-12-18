import {Vector3, Sphere, Ray} from '../lib/three.core.min.js'
import {mix,clamp,smooth} from './camera.js'
import {buffer,hash,glow,sprite} from './light.js'

// Equirectangular surface. The silhouettes are deliberately simple enough to
// read at the smallest resolution. Coastlines get two octaves of displacement.
const outlines=[
 [-17,14,-9,29,-5,36,11,37,23,32,32,32,43,12,52,12,49,4,42,-4,40,-17,34,-24,27,-34,18,-35,10,-17,13,-5,8,4,0,5,-10,5],
 [-9,36,-10,43,-1,45,-5,49,3,51,10,54,12,58,3,59,17,70,30,71,33,65,48,68,60,74,90,75,110,70,136,74,156,68,180,69,168,59,146,60,159,48,135,53,127,40,117,39,121,27,107,21,109,11,104,7,104,1,99,8,91,23,81,19,77,7,69,22,57,25,51,28,59,22,44,12,35,29,31,35,24,37,25,41,19,40,14,45,17,39,10,43,7,44,0,42,-1,37],
 [-10,51,-5,58,0,56,1,51],[-25,60,-48,60,-57,74,-70,78,-44,85,-15,82,-19,70],
 [-168,66,-133,70,-94,75,-62,66,-82,55,-56,49,-78,36,-82,24,-91,29,-99,21,-81,8,-95,13,-114,24,-126,46,-135,58,-165,57],
 [-81,8,-67,12,-51,3,-36,-6,-49,-23,-55,-30,-65,-49,-68,-55,-74,-49,-72,-22,-81,-5],
 [112,-22,116,-16,134,-11,143,-17,146,-12,154,-27,149,-38,136,-34,129,-30,115,-34],
 [43,-17,50,-13,48,-25,44,-25],[95,5,114,-6,106,-8],[109,5,119,6,116,-4,110,-4],
 [129,-3,147,-4,150,-10,133,-6],[128,31,142,43,144,41,139,34],[-24,64,-13,64,-17,67,-24,67]]
const tau=2*Math.PI
const field=Float32Array.from({length:65536},(_,i)=>hash(i*331))
export function noise(x,y){
 const u=Math.floor(x),v=Math.floor(y),p=(u&255)+(v&255)*256
 const a=x-u,b=y-v
 return mix(mix(field[p],field[(p+1)&65535],a),mix(field[(p+256)&65535],field[(p+257)&65535],a),b)
}
let terrain
function earthMap(){
 if(terrain)return terrain
 const c=buffer(720,360,true)
 c.translate(360,180);c.scale(2,-2);c.fillStyle='white'
 for(const outline of outlines){
    c.beginPath()
    for(let i=0;i<outline.length;i+=2)c.lineTo(outline[i],outline[i+1])
    c.closePath();c.fill()
 }
 const data=c.getImageData(0,0,720,360).data
 terrain=new Uint8Array(720*360*3)
 for(let j=0,k=0;j<360;j++)for(let i=0;i<720;i++,k+=3){
    const detail=noise(i*.56,j*.56),mid=noise(i*.17,j*.21),large=noise(i*.052,j*.055)
    const warp=5*(mid-.5)+10*(detail-.5)+4*(large-.5)
    const x=(i+720+Math.round(warp))%720,y=Math.round(j+(noise(j*.33,i*.33)-.5)*11)
    const land=data[(x+y*720)*4+3]>121
    const value=.31*detail+.38*mid+.31*large
    const cloud=clamp((noise(i*.026+30,j*.134+large*1.6)*.54+value*.46-.64)*6.8)
    const ice=j<12+value*19||j>319+value*22
    terrain[k]=ice?204:Math.max(0,(land?value*152:4)+cloud*54)
    terrain[k+1]=ice?252:(land?124+value*99:47+value*138)+cloud*27
    terrain[k+2]=ice?246:(land?81+value*79:107+value*111)+cloud*27
 }
 return terrain
}

// Orthographic ray intersections and texture coordinates are calculated only
// when a sphere is created. Re-light on a small grid when longitude changes.
export class Planet{
 constructor(type,n){
   this.type=type;this.n=n;this.ctx=buffer(n,n)
   this.image=this.ctx.createImageData(n,n);this.pixels=[]
   this.earth=type==='earth'
   this.pearl=type==='pearl'
   this.dark=!this.pearl&&!this.earth
   if(this.earth)this.map=earthMap()
   const p=new Vector3(),ray=new Ray(new Vector3(),new Vector3(0,0,-1)),ball=new Sphere(new Vector3(),1)
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){
     ray.origin.set((x+.5)*2/n-1,1-(y+.5)*2/n,2)
     if(!ray.intersectSphere(ball,p))continue
     const lit=clamp((-.61*p.x+.64*p.y+.44*p.z)*1.19)
     const rim=(1-p.z)**2.2
     const tex=p.clone().applyAxisAngle(new Vector3(0,0,1),this.pearl?.32:-.21)
                .applyAxisAngle(new Vector3(1,0,0),-.183)
     const u=Math.atan2(tex.x,tex.z)/tau+.5,v=.5-Math.asin(tex.y)/Math.PI
     const spec=clamp(-.42*p.x+.48*p.y+.77*p.z)**27
     const detail=noise(x*.81,y*.95)-.5
     const flat=.098+.91*lit+detail*.055
     const edge=rim*(.51+.62*lit)
     const i=(y*n+x)*4
     if(this.earth){
       this.pixels.push(i,Math.round(u*720),Math.floor(v*359)*2160,flat,edge,spec)
     }else{
       const k=17*v+2.9*noise(u*3,v*6)+.58*noise(u*9+detail*.16,v*12)
       const stripe=Math.sin(k*2.4+.6*Math.cos(8*k))*.38+.45*noise(u*42,v*146)+.23*noise(u*47,v*29)+detail*.24
       const f=clamp(stripe+.38)
       const a=this.image.data
       const rgb=this.pearl?[242+f*35,84+160*f,131+108*f]:
        type==='basalt'?[82,113,160]:type==='umber'?[155,113,164]:[91,148,167]
       const amount=this.pearl?.36+.76*lit:flat*(.36+.44*f)
       a[i]=rgb[0]*amount+edge*103+spec*86
       a[i+1]=rgb[1]*amount+edge*132+spec*116
       a[i+2]=rgb[2]*amount+edge*185+spec*122+11
     }
     this.image.data[i+3]=255
   }
   if(!this.earth)this.ctx.putImageData(this.image,0,0)
 }
 rotate(angle){
   const shift=Math.floor(720*angle/tau)
   if(!this.earth||this.last===shift)return
   this.last=shift
   const attrs=this.pixels,a=this.image.data,m=this.map
   for(let j=0;j<attrs.length;j+=6){
     const i=attrs[j],k=3*((attrs[j+1]+shift+720)%720)+attrs[j+2]
     const f=attrs[j+3],e=attrs[j+4],s=attrs[j+5]
     a[i]=m[k]*f+e*102+s*57+2
     a[i+1]=m[k+1]*f+e*223+s*71+9
     a[i+2]=m[k+2]*f+e*248+s*75+18
   }
   this.ctx.putImageData(this.image,0,0)
 }
 draw(ctx,x,y,r,clock,{focus=0,rings=1,zoom=0,angle=.29,lit=!this.dark,coast=false}={}){
   if(r<.6)return
   this.rotate(angle+clock*(coast?.012:.053))
   const tint=this.pearl?'255,77,122':'19,227,244'
   ctx.save();ctx.translate(x,y)
   if(lit){
      ctx.globalCompositeOperation='lighter'
      glow(ctx,0,0,r*2.35,tint,(.55+.4*focus)*(1-zoom))
      glow(ctx,0,0,r*1.49,tint,.61)
      ctx.globalCompositeOperation='source-over'
      if(rings>.002)ring(ctx,this.pearl,r,clock,false,rings)
   }
   ctx.imageSmoothingEnabled=coast
   ctx.drawImage(this.ctx.canvas,-r,-r,2*r,2*r)
   if(lit){
     ctx.globalCompositeOperation='lighter'
     glow(ctx,-r*.65,-r*.71,r*.47,tint,.51)
     if(!coast)sprite(ctx,-r*.665,-r*.718,r*.084+focus*6,'#fff4cf')
     if(rings>.002)ring(ctx,this.pearl,r,clock,true,rings)
   }
   ctx.restore()
 }
}

function ring(ctx,pearl,r,t,front,alpha){
 ctx.save()
 ctx.rotate(pearl?.29:-.26)
 const x=r*(pearl?1.50:1.56),y=r*.234
 const opacity=ctx.globalAlpha*alpha
 ctx.globalCompositeOperation='lighter'
 const ink=pearl?'255,23,25':'255,17,139'
 for(const [size,a,dr] of [[.21,.089,0],[.122,.32,0],[.073,.84,0],[.018,1,-.027],[.009,.54,.127],[.005,.64,-.123]]){
   ctx.strokeStyle='rgb('+ink+')'
   ctx.lineWidth=Math.max(.7,r*size)
   ctx.globalAlpha=opacity*a;ctx.beginPath()
   ctx.ellipse(0,0,x+dr*r,y*(1+dr),0,front?0:Math.PI,front?Math.PI:tau)
   ctx.stroke()
 }
 for(let i=0;i<138;i++){
   const q=(hash(i*147)*tau+t*(.08+hash(i*559)*.092))%tau
   if((q<Math.PI)!==front)continue
   const k=hash(i+416),rad=1+(hash(i*51)-.5)*.24
   const px=x*Math.cos(q)*rad,py=y*Math.sin(q)*rad+(hash(i*31)-.5)*r*.078
   const s=Math.max(.82,r*.024*k)
   ctx.globalAlpha=opacity*(.47+.49*k)
   ctx.fillStyle=i%7?'#ff75ae':'#ffda62';ctx.fillRect(px,py,s,s)
   if(i%13===0)glow(ctx,px,py,s*7,ink,.73)
 }
 ctx.restore()
}
