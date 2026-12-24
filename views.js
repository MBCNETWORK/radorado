import {platform,shops,pages,works,guides,categories,pathFor,shortImage,publication,version} from './catalog.js'
import {icon} from './icons.js'

const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const join = (list, fn) => list.map(fn).join('')
const media = (img,alt='',small=false,lazy=true) => `<img src="/media/${small?shortImage(img):img}.webp" alt="${esc(alt)}" ${lazy?'loading="lazy"':''} decoding="async">`
const out = 'target="_blank" rel="noopener noreferrer"'
const link = (url,inner,cls='') => {
  const href=guides.some(p=>p.path.startsWith('/p/')&&publication+p.path===url) ? url.slice(publication.length) : url
  return `<a href="${esc(href)}" class="${cls}" ${href.startsWith('https://')?out:''}>${inner}</a>`
}
const textLink = ([title,url])=>link(url,esc(title))
const pageLink = n=>link(pages[n].path,esc(pages[n].title))
const brand = '<a class="brand" href="/" aria-label="RadoRado home"><img src="/mark.svg" alt="">RadoRado</a>'
const subscribe = link(publication+'/subscribe',icon('mail')+'<span>Subscribe</span>','btn dark subscribe')
const menu = (name,inner,cls='')=>`<details class="menu ${cls}"><summary>${name}${icon('down')}</summary><div class="popover">${inner}</div></details>`
const browse = category=>'/?category='+encodeURIComponent(category)+'#work'
const sections=[
 ['Read & watch',['Books','Writing','Videos','Music']],
 ['Art & projects',['Art','Photography','Apps','Merch']],
 ['More from Matt',['Health','Future & AI','socials','archive']]
]
const navGroup = ([title,entries])=>`<section><small>${title}</small>${join(entries,n=>categories.includes(n)?link(browse(n),esc(n)):pageLink(n))}</section>`
const exploreMenu=`<div class="quick"><a href="/#work">${icon('grid')} All work</a><a href="/surprise">${icon('dice')} Surprise me</a></div>
<div class="groups">${join(sections,navGroup)}</div>`
const topLinks=[['/','Home'],['/shop','Shop'],['/p/links','Links'],['/about','About']]
const header = current=>{
 const topLink=([url,title])=>`<a href="${url}" ${current===url?'aria-current="page"':''}>${title==='Shop'?icon('bag'):''}${title}</a>`
 return `<header><div class="wrap bar">${brand}
 <nav aria-label="Main">${topLink(topLinks[0])}${menu('Explore',exploreMenu,'explore')}${join(topLinks.slice(1),topLink)}</nav>
 <div class="actions"><button class="plain search" aria-label="Search" aria-haspopup="dialog" aria-keyshortcuts="Control+k Meta+k">${icon('search')}<span>Search</span></button><a class="pocket" href="/shop" aria-label="Shop">${icon('bag')}</a>
 <a class="dice-shortcut" href="/surprise" aria-label="Surprise me" title="Surprise me">${icon('dice')}</a>${subscribe}
 ${menu('<span class="sr">Menu</span>'+icon('menu')+icon('close'),'<div class="mobile-links">'+join(topLinks,topLink)+'</div>'+exploreMenu,'mobile')}</div>
 </div></header>`
}
const directory=join([
 ['Discover',['start-here','art','photography','apps','music']],
 ['Read & watch',['books','writing','videos','health','future-and-ai']],
 ['Shop',['shirts','other-merch']],
 ['Connect',['about','links','socials','archive','recommendations']]
],([title,keys])=>`<section><small>${title}</small>${title==='Shop'?link('/shop','All products'):''}${join(keys,pageLink)}${title==='Discover'?link(pages.welcome.path,'Welcome post'):''}</section>`)
const footer = `<footer><div class="wrap">
<div class="signup"><div><h2>Letters from Matt</h2><p>Get new stories and studio updates by email. Subscribe free on Substack.</p></div>${subscribe}</div>
<div class="footlinks">${brand}<div>${directory}</div></div>
<details class="reading-note"><summary>Privacy, media &amp; artwork use</summary>
<p>Surprise remembers recent picks in this tab to avoid repeats. The search works here in your browser. Subscribe opens Substack. Shop links take you to the seller for prices, checkout and returns.</p>
<button type="button" id="clear-picks">Clear Surprise history in this tab</button>
<span id="picks-status" role="status"></span>
<p>A video connects to YouTube or TikTok only when you load its player. The provider receives your request and may use cookies. Close the player to disconnect it. That will not erase data the provider already holds.</p>
<p>Ask the creator before reusing artwork or writing. Use the contact links above to request a description or help finding a piece.</p></details>
<div class="credit">© Matthew J. Alvarado <span>Built by The Geeky Nerd · v${version}</span><a href="#main">Back to top ↑</a></div></div></footer>`
export function layout(title,content,current="",description="Art, photography, Catholic stories, books, and apps by Matthew J. Alvarado."){
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · RadoRado</title><meta name="description" content="${esc(description)}">
<link rel="icon" href="/mark.svg"><link rel="preload" as="font" href="/fonts/anton.woff2" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css"><script type="module" src="/app.js"></script></head>
<body data-works="${works.map(w=>w.id).join(' ')}"><a href="#main" class="skip">Skip to content</a>${header(current)}<main class="wrap" id="main">${content}</main>${footer}
<dialog id="finder" aria-label="Search RadoRado"><div class="find-head"><label for="q">Search the collection</label><button data-close aria-label="Close search">${icon('close')}</button></div>
<div class="query">${icon('search')}<input id="q" type="search" placeholder="Try Seattle, books or Etsy" autocomplete="off" aria-controls="matches" autofocus><button id="clear-query" aria-label="Clear search" hidden>Clear</button></div>
<div class="find-meta"><span id="resultCount" role="status" aria-atomic="true"></span><span class="keys">↑ ↓ to browse</span></div>
<div id="matches"></div></dialog>
<dialog id="viewer" aria-label="Image viewer"><button data-close aria-label="Close image">${icon('close')}</button><img alt=""></dialog>
<div class="roll-stage" hidden role="status" aria-label="Rolling the dice">
 <div class="roll-art" aria-hidden="true">
  <svg class="roll-burst" viewBox="0 0 240 240"><path fill="var(--orange)" stroke="currentColor" stroke-width="3" stroke-linejoin="round" d="M119 28 150 4 151 45 204 19 190 64 232 66 204 102 238 120 202 141 233 177 184 175 188 221 149 196 130 236 109 196 65 227 63 182 10 190 40 151 3 124 39 106 8 66 59 70 47 17 92 46 108 3Z"/></svg>
  <div class="toss"><div class="cube">${join([[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]],dots=>`<div class="face">${join(dots,pos=>`<i class="pip p${pos}"></i>`)}</div>`)}</div></div>
  <svg class="roll-stars" viewBox="0 0 240 240"><path fill="var(--yellow)" stroke="currentColor" stroke-width="3" d="M31 13Q35 37 55 39Q34 43 31 65Q26 43 8 39Q28 35 31 13M201 159Q205 186 229 190Q203 194 201 220Q196 194 172 190Q197 187 201 159Z"/></svg>
 </div>
</div></body></html>`
}

const collage = `<div class="collage" role="group" aria-label="Featured work">
<div class="halftone"></div><div class="torn"></div>
<svg viewBox="0 0 160 160" class="burst" aria-hidden="true"><path fill="#ff542e" d="M81 28 102 1 102 36 139 17 123 53 158 49 132 77 158 90 124 102 145 133 108 121 108 158 84 130 64 157 60 123 27 145 37 110 1 112 28 86 0 70 35 62 14 30 49 40 48 3Z"/></svg>
<a class="print" href="/work/art-0">${media('art0','Happy Tuesday! · Digital art',true,false)}<i class="tape"></i></a>
<a class="snapshot" href="/work/photo-1">${media('photography1','Downtown Seattle',true,false)}<i class="tape"></i></a>
<a class="volume" href="${works.find(w=>w.id==='holy-chills').links[0][1]}" ${out} aria-label="Holy Chills paperback on Amazon" title="Holy Chills · Amazon ↗">${media('books0','Holy Chills',true,false)}</a>
<a class="smile" href="/surprise" aria-label="Surprise me with a random project"><svg viewBox="0 0 112 112" aria-hidden="true"><circle cx="56" cy="56" r="52" fill="#ffda32" stroke="#fffaf0" stroke-width="7"/><circle cx="56" cy="56" r="48" fill="none" stroke="currentColor" stroke-width="3.5"/><g fill="currentColor"><ellipse cx="42" cy="41" rx="5" ry="11"/><ellipse cx="68" cy="41" rx="5" ry="11"/></g><path d="M26 59c10 32 50 33 60-1m-64 3 9-4m50-1 9 4" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg></a>
<svg class="sparks" viewBox="0 0 100 108" aria-hidden="true"><path fill="currentColor" d="M40 17Q43 62 78 65Q43 68 40 108Q37 70 2 65Q36 61 40 17M79 0Q80 24 99 26Q80 28 79 51Q77 28 58 26Q77 24 79 0"/></svg>
<svg class="loop" viewBox="0 0 150 90" aria-hidden="true"><path d="M5 15C38 86 116 78 95 43C81 20 47 71 141 80M121 62l21 18-28 6" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>
<svg class="rays" viewBox="0 0 74 72" aria-hidden="true"><path d="M6 39 22 4M25 50 62 23M33 67 69 60" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/></svg>
</div>`
const hero=`<section class="hero"><div class="intro"><div class="hand">Hey, I’m</div>
<h1>Matthew J.<br><span>Alvarado<svg viewBox="0 0 460 26" preserveAspectRatio="none" aria-hidden="true"><path d="M1 16Q199 -7 450 7L456 12Q279 4 121 18Q275 9 386 20L395 25Q272 15 71 25L63 22 88 16 5 23Z" fill="#ff512b"/></svg></span></h1>
<p>I wrote <a href="/work/holy-chills"><em>Holy Chills</em></a>, built <a href="/work/journal-ios">My Catholic Journal</a> and took that photo of <a href="/work/photo-1">downtown Seattle</a>.</p>
<div class="buttons"><a href="#work" class="btn primary">Explore my work ${icon('arrow')}</a><a href="/surprise" class="btn surprise">${icon('dice')} Surprise me</a></div></div>${collage}</section>`

const colors = ['peach','sky','yellow','lilac','green']
function cover(w,i,defer=false){
 const kind=w.img==='tt1'?'slate':w.category==='Books'?'book':w.id==='journal-ios'?'app':w.series && w.category==='Writing'?'story':w.img.startsWith('shirts')?'tee':''
 const img=media(kind==='app'?'apps1':w.img,'',true,i>=4)
 const art=defer?`<template>${img}</template><noscript>${img}</noscript>`:img
 return `<div class="cover ${kind} ${colors[i%5]}">${kind==='slate'?'<span>Mind and Body of Christ</span>':art}
 ${kind==='story'?`<span>${esc(w.title)}</span>`:''}${w.embed?`<b>${icon('play')}</b>`:''}</div>`
}
function card(w,i){
 const name=w.category==='Books'?w.title.split(':')[0]:w.title
 const [label,href]=w.links[0]
 const service=platform(href)
 const direct=shops.some(s=>s.service===service)
 const hint=esc(name+' · '+label)
 const providerName=hint.toLowerCase().includes(esc(service).toLowerCase())?hint:esc(service)+' · '+hint
 const destination=direct?href:pathFor(w)
 return `<article id="card-${w.id}" data-category="${esc(w.category)}" class="card">
 <div class="picture"><a class="image-link" href="${destination}" ${direct?out:''} aria-label="${direct?hint:esc(name)}">${cover(w,i,i>=12)}</a>
 <a class="provider" href="${href}" ${out} aria-label="${providerName}" title="${hint}">${esc(service)} ${icon('external')}</a></div>
 <a href="${pathFor(w)}" class="caption"><div><small>${esc(w.series?.startsWith("@")?w.category:w.series||w.category)}</small><h3>${esc(name)}</h3></div>${icon('right')}</a></article>`
}
function product(w,i){
 const [label,url]=w.links[0]
 return `<article id="buy-${w.id}" class="product">
 <a class="image-link" href="${url}" ${out} aria-label="${esc(w.title+' · '+label)}">${cover(w,i)}</a>
 <div class="product-body"><h3>${link(pathFor(w),esc(w.title.split(':')[0])+icon('right'))}</h3>
 <div class="choices">${join(w.links,([name,href])=>link(href,esc(name.replace(' · Amazon','').replace(/^Amazon$/,'View on Amazon').replace(/^Gumroad$/,'Get on Gumroad'))+icon('external')))}</div>
 </div></article>`
}
const shopNav=`<div class="shopnav">${join(shops,s=>link('/shop#'+s.id,s.service+icon('arrow')))}</div>`
export function shop(){
 return layout('Shop',`<div class="shop">
 <div class="shop-intro"><div><h1>Shop<img src="/mark.svg" alt=""></h1>
 <p>Pick a book, a guide, a gift, or an app. Each purchase goes through the original store.</p></div>
 ${shopNav}</div>
 ${join(shops,g=>`<section id="${g.id}" class="shelf"><div class="shelf-label"><h2>${g.service}</h2><span>${g.title}</span></div>
 <div class="products">${join(g.items,product)}</div></section>`)}
 </div>`,'/shop','Browse available art and books from RadoRado. Choose a work to see where to buy it.')
}
const filter = name=>`<button data-filter="${name}" aria-pressed="${name==='All'}">${name}</button>`
export function home(){
 return layout('Matthew J. Alvarado',hero+`<section id="work" aria-label="Explore the work"><div class="tools">
 <h2>Explore<img src="/mark.svg" alt=""></h2>
 <div class="filters">${filter('All')}${join(categories.slice(0,7),filter)}${menu('More',join(categories.slice(7),filter),'more')}</div>
 <div class="views" role="group" aria-label="Gallery layout"><button data-view="grid" aria-label="Grid view" aria-pressed="true">${icon('grid')}</button><button data-view="list" aria-label="List view" aria-pressed="false">${icon('list')}</button></div></div>
 <div class="catalog-line"><span id="progress" role="status">${Math.min(12,works.length)} of ${works.length} works</span><div id="filter-info"></div></div>
 <div class="grid">${join(works,card)}</div><div class="more-work"><button class="btn" hidden>Show more ${icon('down')}</button></div></section>`,'/')
}
function player(w,index=0){
 const provider=w.embed.includes('tiktok')?'TikTok':'YouTube'
 const slate=w.img==='tt1'?'Mind and Body of Christ':''
 return `<div class="external-video"><div class="player ${provider==='TikTok'?'portrait':''}"><button aria-describedby="video-terms-${index}" aria-haspopup="dialog" data-embed="${esc(w.embed)}" aria-label="${slate?slate+' · ':''}Load ${provider} player for ${esc(w.title)}">${slate?'<span>'+slate+'</span>':media(w.img,'',true)}<b>${icon('play')}</b></button></div>
 <p class="player-note" id="video-terms-${index}">The player is optional. Loading it shares your IP address with ${provider} and may allow cookies.</p>
 <dialog class="video-choice" aria-labelledby="choice-title-${index}" aria-describedby="choice-body-${index}">
  <h2 id="choice-title-${index}">Load the ${provider} player?</h2>
  <p id="choice-body-${index}">${provider} will receive your IP address and may use cookies. Closing the player stops the connection here. It can’t remove data already collected.</p>
  <button type="button" data-close autofocus>Keep video off</button>
  <button type="button" data-allow>Load this video</button>
 </dialog></div>`
}
function zoom(img,alt,lazy=true){
 return `<a class="zoom" href="/media/${img}.webp" aria-label="Enlarge ${esc(alt)}">${media(img,alt,false,lazy)}${icon('zoom')}</a>`
}
// Pair the next piece with two different media, even for one-item categories.
function discover(w,next){
 const picks=w===next?[]:[next]
 const seen=new Set([w.category,next.category])
 const start=works.indexOf(w)
 for(let offset=1;offset<works.length && picks.length<3;offset++){
  const item=works[(start+offset)%works.length]
  if(item.embed || item.img===w.img || seen.has(item.category))continue
  picks.push(item)
  seen.add(item.category)
 }
 return `<section class="discover"><div><h2>Keep exploring</h2><a href="/#work">All work ${icon('right')}</a></div>
 <ol>${join(picks,item=>`<li><a href="${pathFor(item)}">${media(item.img,'',true)}<span><small>${esc(item.category)}</small>${esc(item.category==='Books'?item.title.split(':')[0]:item.title)}</span>${icon('right')}</a></li>`)}</ol></section>`
}
export function detail(w){
 const forSale=shops.some(s=>s.items.includes(w))
 const group=works.filter(item=>item.category===w.category)
 const index=group.indexOf(w)
 const next=group[(index+1)%group.length], prev=group[(index+group.length-1)%group.length]
 return layout(w.title+" · "+w.category,`<div class="backline"><a href="${browse(w.category)}" data-back="${w.id}" data-group="${esc(w.category)}" ${forSale?'data-product':''}>← ${esc(w.category)}</a><a href="/surprise" class="reroll">${icon("dice")} Surprise me</a>${group.length>1?`<div><a rel="prev" href="${pathFor(prev)}">← Prev</a> ${index+1} / ${group.length} <a rel="next" href="${pathFor(next)}">Next →</a></div>`:''}</div>
 <article class="detail${forSale?' shopping':''}"><div class="stage">${w.embed?player(w):zoom(w.img,w.title,false)}</div>
 <div class="description"><div class="identity"><small>${esc(w.category)}${w.series?' / '+esc(w.series):''}</small><h1>${esc(w.title)}</h1></div>
 <p>${esc(w.description)}</p>
 <div class="buttons">${join(w.links,([title,url],i)=>link(url,esc(title)+icon('external'),'btn '+(i?'':'primary')))}</div>
 <div class="related">${link(pages[w.guide].path,'Explore '+esc(pages[w.guide].title)+' →')}<button data-copy>${icon('link')} Copy link</button></div>
 </div></article>${w.gallery?`<div class="gallery">${join(w.gallery,(img,i)=>zoom(img,['Gratitude','Morning prayer','Evening examen'][i]))}</div>`:''}${discover(w,next)}`,'',w.description && works.filter(item=>item.description===w.description).length===1
   ? w.description : [w.title,w.category,w.description].filter(Boolean).join(' · '))
}

function block(b,i,all){
 if(b.type==='figure'){
   const alt=b.alt||(all[i-1]?.type==='h3'?all[i-1].parts[0]:all[i+1]?.parts?.[0])||'Artwork'
   return `<figure>${zoom(b.img,alt)}<figcaption>${esc(b.caption.replace(' ()',''))} ${join(b.links,entry=>' '+textLink(entry))}</figcaption></figure>`
 }
 if(b.type==='video') return player(b,i)+link(b.url,'Watch on '+(b.embed.includes('tiktok')?'TikTok':'YouTube')+' ↗','watch')
 if(b.url) return (b.type==='recommendation' && i===0?'<h2>Recommended reading</h2>':'')+link(b.url,`${b.img?media(b.img,'',true):''}<span><strong>${esc(b.title)}</strong>${esc(b.text)}</span>${icon('external')}`,'preview')
 const tag=b.type==='li'?'div':b.type==='h3'&&!all.some(part=>part.type==='h2')?'h2':b.type
 let content=join(b.parts,s=>Array.isArray(s)?textLink(s):esc(s))
 if(all[i+1]?.type==='preview' && (content.trim().startsWith('- ')||content.includes('Start with: -')||content.trim()===all[i+1].title+':'))return ''
 const last=b.parts.at(-1)
 if(b.type==='li' && b.parts.length===1 && content.endsWith(': ') && Array.isArray(all[i+1]?.parts?.[0]))return ''
 if(Array.isArray(last) && last[0].endsWith(' ↗') && b.parts.slice(0,-1).every(p=>typeof p==='string') && (b.type==='li'||b.parts.length===1)){
  const service=last[0].slice(0,-2)
  const before=all[i-1]
  const lead=b.parts.slice(0,-1).join('')||(before?.type==='li' && before.parts[0].endsWith?.(': ')?before.parts[0]:'')
  const name=lead.replace(/: *$/,'').replace(service+': ','')||service
  const tail=name===service?'':esc(service)
  return link(last[1],`<span>${esc(name)}</span><small>${tail}</small>${icon('external')}`,'destination')
 }
 return `<${tag} id="section-${i}" class="line ${b.type}">${content}</${tag}>`
}
const shortcuts = [
 ['books0','Amazon','Holy Chills',works.find(w=>w.id==='holy-chills').links[0][1]],
 ['other-merch0','Etsy','Davenportlandia',works.find(w=>w.id==='shop-0').links[0][1]],
 ['books5','Gumroad','Digital guides','https://elicallahan.gumroad.com'],
 ['apps0','App Store','My Catholic Journal',works.find(w=>w.id==='journal-ios').links[0][1]],
 ['art0','Instagram','Artist profile','https://www.instagram.com/matt.alvarado.artist/'],
 ['books8','Substack','Catholic Lore','https://catholiclore.substack.com']
]
const shortcutsPanel = `<div class="shortcuts">${join(shortcuts,([img,title,caption,url])=>
 link(url,media(img,'',true)+`<span><strong>${title}</strong>${caption}</span>`+icon('external')))}</div>`
export function guide(page){
 const isHub=page===pages.links||page===pages.socials
 const blocks=isHub?[...page.blocks.slice(1),page.blocks[0]]:page.blocks
 const collection = works.find(w=>pages[w.guide]===page)
 const headings=blocks.flatMap((b,i)=>b.type==='h2'?[link('#section-'+i,esc(b.parts.join('')))]:[])
 return layout(page.title,`<div class="reading"><aside aria-label="Explore the sections"><strong>Explore</strong>${join(guides,p=>link(p.path,esc(p.title),p===page?'active':''))}</aside>
 <article class="prose"><a href="/#work" class="crumb">← All work</a><h1>${esc(page.title)}</h1>
 ${page===pages.links?'<div class="find-links">'+link('/shop',icon('bag')+' Shop','btn primary')+link('/p/socials','All socials '+icon('right'),'btn')+'</div>'+shortcutsPanel:''}
 ${page.byline?`<small>${esc(page.byline)}</small>`:''}
 ${page.subtitle?`<p>${esc(page.subtitle)}</p>`:''}
 ${collection?link('/?category='+encodeURIComponent(collection.category)+'#work','Browse '+esc(collection.category)+' in the gallery '+icon('right'),'btn primary'):''}
 ${isHub?`<div class="jump-links">${headings.join('')}</div>`:headings.length>2?`<details class="contents"><summary>On this page ${icon('down')}</summary>${headings.join('')}</details>`:''}
 ${join(blocks,block)}
 <a href="${publication+page.path}" class="original" ${out}>Original on Substack ↗</a>
 </article></div>`,page.path,page.subtitle||`Explore ${page.title} with RadoRado.`)
}
