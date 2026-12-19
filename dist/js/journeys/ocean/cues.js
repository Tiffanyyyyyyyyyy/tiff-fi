import {smooth,clamp} from '../../camera.js'

// Distances are in viewport heights at the default dive length. These are
// scene coordinates only. The document itself owns all scrolling.
export const span=2
export const galleryStop=.82
export const handStart=1.78
export const flightOverlap=.523
export const tiltAge=(trip,config)=>(trip-1)*config.travel+flightOverlap*config.tilt
export const flightPhase=(seconds,config)=>clamp(1+(seconds-config.tilt)/
   (.84*config.travel+(1-flightOverlap)*config.tilt))
export const materialAt=(elapsed,duration)=>smooth(.47,.47+duration,elapsed)
export function cues(level,still=false){
 const enter=still?smooth(.04,.58,level):smooth(.245,.582,level)
 const leave=smooth(1.215,1.78,level)
 const bed=still?smooth(1.24,1.81,level):smooth(1.35,1.907,level)
 const line=1.10-1.22*smooth(.005,.432,level)
 return {
   line,enter,bed,
   water:still?1-enter:1-smooth(.26,.545,level),
   title:still?1-enter:1-smooth(.025,.221,level),
   captions:still?enter*(1-bed):smooth(.39,.594,level)*(1-smooth(1.215,1.52,level)),
   drift:still?0:(level-.862)*1.9,
   exit:still?0:leave,
   visible:still?enter:smooth(.15,.76,enter)*(1-smooth(.19,.96,leave)),
   emerge:still?1:enter
 }
}

// The labels use the same anchors as the 3D objects. Only the sculptures bob.
const depths=[1,.7,1.14,.86]
export function placement(frame,index,stage,parallax=1){
 const {w,h,portrait:m}=frame
 const k=m?Math.min(w/390,h/777):Math.min(w/1440,h/810)
 const z=depths[index]
 const q=stage.drift
 const rise=1-stage.emerge
 const move=(.41*rise-.58*stage.exit)*z-.033*q*z*parallax
 const cx=(m?[.24,.76,.24,.76]:[.146,.381,.62,.851])[index]*w
 const cy=(m?[.268,.44,.61,.78]:[.48,.394,.487,.397])[index]*h
 const x=cx+q*k*(m?4:16)*(index-1)*parallax
 const y=cy+h*move
 const rest=(m?[.29,.29,.29,.29]:[.54,.55,.56,.55])[index]*k
 const scale=rest*(1+q*.028*z*parallax+stage.exit*.19-rise*.1*z)
 return {x,y,k,scale,
   labelX:m?w*(index%2?.09:.465):x,
   labelY:m?y:y+k*168}
}
