import {Scene, Mesh, BufferGeometry, Float32BufferAttribute, MeshBasicMaterial,
        Vector3, Group, PerspectiveCamera, Matrix4, MathUtils} from '../lib/three.core.min.js'

// Anatomical landmarks in plate units (1672 × 941). Each row defines a cross-section
// [x,y,z,half-width,half-depth,roll]. The three columns are reach, flight and catch.
// Z+ faces the viewer. The wrist rolls into supination during the last pose.
const PALM = [
 [[1930,1420,300,172,136,-38], [1010,1100,610,172,136,-44], [1080,780,465,172,136,-46]],
 [[1665,1090,187,143,106,-40], [705,765,330,143,106,-45], [738,602,252,157,110,-55]],
 [[1492,920,116,126,91,-36], [493,555,176,126,91,-44], [470,382,127,134,98,-56]],
 [[1405,818,68,107,74,-35], [412,462,103,107,74,-43], [317,268,60,112,77,-59]],
 [[1311,735,22,103,61,-29], [327,382,43,103,61,-42], [202,184,14,103,63,-62]],
 [[1280,684,10,125,68,-17], [276,332,25,125,68,-41], [150,146,-4,125,68,-67]],
 [[1264,623,5,144,72,-11], [232,276,12,144,72,-40], [89,133,-15,144,72,-65]],
 [[1259,554,2,142,64,0], [186,220,5,142,64,-39], [24,114,-13,142,64,-68]],
 [[1262,491,0,136,52,7], [158,185,0,136,52,-38], [-29,98,-11,136,52,-66]],
 [[1259,459,-5,131,35,9], [145,167,-5,131,35,-37], [-63,88,-11,131,35,-68]],
 [[1254,442,-10,102,15,8], [130,159,-10,102,15,-36], [-76,85,-12,102,15,-68]],
 [[1254,439,-10,76,1,8], [128,157,-12,76,1,-36], [-80,84,-14,76,1,-68]]
]
const DIGITS = [
 // Thumb
 [
 [[1232,634,-7],[213,320,-21],[121,137,-62],85],
 [[1174,629,-6],[159,335,-38],[107,111,-103],73],
 [[1102,604,-15],[86,333,-57],[119,63,-145],53],
 [[1069,562,-28],[39,324,-78],[132,11,-168],41],
 [[1032,518,-42],[-11,307,-90],[143,-43,-180],35],
 [[1008,491,-51],[-39,291,-98],[142,-76,-180],31],
 [[990,479,-57],[-62,276,-99],[136,-97,-174],26],
 [[974,467,-60],[-76,262,-100],[129,-114,-166],17],
 [[960,461,-61],[-86,245,-98],[118,-127,-158],2]
 ],
 // Index
 [
 [[1178,492,-3],[95,245,-37],[-29,80,-113],48],
 [[1158,433,-5],[48,194,-39],[-84,49,-123],38],
 [[1134,366,-12],[-8,142,-53],[-134,-2,-123],33],
 [[1114,329,-17],[-35,116,-62],[-149,-38,-120],31],
 [[1094,276,-29],[-72,78,-73],[-156,-94,-108],28],
 [[1081,251,-35],[-88,53,-83],[-153,-121,-99],26],
 [[1076,236,-36],[-97,38,-86],[-147,-136,-90],19],
 [[1070,224,-37],[-102,23,-87],[-139,-143,-85],2]
 ],
 // Middle
 [
 [[1243,491,1],[150,207,5],[-41,96,-38],45],
 [[1240,415,1],[117,146,-7],[-108,76,-42],39],
 [[1231,332,-8],[78,86,-27],[-180,35,-42],36],
 [[1217,291,-18],[64,57,-58],[-209,1,-39],32],
 [[1210,239,-38],[49,22,-92],[-230,-52,-34],28],
 [[1200,213,-45],[46,9,-119],[-232,-83,-23],24],
 [[1196,201,-46],[48,4,-137],[-230,-99,-19],18],
 [[1193,194,-47],[49,3,-151],[-225,-111,-15],2]
 ],
 // Ring
 [
 [[1309,504,0],[208,172,36],[-43,112,36],44],
 [[1318,422,-8],[190,116,11],[-109,111,40],36],
 [[1312,360,-24],[168,72,-34],[-171,86,44],32],
 [[1301,315,-56],[158,47,-78],[-208,57,52],28],
 [[1294,287,-72],[152,47,-113],[-240,18,62],27],
 [[1291,270,-81],[149,54,-136],[-252,-7,72],23],
 [[1287,260,-85],[148,60,-147],[-254,-23,78],17],
 [[1281,254,-91],[147,70,-157],[-253,-32,80],2]
 ],
 // Little
 [
 [[1361,531,-17],[256,151,47],[-12,130,97],36],
 [[1376,473,-28],[265,104,25],[-70,134,105],29],
 [[1391,419,-39],[271,78,-14],[-127,117,114],24],
 [[1388,388,-51],[268,67,-49],[-156,102,122],21],
 [[1385,361,-71],[258,71,-76],[-181,78,132],19],
 [[1387,350,-82],[254,79,-90],[-193,60,139],13],
 [[1387,343,-85],[247,89,-101],[-197,44,142],1]
 ]
]
const V = ()=>new Vector3()
const {lerp,degToRad} = MathUtils
const phase = (a,b,c,reach,turn)=>lerp(lerp(a,b,reach),c,turn)
// Blend the finger roots into the metacarpals, including the hand's little-finger edge.
for(const finger of DIGITS){
 const [a,b,c,r]=finger[0]
 const cap=(pt,cx,cy,cz)=>[pt[0]+cx,pt[1]+cy,pt[2]+cz]
 finger.unshift([cap(a,2,42,0),cap(b,29,36,-3),cap(c,42,1,-7),r*.81])
}
const sides=24
const material = new MeshBasicMaterial()
function loft(rows, palm=false, digit=-1) {
 const rings = rows.map(()=>({pos:V(), u:V(), v:V(), tangent:V()}))
 const geo=new BufferGeometry()
 const p=new Float32BufferAttribute(new Float32Array(rows.length*sides*3),3)
 const n=p.clone(), indices=[]
 geo.setAttribute('position',p);geo.setAttribute('normal',n)
 for(let j=1;j<rows.length;j++)for(let i=0;i<sides;i++){
   const a=(j-1)*sides+i,b=(j-1)*sides+(i+1)%sides
   indices.push(a,a+sides,b,b,a+sides,b+sides)
 }
 geo.setIndex(indices)
 const mesh=new Mesh(geo,material)
 const normal=V(),dir=V(),edge=V()
 mesh.userData.pose=(reach,turn,breathe,grip)=>{
   for(let j=0;j<rings.length;j++){
     const a=rows[j][0],b=rows[j][1],c=rows[j][2]
     const r=rings[j],pos=r.pos
     pos.set(phase(a[0]-1182,b[0],c[0],reach,turn), -phase(a[1]-372,b[1],c[1],reach,turn), phase(a[2],b[2],c[2],reach,turn))
     if(!palm){
       // Let the distal joints follow an arc around the turning palm.
       const arc=Math.sin(Math.PI*turn)*Math.min(1,j/(rings.length-1)*1.28)**1.65
       pos.x+=arc*[97,-20,-91,-116,-121][digit]
       pos.y+=arc*[58,22,-8,-26,-27][digit]
       pos.z+=arc*[-103,-51,17,52,60][digit]
       // A small inward motion after contact, with a stationary wrist.
       const pinch=grip*(j/(rings.length-1))**2
       pos.x+=pinch*[7,11,-8,-4,-2][digit]
       pos.z+=pinch*[1,13,8,4,2][digit]
       const flex=(j/(rings.length-1))**2*breathe
       pos.y+=flex*2.8;pos.x+=flex*3.2;pos.z+=flex*1.7
     }
     r.width=palm?a[3]:rows[j][3]
     r.depth=palm?a[4]:rows[j][3]*.93
   }
   for(let j=0;j<rings.length;j++){
     const r=rings[j], hi=rings[Math.min(j+1,rings.length-1)],lo=rings[Math.max(j-1,0)]
     r.tangent.subVectors(hi.pos,lo.pos).normalize()
     if(palm){
       const [a,b,c]=rows[j], angle=degToRad(phase(a[5],b[5],c[5],reach,turn))
       const roll=phase(0,.41,1.41,reach,turn)
       r.u.set(Math.cos(roll)*Math.cos(angle),-Math.cos(roll)*Math.sin(angle),Math.sin(roll))
     } else if(!j) {
       r.u.set(1,0,.38)
       if(Math.abs(r.u.dot(r.tangent))>.91)r.u.set(0,1,0)
       r.u.addScaledVector(r.tangent,-r.u.dot(r.tangent)).normalize()
     }else{
       r.u.copy(lo.u).addScaledVector(r.tangent,-lo.u.dot(r.tangent)).normalize()
     }
     r.v.crossVectors(r.u,r.tangent).normalize()
     for(let i=0;i<sides;i++){
       const t=i/sides*Math.PI*2
       dir.copy(r.pos).addScaledVector(r.u,Math.cos(t)*r.width).addScaledVector(r.v,Math.sin(t)*r.depth)
       p.setXYZ(j*sides+i,dir.x,dir.y,dir.z)
     }
   }
   // Derivatives of the loft include the changing radius around the pads and nails.
   const read=(out,j,i)=>out.fromBufferAttribute(p,j*sides+(i+sides)%sides)
   for(let j=0;j<rings.length;j++)for(let i=0;i<sides;i++){
     read(dir,Math.min(j+1,rings.length-1),i).sub(read(normal,Math.max(j-1,0),i))
     read(edge,j,i+1).sub(read(normal,j,i-1))
     normal.crossVectors(dir,edge).normalize()
     n.setXYZ(j*sides+i,normal.x,normal.y,normal.z)
   }
   p.needsUpdate=n.needsUpdate=true
 }
 return mesh
}

