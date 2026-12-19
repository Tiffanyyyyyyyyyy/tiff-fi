import {cube} from './receiver.js'
import {saveMuted} from './audio.js'

// Local event queue. No network requests or visitor identifiers.
export function track(event){
  if(Array.isArray(window.dataLayer??=[]))window.dataLayer.push({event})
}

export async function invite({sound,activate,start,reduced}){
  const dialog=document.getElementById('entry')
  const root=document.documentElement
  const art=document.getElementById('entryCube').getContext('2d')
  let leaving=false,frame
  function paint(ms){
    const t=reduced()?0:ms*.001
    art.clearRect(0,0,480,480)
    cube(art,240,240+10*Math.sin(2*t),42,.79+.22*Math.sin(1.35*t),.31,.78)
    if(!reduced())frame=requestAnimationFrame(paint)
  }
  function begin(silent){
    cancelAnimationFrame(frame)
    if(dialog.open)dialog.close()
    root.classList.remove('inviting')
    start(silent)
  }
  let saved
  try{saved=localStorage.getItem('reach:sound-muted')}catch{}
  if(new URLSearchParams(location.search).has('entry'))saved=null
  if(saved==='1'||!(window.AudioContext||window.webkitAudioContext)){begin();return}
  if(saved==='0'){
    activate()
    if(sound.ac){
      await Promise.race([sound.ac.resume().catch(()=>{}),new Promise(resolve=>setTimeout(resolve,220))])
      if(sound.ac.state==='running'){
        await Promise.race([sound.files.get('tiffany'),new Promise(resolve=>setTimeout(resolve,1500))])
        begin(false);return
      }
    }
  }
  // Show a focus indicator for keyboard navigation, not automatic opening focus.
  dialog.classList.remove('keyboardFocus')
  dialog.addEventListener('keydown',()=>dialog.classList.add('keyboardFocus'),{once:true})
  dialog.showModal()
  paint(0)
  track('entry_shown')
  const exit=()=>{if(!leaving)track('entry_abandoned')}
  addEventListener('pagehide',exit)
  async function choose(withSound){
    if(leaving)return
    leaving=true
    removeEventListener('pagehide',exit)
    saveMuted(!withSound)
    if(withSound)activate()
    else sound.set(false)
    track(withSound?'entry_sound_selected':'entry_silent_selected')
    // Let the voice decode before advancing the opening clock on slower networks.
    if(withSound)await Promise.race([sound.files.get('tiffany'),new Promise(resolve=>setTimeout(resolve,1500))])
    dialog.classList.add('leavingEntry')
    if(!reduced())await new Promise(resolve=>setTimeout(resolve,350))
    begin(!withSound)
  }
  document.getElementById('audible').onclick=()=>choose(true)
  document.getElementById('silent').onclick=()=>choose(false)
  dialog.oncancel=e=>{e.preventDefault();choose(false)}
}
