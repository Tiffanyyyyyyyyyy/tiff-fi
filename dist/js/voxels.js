import {clamp,mix,smooth} from './camera.js'
import {buffer,hash,glow} from './light.js'

// Material ramps, from cool edge light through indigo shadow to direct light.
const ramp = [
 [[4,4,17],[20,9,58],[70,26,136],[132,44,220],[208,64,247],[254,156,255]],
 [[7,3,22],[26,7,44],[97,7,79],[216,18,129],[255,55,174],[255,165,220]],
 [[12,7,24],[39,9,42],[128,7,69],[241,34,106],[255,112,133],[255,204,171]],
 [[16,12,26],[58,12,47],[148,19,57],[255,75,61],[255,159,76],[255,239,169]],
 [[4,18,31],[9,46,82],[14,101,135],[16,181,195],[72,245,241],[191,255,251]],
 [[2,5,12],[5,12,28],[19,35,54],[49,57,87],[147,86,82],[252,163,72]],
 [[4,5,11],[28,19,34],[104,48,36],[222,103,16],[255,194,73],[255,247,194]]
]
const side=24,count=32
function makeAtlas(){
 const atlas=buffer(side*count,side*ramp.length)
 const lights=[]
 for(let type=0;type<ramp.length;type++)for(let shade=0;shade<count;shade++){
   const x=side*shade,y=type*side
   const t=shade/(count-1)*4.99999,index=Math.floor(t)
   const rgb=ramp[type][index].map((channel,k)=>Math.floor(mix(channel,ramp[type][index+1][k],t-index)))
   lights.push(rgb)
   const color=(v,base=0)=>'rgb('+rgb.map(c=>Math.min(255,Math.round(c*v+base))).join(',')+')'
   atlas.fillStyle=color(.12)
   atlas.fillRect(x,y,side,side)
   atlas.fillStyle=color(.46)
   atlas.fillRect(x+1,y+2,22,21)
   atlas.fillStyle=color(1.31,11)
   atlas.fillRect(x+1,y,21,4)
   atlas.fillStyle=color(1.12,4)
   atlas.fillRect(x,y+1,3,20)
   atlas.fillStyle=color(1)
   atlas.fillRect(x+2,y+2,19,19)
 }
 return {image:atlas.canvas,lights}
}
const atlas=makeAtlas()

