import {draw, searchCollection} from './discovery.js'

const motion = matchMedia('(prefers-reduced-motion: reduce)')
const stage = document.querySelector('.roll-stage')
const historyKey = 'radorado:rolls:v1'
let rollTimer
function resetEffects(){
  clearTimeout(rollTimer)
  stage.hidden = true
  document.querySelectorAll('.ink-splash').forEach(el=>el.remove())
}
window.addEventListener('pagehide',resetEffects)
motion.addEventListener('change',resetEffects)
window.addEventListener('keydown',event=>{
  if(event.key==='Escape')resetEffects()
})

function surprise(){
  let past
  try { past=JSON.parse(sessionStorage.getItem(historyKey)) } catch {}
  const ids=document.body.dataset.works.split(' ').filter(Boolean)
  const current=document.querySelector('[data-back]')?.dataset.back
  const choice=draw(ids,past,current)
  if(!choice)return location.assign('/surprise')
  try { sessionStorage.setItem(historyKey,JSON.stringify(choice.recent)) } catch {}
  location.assign('/work/'+choice.id+(motion.matches?'':'#roll'))
}

// Navigate immediately. The arrival flourish never blocks the new page.
if(location.hash==='#roll' && document.querySelector('[data-back]')){
  history.replaceState(history.state,'',location.pathname+location.search)
  if(!motion.matches)roll()
}
function roll(){
  // End on one of the six faces, with a little tilt to show the side faces.
  const orientations=[[0,0],[0,-90],[90,0],[-90,0],[0,90],[0,180]]
  const [x,y]=orientations[Math.floor(Math.random()*orientations.length)]
  const cube=stage.querySelector('.cube')
  cube.style.setProperty('--land-x',(x+360)+'deg')
  cube.style.setProperty('--land-y',(y+720)+'deg')
  stage.hidden=false
  rollTimer=setTimeout(resetEffects,860)
}

function splash(button,event){
  const rect=button.getBoundingClientRect()
  const x=event.detail?event.clientX:rect.left+rect.width/2
  const y=event.detail?event.clientY:rect.top+rect.height/2
  const ink=document.createElement('span')
  ink.className='ink-splash'
  ink.setAttribute('aria-hidden','true')
  ink.style.left=x+'px'
  ink.style.top=y+'px'
  for(let i=0;i<9;i++){
    const drop=document.createElement('i')
    drop.style.setProperty('--angle',(40*i-12)+'deg')
    drop.style.setProperty('--distance',(36+i*17%30)+'px')
    ink.append(drop)
  }
  document.body.append(ink)
  ink.addEventListener('animationend',e=>{if(e.animationName==='ink-fade')ink.remove()})
}

