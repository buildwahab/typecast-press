import {launch,openApp} from './browser.mjs'
import {mkdir,writeFile,readFile,stat} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'

const b=await launch(),dir=process.env.PRESS_QA||'qa/acceptance'
await mkdir(dir,{recursive:true})
const entry=process.env.PRESS_ENTRY||'build/TYPECAST.html'
const report={browser:b.version(),entry,htmlSHA256:createHash('sha256').update(await readFile(entry)).digest('hex'),projects:[]}
function auditPng(image){
  assert.equal(image.readUInt32BE(0),0x89504e47)
  assert.equal(image.readUInt32BE(16),3600)
  assert.equal(image.readUInt32BE(20),2400)
  let dpi=0
  for(let i=8;i+12<=image.length;){
    const size=image.readUInt32BE(i)
    if(image.toString('ascii',i+4,i+8)==='pHYs'){
      dpi=image.readUInt32BE(i+8)*.0254
      assert.equal(image.readUInt32BE(i+12),23622)
      assert.equal(image[i+16],1)
    }
    i+=12+size
  }
  assert.equal(Math.round(dpi),600)
  return {width:3600,height:2400,dpi,bytes:image.length,sha256:createHash('sha256').update(image).digest('hex')}
}
async function exercise(mobile){
 const name=mobile?'touch':'desktop'
 const config=mobile?{width:390,height:844,mobile:true}:{width:1280,height:800}
 const {p,context,errors}=await openApp(b,config)
 p.setDefaultTimeout(90000)
 const q=x=>p.locator(x),act=async x=>mobile?await q(x).tap():await q(x).click()
 const snap=async text=>p.screenshot({path:dir+'/'+name+'-'+text+'.png',timeout:90000})
 const metric={name,...config,errors}
 report.projects.push(metric)
 await p.evaluate(()=>{
    window.pressHistory=[]
    const app=document.getElementById('app')
    new MutationObserver(()=>{const stage=app.dataset.stage
     if(window.pressHistory.at(-1)!==stage)window.pressHistory.push(stage)
    }).observe(app,{attributes:true,attributeFilter:['data-stage']})
 })
 await snap('start')
 console.log(name,'initial controls ready')
 await act('#help')
 assert.equal(await q('dialog').isVisible(),true)
 await q('#quality').selectOption('light')
 await act('#close')
 await act('#message')
 await q('#message').fill('wxyz0123456789too long\nALPHA\nBETA')
 assert.equal(await q('#message').inputValue(),'WXYZ0123456789\nALPHA')
 await q('#message').fill('')
 await p.waitForFunction(()=>document.querySelector('#run').disabled)
 await q('#message').fill(mobile?'ink\n& iron':'press on')
 if(mobile){
  await act('[data-face="2"]')
  await act('[data-layout="1"]')
  await act('#jump')
  await p.waitForFunction(()=>document.getElementById('options').scrollTop>55)
  await act('#duo')
  assert.equal(await q('#duo').getAttribute('aria-checked'),'false')
  await act('#primary [data-ink="2"]')
  await q('#stock').selectOption('1')
  await q('#pressure').press('ArrowRight')
  assert.equal(await q('#pressure').inputValue(),'68')
  await act('#jump')
  await p.waitForFunction(()=>document.getElementById('options').scrollTop<8)
  await snap('alternate')
  await act('#preview')
  assert.equal(await q('#dialogTitle').innerText(),'Layout preview')
  await act('#apply')
  await act('#hide');await act('#show')
 }else{
  await p.keyboard.press('End');await p.keyboard.press('Backspace')
  assert.equal(await q('#message').inputValue(),'PRESS O')
  await act('#undo')
  assert.equal(await q('#message').inputValue(),'PRESS ON')
  await act('#redo')
  assert.equal(await q('#message').inputValue(),'PRESS O')
  await p.keyboard.press('Control+z')
  assert.equal(await q('#message').inputValue(),'PRESS ON')
  await act('#align')
  await q('#dx').press('ArrowRight')
  await q('#dy').press('ArrowLeft')
  assert.equal(await q('#xVal').innerText(),'+0.1 mm')
  assert.equal(await q('#yVal').innerText(),'-0.1 mm')
  await act('#zero')
  const box=await q('#sheet').boundingBox()
  await p.mouse.move(box.x+171,box.y+102);await p.mouse.down()
  await p.mouse.move(box.x+186,box.y+96);await p.mouse.up()
  assert.equal(await q('#xVal').innerText(),'+2.5 mm')
  await act('#apply');await act('#undo')
  await act('#align')
  assert.equal(await q('#xVal').innerText(),'0.0 mm')
  await act('#cancel')
  await act('#sound');assert.equal(await q('#sound').getAttribute('aria-pressed'),'false')
  await act('#sound');assert.equal(await q('#sound').getAttribute('aria-pressed'),'true')
  await q('#camera').selectOption('bed')
  await q('#camera').selectOption('auto')
 }
 await act('#rate');await act('#rate')
 assert.equal(await q('#rate').innerText(),'2×')
 const begin=performance.now()
 await act('#run')
 await p.waitForFunction(()=>document.querySelector('#app').dataset.playing==='true')
 await act('#play')
 await p.waitForFunction(()=>document.querySelector('#app').dataset.playing==='false')
 assert.equal(await q('#run').innerText(),'Resume')
 await act('#run')
 await p.waitForFunction(()=>document.querySelector('#app').dataset.stage==='done',null,{timeout:210000})
 metric.elapsedSeconds=(performance.now()-begin)/1000
 metric.playback=await p.evaluate(()=>window.pressHistory)
 metric.impressions=await q('#app').getAttribute('data-impressions')
 assert.equal(metric.impressions,mobile?'1':'2')
 assert.equal(await q('#run').innerText(),'Save print')
 for(const stage of (mobile?['ink','pull','deliver','done']:['ink','pull','register','spot','strike','deliver','done']))assert.ok(metric.playback.includes(stage),stage+' never rendered')
 console.log(name,'cycle',metric.elapsedSeconds.toFixed(1),'seconds',metric.playback.join(','))
 await snap('finish')
 const save=async label=>{
   const [download]=await Promise.all([p.waitForEvent('download'),act('#run')])
   const path=dir+'/'+label+'.png'
   await download.saveAs(path)
   return {suggestedName:download.suggestedFilename(),...auditPng(await readFile(path))}
 }
 metric.print=await save(name+'-download')
 await act('#inspectPrint')
 assert.equal(await q('#dialogTitle').innerText(),'Printed proof')
 await act('#sheet')
 assert.ok(await q('#sheet').evaluate(el=>el.classList.contains('zoomed')))
 await snap('zoom')
 await act('#close')
 if(!mobile){
   await act('#next')
   assert.equal(await q('#app').getAttribute('data-impressions'),'0')
   await q('#time').press('End')
   await p.waitForFunction(()=>document.querySelector('#app').dataset.stage==='done')
   const repeat=await save('desktop-repeat')
   assert.equal(repeat.sha256,metric.print.sha256)
   metric.identicalReplay=true
   await act('#blueprint')
   await act('[data-part="2"]')
   assert.equal(await q('#source').evaluate(el=>el.textContent.includes('Math.acos')),true)
   await snap('linkage')
   const [d]=await Promise.all([p.waitForEvent('download',{timeout:150000}),act('#saveMachine')])
   await d.saveAs(dir+'/mechanism.png')
   const image=await readFile(dir+'/mechanism.png')
   metric.mechanism=[image.readUInt32BE(16),image.readUInt32BE(20)]
   assert.ok(metric.mechanism[0]>1800)
   await act('#return')
   assert.equal(await q('#app').getAttribute('data-impressions'),'2')
 }
 await act('#home')
 assert.equal(await q('#app').getAttribute('data-impressions'),'0')
 // A range control may serialize the maximum with fewer decimal places
 // than the actual cycle duration, especially for an eight-sort single pull.
 await q('#time').press('End')
 assert.equal(await q('#app').getAttribute('data-stage'),'done')
 assert.equal(await q('#run').innerText(),'Save print')
 metric.railEndsAtProof=true
 await act('#home')
 const dimensions=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth,document.getElementById('ticket').scrollWidth,document.getElementById('ticket').clientWidth])
 assert.equal(dimensions[0],dimensions[1]);assert.equal(dimensions[2],dimensions[3])
 assert.deepEqual(errors,[])
 await context.close()
 console.log(name,'passed',JSON.stringify(metric))
}
try{
 if(process.env.ONLY!=='touch')await exercise(false)
 if(process.env.ONLY!=='desktop')await exercise(true)
 await writeFile(dir+'/result.json',JSON.stringify(report,null,2))
} finally {await b.close()}
