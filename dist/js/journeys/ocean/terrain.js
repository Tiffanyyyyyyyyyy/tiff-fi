import {PerspectiveCamera} from '../../../lib/three.core.min.js'
import {smooth,mix} from '../../camera.js'
import {buffer,hash} from '../../light.js'
import {noise} from '../../planet.js'

// World Z is positive into the scene. The camera points at the lamp on
// the descent, then looks just past it to give the horizon room to rise.
export function cameraAt({w,h,portrait},q,sink=0){
 const m=.63*smooth(0,1,q)+.37*smooth(-.5,1,q)
 const alt=Math.exp(mix(Math.log(6670),Math.log(24),m))-sink*4
 const cx=alt*.078+9.4+14*Math.sin(q*Math.PI)**2
 const cz=-.15*alt-3.2-22*Math.sin(q*Math.PI)**2+sink*6
 const lens=portrait?Math.min(.91*h,1.06*w):Math.min(1.115*h,Math.max(w*.611,.92*h))
 const cam=new PerspectiveCamera(2*Math.atan(.5*h/lens)*180/Math.PI,w/h,.1,50000)
 const f=h*.5*cam.projectionMatrix.elements[5]
 const pitch=Math.atan2(alt-30,99-cz)-(.134*h/f-.056)*smooth(.6,1,q)+sink*(.044+.158*h/f)
 cam.position.set(cx,alt,-cz)
 cam.rotation.x=-pitch
 cam.updateMatrixWorld()
 const co=cam.matrixWorld.elements[5],si=-cam.matrixWorld.elements[6]
 const horizon=.5*h-f*si/co
 function project(x,y,z){
   const dy=alt-y,dz=z-cz,p=f/(co*dz+si*dy)
   return [.5*w+p*(x-cx),.5*h+p*(co*dy-si*dz),p]
 }
 return {w,h,q,alt,cx,cz,f,co,si,horizon,project}
}

