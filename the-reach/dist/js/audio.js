import {smooth} from './camera.js'

// Each sound has its own envelope so reversals and skipped flights can overlap tails.
export function mix(mode,level){
 const ocean=mode==='ocean'
 return {
   tide:ocean?.51*(1-.54*smooth(.1,.55,level))*(1-smooth(1.32,1.91,level)):0,
   hand:mode==='hello'||(ocean&&level>=1.72)||(mode==='cv'&&level>=1.78)
 }
}
const preferenceKey='reach:sound-muted'
export function getMuted(storage){
 try{return (storage??window.localStorage).getItem(preferenceKey)==='1'}catch{return false}
}
export function saveMuted(muted,storage){
 try{(storage??window.localStorage).setItem(preferenceKey,muted?'1':'0')}catch{}
}
export class Sound {
 constructor(){
   this.channels=new Map()
   this.files=new Map()
   this.on=false
 }
 set(on){
   // Use the media output path on iOS, including when the ringer is silent.
   if(navigator.audioSession && (on!==this.on)){
     try{navigator.audioSession.type=on?'playback':'auto'}catch{}
   }
   if(!this.ac){
     if(!on)return
     const ac=this.ac=new (window.AudioContext||window.webkitAudioContext)()
     this.master=ac.createGain()
     this.master.gain.value=0
     this.master.connect(ac.destination)
     for(const name of ['tiffany','orbit','flight','tide','catch','signal']){
       const file=fetch(new URL('../assets/audio/'+name+'.mp3',import.meta.url)).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()})
         .then(bytes=>ac.decodeAudioData(bytes))
         .catch(e=>{console.warn('Audio unavailable',name,e);return null})
       this.files.set(name,file)
     }
   }
   const changed=this.on!==on
   this.on=on
   if(on){
     // Resume directly inside the click/tap/key handler (including iOS).
     const ac=this.ac
     ac.onstatechange=()=>this.onState?.()
     ac.resume().catch(err=>console.warn('Audio resume failed',err))
     // Start a buffer synchronously in the gesture, before MP3 decoding awaits.
     if(!this.primed||ac.state!=='running'){
       const pulse=ac.createBufferSource()
       pulse.buffer=ac.createBuffer(1,1,ac.sampleRate)
       pulse.connect(ac.destination)
       pulse.start(0)
       this.primed=true
     }
     if(changed){
       this.master.gain.cancelScheduledValues(this.ac.currentTime)
       this.master.gain.setTargetAtTime(.70,this.ac.currentTime,.23)
     }
   }else{
     this.master.gain.cancelScheduledValues(this.ac.currentTime)
     this.master.gain.setTargetAtTime(0,this.ac.currentTime,.045)
     for(const key of [...this.channels.keys()])this.fade(key,.045)
   }
 }
 fade(key,tau){
   const track=this.channels.get(key)
   if(!track)return
   this.channels.delete(key)
   if(!track.source)return
   const now=this.ac.currentTime
   track.gain.gain.setTargetAtTime(0,now,tau)
   track.source.stop(now+tau*7)
 }
 async play(key,volume,attack,offset=0,duration=0){
   const track={volume}
   this.channels.set(key,track)
   const clip=await this.files.get(key)
   if(!clip||this.channels.get(key)!==track||offset>=clip.duration)return
   const ac=this.ac,source=track.source=ac.createBufferSource(),gain=track.gain=ac.createGain()
   source.buffer=clip;source.loop=key==='tide'||key==='orbit'
   if(duration)source.playbackRate.value=clip.duration/duration
   if(key==='tiffany')source.onended=()=>{
     if(this.channels.get(key)===track&&this.on)this.startOrbit()
   }
   source.connect(gain);gain.connect(this.master)
   gain.gain.value=0
   gain.gain.setTargetAtTime(track.volume,ac.currentTime,attack)
   source.start(0,offset)
 }
 startOrbit(){
   if(!this.channels.has('orbit'))this.play('orbit',.56,.54)
 }
 update(mode,level,position,playing,flightSeconds=3.85){
   if(!this.on)return
   const {hand,tide}=mix(mode,level)
   const voice=this.channels.get('tiffany')
   if(mode==='intro'&&playing){
     if(position>=4.93)this.startOrbit()
     else if(!voice){
       this.fade('orbit',.12)
       this.play('tiffany',.93,.025,position)
     }
   }else this.fade('tiffany',mode==='intro'?.02:.09)
   if(mode==='orbit')this.startOrbit()
   else if(mode!=='intro'||!playing)this.fade('orbit',mode==='travel'?.48:.12)
   if(mode==='travel'){
     if(!this.channels.has('flight'))this.play('flight',.59,.18,0,flightSeconds)
   }else this.fade('flight',.16)
   const sea=this.channels.get('tide')
   if(!tide)this.fade('tide',.42)
   else if(!sea)this.play('tide',tide,.65)
   else if(Math.abs(sea.volume-tide)>.002){
     sea.volume=tide
     sea.gain?.gain.setTargetAtTime(tide,this.ac.currentTime,.2)
   }
   if(mode!=='cv'||hand)this.fade('signal',.05)
   else if(!this.channels.has('signal')&&level<.25)this.play('signal',.6,.008)
   if(hand&&!this.channels.has('catch'))this.play('catch',.78,.19)
   if(!hand&&(mode!=='cv'&&mode!=='ocean'||level<1.48))this.fade('catch',.34)
 }
 visibility(hidden){
   if(!this.ac)return
   if(hidden)this.ac.suspend().catch(()=>{})
   else if(this.on)this.ac.resume().catch(()=>{})
 }
}
