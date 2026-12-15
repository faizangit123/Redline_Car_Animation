import ff from '@ffmpeg-installer/ffmpeg'
import fs from 'node:fs'
import path from 'node:path'
import {spawnSync} from 'node:child_process'
const dir=path.resolve('node_modules/.cache')
process.env.PLAYWRIGHT_BROWSERS_PATH=dir
const folder=path.join(dir,'ffmpeg-1013')
fs.mkdirSync(folder,{recursive:true})
fs.mkdirSync('proof',{recursive:true})
fs.copyFileSync(ff.path,path.join(folder,process.platform==='win32'?'ffmpeg-win64.exe':'ffmpeg-linux'))
const {chromium}=await import('playwright-core')
const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge'})
const ctx=await b.newContext({viewport:{width:1280,height:720},recordVideo:{dir:'proof',size:{width:1280,height:720}}})
const p=await ctx.newPage(),v=p.video(),intro=!!process.env.INTRO
let name=intro?'opening':'drive'
try{
p.on('pageerror',console.error);p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,1000))})
await p.goto(process.env.URL||'http://127.0.0.1:5199')
await p.waitForSelector('main[data-ready]',{timeout:25000})
await p.waitForTimeout(550);await p.screenshot({path:'proof/'+name+'.png'})
await p.mouse.move(1012,280,{steps:15});await p.waitForTimeout(440)
let length=await p.evaluate(()=>document.documentElement.scrollHeight-innerHeight)
let prev=0
for(let f of intro?[.072,.16]:[.08,.24,.354,.502,.682,.757,.827,1]){
 await p.mouse.move(410+f*560,421,{steps:5})
 let distance=Math.round(f*length)-prev, count=Math.round(160*distance/length)+4
 for(let j=1;j<=count;j++){
 await p.mouse.wheel(0,Math.round(j*distance/count)-Math.round((j-1)*distance/count));await p.waitForTimeout(33)
 }
 await p.waitForTimeout(intro?420:990)
 prev+=distance
}
await p.waitForTimeout(670)
}finally{await ctx.close();await b.close()}
const video=await v.path()
function encode(args,out){
let r=spawnSync(ff.path,['-loglevel','error','-y','-i',video,...args,'proof/'+out]);if(r.status)throw Error(r.stderr.toString())
}
encode(['-c:v','libx264','-pix_fmt','yuv420p','-crf','17','-movflags','faststart'],name+'.mp4')
encode(['-vf','fps='+(intro?3:1)+',scale=308:-1,tile=4x5','-q:v','2'],name+'-%02d.jpg')
console.log(video)
