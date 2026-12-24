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
  res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'")
  const url=new URL(req.url,'http://local')
  const path=url.pathname
  if(path==='/surprise'){
   const list=works.filter(w=>w.img)
   const pick=list[randomInt(list.length)]
   res.writeHead(302,{Location:pathFor(pick)})
   return res.end()
  }
  if(api.has(path)){
   res.writeHead(200,{'Content-Type':'application/json'})
   return res.end(JSON.stringify(api.get(path)))
  }
  if(pages.has(path)){
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'})
   return res.end(pages.get(path))
  }
  const asset=assets.get(path)
  if(asset){
   if(req.headers['if-none-match']===asset.etag){
    res.writeHead(304)
    return res.end()
   }
   res.writeHead(200,{'Content-Type':types[extname(path)],'ETag':asset.etag,'Cache-Control':'public, max-age=31536000'})
   return createReadStream(asset.file).pipe(res)
  }
  res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'})
  res.end(layout('Not found','<h1>Not found</h1><p>That page does not exist.</p>'))
 })
}
const port=Number(process.env.PORT||3000)
if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid PORT')
const host=process.env.HOST||(process.env.PORT?'0.0.0.0':'127.0.0.1')
createSite().listen(port,host,()=>console.log('RadoRado '+version+' listening on '+host+':'+port))
