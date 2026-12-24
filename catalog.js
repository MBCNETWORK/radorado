import {readFileSync,existsSync} from 'node:fs'
const load = name => JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'))
export const {name,version} = load('package.json')
export const pages = load('content/pages.json')
export const works = load('content/work.json')
export const publication = 'https://radoradoarts.substack.com'
export const categories = ['Books','Writing','Art','Photography','Apps','Videos','Merch','Music','Health','Future & AI']
export const pathFor = item => '/work/'+item.id
export const shortImage = id => existsSync(new URL('public/media/'+id+'-sm.webp',import.meta.url)) ? id+'-sm' : id
export const guides = Object.values(pages)
export const suggestions = [
  ...works.map(w=>({title:w.title,path:pathFor(w),img:shortImage(w.img),category:w.category,keywords:[w.series,w.description,...w.links.flat()].join(' ')})),
  ...guides.map(p=>({title:p.title,path:p.path,category:'Pages',keywords:p.blocks.map(b=>b.parts?.flat().join(' ')||b.title||b.caption).join(' ')}))
]

const providers = new Map(Object.entries({
 'www.amazon.com':'Amazon', 'www.etsy.com':'Etsy', 'elicallahan.gumroad.com':'Gumroad',
 'apps.apple.com':'App Store', 'www.instagram.com':'Instagram', 'www.flickr.com':'Flickr',
 'www.youtube.com':'YouTube', 'www.tiktok.com':'TikTok', 'x.com':'X',
 'www.mindandbodyofchrist.com':'Studio'
}))
export function platform(url){
 const host=new URL(url).hostname
 return host.endsWith('.substack.com')?'Substack':providers.get(host)||host
}
export const shops=[
 {id:'amazon',service:'Amazon',title:'Books & journals'},
 {id:'gumroad',service:'Gumroad',title:'Digital guides'},
 {id:'etsy',service:'Etsy',title:'Shirts & gifts'},
 {id:'apps',service:'App Store',title:'Apps'}
].map(group=>({...group,items:works.filter(w=>platform(w.links[0][1])===group.service)}))
suggestions.unshift({title:'Shop',category:'Pages',path:'/shop',keywords:'Amazon books Kindle Etsy gifts Gumroad guides App Store merch'})
