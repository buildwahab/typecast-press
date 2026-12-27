import {launch,openApp} from './browser.mjs'
import assert from 'node:assert/strict'
import {writeFile,mkdir} from 'node:fs/promises'
const b=await launch()
try{
 const {p,errors}=await openApp(b,{width:960,height:670,hash:'#diagnostics'})
 p.setDefaultTimeout(100000)
 await p.locator('#message').fill('PRESS ON')
 await p.locator('#stages [data-stage="done"]').click()
 console.log(await p.evaluate(()=>({t:studio.a.t,records:studio.paper.contacts})))
 await p.screenshot({path:'qa/contact-proof.png'})
 const [d]=await Promise.all([p.waitForEvent('download'),p.locator('#run').click()])
 await d.saveAs('qa/contact-download.png')
 const data=await p.evaluate(()=>{
   const checks=[],failures=[]
   const test=(r)=>{
      studio.prepare(r)
      studio.seek(studio.line.end)
      const records=studio.paper.contacts
      const ratios=[]
      if(!records.every(c=>Number.isFinite(c.height)&&c.firstFace.every(Number.isFinite)&&c.plates.every(p=>p.affine.every(Number.isFinite))))throw Error('Non-finite coordinates')
      for(let j=0;j<2;j++){
        const isSpot=j>0
        if(isSpot&&r.layout===2&&!r.duo)continue
        const real=transferMask(r,1152,records[r.duo?j:0],isSpot).getImageData(0,0,1152,768).data
        const ideal=mask(r,1152,isSpot,true,r.duo).getImageData(0,0,1152,768).data
        let diff=0,total=0
        for(let i=3;i<real.length;i+=4){
          total+=ideal[i]
          diff+=Math.abs(ideal[i]-real[i])
        }
        ratios.push(diff/Math.max(total,1))
      }
      const opt={text:r.text,face:r.face,layout:r.layout,colors:r.duo?2:1,blocks:records.map(c=>c.blocks),dies:records.map(c=>c.plates.length),ratios}
      checks.push(opt)
      if(records[0].blocks!==studio.tray.slugs.length||Math.max(...ratios)>.015)failures.push(opt)
   }
   for(const face of [0,1,2]){
      for(const sub of [letters.slice(0,12)+'\\n'+letters.slice(12,24),letters.slice(24,36)+'\\n'+letters.slice(36)]){
        test({...factory(),text:sub.replace('\\n','\n'),face,layout:2,dx:1.1,dy:-.7})
      }
   }
   for(const layout of [0,1,2])for(const duo of [false,true]){
      test({...factory(),duo,layout,text:'PRESS ON',dx:1.2,dy:1.7})
   }
   return {checks,failures}
 })
 await writeFile('qa/contact-tests.json',JSON.stringify(data,null,2))
 console.log(JSON.stringify(data))
 assert.equal(data.failures.length,0);assert.equal(errors.length,0)
} finally{await b.close()}
