import "./credential-gate.cjs";
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {works,pages,guides,name,version,categories,publication,pathFor} from '../catalog.js'
import {home,guide,detail,shop} from '../views.js'
const read=file=>JSON.parse(readFileSync(file,'utf8'))
const lock=read('package-lock.json')
assert.equal(lock.version,version)
assert.equal(lock.packages[''].version,version)
assert.equal(lock.name,name)
const urls=new Set(read('content/destinations.json'))
const paths=new Set(['/','/shop',...guides.map(p=>p.path),...works.map(pathFor),'/surprise'])
assert.equal(paths.size,3+guides.length+works.length)
for(const w of works){
 assert(/^[a-z0-9-]+$/.test(w.id))
 assert(w.title && w.description && w.links.length && pages[w.guide] && categories.includes(w.category),w.id)
 for(const [,url] of w.links)assert(urls.has(url),url)
}
for(const page of guides)for(const block of page.blocks){
 assert(['p','li','h2','h3','figure','video','preview','recommendation'].includes(block.type))
 if(block.type==='video')assert(/^https:\/\/(www\.youtube-nocookie\.com\/embed\/|www\.tiktok\.com\/player\/v1\/)/.test(block.embed))
}
const linked=new Set()
for(const html of [home(),shop(),...guides.map(guide),...works.map(detail)]){
 assert(!html.includes('undefined') && !html.includes('[object Object]'))
 for(const [,s] of html.matchAll(/(?:href|src)="([^"]+)"/g)){
  const url=s.replaceAll('&amp;','&')
  linked.add(url)
  if(url.startsWith('https://')){
   assert(urls.has(url)||url.startsWith(publication+'/'),url)
   continue
  }
  assert(url.startsWith('/')||url.startsWith('#'),url)
  const path=url.split(/[?#]/)[0]
  if(path&&!paths.has(path))assert(existsSync('public'+path),path)
 }
}
for(const url of urls){
 assert.equal(new URL(url).protocol,'https:')
 const route=guides.some(p=>p.path.startsWith('/p/')&&publication+p.path===url)?url.slice(publication.length):url
 assert(linked.has(route),'Missing source destination '+url)
}
console.log('RadoRado',version,':',guides.length,'source pages,',works.length,'entries,',urls.size,'source URLs accounted for.')