export function illuminate(grid){
 const {cell,w,h,depth,normals}=grid
 const sm=buffer(w,h),bloom=buffer(w,h)
 const pix=sm.createImageData(w,h)
 const light=pix.data
 const noise=Float32Array.from({length:w*h},(_,i)=>hash(i*7+348))
 return function paint(ctx,state){
   const {config,scale,clock,starX,starY,p,space,turn,reach,frame,flash}=state
   const {unit}=frame
   const lift=smooth(.17,.38,p)
   const loose=smooth(.171,.275,p)*(1-smooth(.275,.468,p))
   const stand=turn>0.95
   const showGlow=config.glow>.01
   const lightZ=120+turn*13
   const posX=starX/cell-.5,posY=starY/cell-.5
   const step=cell/scale
   const res=ctx.getTransform().a
   let minX=w,maxX=0,minY=h,maxY=0
   light.fill(0)
   ctx.imageSmoothingEnabled=true
   // Amber reflections turn into neon after the photographic wave passes.
   for(let i=0;i<w*h;i++){
     const z=depth[i]
     if(z===-Infinity)continue
     const ix=i%w,iy=(i/w)|0
     if(ix<minX)minX=ix
     if(ix>maxX)maxX=ix
     if(iy<minY)minY=iy
     if(iy>maxY)maxY=iy
     const h0=noise[i],f=noise[(i*31+23)%(w*h)]
     const nx=normals[i*3],ny=normals[i*3+1],nz=normals[i*3+2]
     const dx=(posX-ix)*step,dy=(iy-posY)*step,dz=lightZ-z
     const distance=Math.sqrt(dx*dx+dy*dy+dz*dz)
     const lambert=clamp((nx*dx+ny*dy+nz*dz)/Math.max(1,distance))
     const sun=(state.abyss?lambert:0)/(1+distance*distance*.000013)
     const near=state.abyss?1-smooth(70,310,distance):0
     const left=clamp(-.84*nx+.54*ny+nz*.13)
     const back=clamp(.67*nx+.37*ny-.60*nz)
     const edge=(1-clamp(nz))**2
     const silhouette=depth[i-1]<z-67||depth[i+1]<z-67||depth[i-w]<z-67||depth[i+w]<z-67
     const rim=silhouette?.155:0
     const fill=clamp(.27*ny+.55*nx+.23*nz)
     const band=Math.sin(ix*.22+iy*.24+z*.019-1.7124+clock*.34)
     const scatter=(h0-.5)*.138+(f-.5)*.061
     const iridescence=clamp(nx*.48-ny*.41+.56*band)
     const color=clamp(.34+left*.44+sun*.66+near*.35-iridescence*.38+(h0-.5)*.085)
     const lit=near*.8+sun*.85
     const hue=mix(3.1,Math.floor(color*2.52),lift)+(lit>.67?.81:0)
     let type=Math.min(3,Math.round(hue))
     const streak=Math.sin(.058*(ix*cell/scale)+.07*(iy*cell/scale)-.039*z+.20793)
     let energy=.039+left*.495+fill*.17+edge*.39+sun*.89+rim+near*.106+scatter+Math.max(0,streak)*.042
     energy+=.042*band+.12*flash+(.12+.11*near)*(1-lift)
     const cyan=back*1.09+clamp(.31-nx)*.05*reach+Math.max(0,ny)*.28*edge
     if(cyan*config.color>.51+h0*.11&&space>.18&&lit<.72){
        type=4;energy=.05+cyan*.90+scatter
     }else if(type===0)energy+=.12
     if(state.backlight){
       const rimLight=state.backlight*(1-smooth(state.sunRadius*.74,state.sunRadius+unit*133,Math.hypot(ix-posX,iy-posY)*cell))
       energy*=1-.69*rimLight
       if(silhouette&&rimLight>.13){
         type=state.earth?4:6
         energy+=rimLight*(.64+.29*h0)
       }
     }
     const shade=Math.min(count-1,Math.floor(clamp(energy)*count))
     const size=cell
     let vx=ix*size,vy=iy*size
     const volatile=silhouette&&f>.70&&config.scatter>0
     if(loose>0&&volatile){
       const burst=loose*config.scatter*(f-.7)*3.3
       vx+=burst*(h0-.5)*72*unit
       vy-=burst*unit*(33+h0*116)
     }
     const x1=Math.round(vx*res)/res,y1=Math.round(vy*res)/res
     const x2=Math.round((vx+size)*res)/res,y2=Math.round((vy+size)*res)/res
     ctx.drawImage(atlas.image,side*shade,side*type,side,side,x1,y1,x2-x1,y2-y1)
     if(energy>.37&&showGlow){
       const rgb=atlas.lights[type*count+shade]
       const k=i*4,b=clamp((energy-.37)*1.71)
       light[k]=rgb[0]*b;light[k+1]=rgb[1]*b;light[k+2]=rgb[2]*b;light[k+3]=255
     }
     if(!state.abyss&&silhouette&&h0>.53&&f>.21&&config.scatter>.01){
        const tt=(h0+clock*(.093+.094*f))%1
        const r=(stand?1.35:2.13)*smooth(.09,1,tt)*config.scatter
        ctx.globalAlpha=clamp(Math.sin(tt*Math.PI)*.99)
        ctx.fillStyle=type===4?'#61fcfb':f>.8?'#ffcd89':h0>.76?'#ffa6eb':'#fc379c'
        const a=cell*(.5*f+.25)*(1-tt*.67)
        ctx.fillRect(vx+nx*unit*49*r,vy-ny*unit*54*r-unit*tt*44*r,a,a)
        ctx.globalAlpha=1
     }
   }
   if(!showGlow)return
   sm.putImageData(pix,0,0)
   bloom.clearRect(0,0,w,h)
   bloom.filter='blur(1.9px)'
   bloom.drawImage(sm.canvas,0,0)
   ctx.globalCompositeOperation='lighter'
   ctx.globalAlpha=clamp(.50*config.glow)
   minX=Math.max(0,minX-6);minY=Math.max(0,minY-6)
   const bw=maxX+7-minX,bh=maxY+7-minY
   if(bw>0&&bh>0)ctx.drawImage(bloom.canvas,minX,minY,bw,bh,minX*cell,minY*cell,bw*cell,bh*cell)
   ctx.globalAlpha=1
   if(!state.backlight)glow(ctx,starX,starY,155*unit,'255,98,14',.23*config.glow)
   ctx.globalCompositeOperation='source-over'
 }
}
