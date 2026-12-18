import {smooth} from './camera.js'
// Original, opt-in sound. The score and rush follow the playhead, including seeking.
export class Sound {
 start(){
   const ac=this.audio=new AudioContext(),out=this.out=ac.createGain()
   out.gain.value=0;out.connect(ac.destination)
   const low=this.low=ac.createBiquadFilter()
   low.type='lowpass';low.frequency.value=360;low.connect(out)
   this.notes=[]
   for(const hz of [110,165,220,277.18,329.63,493.88,659.25]){
     const osc=ac.createOscillator(),level=ac.createGain()
     osc.type='sine';osc.frequency.value=hz
     level.gain.value=.001;osc.connect(level);level.connect(low);osc.start()
     this.notes.push(level)
   }
   const noise=ac.createBuffer(1,2*ac.sampleRate,ac.sampleRate),data=noise.getChannelData(0)
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
   const src=ac.createBufferSource(),filter=this.filter=ac.createBiquadFilter()
   filter.type='bandpass';filter.Q.value=.8
   src.buffer=noise;src.loop=true
   this.air=ac.createGain()
   src.connect(filter);filter.connect(this.air);this.air.connect(out);src.start()
 }
 set(on){
   if(!this.audio)this.start()
   this.on=on
   if(on)this.audio.resume()
   this.out.gain.setTargetAtTime(on?.38:0,this.audio.currentTime,.14)
 }
 update(p,playing){
   if(!this.audio||!this.on)return
   const now=this.audio.currentTime
   const fly=smooth(.37,.755,p)*(1-smooth(.757,.797,p))
   const hit=Math.exp(-(((p-.807)*21)**2))
   const sustain=playing?1:0
   const values=[.089,.071,.052,.056,.034,.033,.035]
   this.out.gain.setTargetAtTime(sustain*.38,now,.15)
   this.air.gain.setTargetAtTime(.08+fly*.43,now,.12)
   this.low.frequency.setTargetAtTime(440+480*fly+1400*hit,now,.12)
   this.filter.frequency.setTargetAtTime(320+780*fly,now,.12)
   this.notes.forEach((gain,i)=>{
      const note=values[i]*smooth(.03+.074*i,.15+.084*i,p)
      gain.gain.setTargetAtTime(note*(1-smooth(.925,1,p))+(i>3?hit*.12:0),now,.08)
   })
 }
}