export function createHand(){
 const scene=new Scene(),hand=new Group()
 hand.add(loft(PALM,true),...DIGITS.map((rows,i)=>loft(rows,false,i)))
 scene.add(hand)
 const camera=new PerspectiveCamera(28,1,1,10000)
 const projection=new Matrix4(), mv=new Matrix4()
 const normal=V(),pos=V()
 return {scene,hand,camera,
  pose(state){
   const {reach,turn,breath,tiltX,tiltY}=state
   hand.rotation.set(tiltY,tiltX,0,'YXZ')
   for(let i=0;i<hand.children.length;i++)hand.children[i].userData.pose(reach,turn,breath*Math.cos(i*.95),state.grip||0)
   scene.updateMatrixWorld(true)
  },
  project(grid,state){
   // Off-axis perspective camera, focused on the sun in frame 0. Dolly nearer
   // during the turn so parallax reveals the space between the curled fingers.
   const {originX,originY,scale,reach,turn}=state
   const d=phase(9500,2300,2550,reach,turn)
   camera.position.z=d
   camera.fov=2*Math.atan(grid.h*grid.cell/(2*scale*d))*180/Math.PI
   camera.aspect=grid.w/grid.h
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
   grid.depth.fill(-Infinity)
   for(const mesh of hand.children){
      mv.multiplyMatrices(camera.matrixWorldInverse,mesh.matrixWorld)
      projection.multiplyMatrices(camera.projectionMatrix,mv)
      const g=mesh.geometry, len=g.attributes.position.count
      const coords=mesh.userData.projected??=new Float32Array(7*len)
      for(let i=0;i<len;i++){
        pos.fromBufferAttribute(g.attributes.position,i)
        const z=pos.x*mv.elements[2]+pos.y*mv.elements[6]+pos.z*mv.elements[10]
        pos.applyMatrix4(projection)
        normal.fromBufferAttribute(g.attributes.normal,i).transformDirection(mv)
        const k=i*7
        coords[k]=pos.x*grid.w*.5+originX/grid.cell-.5
        coords[k+1]=-pos.y*grid.h*.5+originY/grid.cell-.5
        coords[k+2]=z
        coords[k+3]=normal.x;coords[k+4]=normal.y;coords[k+5]=normal.z
        coords[k+6]=i
      }
      rasterize(grid,coords,g.index.array)
   }
  }
 }
}

