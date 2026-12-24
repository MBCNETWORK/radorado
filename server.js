import http from 'node:http'
import {execFileSync} from 'node:child_process'
import {randomInt} from 'node:crypto'
import {readdirSync,createReadStream,statSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {extname} from 'node:path'
import {name,version,guides,works,pathFor,suggestions} from './catalog.js'
import {home,detail,guide,shop,layout} from './views.js'

const types={'.css':'text/css','.js':'text/javascript','.txt':'text/plain','.woff2':'font/woff2','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'}
const root=new URL('public/',import.meta.url)
const assets=new Map()
for(const path of readdirSync(root,{recursive:true})){
  if(!types[extname(path)]||!/^[\w./-]+$/.test(path)) continue
  const file=new URL(path,root)
  const {size,mtimeMs}=statSync(file)
  assets.set('/'+path,{file,size,etag:'"'+size+'-'+Math.round(mtimeMs)+'"'})
}
const pages=new Map([['/',home()],['/shop',shop()],...guides.map(g=>[g.path,guide(g)]),...works.map(w=>[pathFor(w),detail(w)])])
const api=new Map([['/health',{status:'ok',version}],['/version',{name,version}],['/api/v1/search',suggestions]])
export function createSite(){
 return http.createServer((req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('X-Robots-Tag','noindex, nofollow')
  res.setHeader('Referrer-Policy','strict-origin-when-cross-origin')
  res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'self'; object-src 'none'; frame-src https://www.youtube-nocookie.com https://www.tiktok.com; form-action 'none'")
  res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()')
  res.setHeader('Cache-Control','no-cache')
  if(!['GET','HEAD'].includes(req.method))return res.writeHead(405,{Allow:'GET, HEAD'}).end()
  const path=req.url.split('?')[0].replace(/\/$/,'')||'/'
  if(path==='/surprise')return res.writeHead(302,{'Cache-Control':'no-store',Location:pathFor(works[randomInt(works.length)])}).end()
  if(api.has(path))return res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}).end(JSON.stringify(api.get(path)))
  if(assets.has(path)){
    const {file,size,etag}=assets.get(path)
    res.setHeader('ETag',etag)
    if(path.startsWith('/media/')||path.startsWith('/fonts/')) res.setHeader('Cache-Control','private, max-age=86400')
    if(req.headers['if-none-match']===etag)return res.writeHead(304).end()
    res.writeHead(200,{'Content-Type':types[extname(path)],'Content-Length':size})
    if(req.method==='HEAD')return res.end()
    return createReadStream(file).on('error',()=>res.destroy()).pipe(res)
  }
  res.writeHead(pages.has(path)?200:404,{'Content-Type':'text/html; charset=utf-8'})
  res.end(pages.get(path)??layout('Page missing','<section class="missing"><h1>Page missing</h1><a class="btn primary" href="/">Back to RadoRado</a></section>'))
 })
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 // Keep the same file checks for hosts that start the entry directly.
 execFileSync(process.execPath,['tools/credential-gate.cjs','check'],{
  cwd:fileURLToPath(new URL('.',import.meta.url)),timeout:30000,
  env:{PATH:process.env.PATH},stdio:'ignore'
 })
 const port=Number(process.env.PORT||3000)
 if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid PORT')
 const host=process.env.HOST||(process.env.PORT?'0.0.0.0':'127.0.0.1')
 createSite().listen(port,host,()=>console.log('RadoRado '+version+' listening on '+host+':'+port))
}
