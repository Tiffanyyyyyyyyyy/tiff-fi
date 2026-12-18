// Add only a reading interval between the two original transitions.
// The old virtual levels and gather timings remain unchanged.
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
export const cvLength=1.52
export function cvScrollRange(h,overflow){return Math.round(cvLength*h+overflow)}
export function cvScrollDepth(scroll,h,overflow){
 const s=Math.max(0,scroll)
 return clamp(s<=h?s/h:s<=h+overflow?1:(s-overflow)/h,0,cvLength)
}
export function cvScrollOffset(scroll,h,overflow){return clamp(scroll-h,0,overflow)}
