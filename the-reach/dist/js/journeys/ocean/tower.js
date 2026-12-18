import {glow} from '../../light.js'
import {smooth as sm} from '../../camera.js'

function rect(c,x,y,width,height,col){c.fillStyle=col;c.fillRect(x,y,width,height)}
function circle(c,x,y,r,col){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.fill()}
function poly(c,points,col){c.beginPath();for(let p of points)c.lineTo(...p);c.closePath();c.fillStyle=col;c.fill()}
function line(c,x,y,x2,y2,col,width=1){c.lineWidth=width;c.strokeStyle=col;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke()}
function grad(c,x,y,x1,y1,colors){const g=c.createLinearGradient(x,y,x1,y1);for(let [p,v] of colors)g.addColorStop(p,v);return g}

export function lighthouse(c,{si,project},t,lit){
 const [x,y,p]=project(-10,30,99)
 function cyl(y1,y2,r1,r2,col){
    const [bx,by,bt]=project(-10,y1,99),[tx,ty,tt]=project(-10,y2,99)
    const a=r1*bt,b=r2*tt
    let g=grad(c,bx-a,by,bx+a,by,[[0,col[0]],[.55,col[1]],[1,col[2]]])
    poly(c,[[bx-a,by],[tx-b,ty],[tx+b,ty],[bx+a,by]],g)
    c.beginPath();c.ellipse(tx,ty,b,b*Math.max(.11,Math.abs(si)),0,0,Math.PI*2);c.fillStyle=col[1];c.fill()
 }
 const dark=['#060d19','#152933','#68a89e'],white=['#19313c','#60847e','#e6eac8'],coral=['#51102a','#c02f26','#ff9351']
 const [tx,ty,tr]=project(-10,13.45,99)
 c.beginPath();c.ellipse(tx,ty,tr*3.2,tr*(.5+.7*si),0,0,Math.PI*2);c.fillStyle='#04081188';c.fill()
 cyl(13.45,27.8,2,1.2,white);cyl(24.1,26.3,1.49,1.35,coral);cyl(27.72,28.38,1.75,1.75,dark)
 cyl(28.4,28.68,1.55,1.55,coral);cyl(28.66,30.13,1.02,1.02,lit?['#d05516','#ffe375','#fffadb']:dark)
 cyl(30.14,30.46,1.33,1.4,dark);cyl(30.42,31.26,1.52,.08,coral);cyl(31.24,32.23,.077,.077,dark)
 const [lx,ly,lp]=project(-10,28.4,99)
 c.save();c.globalAlpha*=sm(.4,4,p)
 for(let i=-2;i<=2;i++)line(c,lx+i*.83*lp,ly,lx+i*.83*lp,ly-lp*.99,'#0d1930',p*.113)
 line(c,lx-1.7*lp,ly-lp*.97,lx+1.7*lp,ly-lp*.97,'#162330',p*.105)
 for(let alt of [18,21,23.8]){
    const [ax,ay,ap]=project(-10,alt,99)
    rect(c,ax-.47*ap,ay-.5*ap,.39*ap,.73*ap,'#102334')
 }
 rect(c,tx+.36*tr,ty-1.78*tr,.64*tr,1.77*tr,'#051423')
 c.restore()
 if(!lit)return [x,y+.49*p]
 const flash=.45+.55*(.5+.5*Math.cos(t*3.39-.2))**4
 const rad=Math.max(2.8,p*.72)
 c.save();c.globalCompositeOperation='lighter'
 glow(c,x,y+.49*p,rad*12,'255,137,29',.71*flash)
 glow(c,x,y+.49*p,rad*8,'255,189,66',.84*flash,.13)
 glow(c,x,y+.49*p,rad*3.1,'255,223,141',.80)
 circle(c,x,y+.49*p,rad*.52,'#fffadc');c.restore();return [x,y+.49*p]
}
