import {launch,openApp} from './browser.mjs'
import assert from 'node:assert/strict'
const b=await launch()
try{
 const {p,errors}=await openApp(b,{width:1216,height:770,hash:'#diagnostics'})
 p.setDefaultTimeout(80_000)
 // These are genuine pointer events through the HTML UI. The diagnostic
 // projections only locate the physical objects on the canvas.
 const state=()=>p.evaluate(()=>({t:studio.a.t,stage:studio.a.stage,drag:room.dragging,poses:studio.paper.contacts.map(c=>c.blocks),crank:studio.a.crank,ratio:studio.orbit.scale}))
 const coords=(part,theta)=>p.evaluate(([part,theta])=>{
   const s=studio,p=s.press
   const vec=p.root.position.clone()
   switch(part){
     case 'roll':vec.copy(p.roll.position);break
     case 'end':vec.set(0,1.98,2.29);break
     case 'wheel':vec.set(4.76+1.355*Math.cos(theta),1.68+1.355*Math.sin(theta),2.44);break
     case 'sort':vec.copy(s.tray.slugs[1].mesh.position);break
     case 'card':vec.copy(s.paper.card.position);break
   }
   vec.project(s.w.camera)
   const {x,y,width,height}=s.el.getBoundingClientRect()
   return {x:x+(vec.x+1)*width/2,y:y+(1-vec.y)*height/2}
 },[part,theta])
 const wait=()=>p.waitForFunction(()=>!room.raf&&!room.dirty&&!room.playing)
 const log=async label=>console.log(label,await state())
 await p.locator('#help').click()
 await p.selectOption('#quality','light')
 await p.locator('#close').click()
 await p.locator('#message').fill('A B C')
 await wait()
 const sort=await coords('sort')
 await p.mouse.click(sort.x,sort.y)
 const selection=await p.evaluate(()=>[message.selectionStart,message.selectionEnd])
 console.log('sort select',selection)
 assert.deepEqual(selection,[2,3])
 await p.keyboard.type('X');await wait()
 assert.equal(await p.inputValue('#message'),'A X C')
 await p.keyboard.press('Control+z');await wait()
 assert.equal(await p.inputValue('#message'),'A B C')
 await p.locator('#next').click();await wait();await log('after step')
 assert.equal((await state()).stage,'ink')
 let roll=await coords('roll'),end=await coords('end')
 console.log({roll,end})
 await p.mouse.move(roll.x,roll.y);await p.mouse.down()
 await log('grab roller')
 assert.ok((await state()).drag)
 await p.mouse.move(end.x,end.y+10,{steps:3})
 await log('forward')
 await p.mouse.move(roll.x,roll.y-8,{steps:3});await p.mouse.up()
 await wait();await log('back')
 assert.equal((await state()).stage,'pull')
 const wheel=await coords('wheel',Math.PI*.69)
 console.log({wheel})
 await p.mouse.move(wheel.x,wheel.y);await p.mouse.down()
 await log('grab wheel')
 assert.ok((await state()).drag)
 for(let j=1;j<=20;j++){
   const q=await coords('wheel',Math.PI*(.69-2*j/20))
   await p.mouse.move(q.x,q.y)
 }
 await p.mouse.up();await wait();await log('finish turn')
 assert.equal((await state()).stage,'register')
 await p.locator('#stages [data-stage="done"]').click()
 await wait();await log('proof')
 const card=await coords('card');await p.mouse.click(card.x,card.y)
 assert.equal(await p.locator('dialog').isVisible(),true)
 await p.keyboard.press('Escape')
 console.log('errors',errors);assert.equal(errors.length,0)
}finally{await b.close()}
