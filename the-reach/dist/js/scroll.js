import {clamp,smooth} from './camera.js'
import {handStart,materialAt} from './journeys/ocean/cues.js'

// Scroll positions stay native. Limit only how far the artwork can travel
// during a single frame, so a fast fling still shows the fall and the catch.
export const paperEdge=1.18,cvCatch=1.91
const move=(a,b,step)=>a+Math.sign(b-a)*Math.min(step,Math.abs(b-a))
export function advance(state,target,dt,cv,still,config){
 const end=cv?cvCatch:handStart
 const limit=.47+config.settle
 if(still){
   state.level=target
   state.age=target>=end?limit:0
 }else if(state.age>0&&target<end){
   // Reverse the skin wave first, before lifting the cube out of the hand.
   state.age=Math.max(0,state.age-dt*limit/.38)
   state.level=end
 }else{
   const {level}=state
   let next=target
   if(cv){
     if(target>paperEdge&&level<paperEdge)next=paperEdge
     if(target<paperEdge&&level>paperEdge)next=paperEdge
   }
   const release=cv&&Math.max(level,next)>paperEdge
   const speed=release?(cvCatch-paperEdge)/(target<level?.86:config.gather):
      cv?2.16:level>1.31&&target>level?.82:1.85
   state.level=move(level,next,dt*speed)
   if(Math.abs(state.level-next)<1e-6)state.level=next
   state.age=state.level>=end?Math.min(limit,state.age+dt):0
 }
 const {level,age}=state
 return {level,age,material:still?1:materialAt(age,config.settle),
    page:still?smooth(.07,.94,level):clamp(level),
    gather:still?smooth(paperEdge,cvCatch,level):clamp((level-paperEdge)/(cvCatch-paperEdge))}
}
