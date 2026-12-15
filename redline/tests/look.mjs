import {chromium} from 'playwright-core'
import sharp from 'sharp'
const b=await chromium.launch({channel:'msedge'})
const w=Number(process.env.W||1280),h=Number(process.env.H||720)
const page=await b.newPage({viewport:{width:w,height:h},reducedMotion:'reduce'})
page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(0,1800))})
page.on('pageerror',console.error)
try{
 await page.goto(process.env.URL||'http://127.0.0.1:5199')
 await page.waitForSelector('main[data-ready]',{timeout:14000})
 for(let s of process.argv.slice(2)){
   if(s==='hold')await page.mouse.down()
   else {
   await page.mouse.up()
   await page.evaluate(p=>scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*p),+s)
   }
   await page.waitForTimeout(410)
   await sharp(await page.screenshot()).resize({width:Math.min(w,Number(process.env.SIZE||1100))}).jpeg({quality:94}).toFile('proof/look'+s+'.jpg')
 }
}finally{await b.close()}

