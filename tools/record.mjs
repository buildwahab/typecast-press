/**
 * Real Chromium capture of the offline entry point. The only clock control is
 * Playwright's browser clock. Everything on screen is operated with real DOM
 * pointer and keyboard input. No replacement frames or scene-state injection.
 */
import {launch,openApp} from '../tests/browser.mjs'
import {mkdir,writeFile,readFile,appendFile,stat} from 'node:fs/promises'
import {performance} from 'node:perf_hooks'
import {encodeTake} from './encode.mjs'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const entry=process.env.PRESS_ENTRY||'build/TYPECAST.html'
const dir=resolve(process.env.MOVIE_DIR||'qa/film')
const output=resolve(process.env.MP4||'qa/TYPECAST-demo.mp4')
const dry=process.argv.includes('--check')
const fps=24,width=+(process.env.W||1360),height=+(process.env.H||850)
const frames=31*fps,rate=24000
const quality=process.env.QUALITY||'fine'
assert.ok(['fine','normal','light'].includes(quality))
const audio=new Float32Array(frames*rate/fps)
const masterStart=150,started=performance.now()
const pad=k=>String(k).padStart(4,'0')
const rawname=k=>dir+'/frame-'+pad(k)+'.jpg'
await mkdir(dir,{recursive:true})
const exists=async path=>{try{return (await stat(path)).size>15000}catch{return false}}
if(await exists(rawname(0)))throw Error('Choose an unused MOVIE_DIR for a new recording.')
const browser=await launch()
const sourceID=createHash('sha256').update(await readFile(entry)).digest('hex')
const meta={entry,sourceID,browser:browser.version(),fps,frames,width,height,masterStart,rate,quality}
await writeFile(dir+'/metadata.json',JSON.stringify(meta,null,2))
console.log('Recording',JSON.stringify(meta))
const eventLog=[]
try{
 const {p,context,errors}=await openApp(browser,{entry,width,height,hash:'#diagnostics'})
 p.setDefaultTimeout(120000)
 const cdp=await context.newCDPSession(p)
 // Keep the selected application render quality throughout the take.
 await p.locator('#help').click()
 await p.selectOption('#quality',quality)
 await p.locator('#close').click()
 await p.mouse.move(2,height/2)
 await p.waitForFunction(()=>!room.raf&&!room.dirty)
 const time=new Date('2026-01-01T12:00:00Z')
 await p.clock.install({time})
 await p.clock.pauseAt(new Date(+time+30000))
 const click=async id=>{
   const rect=await p.locator(id).boundingBox()
   assert.ok(rect,id+' missing')
   await p.mouse.click(rect.x+rect.width/2,rect.y+rect.height/2)
 }
 const collect=async (key,frame)=>{
   // Get the exact PCM buffers scheduled by the app. The virtual browser
   // timeline and the host sound card advance at different speeds.
   const clip=await p.evaluate(key=>{
     const buffer=room.audio[key]
     if(!buffer)return null
     const pcm=buffer.getChannelData(0),arr=new Uint8Array(pcm.buffer,pcm.byteOffset,pcm.byteLength)
     let out=''
     for(let i=0;i<arr.length;i+=32768)out+=String.fromCharCode(...arr.subarray(i,i+32768))
     return {rate:buffer.sampleRate,data:btoa(out)}
   },key)
   assert.ok(clip,'Audio buffer is missing for '+key);assert.equal(clip.rate,rate)
   const raw=Buffer.from(clip.data,'base64'),samples=raw.length/4,off=frame*rate/fps
   for(let i=0;i<samples&&off+i<audio.length;i++)audio[off+i]+=raw.readFloatLE(i*4)
   eventLog.push({frame,key,samples})
 }
 const actions=new Map()
 actions.set(20,()=>click('#blueprint'))
 actions.set(63,()=>click('#blueprint'))
 actions.set(71,()=>p.mouse.move(17,height/2))
 actions.set(75,async()=>{await click('#message');await p.keyboard.press('Control+a')})
 const edit='PRESS ON.'
 for(let i=0;i<edit.length;i++){
   const at=82+5*i
   actions.set(at,async()=>{
     await p.keyboard.press(edit[i]===' '?'Space':edit[i])
     await collect('lastClick',at)
   })
 }
 actions.set(134,async()=>{await click('#undo');await collect('lastClick',134)})
 actions.set(144,()=>p.mouse.move(width-144,height-98))
 actions.set(masterStart,async()=>{
   assert.equal(await p.inputValue('#message'),'PRESS ON')
   const before=await p.evaluate(()=>[studio.r.text,studio.a.t,studio.tray.slugs.length,studio.paper.contacts.length])
   assert.deepEqual(before,['PRESS ON',0,7,0])
   await click('#run')
   await collect('buffer',masterStart)
 })
 actions.set(masterStart+8,()=>p.mouse.move(width-16,height-14))
 const preflight=new Set([0,21,47,64,77,...[...actions.keys()].flatMap(i=>[i,i+1,i+4]),150,151,159,172,186])
 const stop=dry?187:frames
 let prev=0
 for(let i=0;i<stop;i++){
   const ms=Math.round(i*1000/fps)
   if(ms>prev)await p.clock.fastForward(ms-prev)
   prev=ms
   if(actions.has(i))await actions.get(i)()
   const frame=await p.evaluate(()=>({
     t:studio.a.t,playing:room.playing,stage:studio.a.stage,impressions:studio.a.passes,
     blocks:studio.a.count,lift:studio.a.lifted??studio.tray.lifted,exposure:room.frameNumber,
     draft:room.draft.enabled,typed:room.ticket.message.value,order:studio.r.text,
     crank:studio.a.crank,roller:studio.a.roll.z,swap:studio.a.change,pressure:studio.a.force,
     camera:studio.w.camera.position.toArray(),finish:studio.line.end,
     contact:studio.paper.contacts.map(a=>({blocks:a.blocks,triangles:a.triangles,plates:a.plates.length}))
   }))
   if(i===23)assert.equal(frame.draft,true)
   if(i===69)assert.equal(frame.draft,false)
   if(i>=masterStart){
     const expected=Math.min(frame.finish,(ms-Math.round(masterStart*1000/fps))/1000)
     assert.ok(Math.abs(frame.t-expected)<.005,'Unexpected playback time at '+i+' / '+frame.t+' vs '+expected)
     assert.equal(frame.order,'PRESS ON')
   }
   if(errors.length)throw Error(errors.join('\n'))
   if(!dry||preflight.has(i)){
     const capture=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:96,fromSurface:true,optimizeForSpeed:true})
     const bytes=Buffer.from(capture.data,'base64')
     assert.ok(bytes.length>32000,'Suspiciously small frame '+i)
     await writeFile(rawname(i),bytes)
   }
   await appendFile(dir+'/poses.jsonl',JSON.stringify({frame:i,...frame})+'\n')
   if(i%24===0||i===stop-1){
     const elapsed=Math.round((performance.now()-started)/1000)
     console.log(i,frame.typed,frame.stage,frame.t.toFixed(3),frame.blocks,frame.impressions,elapsed+' s')
   }
 }
 await writeFile(dir+'/sound-events.json',JSON.stringify(eventLog,null,2))
 await writeFile(dir+'/effects.f32',Buffer.from(audio.buffer))
 if(!dry){
   const endState=await p.evaluate(()=>({stage:studio.a.stage,passes:studio.a.passes,counts:studio.paper.contacts.map(c=>c.blocks)}))
   assert.deepEqual(endState,{stage:'done',passes:2,counts:[7,0]})
   const waitDownload=p.waitForEvent('download')
   await click('#run')
   await p.clock.fastForward(160)
   const download=await waitDownload
   await download.saveAs(dir+'/TYPECAST-PRESS-ON.png')
   console.log('Final frame verified',endState)
 }
}finally{await browser.close()}
if(!dry)await encodeTake(dir,output)
