import { chromium } from 'playwright-core'
import binary from '@sparticuz/chromium'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
export async function launch() {
  process.env.TMPDIR=resolve('qa/tmp')
  mkdirSync(process.env.TMPDIR,{recursive:true})
  const executablePath=process.env.TYPECAST_CHROME || await binary.executablePath()
  const args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--ignore-gpu-blocklist','--force-color-profile=srgb','--disable-background-timer-throttling','--disable-renderer-backgrounding']
  return chromium.launch({executablePath,headless:true,args})
}
export async function openApp(b,{width=1320,height=860,mobile=false,hash='',scale=1,entry=process.env.PRESS_ENTRY||'build/TYPECAST.html'}={}) {
  const context=await b.newContext({viewport:{width,height},deviceScaleFactor:scale,hasTouch:mobile,isMobile:mobile,acceptDownloads:true})
  const p=await context.newPage()
  p.setDefaultNavigationTimeout(120_000)
  const errors=[]
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text());if(m.type()!=='debug')console.log('browser',m.type(),m.text().slice(0,4000))})
  p.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.stack?.slice(0,1800))})
  p.on('request',r=>{if(/^https?:/i.test(r.url())) errors.push('External dependency '+r.url().slice(0,120))})
  await p.goto(pathToFileURL(resolve(entry)).href+hash)
  await p.waitForFunction(()=>document.body.dataset.ready==='yes',null,{timeout:120_000})
  return {p,context,errors}
}
