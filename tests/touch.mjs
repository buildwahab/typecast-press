/**
 * Touch emulation of the rack, roller, flywheel, orbit and pinch. Diagnostic
 * math only locates screen coordinates and reads results. Input goes through
 * the browser's touch events and pointer capture.
 */
import {launch,openApp} from './browser.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const b=await launch()
const dir=process.env.TOUCH_DIR||'qa/touch'
await mkdir(dir,{recursive:true})
try {
 const {p,context,errors}=await openApp(b,{width:390,height:844,mobile:true,hash:'#diagnostics'})
 p.setDefaultTimeout(160000)
 const cdp=await context.newCDPSession(p)
 const report={browser:b.version(),device:'Chromium touch emulation',checkpoints:[],sizes:[],errors}
 const q=id=>p.locator(id),tap=id=>q(id).tap()
 const wait=()=>p.waitForFunction(()=>!room.raf&&!room.dirty&&!room.playing)
 const facts=()=>p.evaluate(()=>({stage:studio.a.stage,t:studio.a.t,dragging:room.dragging,sorts:studio.a.count,
  roller:studio.a.roll.z,pass:studio.a.passes,scale:studio.orbit.scale,yaw:studio.orbit.x,
  message:room.ticket.message.value,selection:[message.selectionStart,message.selectionEnd]}))
 const record=async name=>{
   const o=await facts()
   console.log(name,JSON.stringify(o))
   report.checkpoints.push({name,...o})
   await writeFile(dir+'/report.json',JSON.stringify(report,null,2))
   return o
 }
 const point=(part,a=0)=>p.evaluate(([part,a])=>{
   const s=studio,t=s.tray,p=s.press
   const v=p.root.position.clone()
   if(part==='letter')v.copy(t.slugs[1].mesh.position)
   if(part==='shuttle')t.knot.getWorldPosition(v)
   if(part==='roller')v.copy(p.roll.position)
   if(part==='far')v.set(0,1.98,2.29)
   if(part==='wheel')v.set(4.76+1.355*Math.cos(a),1.68+1.355*Math.sin(a),2.44)
   v.project(s.w.camera)
   const box=s.el.getBoundingClientRect()
   return {x:box.left+(1+v.x)*box.width/2,y:box.top+(1-v.y)*box.height/2}
 },[part,a])
 const dispatch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(({x,y},i)=>({x,y,id:i,radiusX:2,radiusY:2,force:.62}))})
 const start=(...points)=>dispatch('touchStart',points)
 const move=(...points)=>dispatch('touchMove',points)
 const end=()=>dispatch('touchEnd',[])
 const tapPart=async (what)=>{
   const t=await point(what)
   console.log(what,t)
   await p.touchscreen.tap(t.x,t.y)
 }
 const sweep=async (a,b,n=4)=>{
   for(let i=1;i<=n;i++)await move({x:a.x+(b.x-a.x)*i/n,y:a.y+(b.y-a.y)*i/n})
 }
 await tap('#help');await q('#quality').selectOption('light');await tap('#close')
 await tap('#message');await q('#message').fill('DOG');await tap('#typeLabel')
 await wait()
 await tapPart('letter')
 const letter=await record('Selected a sort')
 assert.deepEqual(letter.selection,[1,2])
 await p.keyboard.insertText('I');await wait()
 assert.equal((await record('Replaced the sort')).message,'DIG')
 await tap('#undo');await wait()
 assert.equal((await facts()).message,'DOG')
 await tapPart('shuttle');await wait()
 assert.equal((await record('Single pick')).sorts,1)
 await tap('#next');await wait()
 assert.equal((await record('Rest of the line')).stage,'ink')
 const home=await point('roller'),far=await point('far')
 far.y+=9
 console.log('Roller path',home,far)
 await start(home)
 assert.equal((await facts()).dragging,true)
 await sweep(home,far)
 assert.ok((await record('Outward ink stroke')).roller>2.17)
 await sweep(far,{x:home.x,y:home.y-9})
 await end();await wait()
 assert.equal((await record('Return ink stroke')).stage,'pull')
 const wheel=await point('wheel',Math.PI*.69)
 console.log('Wheel start',wheel)
 await start(wheel)
 assert.equal((await facts()).dragging,true)
 for(let i=1;i<=22;i++)await move(await point('wheel',Math.PI*(.69-2*i/22)))
 await end();await wait()
 const printed=await record('Manual crank')
 assert.equal(printed.stage,'register');assert.equal(printed.pass,1)
 await start({x:159,y:171},{x:231,y:171})
 await move({x:144,y:171},{x:246,y:171})
 await move({x:123,y:171},{x:267,y:171})
 await end();await wait()
 assert.ok((await record('Two-finger zoom')).scale<.8)
 await tap('#resetView');await wait()
 assert.equal((await facts()).scale,1)
 await start({x:36,y:220});await move({x:93,y:183});await end();await wait()
 assert.ok(Math.abs((await record('One-finger orbit')).yaw)>.15)
 await tap('#resetView');await wait()
 await tap('#blueprint');await tap('[data-part="2"]');await wait()
 assert.ok((await q('#source').innerText()).includes('Math.acos'))
 await tap('#blueprint');await wait()
 await tap('#home');await wait()
 await q('#message').fill('WWWWWWWWWWWWWW\nWWWWWWWWWWWWWW')
 await tap('[data-face="1"]');await wait()
 for(const [width,height] of [[320,568],[360,640],[375,812],[390,844],[430,932],[768,1024],[844,390],[915,412],[1024,768],[1280,720],[1366,768],[1920,1080]]){
   await p.setViewportSize({width,height})
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
   await wait()
   const measurement=await p.evaluate(()=>{
     const g=id=>document.getElementById(id)
     const b=id=>g(id).getBoundingClientRect()
     const over=['options','ticket','message','faces','layouts'].filter(id=>g(id).scrollWidth>g(id).clientWidth+2)
     const clipped=['blueprint','help','rate','run','next','sound','hide'].filter(id=>{
       const r=b(id)
       return r.left<-.1||r.right>innerWidth+.1||r.top<-.1||r.bottom>innerHeight+.1
     })
     return {width:innerWidth,height:innerHeight,over,clipped,
       pageWidth:document.documentElement.scrollWidth,ticketHeight:b('options').height,
       ticketScroll:g('options').scrollHeight,stageHeight:b('stage').height}
   })
   report.sizes.push(measurement)
   console.log('Viewport',JSON.stringify(measurement))
 }
 await writeFile(dir+'/report.json',JSON.stringify(report,null,2))
 for(const m of report.sizes){
   assert.equal(m.width,m.pageWidth)
   assert.equal(m.clipped.length,0,JSON.stringify(m))
   assert.equal(m.over.length,0,JSON.stringify(m))
   assert.ok(m.ticketHeight>125&&m.stageHeight>200,JSON.stringify(m))
 }
 assert.deepEqual(errors,[])
 console.log('Touch and viewport exercise passed')
}finally{await b.close()}