const half=144,N=half*2+1
const axis=Float32Array.from({length:N},(_,i)=>Math.sign(i-half)*8*Math.expm1(Math.abs(i-half)/18))
const grain=Float32Array.from({length:8192},(_,i)=>hash(3771*i)-.5)
export class Headland {
 constructor(data){
   if(data.byteLength!==N*N*4)throw Error('Missing elevation map')
   const n=N*N,raw=new DataView(data)
   const height=this.height=new Float32Array(n),base=this.base=new Float32Array(3*n)
   this.projected=new Float32Array(3*n)
   this.limits=[]
   for(let j=0;j<N;j++){
     let last=0
     for(let i=0;i<N;i++){
       const p=j*N+i
       height[p]=30*Math.sinh(raw.getInt16(4*p,true)/5500)
       const col=raw.getUint16(4*p+2,true)
       base[3*p]=(col>>11)*8.23
       base[3*p+1]=((col>>5)&63)*4.05
       base[3*p+2]=(col&31)*8.23
       if(height[p]>-24)last=i
     }
     this.limits.push(last+1)
   }
 }
 // Project the log-spaced terrain into a bounded depth buffer. Use a finer
 // buffer for the stationary shore, where the result can be reused.
 render(camera){
   if(this.last===camera)return this.target.canvas
   const {q,w,h,co,si,cx,cz,f,alt}=camera
   const quality=q<1?177000:442000
   const s=Math.min(1,Math.sqrt(quality/(w*h)))
   const W=Math.round(w*s),H=Math.round(h*s)
   if(!this.target||this.W!==W||this.H!==H){
     this.W=W;this.H=H
     this.target=buffer(W,H)
     this.image=this.target.createImageData(W,H)
     this.depth=new Float32Array(W*H)
     this.surface=new Float32Array(W*H)
   }
   this.last=camera
   const {base,projected:v,height,depth,surface,image,limits}=this
   depth.fill(0);image.data.fill(0)
   const far=435+alt*5.4,scale=f*s
   let first=N,final=0
   for(let j=0;j<N;j++){
     const dz=99+axis[j]-cz
     if(dz*co+alt*si<-.1||dz>far)continue
     first=Math.min(first,j);final=j
     for(let i=0;i<N;i++){
       const p=j*N+i,dy=alt-height[p]
       const z=co*dz+si*dy,inv=z>1?1/z:0
       v[p*3]=.5*W+(axis[i]-10-cx)*scale*inv
       v[p*3+1]=.5*H+(co*dy-si*dz)*scale*inv
       v[p*3+2]=inv
     }
   }
   const data=image.data
   function triangle(a,b,c){
     const A=3*a,B=3*b,C=3*c
     const ax=v[A],ay=v[A+1],az=v[A+2],bx=v[B],by=v[B+1],bz=v[B+2],cx=v[C],cy=v[C+1],cz=v[C+2]
     if(!az||!bz||!cz)return
     const l=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),r=Math.min(W-1,Math.floor(Math.max(ax,bx,cx)))
     if(r<l)return
     const t=Math.max(0,Math.ceil(Math.min(ay,by,cy))),d=Math.min(H-1,Math.floor(Math.max(ay,by,cy)))
     if(d<t)return
     const u=bx-ax,e=cx-ax,vv=by-ay,g=cy-ay,area=u*g-e*vv
     if(Math.abs(area)<1e-6)return
     const inv=1/area
     for(let y=t;y<=d;y++)for(let x=l;x<=r;x++){
       const px=x-ax,py=y-ay
       const m=(px*g-py*e)*inv,n=(py*u-px*vv)*inv,o=1-m-n
       if(m<-.0001||n<-.0001||o<-.0001)continue
       const k=y*W+x,z=az*o+bz*m+cz*n
       if(z<=depth[k])continue
       depth[k]=z
       const p=4*k
       surface[k]=height[a]*o+height[b]*m+height[c]*n
       data[p]=base[A]*o+base[B]*m+base[C]*n
       data[p+1]=base[A+1]*o+base[B+1]*m+base[C+1]*n
       data[p+2]=base[A+2]*o+base[B+2]*m+base[C+2]*n
     }
   }
   for(let j=first;j<final;j++){
     const end=Math.min(N-2,Math.max(limits[j],limits[j+1])+1)
     for(let i=0;i<=end;i++){
       const a=j*N+i,b=a+1,c=a+N,d=c+1
       if(Math.max(height[a],height[b],height[c],height[d]) < -24)continue
       triangle(a,b,c);triangle(c,b,d)
     }
   }
   const tint=smooth(.06,.8,q),shallow=2+Math.min(21,alt*.033)
   for(let k=0;k<depth.length;k++){
     if(!depth[k])continue
     const p=4*k,d=1/depth[k],y=surface[k]
     const opacity=1-smooth(103+alt*3,366+alt*5,d)
     if(!opacity)continue
     const dx=((k%W)-W*.5)*d/scale+cx
     const dz=d*(co-((k/W|0)-H*.5)*si/scale)+cz
     const raw=noise(1.04*dx+.81*y,1.12*dz+y*.92)
     const silt=noise(dx*.085+y*.27,dz*.071+y*.34)
     const detail=grain[k&8191],light=.22+.66*raw+.55*silt+.42*detail
     if(y<0){
       const fringe=(1-smooth(0,shallow,-y))*(.55+.23*detail)
       const foam=121*(1-smooth(0,.72+Math.min(8,alt*.005),-y))*(.35+raw)
       data[p]=8+foam;data[p+1]=141+foam;data[p+2]=161+foam
       data[p+3]=255*fringe*opacity
     }else{
       const fog=(1-Math.exp(-d/(100+alt*2.5)))*.73
       const shade=(1-.40*tint)*(1-fog)*light
       const glint=65*smooth(.72,1,raw)*tint*(.5+detail)
       data[p]=data[p]*shade+fog*12+glint
       data[p+1]=data[p+1]*shade+fog*(143-tint*78)+glint
       data[p+2]=data[p+2]*shade+fog*(160-tint*84)+glint+14*(1-tint)
       data[p+3]=255*opacity
     }
   }
   this.target.putImageData(image,0,0)
   return this.target.canvas
 }
}