export function createGrid(width,height,cell){
 const w=Math.ceil(width/cell),h=Math.ceil(height/cell)
 return {w,h,cell,depth:new Float32Array(w*h),normals:new Float32Array(w*h*3)}
}

// A tiny software depth prepass for the pixel renderer. It only shades the
// frontmost surface once per voxel column, even where the fingers overlap.
function rasterize(grid,pts,idx){
 const {w,h,depth,normals}=grid
 for(let face=0;face<idx.length;face+=3){
   const a=idx[face]*7,b=idx[face+1]*7,c=idx[face+2]*7
   const ax=pts[a],ay=pts[a+1],bx=pts[b],by=pts[b+1],cx=pts[c],cy=pts[c+1]
   const minX=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),maxX=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)))
   const minY=Math.max(0,Math.ceil(Math.min(ay,by,cy))),maxY=Math.min(h-1,Math.floor(Math.max(ay,by,cy)))
   if(minX>maxX||minY>maxY)continue
   const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
   if(Math.abs(det)<1e-7)continue
   const dxU=(by-cy)/det,dyU=(cx-bx)/det,dxV=(cy-ay)/det,dyV=(ax-cx)/det
   for(let y=minY;y<=maxY;y++){
     let u=dxU*(minX-cx)+dyU*(y-cy),v=dxV*(minX-cx)+dyV*(y-cy)
     for(let x=minX;x<=maxX;x++,u+=dxU,v+=dxV){
       if(u<-.0001||v<-.0001||u+v>1.0001)continue
       const m=1-u-v,i=y*w+x,z=pts[a+2]*u+pts[b+2]*v+pts[c+2]*m
       if(z<=depth[i])continue
       depth[i]=z
       for(let j=0;j<3;j++)normals[i*3+j]=pts[a+3+j]*u+pts[b+3+j]*v+pts[c+3+j]*m
     }
   }
 }
}
