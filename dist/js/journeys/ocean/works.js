import {Euler,Vector3,Matrix4,IcosahedronGeometry,TorusKnotGeometry} from '../../../lib/three.core.min.js'
import {glow,hash,sprite} from '../../light.js'
import {mix,clamp} from '../../camera.js'

const tau=Math.PI*2
function path(c,points,fill,stroke,line=1){
 c.beginPath()
 for(const p of points)c.lineTo(p.x,p.y)
 c.closePath()
 if(fill){c.fillStyle=fill;c.fill()}
 if(stroke){c.lineWidth=line;c.strokeStyle=stroke;c.stroke()}
}
function grad(c,x,y,u,v,colors){
 const g=c.createLinearGradient(x,y,u,v)
 colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
 return g
}
function line(c,x,y,x2,y2,ink,width=1){
 c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.lineWidth=width;c.strokeStyle=ink;c.stroke()
}
function ring(c,x,y,r,s,theta,ink,width=1){
 c.beginPath();c.ellipse(x,y,r,s,theta,0,tau);c.lineWidth=width;c.strokeStyle=ink;c.stroke()
}
function project(v,rot){
 const p=v.clone().applyMatrix4(rot)
 const k=800/(800-p.z)
 p.x*=k;p.y*=k
 return p
}
function matrix(x,y,z){return new Matrix4().makeRotationFromEuler(new Euler(x,y,z))}

// A glass monolith suspends the three strands of the aurora.
export function prism(c,t,mouse){
 const angle=-.34+.093*Math.sin(t*.54)+mouse*.17
 const rot=matrix(-.17+.064*Math.sin(t*.58),angle,.104+.054*Math.sin(t*.47))
 const pt=(x,y,z)=>project(new Vector3(x,y,z),rot)
 const face=z=>[pt(-123,-182,z),pt(123,-182,z),pt(123,182,z),pt(-123,182,z)]
 const back=face(-43),front=face(43)
 const edges=['#daffffb8','#3affeca6','#125471d9','#367eabcf','#dbfef7e0']
 path(c,back,grad(c,-80,-172,52,186,['#7afff9aa','#0487a166','#011e4e98','#3bcdb37f']),'#9bffed',2)
 for(let i=0;i<4;i++){
    const k=(i+1)%4
    const pts=[back[i],back[k],front[k],front[i]]
    const a=pts[0],b=pts[2]
    path(c,pts,grad(c,a.x,a.y,b.x,b.y,edges),'#e0fffdc2',1.5)
 }
 for(let j=0;j<9;j++)path(c,face(-42+j*10),null,j%3?'#49faea48':'#b4fff4b3',j%3?.65:.94)
 const pane=face(31)
 const a=pane[0],b=pane[1],d=pane[3]
 c.save()
 path(c,pane,null,'#abfff784',1)
 c.clip()
 c.transform((b.x-a.x)/246,(b.y-a.y)/246,(d.x-a.x)/364,(d.y-a.y)/364,a.x,a.y)
 c.translate(123,182)
 glow(c,0,-6,196,'78,247,159',.58)
 c.fillStyle='#011f31bb';c.fillRect(-106,-161,212,322)
 c.save();c.globalCompositeOperation='lighter'
 glow(c,-21,-15,165,'26,209,201',.64)
 glow(c,18,15,128,'127,102,255',.45)
 for(let band=0;band<3;band++){
    const ink=['#6fffee','#fff1a5','#ff7bcc'][band]
    for(let m=0;m<15;m++){
       c.beginPath()
       for(let i=0;i<=52;i++){
          const u=i/52,z=u*7.5+t*.48+m*.075+band*.6
          const x=-143+u*286
          const y=58-129*u+38*Math.sin(z)+24*Math.cos(8*u-1.4+t*.24)+m*1.7+band*11
          c.lineTo(x,y)
       }
       c.globalAlpha=m===4?.85:.16;c.lineWidth=m===4?2.2:1.15;c.strokeStyle=ink;c.stroke()
    }
 }
 for(let j=0;j<86;j++){
    const a=hash(j*123),b=hash(j*173)
    c.globalAlpha=.42+.37*Math.cos(t+j)
    const x=(a-.5)*213,y=((b+t*.033)%1-.5)*365
    const s=hash(97*j)**3*3+.8
    c.fillStyle=j%4?'#bcffff':'#fff391';c.fillRect(x,y,s,s)
    if(j%5===0)glow(c,x,y,16,'83,251,240',.66)
 }
 c.restore()
 c.restore()
 path(c,front,grad(c,-133,-181,144,174,['#e0ffff66','#56ffe209','#69e4ff03','#b2fff72e','#11619c33','#aefff96f']),'#cfffff',1.7)
 const p=front[0],q=front[2]
 for(const v of [p,q,back[1]]){
    glow(c,v.x,v.y,61,'57,255,231',.91);sprite(c,v.x,v.y,6,'#ddfff6')
 }
}