// Preserve new tabs, downloads, native anchor scrolling and external links.
document.addEventListener('click',event=>{
  const target=event.target.closest('a,summary,button')
  if(!target||event.defaultPrevented||event.button!==0||event.metaKey||
     event.ctrlKey||event.altKey||event.shiftKey||target.hasAttribute('download'))return
  if(!stage.hidden)resetEffects()
  if(target.getAttribute('href')==='/surprise'){
    event.preventDefault()
    surprise()
    return
  }
  if(motion.matches||!target.closest('header,footer,.discover,.intro,.tools,.more-work,.btn,.provider,.choices,.shortcuts,.backline,.shopnav,.jump-links,.contents,.find-links,aside,.related,.crumb,#filter-info'))return
  splash(target,event)
},true)
const one=(s,root=document)=>root.querySelector(s)
const all=s=>[...document.querySelectorAll(s)]
const menus=all('details:not(.reading-note)')
function collapse(except){
 for(const menu of menus)if(menu!==except)menu.open=false
}
document.addEventListener('click',e=>collapse(e.target.closest('summary')?.parentElement))
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  one('details[open]:not(.reading-note) summary')?.focus()
  collapse()
 }
})
document.addEventListener('focusin',e=>collapse(e.target.closest('details')))
for(const d of all('dialog')){
 one('[data-close]',d).onclick=()=>d.close()
 d.onclick=e=>{if(e.target===d)d.close()}
}
const viewer=one('#viewer')
for(const a of all('.zoom'))a.onclick=e=>{
 e.preventDefault()
 const img=one('img',viewer)
 img.src=a.href
 img.alt=one('img',a).alt
 viewer.showModal()
}
const clearPicks=one('#clear-picks')
if(clearPicks)clearPicks.onclick=()=>{
 const status=one('#picks-status')
 try {
   sessionStorage.removeItem(historyKey)
   status.textContent='Surprise history cleared for this tab.'
 }catch{
   status.textContent='This tab couldn’t clear its history. Close the tab to end the session.'
 }
}
for(const button of all('[data-embed]')){
 const choice=one('.video-choice',button.closest('.external-video'))
 button.onclick=()=>choice.showModal()
 one('[data-allow]',choice).onclick=()=>{
 choice.close()
 const block=button.closest('.external-video')
 const frame=document.createElement('iframe')
 frame.src=button.dataset.embed
 frame.title=button.getAttribute('aria-label').replace(/^Load /,'')
 frame.allow='autoplay; fullscreen; encrypted-media'
 frame.allowFullscreen=true
 const close=document.createElement('button')
 close.className='stop-video'
 close.textContent='Close player'
 close.onclick=()=>{
   frame.replaceWith(button)
   close.remove()
   button.focus({preventScroll:true})
 }
 button.replaceWith(frame)
 block.insertBefore(close,block.firstElementChild)
 close.focus({preventScroll:true})
 }
}
const copy=one('[data-copy]')
if(copy)copy.onclick=async()=>{
 const address=location.origin+location.pathname
 try{
  await navigator.clipboard.writeText(address)
  copy.textContent='Copied!'
  setTimeout(()=>copy.textContent='Copy link',2000)
 }catch{window.prompt('Copy this link',address)}
}
const finder=one('#finder'),input=one('input',finder),matches=one('#matches')
const clearQuery=one('#clear-query')
let index, request
const count=one('#resultCount')
let suggested=false
function find(){
 clearQuery.hidden=!input.value
 const result=searchCollection(index,input.value)
 const hits=result.hits
 suggested=result.suggested
 count.textContent=suggested
  ? 'No exact match. '+(hits.length===1?'Did you mean this title?':'Try one of these titles.')
  : input.value.trim()?hits.length+(hits.length===1?' result':' results'):'Start with a book, a print, a photo or an app'
 matches.replaceChildren()
 if(!hits.length)matches.textContent='No matches. Try “books”, “Etsy”, or “Catholic Lore”.'
 for(const hit of hits){
  const row=document.createElement('a'),tag=document.createElement('small')
  tag.textContent=hit.category
  row.href=hit.path
  if(hit.img){
   const img=new Image()
   img.loading='lazy'
   img.alt=''
   img.src='/media/'+hit.img+'.webp'
   row.append(img)
  }
  const name=document.createElement('span')
  name.textContent=hit.title
  row.append(name,tag)
  matches.append(row)
 }
 matches.scrollTop=0
}
async function loadSearch(){
 request?.abort()
 const attempt=request=new AbortController()
 const timeout=setTimeout(()=>attempt.abort(),8000)
 matches.replaceChildren()
 count.textContent='Loading…'
 try{
  if(!index){
   const response=await fetch('/api/v1/search',{signal:attempt.signal})
   if(!response.ok)throw Error()
   const data=await response.json()
   if(!Array.isArray(data))throw Error()
   if(request!==attempt)return
   index=data
  }
  find()
 }catch{
  if(request!==attempt)return
  index=undefined
  count.textContent='Couldn’t load the collection.'
  const retry=document.createElement('button')
  retry.textContent='Try again'
  retry.onclick=()=>{input.focus();loadSearch()}
  matches.replaceChildren(retry)
 }finally{clearTimeout(timeout)}
}
one('.search').onclick=()=>{
 finder.showModal()
 input.focus()
 input.select()
 loadSearch()
}
finder.addEventListener('close',()=>{
 request?.abort()
 request=undefined
})
input.oninput=()=>{
 clearQuery.hidden=!input.value
 if(index)find()
}
clearQuery.onclick=()=>{
 input.value=''
 input.oninput()
 input.focus()
}
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!e.altKey&&!one('dialog[open]')){
  e.preventDefault()
  one('.search').click()
 }
})
finder.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!e.isComposing){
  e.preventDefault()
  finder.close()
  return
 }
 if(!['ArrowUp','ArrowDown'].includes(e.key)||e.isComposing||e.altKey||e.ctrlKey||e.metaKey)return
 const items=[input,...all('#matches a')]
 const pos=items.indexOf(e.target)
 if(pos<0 || items.length===1)return
 e.preventDefault()
 items[(pos+items.length+(e.key==='ArrowDown'?1:-1))%items.length].focus()
})
input.onkeydown=e=>{if(e.key==='Enter'&&!suggested&&!e.isComposing)one('a',matches)?.click()}
// Return to the collection or shop that led to the detail page.
const back=one('[data-back]')
if(back && document.referrer){
 const from=new URL(document.referrer)
 if(from.origin===location.origin && from.pathname==='/shop'){
  back.href=back.hasAttribute('data-product')?'/shop#buy-'+back.dataset.back:'/shop'
  back.textContent='← Shop'
 }else if(from.origin===location.origin && from.pathname==='/'){
  const visible=!from.searchParams.has('category')||from.searchParams.get('category')===back.dataset.group
  back.href='/'+from.search+(visible?'#card-'+back.dataset.back:'#work')
  back.textContent=from.searchParams.has('category')?'← Gallery':'← All work'
 }
}
const grid=one('.grid')
if(grid){
 const cards=all('.card'),more=one('.more-work button'),filters=all('[data-filter]')
 const current=new URL(location.href)
 let category=filters.find(f=>f.dataset.filter===current.searchParams.get('category'))?.dataset.filter||'All'
 const start=cards.findIndex(c=>current.hash==='#'+c.id)
 let limit=Math.max(12,12*Math.ceil((start+1)/12),Number(history.state?.limit)||0)
 const moreLabel=one('.more summary')
 const menuIcon=one('svg',moreLabel)
 const guides={'Merch':'shirts','Future & AI':'future-and-ai'}
 function apply(){
  let count=0
  for(const card of cards){
   const match=category==='All'||card.dataset.category===category
   card.hidden=!match||++count>limit
   if(!card.hidden){
    const template=one('template',card)
    if(template)template.replaceWith(template.content)
   }
  }
  one('#progress').textContent=(category==='All'?'':category+' · ')+Math.min(limit,count)+' of '+count+(count===1?' work':' works')
  more.hidden=count<=limit
  more.firstChild.textContent='Show '+Math.min(12,Math.max(0,count-limit))+' more ' 
  for(const btn of filters)btn.setAttribute('aria-pressed',btn.dataset.filter===category)
  const extra=one('.more [aria-pressed="true"]')
  moreLabel.replaceChildren(extra?category:'More',menuIcon)
  moreLabel.classList.toggle('selected',!!extra)
  const info=one('#filter-info')
  info.replaceChildren()
  if(category!=='All'){
   const a=document.createElement('a')
   a.href='/p/'+(guides[category]||category.toLowerCase())
   a.textContent=category==='Merch'?'Shirts & shops →':'Full '+category+' page →'
   info.append(a)
   if(category==='Merch'){
    const gifts=document.createElement('a')
    gifts.href='/p/other-merch'
    gifts.textContent='Other merch →'
    info.append(gifts)
   }
  }
  history.replaceState({...history.state,limit},'',current)
 }
 for(const b of filters)b.onclick=()=>{
  category=b.dataset.filter
  limit=12
  if(category==='All')current.searchParams.delete('category')
  else current.searchParams.set('category',category)
  current.hash='work'
  apply()
  if(b.closest('details'))moreLabel.focus({preventScroll:true})
  one('#work').scrollIntoView({block:'start'})
 }
 more.onclick=()=>{
  const next=cards.filter(c=>c.hidden&&(category==='All'||c.dataset.category===category))[0]
  current.hash=location.hash
  limit+=12
  apply()
  one('a',next)?.focus({preventScroll:true})
 }
 const setView=view=>{
  grid.classList.toggle('as-list',view==='list')
  for(const b of all('[data-view]'))b.setAttribute('aria-pressed',b.dataset.view===view)
  if(view==='list')current.searchParams.set('view','list')
  else current.searchParams.delete('view')
  current.hash=location.hash
  history.replaceState({...history.state,view},'',current)
 }
 for(const b of all('[data-view]'))b.onclick=()=>setView(b.dataset.view)
 setView(current.searchParams.get('view')==='list'?'list':'grid')
 apply()
 if(start>=0&&!cards[start].hidden){
  one('.caption',cards[start]).focus({preventScroll:true})
 }
}
