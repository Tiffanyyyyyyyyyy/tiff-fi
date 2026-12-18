import {smooth} from './camera.js'

// Each sound has its own envelope so reversals and skipped flights can overlap tails.
export function mix(mode,level){
 const ocean=mode==='ocean'
 return {
   tide:ocean?.51*(1-.54*smooth(.1,.55,level))*(1-smooth(1.32,1.91,level)):0,
   hand:mode==='hello'||(ocean&&level>=1.72)||(mode==='cv'&&level>=1.78)
 }
}
export class Sound {
 constructor(){
   this.channels=new Map()
   this.files=new Map()
   this.on=false
 }
 set(on){
   if(!this.ac){
     const ac=this.ac=new (window.AudioContext||window.webkitAudioContext)()
     for(const name of ['tiffany','tide','catch','signal']){
       const file=fetch('./assets/audio/'+name+'.mp3?v=11').then(r=>r.arrayBuffer())
         .then(bytes=>ac.decodeAudioData(bytes))
         .catch(e=>{console.warn('Audio unavailable',name,e);return null})
       this.files.set(name,file)
     }
   }
   this.on=on
   if(on)this.ac.resume().catch(()=>{})
   else for(const key of [...this.channels.keys()])this.fade(key,.045)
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
 async play(key,volume,attack,offset=0){
   const track={volume}
   this.channels.set(key,track)
   const clip=await this.files.get(key)
   if(!clip||this.channels.get(key)!==track||offset>=clip.duration)return
   const ac=this.ac,source=track.source=ac.createBufferSource(),gain=track.gain=ac.createGain()
   source.buffer=clip;source.loop=key==='tide'
   source.connect(gain);gain.connect(ac.destination)
   gain.gain.value=0
   gain.gain.setTargetAtTime(track.volume,ac.currentTime,attack)
   source.start(0,offset)
 }
 update(mode,level,position,playing){
   if(!this.on)return
   const {hand,tide}=mix(mode,level)
   const voice=this.channels.get('tiffany')
   if(mode==='intro'&&playing){
     if(!voice)this.play('tiffany',.93,.025,position)
   }else this.fade('tiffany',mode==='intro'?.02:.09)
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