const hull=new IcosahedronGeometry(143,2).attributes.position
const plates=[]
for(let i=0;i<hull.count;i+=3){
 const tri=[0,1,2].map(k=>new Vector3().fromBufferAttribute(hull,i+k))
 const mid=tri.reduce((a,v)=>a.add(v),new Vector3()).multiplyScalar(1/3)
 plates.push({tri,mid,normal:mid.clone().normalize(),id:i})
}
export function fragments(c,t,mouse){
 const rot=matrix(.36+.08*Math.sin(t*.5),t*.183+mouse*.4,.23)
 const visible=[]
 for(const {tri,mid,normal,id} of plates){
   const n=normal.clone().applyMatrix4(rot)
   if(n.z<-.08)continue
   const spec=clamp(-.34*n.x-.75*n.y+.61*n.z)
   const seed=hash(id+49),spark=hash(id+51)
   const gap=7+seed**6*53+Math.cos(.79*t+id)*7
   const moved=normal.clone().multiplyScalar(gap)
   const verts=tri.map(v=>project(v.clone().lerp(mid,.068+seed*.072).add(moved),rot))
   visible.push({verts,z:n.z,spec,seed,spark,n})
 }
 ring(c,0,0,227,68,-.31,'#74c8ff47',1.4)
 ring(c,0,0,213,48,.54,'#9d8fff5b',.85)
 glow(c,0,0,300,'47,53,248',.94)
 glow(c,0,0,176,'242,100,255',.93)
 visible.sort((a,b)=>a.z-b.z)
 for(const {verts,z,spec,seed,spark,n} of visible){
    const a=verts[0],b=verts[2]
    const gloss=Math.abs(Math.sin(n.y*6.7+n.x*2+t*.18))
    const light=clamp(.19+spec*.54+seed*.18+gloss**9*.51-z*.18)
    const blue=Math.round(58+light*158)
    const tone='rgb('+Math.round(light*187)+','+Math.round(light*211)+','+blue+')'
    const gradation=grad(c,a.x,a.y,b.x,b.y,[spec>.86||gloss>.985?'#e4fbff':tone,spark>.3?'#111832':'#382465',light>.5?tone:'#203962'])
    path(c,verts,gradation,light>.47?'#cef4ffab':'#8ba8ff53',light>.72?1.48:.8)
    if(spark>.9)line(c,verts[0].x,verts[0].y,verts[1].x,verts[1].y,'#ffb5e9',2)
 }

 // Fine bands of light skim the front of the fractured sphere.
 c.save();c.globalCompositeOperation='lighter'
 for(let band=0;band<2;band++){
   const angle=band?.54:-.31,rx=band?213:227,ry=band?48:68
   c.save();c.rotate(angle)
   c.beginPath();c.ellipse(0,0,rx,ry,0,0,Math.PI)
   c.strokeStyle=band?'#ea98ff77':'#8fe8ff8f';c.lineWidth=1.22;c.stroke()
   for(let j=1;j<58;j++){
     const a=Math.PI*((j/58+t*.085)%1)
     const x=rx*Math.cos(a),y=ry*Math.sin(a)
     const size=(.6+1.8*hash(j*9+band))
     c.fillStyle=band?'#fec2ff':'#b9fcff';c.fillRect(x,y,size,size)
     if(j%7===0)glow(c,x,y,21,band?'255,106,217':'67,176,255',.66)
   }
   c.restore()
 }
 c.restore()
 glow(c,-99,-124,96,'109,218,255',.79)
 glow(c,84,123,87,'246,54,182',.54)
}

const strands=132,sides=18
const knot=new TorusKnotGeometry(96,26,strands,sides,2,3).attributes.position
const cloud=[]
for(let j=0;j<=strands;j++)for(let k=0;k<=sides;k++)
 cloud.push(new Vector3().fromBufferAttribute(knot,j*(sides+1)+k))

// A suspended, continuous network. Light travels down the helical strands.
export function network(c,t,mouse){
 const rot=matrix(.22+.38*Math.sin(t*.23),.06+.8*Math.sin(t*.20)+mouse*.46,t*.132)
 const points=cloud.map(v=>project(v,rot))
 c.save();c.globalAlpha*=.86;c.globalCompositeOperation='lighter'
 glow(c,0,0,266,'100,36,255',.56)
 const colors=['#ab6eff78','#7894ff91','#af9bffbf','#ff90d6b9','#ffc5aedd','#ffecce']
 for(let j=0;j<strands;j++){
   const start=j*(sides+1)
   const pulse=.5+.5*Math.cos(t*1.36-j*.124)
   for(let k=0;k<sides;k+=3){
     const a=points[start+k],b=points[start+k+sides+1]
     const z=clamp((a.z+163)/337)
     const shine=clamp(.67*z+.31*pulse+.083*hash(start+k))
     const col=colors[Math.floor(shine*5)]
     line(c,a.x,a.y,b.x,b.y,col,.69+shine*.82)
     if(j%4===0){
       const d=points[start+k+2]
       line(c,a.x,a.y,d.x,d.y,'#b6a0ffa3',.87)
       if(k%4===0){
         const r=1+shine*1.66
         c.fillStyle=col;c.fillRect(a.x-r*.5,a.y-r*.5,r,r)
         if(shine>.67)glow(c,a.x,a.y,15,'255,115,71',.74)
       }
     }
   }
   if(j%7===0){
     const p=points[start]
     glow(c,p.x,p.y,52,'183,57,253',.38*pulse)
   }
 }
 for(let i=0;i<24;i++){
    const j=Math.floor(((i/24+t*.051)%1)*strands)
    const a=points[j*(sides+1)+(i*7%sides)]
    const d=clamp((a.z+155)/307)
    glow(c,a.x,a.y,11+23*d,'255,140,98',.99)
    sprite(c,a.x,a.y,2+3*d,'#ffecd6')
 }
 c.restore()
}
