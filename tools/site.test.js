import test,{before,after} from 'node:test'
import assert from 'node:assert/strict'
import {createSite} from '../server.js'
import {works,pathFor,version,guides} from '../catalog.js'
import {once} from 'node:events'
import {draw, searchCollection, searchText} from '../public/discovery.js'
const server=createSite()
let origin
before(async()=>{
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 origin='http://127.0.0.1:'+server.address().port
})
after(()=>server.close())
test('Read every page and linked asset',async()=>{
 const files=new Set(['/discovery.js','/grain.png','/fonts/dmsans.woff2','/fonts/caveat.woff2'])
 for(const path of ['/','/shop',...works.map(pathFor),...guides.map(g=>g.path)]){
  const response=await fetch(origin+path)
  assert.equal(response.status,200,path)
  assert.match(response.headers.get('content-security-policy'),/object-src 'none'/)
  const html=await response.text()
  assert.match(html,/<h1>/)
  assert(!html.includes('<iframe'))
  for(const [,spoken,visible] of html.matchAll(/<button [^>]*data-embed="[^"]+"[^>]*aria-label="([^"]+)"[^>]*><span>([^<]+)<\/span>/g)){
   assert(spoken.includes(visible),path)
  }
  assert(html.includes('v'+version))
  assert(html.includes('class="dice-shortcut" href="/surprise"'))
  assert(html.includes('data-works="'+works.map(w=>w.id).join(' ')+'"'))
  assert(html.includes('class="roll-stage" hidden'))
  if(path==='/')assert(html.includes('href="/surprise" class="btn surprise"'))
  for(const [,asset] of html.matchAll(/(?:href|src)="(\/[^"]+\.(?:webp|png|svg|woff2|js|css))"/g))files.add(asset)
 }
 for(const path of files){
  const res=await fetch(origin+path,{method:'HEAD'})
  assert.equal(res.status,200,path)
  assert(Number(res.headers.get('content-length'))>0)
  assert.equal((await fetch(origin+path,{headers:{'If-None-Match':res.headers.get('etag')}})).status,304)
 }
})
test('Read-only diagnostics and search index',async()=>{
 for(const endpoint of ['/health','/version'])assert.equal((await (await fetch(origin+endpoint)).json()).version,version)
 const search=await (await fetch(origin+'/api/v1/search')).json()
 assert.equal(search.length,works.length+guides.length+1)
})
test('Only mapped routes and safe methods',async()=>{
 for(const path of ['/package.json','/AGENTS.md','/.env','/CHECKPOINT.md','/content/pages.json','/tools/validate.js','/media/%2e%2e/server.js','/server.js','/.source/home.html','/missing'])assert.equal((await fetch(origin+path)).status,404,path)
 assert.equal((await fetch(origin,{method:'POST'})).status,405)
})
test('Surprises go to real local detail routes',async()=>{
 const response=await fetch(origin+'/surprise',{redirect:'manual'})
 assert.equal(response.status,302)
 assert(works.map(pathFor).includes(response.headers.get('location')))
})
test('Gallery cards link to real platforms and preserve internal detail routes',async()=>{
 const html=await (await fetch(origin)).text()
 const articles=[...html.matchAll(/<article id="card-([^"]+)"[^>]*>(.*?)<\/article>/gs)]
 assert.equal(articles.length,works.length)
 for(const [i,[,id,card]] of articles.entries()){
  const w=works[i]
  assert.equal(id,w.id)
  assert(card.includes('class="provider" href="'+w.links[0][1]+'" target="_blank" rel="noopener noreferrer"'),w.id)
  const [,spoken,visible]=card.match(/class="provider"[^>]*aria-label="([^"]+)"[^>]*>([^<]+)/)
  assert(spoken.toLowerCase().includes(visible.trim().toLowerCase()),w.id)
  assert(card.includes('href="'+pathFor(w)+'" class="caption"'))
  if(['Books','Merch','Apps'].includes(w.category))assert(card.includes('class="image-link" href="'+w.links[0][1]+'"'))
 }
})
test('Shop includes each product with every original format and correct provider',async()=>{
 const html=await (await fetch(origin+'/shop')).text()
 const products=works.filter(w=>['Books','Merch','Apps'].includes(w.category))
 assert.equal(html.match(/class="product"/g).length,products.length)
 for(const w of products){
  const card=html.split('id="buy-'+w.id+'"')[1]?.split('</article>')[0]
  assert(card,w.title)
  const choices=card.split('<div class="choices">')[1]
  for(const [format,url] of w.links){
   assert(choices.includes('href="'+url+'"'),url)
   if(format.includes(' · Amazon'))assert(choices.includes(format.split(' · ')[0]))
  }
 }
})
test('Original publication links leave the local site',async()=>{
 for(const guide of guides){
  const html=await (await fetch(origin+guide.path)).text()
  assert(html.includes('href="https://radoradoarts.substack.com'+guide.path+'" class="original" target="_blank"'),guide.title)
 }
})
test('Jump links stay in the same tab and point to existing headings',async()=>{
 for(const g of guides){
  const html=await (await fetch(origin+g.path)).text()
  for(const [tag,heading] of html.matchAll(/<a href="#(section-\d+)"[^>]*>/g)){
   assert(!tag.includes('target='))
   assert(html.includes('id="'+heading+'"'))
  }
 }
})

