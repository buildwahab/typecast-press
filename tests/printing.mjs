/** Exercise pressure, two-pass offset and Undo through the visible ticket.
 * Read pixels only from the application's proof inspector and contact masks.
 */
import {launch,openApp} from './browser.mjs'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
const b=await launch()
const dir=process.env.IMPRESSION_DIR||'qa/impressions'
await mkdir(dir,{recursive:true})
try{
 const {p,errors}=await openApp(b,{width:1124,height:797,hash:'#diagnostics'})
 p.setDefaultTimeout(140000)
 const q=x=>p.locator(x)
 const click=id=>q(id).click()
 const idle=()=>p.waitForFunction(()=>!room.dirty&&!room.raf&&!room.playing)
 await click('#help');await q('#quality').selectOption('light');await click('#close')
 await q('#message').fill('BURY\nTHE LEAD')
 await click('[data-face="1"]')
 await click('[data-layout="2"]')
 await click('#primary [data-ink="3"]')
 await click('#second [data-ink="5"]')
 await q('#stock').selectOption('2')
 await click('#loose');await click('#loose');await click('#loose');await click('#tight')
 const report={browser:b.version(),jobs:[],errors}
 async function inspect(name){
   await idle()
   let localAtContact
   if(await q('#duo').getAttribute('aria-checked')==='true'){
     // Move the visible playhead into the dwell. Read the actual first
     // sort through the physical sheet coordinate system during contact.
     const moment=await p.evaluate(()=>(studio.line.strike+1.37)/studio.line.end)
     const box=await q('#time').boundingBox()
     await p.mouse.click(box.x+8+(box.width-16)*moment,box.y+box.height/2)
     await idle()
     localAtContact=await p.evaluate(()=>{
        const s=studio,m=s.tray.slugs[0].mesh
        const pt=s.paper.card.worldToLocal(m.getWorldPosition(m.position.clone()))
        return {stage:s.a.stage,contact:s.a.force,x:pt.x*152.4/5.4,y:pt.z*152.4/5.4}
     })
     assert.equal(localAtContact.stage,'strike')
     assert.ok(localAtContact.contact>.99)
   }
   await q('#time').press('End')
   await idle()
   assert.equal(await q('#app').getAttribute('data-stage'),'done')
   await click('#inspectPrint')
   const data=await p.evaluate(async()=>{
     const hash=async bytes=>{
       const h=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
       return Array.from(h,b=>b.toString(16).padStart(2,'0')).join('')
     }
     const {r,paper}=studio
     const contacts=[]
     for(const [i,c] of paper.contacts.entries()){
       const mask=transferMask(r,3600,c,i>0)
       const pixels=mask.getImageData(0,0,3600,2400).data
       let sx=0,sy=0,area=0
       for(let j=3;j<pixels.length;j+=4){
         if(!pixels[j])continue
         const k=(j-3)/4
         area+=pixels[j];sx+=pixels[j]*(k%3600);sy+=pixels[j]*Math.floor(k/3600)
       }
       contacts.push({blocks:c.blocks,triangles:c.triangles,plates:c.plates.length,ink:c.color,
         pressure:c.pressure,maskSHA256:await hash(pixels),x:sx/area,y:sy/area,
         firstOnBed:c.mirrored[0],firstOnSheet:c.firstFace[0]})
     }
     const image=document.getElementById('previewImg')
     const pixels=image.getContext('2d').getImageData(0,0,image.width,image.height).data
     let lum=0,deep=0,changed=0
     for(let k=0;k<pixels.length;k+=4){
       const brightness=(pixels[k]+2*pixels[k+1]+pixels[k+2])/4
       lum+=brightness
       if(brightness<70)deep++
       if(window.previousProof&&Math.abs(pixels[k]-window.previousProof[k])>3)changed++
     }
     window.previousProof=pixels
     return {r,contacts,proofSHA256:await hash(pixels),luminance:lum/(pixels.length/4),deep,changed}
   })
   assert.equal(data.r.tracking,2)
   assert.equal(data.contacts[0].blocks,11)
   assert.equal(data.contacts.length,data.r.duo?2:1)
   for(const c of data.contacts){
     assert.equal(c.blocks,11);assert.equal(c.plates,0)
     assert.ok(c.firstOnBed>0&&c.firstOnSheet<0)
     assert.equal(c.pressure,data.r.pressure)
   }
   console.log(name,data.luminance,data.deep,data.changed,data.proofSHA256)
   data.localAtContact=localAtContact
   report.jobs.push({name,...data})
   if(name==='offset')await p.screenshot({path:dir+'/type-only.png',timeout:100000})
   await click('#close')
   return data
 }
 await q('#pressure').press('Home')
 const low=await inspect('light')
 assert.equal(low.r.pressure,10)
 await q('#pressure').press('End')
 const high=await inspect('deep')
 assert.equal(high.r.pressure,100)
 assert.equal(low.contacts[0].maskSHA256,high.contacts[0].maskSHA256)
 assert.equal(low.contacts[1].maskSHA256,high.contacts[1].maskSHA256)
 assert.ok(high.changed>35000&&high.deep>low.deep&&high.luminance<low.luminance)
 await click('#align')
 await q('#dx').press('End');await q('#dy').press('Home')
 await click('#apply')
 const shifted=await inspect('offset')
 assert.equal(shifted.r.dx,2.5)
 assert.equal(shifted.r.dy,-2.5)
 assert.equal(high.contacts[0].maskSHA256,shifted.contacts[0].maskSHA256)
 assert.notEqual(high.contacts[1].maskSHA256,shifted.contacts[1].maskSHA256)
 const mm=3600/152.4
 const dx=(shifted.contacts[1].x-high.contacts[1].x)/mm
 const dy=(shifted.contacts[1].y-high.contacts[1].y)/mm
 const dx3d=shifted.localAtContact.x-high.localAtContact.x
 const dy3d=shifted.localAtContact.y-high.localAtContact.y
 console.log('Measured shift in mm',{dx,dy,dx3d,dy3d})
 assert.ok(Math.abs(dx3d-2.5)<1e-9&&Math.abs(dy3d+2.5)<1e-9)
 // Bound integrated alpha centroid drift to a fraction of a final print pixel.
 assert.ok(Math.abs(dx-2.5)<.015&&Math.abs(dy+2.5)<.015)
 report.registration={meshMillimeters:[dx3d,dy3d],maskWidthPixels:3600,measuredMillimeters:[dx,dy],requestedMillimeters:[2.5,-2.5],unchangedFirstMask:true}
 await click('#undo')
 const restored=await inspect('undo')
 assert.equal(restored.proofSHA256,high.proofSHA256)
 await click('#duo')
 const single=await inspect('single')
 assert.equal(single.contacts[0].maskSHA256,high.contacts[0].maskSHA256)
 assert.notEqual(single.proofSHA256,high.proofSHA256)
 assert.equal(await q('#redo').isDisabled(),true)
 assert.deepEqual(errors,[])
 await writeFile(dir+'/report.json',JSON.stringify(report,null,2))
 console.log('Pressure and registration passed',report.registration)
}finally{await b.close()}
