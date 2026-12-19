import {Planet,noise} from '../../planet.js'
import {buffer,randomGenerator} from '../../light.js'
const {sin,cos,abs,hypot,max,min,exp,PI}=Math
const clamp=(v,a,b)=>max(a,min(v,b))
const trail=z=>2.4*sin(z*.18)+1.3*sin(z*.36)
const hill=(x,z,r)=>exp(-(x*x+z*z)/(r*r))
const lx=trail(34),lz=34
export function ground(x,z){
 const u=x-trail(z), rough=noise(x*.23,z*.23)+.42*noise(x*.64,z*.64)+.14*noise(x*2,z*2)
 const coast=clamp((10-u+4*sin(.22*z))*.38,0,1)
 const slope=max(0,-u-3)
 const land=1.05+2.8*hill(x-lx,z-34,10)+1.4*hill(x+1,z+3,9)+
 slope*(.24+.5*noise(x*.09,z*.07))+.55*rough*clamp(abs(u)-.9,0,1)
 return -1.7+(land+1.7)*coast*clamp((51-abs(z))*.13,0,1)*clamp((x+48)*.12,0,1)
}
const base=ground(lx,lz)
function build(){
 const data=[],random=randomGenerator(943)
 function tri(a,b,c,r,g,bv,k=0){for(const v of [a,b,c])data.push(...v,r,g,bv,k)}
 const point=(x,z)=>[x,ground(x,z),z]
 for(let i=-96;i<44;i++){
   let a=point(i/2,-52),b=point((i+1)/2,-52)
   for(let j=-103;j<=104;j++){
     const c=point(i/2,j/2),d=point((i+1)/2,j/2)
     if(max(a[1],b[1],c[1],d[1])>-.1){
       tri(a,b,c,0,0,0,1);tri(c,b,d,0,0,0,1)
     }
     a=c;b=d
   }
 }
 function ring(x,y,z,r,n,offset=0){
   return Array.from({length:n+1},(_,i)=>[x+r*cos(i*2*PI/n+offset),y,z+r*sin(i*2*PI/n+offset)])
 }
 function wall(a,b,col,k=0){
   for(let i=1;i<a.length;i++){
     tri(a[i-1],b[i-1],a[i],...col,k);tri(a[i],b[i-1],b[i],...col,k)
   }
 }
 const iron=[.045,.09,.12],red=[.67,.16,.09],white=[.65,.78,.74],gold=[1,.82,.43]
 function cyl(y,h,r,s,col,x=lx,z=lz,k=0){
   wall(ring(x,base+y,z,r,32),ring(x,base+y+h,z,s,32),col,k)
 }
 cyl(-.6,.9,2.25,2.25,iron);cyl(.3,.01,2.25,1.57,white)
 cyl(.3,6.7,1.6,1.14,white);cyl(7,1,1.14,1.07,red);cyl(8,1,1.07,1,white)
 cyl(9,.32,1,1.55,iron);cyl(9.32,.14,1.55,1.55,red);cyl(9.46,.02,1.55,.84,iron)
 cyl(9.47,1.31,.83,.83,gold,lx,lz,2);cyl(10.77,.18,1,1,iron);cyl(10.95,.74,1.1,.04,red);cyl(11.68,.67,.04,.04,iron)
 cyl(10.08,.05,1.5,1.5,iron)
 for(let i=0;i<16;i++){
   const a=i*PI/8
   cyl(9.45,.66,.024,.024,iron,lx+1.5*cos(a),lz+1.5*sin(a))
   if(i%2===0)cyl(9.45,1.36,.043,.043,iron,lx+.84*cos(a),lz+.84*sin(a))
 }
 for(const [y,h,w] of [[.31,2,.45],[4,.73,.19],[6,.73,.19]]){
   const p=[0,h].map(t=>[-w,w].map(u=>[lx+u,base+y+t,lz-1.62+(y+t)*.065]))
   wall(...p,iron)
 }
 for(let i=0;i<2700;i++){
   const x=random()*48-28,z=random()*100-50,y=ground(x,z),u=abs(x-trail(z))
   const r=.05+random()**4*(y<.4?1.65:u>6?1.06:.32)
   if(u<1.25||hypot(x-lx,z-lz)<3||y+r*1.5<0)continue
   const col=[.057,.135,.16],top=y+r*(.23+random()*.7)
   const a=ring(x,y-r,z,r,6),b=ring(x+r*.23,top,z,r*(.34+.41*random()),6,.39)
   for(let j=0;j<6;j++)b[j][1]+=r*(random()-.5)*.42
   b[6]=b[0];wall(a,b,col);wall(b,ring(x,top+r*.26,z,0,6),col)
 }
 for(let i=0;i<13000;i++){
   const x=random()*20-12,z=random()*90-45,y=ground(x,z)
   if(y<.65||abs(x-trail(z))<1.17+random()*.5||hypot(x-lx,z-lz)<2.4)continue
   const h=.1+random()*.38
   for(let j=0;j<4;j++){
     const a=x+random()*.24,b=z+random()*.24
     tri([a-.025,y-.09,b],[a+.025,y-.09,b+.03],[a+random()*.21,y+random()*h,b+.075],.12,.32+random()*.17,.27,3)
   }
 }
 return new Float32Array(data)
}
const common=`#version 300 es
precision highp float;
uniform vec3 eye,side,up,fwd,beacon;
uniform vec2 scale;
uniform float t;
uniform bool world;
`
const vs=common+`
in vec3 position,colour;
in float kind;
out vec3 pos,col;
flat out float type;
void main(){
 pos=position;col=colour;type=kind;
 if(!world){gl_Position=vec4(position.xy,1.,1.);return;}
 if(kind==3.)pos.x+=.045*sin(t*2.+pos.z+pos.x);
 vec3 v=pos-eye;
 float d=dot(fwd,v);
 gl_Position=vec4(vec2(dot(side,v),dot(up,v))/scale,d*1.0002-.08,d);
}`
const fs=common+`
uniform sampler2D globe,grain;
uniform vec2 resolution;
in vec3 pos,col;
flat in float type;
out vec4 pixel;
float n(vec2 p){return texture(grain,p/256.).r;}
float sq(float a){return a*a;}
vec3 horizon=vec3(.19,.65,.61);
vec3 sky(vec3 ray){
 float y=ray.y;
 vec3 c=mix(vec3(.009,.027,.085),horizon,exp(-y*10.));
 vec2 q=ray.xz/(y+.18);
 vec2 s=ray.xz/(1.+y)*940.;
 float star=n(floor(s)*7.+.5);
 c+=smoothstep(.990,1.,star)*exp(-18.*dot(fract(s)-.5,fract(s)-.5))*.82;
 for(int i=0;i<3;i++){
   float a=float(i);
   vec2 p=mat2(.84,.54,-.54,.84)*q;
   float u=p.x+t*.025+a*7.;
   float ribbon=p.y-1.25+.95*a+.33*sin(u*3.)+.28*sin(u*5.+sin(u*3.)+t*.07)+.15*n(vec2(u*8.,t*.16));
   float v=abs(ribbon);
   float b=exp(-v*(ribbon>0.?17.:3.3))*(.41+.35*n(vec2(u*38.,t*.23))+.24*n(vec2(u*187.,t*.3)));
   c+=mix(vec3(.05,1.,.64),vec3(.29,.14,.72),smoothstep(.0,.55,v+a*.09))*b*(.82-.19*a)*smoothstep(.04,.24,y);
   float pink=smoothstep(.53,.97,cos(5.2*u+a*3.1))*exp(-sq((ribbon+.044)/.058))*smoothstep(.06,.24,y);
   c=mix(c,vec3(.84,.075,.47),pink*(.44-.10*a));
   q=p;
 }
 vec3 moon=normalize(vec3(.62,.32,1.));
 vec3 right=normalize(cross(vec3(0,1,0),moon));
 vec2 uv=vec2(dot(ray,right),-dot(ray,cross(moon,right)))/.205;
 float r=length(uv);
 if(dot(ray,moon)>0.){
   c+=vec3(.09,.68,.67)*(.27*exp(-1.9*abs(r-1.))+.52*exp(-38.*abs(r-1.)));
   if(r<1.)c=mix(c,texture(globe,uv*.495+.5).rgb,.96);
 }
 float ridge=.015+.045*n(ray.xz*17.)+.016*n(ray.xz*64.)+.009*n(ray.xz*194.);
 ridge*=smoothstep(.18,.88,abs(ray.x-.52)+max(0.,-ray.z));
 if(y<ridge)c=mix(vec3(.05,.16,.21),horizon,.49*exp(-y*50.));
 return c;
}
void main(){
 vec3 c;
 if(!world){
   vec2 p=(gl_FragCoord.xy/resolution*2.-1.)*scale;
   vec3 d=normalize(fwd+side*p.x+up*p.y);
   if(d.y>=0.)c=sky(d);
   else{
     vec2 sea=eye.xz-d.xz*eye.y/d.y;
     vec2 q=sea*vec2(1.7,8.);
     float w=n(q+vec2(t*.24,t))+.5*n(q*2.2-t*.7)+.24*n(q*6.+t);
     float h=w-.87;
     vec3 reflected=normalize(vec3(d.x+.17*h,abs(d.y-.31*h),d.z+.06*h));
     c=sky(reflected)*vec3(.32,.46,.52)*(.64+.46*w);
     c+=vec3(.035,.39,.36)*step(0.,d.z)*exp(-sq((d.x-.52+h*.19)*9.))*pow(max(w,0.),4.)*exp(d.y*4.);
     c=mix(c,vec3(.01,.13,.16)*w,smoothstep(.3,.92,-d.y));
     c=mix(horizon*.7,c,smoothstep(.0,.018,-d.y));
   }
   vec3 b=normalize(beacon-eye);
   float l=length(d-b)*length(beacon-eye);
   c+=vec3(1.,.62,.21)*(.53*exp(-l*.44)+exp(-l*1.6));
   c+=vec3(.91,.77,.42)*exp(-abs(d.y-b.y)*95.-abs(d.x-b.x)*4.)*(.18+.14*sin(t*.8));
 }else{
   if(pos.y<0.)discard;
   vec3 normal=normalize(cross(dFdy(pos),dFdx(pos)));
   vec2 q=pos.xz+pos.y*.58;
   float f=.48*n(q*3.)+.32*n(q*15.)+.20*n(q*67.);
   float light=.36+.66*max(0.,dot(normal,normalize(vec3(.86,.61,.38))));
   c=col;
   if(type==1.){
     float u=abs(pos.x-2.4*sin(pos.z*.18)-1.3*sin(pos.z*.36));
     c=mix(vec3(.32,.34,.29),vec3(.067,.265,.21),smoothstep(.67,1.51,u+f*.65));
     c=mix(vec3(.064,.14,.17),c,smoothstep(.35,1.,pos.y));
     c*=.38+1.08*f;
     c+=vec3(.03,.42,.38)*exp(-pos.y*6.)*(.65+.35*sin(t+pos.z));
   }
   c*=light*vec3(.72,1.,1.);
   if(type==3.)c=col*(.45+f*.5);
   if(type==2.)c=vec3(1.,.91,.59);
   c+=vec3(1.,.59,.19)*.39*exp(-length(pos-beacon)*.58);
   c=mix(c,vec3(.14,.48,.48),1.-exp(-.000088*dot(pos-eye,pos-eye)));
 }
 pixel=vec4(c+(n(gl_FragCoord.xy)-.5)*.017,1.);
}`
function renderer(canvas){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:true})
 if(!gl)return software(canvas)
 const program=gl.createProgram()
 for(const [type,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
   const shader=gl.createShader(type)
   gl.shaderSource(shader,source);gl.compileShader(shader)
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
   gl.attachShader(program,shader)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 const uniform=name=>gl.getUniformLocation(program,name)
 const data=build()
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 const vertices=new Float32Array(data.length+21);vertices.set([-1,-1,0,0,0,0,0,3,-1,0,0,0,0,0,-1,3,0,0,0,0,0]);vertices.set(data,21);gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW)
 for(const [name,size,offset] of [['position',3,0],['colour',3,12],['kind',1,24]]){
   const i=gl.getAttribLocation(program,name)
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,28,offset)
 }
 const planet=new Planet('earth',384),rand=randomGenerator(231)
 for(const [i,name] of ['globe','grain'].entries()){
   gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
   if(i)gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,Uint8Array.from({length:65536},()=>rand()*256))
   gl.uniform1i(uniform(name),i)
 }
 gl.activeTexture(gl.TEXTURE0)
 gl.uniform3f(uniform('beacon'),lx,base+10.1,lz)
 let last=-1
 return (x,y,z,yaw,pitch,t)=>{
   const factor=min(devicePixelRatio,Math.sqrt(1250000/(innerWidth*innerHeight)))
   const w=Math.round(innerWidth*factor),h=Math.round(innerHeight*factor)
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}
   if(abs(t-last)>.22){
     planet.rotate(.31+t*.012)
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,planet.ctx.canvas)
     last=t
   }
   gl.uniform2f(uniform('resolution'),w,h)
   const sy=max(.64,.535*h/w)
   gl.uniform2f(uniform('scale'),sy*w/h,sy)
   gl.uniform1f(uniform('t'),t)
   gl.uniform3f(uniform('eye'),x,y,z)
   gl.uniform3f(uniform('fwd'),sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch))
   gl.uniform3f(uniform('side'),cos(yaw),0,-sin(yaw))
   gl.uniform3f(uniform('up'),-sin(yaw)*sin(pitch),cos(pitch),-cos(yaw)*sin(pitch))
   gl.clear(gl.DEPTH_BUFFER_BIT)
   gl.disable(gl.DEPTH_TEST);gl.uniform1i(uniform('world'),0);gl.drawArrays(gl.TRIANGLES,0,3)
   gl.enable(gl.DEPTH_TEST);gl.uniform1i(uniform('world'),1);gl.drawArrays(gl.TRIANGLES,3,data.length/7)
 }
}
let draw
export function explore(dialog,still){
 const canvas=dialog.querySelector('canvas'),pad=dialog.querySelector('.stick'),hint=dialog.querySelector('p')
 draw??=renderer(canvas)
 let x=.9,z=-2,yaw=innerWidth<innerHeight?.324:.228,pitch=.12,clock=0,last=0,frame,look,stick,dx=0,dz=0
 let elevation=ground(x,z)
 const keys=new Set(),controller=new AbortController()
 const on=(el,event,fn)=>el.addEventListener(event,fn,{signal:controller.signal})
 const reset=()=>{keys.clear();dx=dz=0;look=stick=null;pad.firstElementChild.style.transform=''}
 dialog.showModal()
 hint.style.opacity=1
 const timeout=setTimeout(()=>hint.style.opacity=0,6500)
 on(dialog,'close',()=>{cancelAnimationFrame(frame);clearTimeout(timeout);controller.abort();reset()})
 on(window,'blur',reset)
 on(window,'popstate',()=>dialog.close())
 on(dialog,'keydown',e=>{
   if(/^(Key[WASD]|Arrow(Left|Right|Up|Down))$/.test(e.code)){e.preventDefault();keys.add(e.code)}
 })
 on(dialog,'keyup',e=>keys.delete(e.code))
 on(canvas,'pointerdown',e=>{
   if(look)return
   canvas.setPointerCapture(e.pointerId);look={id:e.pointerId,x:e.clientX,y:e.clientY}
 })
 on(canvas,'pointermove',e=>{
   if(e.pointerId!==look?.id)return
   const s=1.85/min(innerWidth,innerHeight)
   yaw-=(e.clientX-look.x)*s;pitch=clamp(pitch+(e.clientY-look.y)*s,-1.15,1.42)
   look.x=e.clientX;look.y=e.clientY
 })
 on(canvas,'lostpointercapture',()=>look=null)
 function move(e){
   if(e.pointerId!==stick)return
   const box=pad.getBoundingClientRect(),a=e.clientX-box.left-box.width/2,b=e.clientY-box.top-box.height/2
   const r=max(32,hypot(a,b))
   dx=a/r;dz=-b/r
   pad.firstElementChild.style.transform='translate('+dx*30+'px,'+(-dz*30)+'px)'
 }
 on(pad,'pointerdown',e=>{stick=e.pointerId;pad.setPointerCapture(stick);move(e)})
 on(pad,'pointermove',move)
 on(pad,'lostpointercapture',()=>{dx=dz=0;stick=null;pad.firstElementChild.style.transform=''})
 function step(now){
   const dt=min(.12,(now-last)*.001);last=now
   if(!still)clock+=dt
   yaw+=dt*1.46*(keys.has('ArrowRight')-keys.has('ArrowLeft'))
   const a=dx+keys.has('KeyD')-keys.has('KeyA'),b=dz+(keys.has('KeyW')||keys.has('ArrowUp'))-(keys.has('KeyS')||keys.has('ArrowDown'))
   const speed=dt*3.35/max(1,hypot(a,b))
   const valid=(u,v)=>ground(u,v)>.15&&hypot(u-lx,v-lz)>2.46&&u>trail(v)-9
   const nx=x+(a*cos(yaw)+b*sin(yaw))*speed,nz=z+(b*cos(yaw)-a*sin(yaw))*speed
   if(valid(nx,z))x=nx
   if(valid(x,nz))z=nz
   elevation+=(ground(x,z)-elevation)*(1-exp(-dt*15))
   draw(x,elevation+1.62,z,yaw,pitch,clock)
   frame=requestAnimationFrame(step)
 }
 step(performance.now())
}

