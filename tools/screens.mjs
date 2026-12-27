/**
 * Capture actual browser surfaces. Use the same controls as a visitor.
 * The diagnostics hash lets us read the current pose and wait for redraws.
 */
import {launch,openApp} from '../tests/browser.mjs'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const dir=resolve(process.env.STILLS_DIR||'qa/stills')
const entry=process.env.PRESS_ENTRY||'build/TYPECAST.html'
const browser=await launch()
await mkdir(dir,{recursive:true})
const log={browser:browser.version(),entry,htmlSHA256:createHash('sha256').update(await readFile(entry)).digest('hex'),views:[]}
const args=process.argv.slice(2)
async function shoot(mobile){
 const config=mobile?{width:390,height:844,mobile:true,scale:3}:{width:1480,height:930,scale:2}
 const {p,context,errors}=await openApp(browser,{...config,entry,hash:'#diagnostics'})
 p.setDefaultTimeout(180000)
 const q=x=>p.locator(x),act=async x=>mobile?await q(x).tap():await q(x).click()
 const ready=()=>p.waitForFunction(()=>!room.raf&&!room.dirty&&!room.playing)
 const shot=async (name,kind='jpeg')=>{
    if(args.length&&!args.includes(name))return
    if(!mobile)await p.mouse.move(2,config.height/2)
    await ready()
    const info=await p.evaluate(()=>{
       const a=studio.a
       const rect=studio.el.getBoundingClientRect()
       const c=studio.w.renderer.domElement
       return {order:studio.r.text,phase:a.stage,t:a.t,pass:a.passes,sorts:a.count,lifted:studio.tray.lifted,
         draft:room.draft.enabled,screen:[innerWidth*devicePixelRatio,innerHeight*devicePixelRatio],
         stage:[rect.width,rect.height],render:[c.width,c.height],quality:room.quality}
    })
    const file='TYPECAST-'+name+(kind==='jpeg'?'.jpg':'.png')
    const data=await p.screenshot({path:dir+'/'+file,type:kind,...(kind==='jpeg'?{quality:97}:{}),timeout:180000})
    const sha256=createHash('sha256').update(data).digest('hex')
    assert.ok(data.length>85000)
    assert.deepEqual(errors,[])
    log.views.push({file,sha256,...info})
    await writeFile(dir+'/screens.json',JSON.stringify(log,null,2))
    console.log('Captured',file,info.phase,info.t,info.sorts,info.lifted,info.render,data.length)
 }
 const seek=async raw=>{
    await ready()
    const box=await q('#time').boundingBox()
    const end=Number(await q('#time').getAttribute('max'))
    await p.mouse.click(box.x+8+(box.width-16)*raw/end,box.y+box.height*.5)
    await act('#typeLabel')
    await ready()
    const t=await p.evaluate(()=>studio.a.t)
    assert.ok(Math.abs(t-raw)<.09,'Unexpected slider position '+t+' versus '+raw)
 }
 await act('#help')
 await q('#quality').selectOption('fine')
 await act('#close')
 if(mobile){
    await shot('touch','png')
    await act('#message');await q('#message').fill('INK\n& IRON')
    await act('[data-face="2"]')
    await act('[data-layout="1"]')
    await act('#jump')
    await p.waitForFunction(()=>document.getElementById('options').scrollTop>82)
    await act('#duo');await act('#primary [data-ink="2"]')
    await q('#stock').selectOption('1')
    await q('#pressure').press('ArrowRight')
    await act('#jump')
    await p.waitForFunction(()=>document.getElementById('options').scrollTop<3)
    await q('#time').press('End')
    await act('#typeLabel');await ready()
    assert.equal(await q('#app').getAttribute('data-impressions'),'1')
    assert.equal(await q('#app').getAttribute('data-stage'),'done')
    assert.equal(await q('#run').innerText(),'Save print')
    await shot('touch-proof','png')
 }else{
    await act('#message');await q('#message').fill('PRESS ON')
    await act('#typeLabel')
    await ready()
    await shot('workshop')
    const line=await p.evaluate(()=>studio.line)
    await seek(line.at+3.586*line.period)
    await shot('carrier')
    await seek(line.ink-.297)
    await shot('mirror')
    await act('#blueprint')
    await q('#camera').selectOption('wide')
    await shot('mechanism','png')
    await act('[data-part="2"]')
    await shot('linkage','png')
    await act('#return')
    await seek(line.register+.177)
    await shot('first-pull')
    await seek(line.spot+.75)
    await shot('roller')
    await seek(line.deliver+.87)
    await shot('delivery')
    await q('#time').press('End');await act('#typeLabel')
    await ready()
    assert.equal(await q('#app').getAttribute('data-impressions'),'2')
    await shot('proof')
 }
 assert.deepEqual(errors,[])
 await context.close()
}
try{
 if(!args.length||args.some(v=>!v.startsWith('touch')))await shoot(false)
 if(!args.length||args.some(v=>v.startsWith('touch')))await shoot(true)
}finally{await browser.close()}