test('Discovery uses unique live IDs, preserves order, and handles missing history',()=>{
 const ids=['a','b','a','c']
 assert.equal(draw([],[]),null)
 assert.equal(draw(['x'],[],'x'),null)
 assert.equal(draw(['x'],['x']).id,'x')
 assert.equal(draw(ids,null,null,()=>0).id,'a')
 assert.equal(draw(ids,{},null,()=>0.999).id,'c')
 assert.deepEqual(draw(ids,['c','stale','c','a']),{id:'b',recent:['c','a','b']})
 assert.deepEqual(ids,['a','b','a','c'])
})
test('Every work appears once per cycle and rolls cannot immediately repeat',()=>{
 const ids=works.map(w=>w.id)
 let previous, history=[]
 for(let round=0;round<2;round++){
  const visited=new Set()
  for(let i=0;i<ids.length;i++){
   const result=draw(ids,history,previous,()=>0.5)
   assert.notEqual(result.id,previous)
   visited.add(result.id)
   previous=result.id
   history=result.recent
  }
  assert.deepEqual(visited,new Set(ids))
 }
 assert.equal(draw(['a','b'],['a','b']).id,'a')
})

test('Search normalizes the lookup only, including repeated whitespace',()=>{
 const cases = [['',''],['  ',''],['  a\tb\n','a b'],['  a  b  ','a b'],['x','x'],
   ['  Café\u00a0 Étude  ','cafe etude'],[' '.repeat(5000)+'BOOKS','books']]
 for(const [query, expected] of cases) assert.equal(searchText(query),expected)
 const item=Object.freeze({title:'Café Étude',category:'Art',keywords:'lore'})
 const index=Object.freeze([item])
 assert.deepEqual(searchCollection(index,' cafe   etude '),{hits:[item],suggested:false})
 assert.equal(item.title,'Café Étude')
 assert.deepEqual(searchCollection(index,'  ').hits,[item])
})
test('Search suggests a single title typo only after exact matching fails',()=>{
 const art={title:'Catholic Lore',category:'Books',keywords:'legends'}
 for(const query of ['Cathlic lore','Catholiic lore','Cahtolic','Catholix']){
  assert.deepEqual(searchCollection([art],query),{hits:[art],suggested:true})
 }
 const exact={title:'Cathlic',category:'Art'}
 assert.deepEqual(searchCollection([art,exact],'cathlic'),{hits:[exact],suggested:false})
 for(const query of ['cathlic 23','Cathol1c','Lro','zzzz','legnds','cathlic lroe']){
  assert.deepEqual(searchCollection([art],query),{hits:[],suggested:false})
 }
 assert.equal(searchCollection(Array(10).fill(art),'cathlic').hits.length,5)
})

test('All views have ordered headings, unique IDs, search labels and private preview headers',async()=>{
 for(const path of ['/','/shop',...works.map(pathFor),...guides.map(p=>p.path),'/missing']){
  const res=await fetch(origin+path)
  assert.equal(res.headers.get('x-robots-tag'),'noindex, nofollow')
  const html=await res.text()
  // An unopened consent dialog has a separate heading context.
  const page=html.replace(/<dialog\b.*?<\/dialog>/gs,'')
  const levels=[...page.matchAll(/<h([1-6])\b/g)].map(m=>Number(m[1]))
  assert.equal(levels.filter(l=>l===1).length,1,path)
  levels.forEach((l,i)=>assert(l<=(levels[i-1]||0)+1,path))
  const ids=[...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1])
  assert.equal(new Set(ids).size,ids.length,path)
  assert(html.includes('label for="q"')&&ids.includes('q')&&ids.includes('clear-query'))
  assert(!/<(?:img|script|iframe)[^>]* src="https?:/i.test(html))
 }
})
test('Keep exploring offers three distinct local works without a self link',async()=>{
 const routes=new Set(works.map(pathFor))
 for(const path of routes){
  const html=await (await fetch(origin+path)).text()
  const strip=html.split('<section class="discover">')[1].split('</section>')[0]
  const links=[...strip.matchAll(/href="(\/work\/[^"]+)"/g)].map(m=>m[1])
  assert.equal(links.length,3,path)
  assert.equal(new Set(links).size,3,path)
  for(const url of links)assert(routes.has(url)&&url!==path,path)
 }
})
test('Preview surfaces and diagnostics keep server-only values private',async()=>{
 const {randomUUID}=await import('node:crypto')
 const marker=randomUUID()
 const original=process.env.SK
 process.env.SK=marker
 try{
  for(const path of ['/','/missing','/health','/version','/api/v1/search','/shop','/work/holy-chills','/app.js','/style.css','/discovery.js','/tools/credential-gate.cjs']){
   const r=await fetch(origin+path)
   if(path.startsWith('/tools/'))assert.equal(r.status,404)
   assert(!JSON.stringify([...r.headers]).includes(marker))
   assert(!(await r.text()).includes(marker))
  }
 }finally{
  if(original===undefined)delete process.env.SK
  else process.env.SK=original
 }
})