// CPU fallback for browsers with hardware acceleration disabled.
// Cache the sky on a stereographic disc; the camera samples it again in the sea.
function software(canvas){
 const ctx=canvas.getContext('2d',{alpha:false}),planet=new Planet('earth',256)
 const sky=buffer(1536,1536),rand=randomGenerator(147)
 const grad=sky.createRadialGradient(768,768,0,768,768,759)
 for(const [stop,col] of [[0,'#080e29'],[.64,'#02112a'],[.88,'#003039'],[.98,'#19887e'],[1,'#7deacf']])grad.addColorStop(stop,col)
 sky.fillStyle=grad;sky.fillRect(0,0,1536,1536)
 for(let i=0;i<9200;i++){
   sky.fillStyle='rgba(221,246,255,'+rand()**3+')'
   sky.fillRect(rand()*1536,rand()*1536,1.6,1.6)
 }
 sky.globalCompositeOperation='lighter'
 for(let j=0;j<5;j++){
   sky.save();sky.translate(768,768);sky.rotate(1.26*j)
   for(let i=-960;i<960;i++){
     const x=i*.78,y=420+67*sin(i*.006+j)+32*sin(i*.013+sin(i*.011))+10*noise(i*.04,j)
     const h=130+70*sin(i*.01)+40*rand()
     const g=sky.createLinearGradient(0,y-h,0,y+19)
     g.addColorStop(0,'#5622ed00');g.addColorStop(.53,'#547adc32');const pink=clamp((cos(i*.015+j*2.4)-.52)*2.1,0,1)
     g.addColorStop(.79,'#36d9b452')
     g.addColorStop(.91,'rgba('+Math.round(27+200*pink)+','+Math.round(255-192*pink)+',183,.62)')
     g.addColorStop(.97,'#1bffb466');g.addColorStop(1,'#25ffc200')
     sky.globalAlpha=(.26+.74*noise(i*.15,j))*(1-abs(i)/960)
     sky.strokeStyle=g;sky.beginPath();sky.moveTo(x,y+19);sky.lineTo(x*.74,y-h);sky.stroke()
   }
   sky.restore()
 }
 const stars=sky.getImageData(0,0,1536,1536).data
 const data=build(),faces=[]
 for(let i=0;i<data.length;i+=21){
   const x=data[i],y=data[i+1],z=data[i+2],k=data[i+6]
   if(max(y,data[i+8],data[i+15])<0||k===3&&rand()>.32)continue
   const ax=data[i+7]-x,ay=data[i+8]-y,az=data[i+9]-z,bx=data[i+14]-x,by=data[i+15]-y,bz=data[i+16]-z
   let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx
   const light=k===2?1.36:k===3?.74:.39+.61*abs(.81*nx+.58*ny+.25*nz)/(hypot(nx,ny,nz)||1)
   let r=data[i+3],g=data[i+4],b=data[i+5]
   if(k===1){
     if(y<.35){r=.045;g=.22;b=.23}
     else if(abs(x-trail(z))<.9+rand()*.32){r=.31;g=.33;b=.29}
     else {r=.059;g=.25;b=.204}
   }
   const m=light*(k===1?.69+rand()*.33:1)*255
   faces.push(i,m*r*.81,m*g,m*b,k)
 }
 let img,depth,w,h
 const sx=new Float32Array(3),sy=new Float32Array(3),iz=new Float32Array(3)
 return (x,y,z,yaw,pitch,t)=>{
   const scale=min(1,Math.sqrt(414000/(innerWidth*innerHeight)))
   if(!img||w!==Math.round(innerWidth*scale)||h!==Math.round(innerHeight*scale)){
     canvas.width=w=Math.round(innerWidth*scale);canvas.height=h=Math.round(innerHeight*scale)
     img=ctx.createImageData(w,h);depth=new Float32Array(w*h)
   }
   depth.fill(0)
   const pixels=img.data,ca=cos(yaw),sa=sin(yaw),cp=cos(pitch),sp=sin(pitch),f=min(h/1.28,w/1.07)
   planet.rotate(.31+t*.012)
   const earth=planet.image.data,drift=.023*sin(t*.25)
   for(let row=0;row<h;row++){
     const v=(h*.5-row)/f,dy=sp+cp*v,forward=cp-sp*v,sea=dy<0
     for(let col=0;col<w;col++){
       const u=(col-w*.5)/f,dx=ca*u+sa*forward,dz=ca*forward-sa*u
       const len=1/Math.sqrt(1+u*u+v*v)
       let a=dx*len,b=abs(dy)*len,c=dz*len,m=1,shine=0
       if(sea){
         const q=x-dx*y/dy,l=z-dz*y/dy
         const wave=noise(q*1.7,l*9+t)+.43*noise(q*5+t,l*23)-.715
         a+=wave*.14;b=abs(b+wave*.27);m=.33+.26*wave
         if(c>0)shine=(.67+wave)**4*94/(1+115*(a-.52)**2+11*b*b)
       }
       const s=755/(1+b),p=4*((768+(a+c*drift)*s|0)+1536*(768+(c-a*drift)*s|0))
       let red=stars[p],green=stars[p+1],blue=stars[p+2]
       const eu=(.85*a-.527*c)*4.88,ev=(.965*b-.138*a-.223*c)*4.88,r=eu*eu+ev*ev
       if(c>0&&r<1){
         const j=4*((128+127*eu|0)+256*(128-127*ev|0))
         red=earth[j];green=earth[j+1];blue=earth[j+2]
       }else if(c>0){
         const glow=1/(1+8*abs(r-1))
         green+=135*glow;blue+=117*glow
       }
       const j=4*(row*w+col)
       pixels[j]=red*m+shine*.3;pixels[j+1]=green*m+(sea?11+shine:0);pixels[j+2]=blue*m+(sea?17+shine*.9:0);pixels[j+3]=255
     }
   }
   // Perspective projection and inverse-depth triangle fill.
   for(let j=0;j<faces.length;j+=5){
     const i=faces[j],dx=data[i]-x,dz=data[i+2]-z
     const d=dx*sa+dz*ca
     if(d< -4-abs(data[i+1]-y)*w/f||abs(dx*ca-dz*sa)>max(d,0)*w/f+abs(data[i+1]-y)*w/f+12)continue
     let visible=true
     for(let k=0;k<3;k++){
       const a=i+7*k,u=data[a]-x,v=data[a+1]-y,l=data[a+2]-z,forward=u*sa+l*ca
       const distance=forward*cp+v*sp
       if(distance<=.025){visible=false;break}
       iz[k]=1/distance;sx[k]=w*.5+(u*ca-l*sa)*f*iz[k];sy[k]=h*.5-(v*cp-forward*sp)*f*iz[k]
     }
     if(!visible)continue
     const left=max(0,Math.ceil(min(sx[0],sx[1],sx[2]))),right=min(w-1,max(sx[0],sx[1],sx[2]))
     const top=max(0,Math.ceil(min(sy[0],sy[1],sy[2]))),bottom=min(h-1,max(sy[0],sy[1],sy[2]))
     if(left>right||top>bottom)continue
     const ax=sx[1]-sx[0],ay=sy[1]-sy[0],bx=sx[2]-sx[0],by=sy[2]-sy[0],det=ax*by-ay*bx
     if(abs(det)<.001)continue
     const fog=min(.52,.000086*(dx*dx+dz*dz))
     const r=faces[j+1]*(1-fog)+36*fog,g=faces[j+2]*(1-fog)+121*fog,b=faces[j+3]*(1-fog)+119*fog
     for(let row=top;row<=bottom;row++){
       for(let col=left;col<=right;col++){
         const u=((col-sx[0])*by-(row-sy[0])*bx)/det,v=((row-sy[0])*ax-(col-sx[0])*ay)/det
         if(u<0||v<0||u+v>1)continue
         const index=row*w+col,inv=(1-u-v)*iz[0]+u*iz[1]+v*iz[2]
         if(inv<=depth[index]||(sp+cp*(h*.5-row)/f)<-y*inv)continue
         depth[index]=inv
         const grain=faces[j+4]===1?(((index*139)%257)/257-.5)*12:0
         pixels[index*4]=r+grain;pixels[index*4+1]=g+grain;pixels[index*4+2]=b+grain
       }
     }
   }
   ctx.putImageData(img,0,0)
   const u=lx-x,v=base+10.1-y,l=lz-z,d=u*sa+l*ca,dist=d*cp+v*sp
   if(dist>0){
     const a=w*.5+f*(u*ca-l*sa)/dist,b=h*.5-f*(v*cp-d*sp)/dist,r=f*5/dist
     const glow=ctx.createRadialGradient(a,b,0,a,b,r)
     glow.addColorStop(0,'#fffada');glow.addColorStop(.18,'#ffac39ad');glow.addColorStop(1,'#ffa52900')
     ctx.fillStyle=glow;ctx.fillRect(a-r,b-r,2*r,2*r)
   }
 }
}
