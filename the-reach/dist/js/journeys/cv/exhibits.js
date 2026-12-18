// Accessible controls aligned with the scrolled canvas CV. All case copy comes
// directly from content.json; the original gather sees only the paper.
export function cvExhibits(data){
 const $=id=>document.getElementById(id),cases=data.cases
 const roles=$('cvRoles'),tiles=$('cvExhibits'),links=$('cvLinks'),entries=$('cvEntries'),dialog=$('cvDetail')
 let selected=-1,origin=null,layout=null,lastOffset=-1,lastVisible=false
 const controls=new Map()
 const el=(tag,value,css)=>{
   const node=document.createElement(tag)
   if(value)node.textContent=value
   if(css)node.className=css
   return node
 }
 function highlight(caseId){
   for(const [key,buttons] of controls)for(const b of buttons)b.classList.toggle('linked',key===caseId)
 }
 function control(parent,id,caseId,name,kind){
   const b=el('button')
   b.type='button';b.className='cvHit '+kind;b.dataset.entry=id
   b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-label',name);b.title=name
   b.onpointerenter=b.onfocus=()=>highlight(caseId)
   b.onpointerleave=b.onblur=()=>{if(!dialog.open)highlight(null)}
   b.onclick=()=>{origin=b;open(cases.findIndex(e=>e.id===caseId))}
   parent.append(b)
   if(!controls.has(caseId))controls.set(caseId,[])
   controls.get(caseId).push(b)
 }
 for(const e of data.timeline)if(e.caseId)control(roles,e.id,e.caseId,[e.title,e.company,e.when,'Read linked case'].filter(Boolean).join(', '),'role')
 for(const e of cases)control(tiles,e.id,e.id,'Read the case: '+e.title,'tile')
 function externalLink(parent,url,label,css,visible=false){
   const a=el('a',visible?label:null,css)
   a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-label',label)
   parent.append(a)
 }
 if(data.profile.linkedin)externalLink(links,data.profile.linkedin,'LinkedIn profile','cvHit cvLink')
 for(const e of data.credentials)if(e.url&&e.linkLabel)externalLink(links,e.url,e.linkLabel+' — '+e.text,'cvHit cvLink')
 // A selectable text equivalent is available to assistive technologies even
 // while its corresponding paper section is outside the current scroll slice.
 const semantic=$('cvSemantic')
 semantic.append(el('h3',data.profile.name),el('p',data.profile.tagline))
 const stat=el('ul')
 for(const s of data.stats)stat.append(el('li',s.value+' '+s.description))
 semantic.append(stat,el('h3','Timeline'))
 const list=el('ol')
 for(const e of data.timeline)list.append(el('li',[e.group,e.when,e.company,e.title,e.description].filter(Boolean).join('. ')))
 semantic.append(list,el('h3','Credentials & research'))
 for(const e of data.credentials)semantic.append(el('p',[e.label,e.text,e.description].filter(Boolean).join(' · ')))
 semantic.append(el('h3','Selected work'))
 for(const e of cases)semantic.append(el('p',e.title+' · '+e.sections.map(s=>s.label+': '+s.text).join('. ')))
 function open(index){
   if(index<0||index>=cases.length)return
   selected=index
   const e=cases[index]
   highlight(e.id)
   $('cvDetailContext').textContent=e.context
   $('cvDetailTitle').textContent=e.detailTitle||e.title
   $('cvDetailMeta').textContent=e.meta||''
   $('cvDetailMeta').hidden=!e.meta
   const body=$('cvDetailBody');body.replaceChildren()
   if(e.summary)body.append(el('p',e.summary,'cvSummary'))
   if(e.metrics?.length){
     const grid=el('dl',null,'cvMetrics')
     for(const m of e.metrics){
       const item=el('div')
       item.append(el('dt',m.value),el('dd',m.label));grid.append(item)
     }
     body.append(grid)
   }
   for(const note of e.notes||[])body.append(el('p',note,'cvNote'))
   for(const link of e.links||[])externalLink(body,link.url,link.label,'cvPublicationLink',true)
   $('cvPrev').disabled=index===0
   $('cvNext').disabled=index===cases.length-1
   if(!dialog.open){dialog.showModal();$('cvDetailClose').focus()}
   $('cvDetailContent').scrollTop=0
   if(document.activeElement.disabled)$('cvDetailClose').focus()
 }
 $('cvDetailClose').onclick=()=>dialog.close()
 $('cvPrev').onclick=()=>{if(selected>0)open(selected-1)}
 $('cvNext').onclick=()=>{if(selected<cases.length-1)open(selected+1)}
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()})
 dialog.addEventListener('close',()=>{
   highlight(null);selected=-1
   if(!entries.hidden&&!origin?.hidden)origin?.focus({preventScroll:true})
   origin=null
 })
 dialog.addEventListener('wheel',e=>{if(e.target===dialog)e.preventDefault()},{passive:false})
 return {
   close(){if(dialog.open)dialog.close();entries.hidden=true;highlight(null);lastVisible=false},
   draw(pages,visible,offset=0,frame){
     entries.hidden=!visible
     if(!visible){if(dialog.open)dialog.close();lastVisible=false;return}
     if(layout===pages&&lastOffset===offset&&lastVisible)return
     layout=pages;lastOffset=offset;lastVisible=true
     for(const [parent,rects] of [[roles,pages.roles],[tiles,pages.tiles],[links,pages.links]]){
       for(const [i,r] of rects.entries()){
         const b=parent.children[i],y=r.y-offset
         const top=Math.max(y,pages.topBand),bottom=Math.min(y+r.h,frame.h-pages.bottomBand)
         b.hidden=bottom-top<12
         Object.assign(b.style,{left:r.x+'px',top:top+'px',width:r.w+'px',height:Math.max(0,bottom-top)+'px'})
       }
     }
   }
 }
}
