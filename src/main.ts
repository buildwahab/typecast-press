import {Studio} from './studio'
import {type Recipe,CASE,factory,INKS} from './type'
import {mask} from './art'
import {transferMask} from './contact'
import {Acoustics} from './foley'
import {Drafting} from './drafting'
import {gestures} from './gestures'
import {LABELS,TOUCH,TURN,type Stage,type Timeline,cycle,timeline} from './cycle'
import {Ticket,$,button,field,select,icon,setIcon,download,toast,tooltip,copyCanvas} from './ticket'
import {clamp,ramp} from './lib'
import {proof,swatch} from './print'

const LABEL:Record<Stage,string>={set:'Set',ink:'Ink',pull:'Press',register:'Register',spot:'Ink II',strike:'Press II',deliver:'Lift',done:'Proof'}
const rates=[1,1.5,2,.5]
class Room{
  s:Studio
  ticket:Ticket
  draft:Drafting
  audio=new Acoustics()
  dirty=false
  setupTimer=0
  playing=false
  beforeInspector:number|null=null
  cinema=false
  refresh=0
  last=0
  stopAt=0
  speed=1
  software=false
  quality='auto'
  width=0
  height=0
  resolution=0
  raf=0
  moving=false
  needsShadow=true
  drawCamera=true
  rafPlay=0
  frameNumber=0
  lastCue=''
  dragging=false
  constructor(){
    const s=this.s=new Studio($('stage'))
    const ctx=s.w.renderer.getContext(),ext=ctx.getExtension('WEBGL_debug_renderer_info')
    this.software=!!ext&&/SwiftShader|llvmpipe|software/i.test(String(ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL)))
    this.ticket=new Ticket((r,q)=>this.order(r,q),()=>this.pause(),()=>this.tap(),()=>s.paper.contacts)
    this.draft=new Drafting(s,$('blueLabels'))
    this.timeline()
    this.bind()
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)this.camera('wide')
    this.paint()
    this.render(false)
    if(location.hash==='#diagnostics')Object.assign(window,{studio:s,room:this,mask,transferMask,factory,letters:CASE})
  }
  render(motion:boolean,shadows=true){
    const s=this.s,w=s.w
    let scale=clamp(devicePixelRatio,1.28,2.13)
    const light=this.quality==='light'||(this.software&&this.quality==='auto'&&motion)
    if(motion)scale=Math.min(1.37,scale)
    if(light)scale=Math.min(1.06,Math.max(.48,567/s.el.offsetWidth))
    if(this.quality==='fine')scale=clamp(devicePixelRatio*1.25,1.52,2.35)
    if(this.quality==='normal')scale=1
    const pix=s.el.offsetWidth*s.el.offsetHeight
    const maxPixels=this.quality==='fine'?4600000:3200000
    scale=Math.min(scale,Math.sqrt(maxPixels/Math.max(1,pix)))
    if(this.resolution!==scale||this.width!==s.el.offsetWidth||this.height!==s.el.offsetHeight){
      this.resolution=scale
      this.width=s.el.offsetWidth;this.height=s.el.offsetHeight
      s.resize(scale)
    }
    const shadow=light?768:this.quality==='fine'?2048:1536
    if(w.map.width!==shadow){
      w.map.setSize(shadow,shadow)
      w.uniforms.mapSize.value=shadow
      w.uniforms.occlusion.value=w.map.depthTexture
      shadows=true
    }
    w.uniforms.quiet.value=light?1:0
    if(!this.dragging)s.frame()
    w.render(shadows)
    this.draft.paint()
    this.hint()
    this.frameNumber++
  }
  hint(){
    const {s}=this,a=s.a,el=$('status')
    const roll=a.stage==='ink'||a.stage==='spot'
    const wheel=a.stage==='pull'||a.stage==='strike'
    const show=!this.playing&&!this.dragging&&!this.draft.enabled&&!!s.line.n&&(roll||wheel)
    el.hidden=!show
    if(!show)return
    const o=roll?s.press.roll:s.press.wheel
    const anchor=o.position.clone().project(s.w.camera)
    const width=s.el.offsetWidth,height=s.el.offsetHeight
    const x=(anchor.x+1)*.5*width,y=(1-anchor.y)*.5*height
    el.hidden=x<0||y<0||x>width||y>height
    const returning=a.t-a.active.start>1.161
    const below=roll&&!returning
    const tip=roll?(returning?'↑ Drag back':'↓ Drag roller'):'↻ Turn clockwise'
    if($('statusText').textContent!==tip)$('statusText').textContent=tip
    el.style.left=clamp(x,81,width-81)+'px'
    el.style.top=clamp(y+(below?43:-53),62,height-63)+'px'
  }
  redraw=(moving:boolean,shadows=true)=>{
    this.moving=moving;this.needsShadow=this.needsShadow||shadows
    if(!this.raf)this.raf=requestAnimationFrame(()=>{
      this.raf=0
      this.render(this.moving||this.playing,this.needsShadow)
      this.needsShadow=false
    })
    $('resetView').hidden=Math.abs(this.s.orbit.scale-1)<.001&&Math.abs(this.s.orbit.x)+Math.abs(this.s.orbit.y)<.001
  }
  order(r:Recipe,quick:boolean){
    this.pause()
    this.audio.dirty();this.dirty=true;this.lastCue=''
    button('run').disabled=button('next').disabled=button('play').disabled=button('step').disabled=!r.text.trim()
    $('inspectPrint').hidden=true
    clearTimeout(this.setupTimer)
    this.setupTimer=window.setTimeout(()=>this.flush(),quick?139:28)
  }
  flush(){
    if(!this.dirty)return
    clearTimeout(this.setupTimer)
    const {s,ticket}=this
    this.dirty=false
    s.prepare(ticket.r)
    this.draft.update()
    this.timeline()
    this.paint()
    this.redraw(false)
  }
  timeline(){
    const line=this.s.line
    const stages=$('stages'),markers=$('markers')
    stages.replaceChildren();markers.replaceChildren()
    field('time').max=String(line.end)
    for(const [i,segment] of line.segments.entries()){
      const b=document.createElement('button')
      b.textContent=LABEL[segment.stage];b.dataset.stage=segment.stage
      b.style.left=segment.start/line.end*100+'%'
      tooltip(b,'Go to '+LABELS[segment.stage].toLowerCase())
      b.onclick=()=>{
        this.flush()
        this.pause()
        this.seek(this.s.line.segments.find(x=>x.stage===segment.stage)?.start??0)
        this.tap()
      }
      if(i>0&&segment.stage!=='done'){
        const el=document.createElement('i');el.style.left=(segment.start/line.end*100)+'%';markers.appendChild(el)
      }
      stages.appendChild(b)
    }
  }
  paint(){
    const {s,playing}=this
    const {a,line}=s
    const done=a.stage==='done'
    const ready=a.t<.00001
    const empty=!line.n
    const flags=[a.stage,playing,ready,this.draft.enabled,line.duo,empty].join(',')
    if(flags!==this.lastCue){
      this.lastCue=flags
      const copy=done?'Save print':playing?'Pause':ready?'Run press':'Resume'
      $('run').querySelector('span')!.textContent=copy
      setIcon('run',done?'export':playing?'pause':ready?'press':'play')
      setIcon('play',playing?'pause':done?'replay':'play')
      tooltip(button('play'),playing?'Pause':done?'Replay':'Play')
      setIcon('next',done?'replay':'next')
      $('next').querySelector('span')!.textContent=done?'Reset':'Step'
      tooltip(button('next'),done?'Reset press':'Advance one stage')
      button('step').disabled=done||empty
      button('home').disabled=ready
      button('next').disabled=button('play').disabled=button('run').disabled=empty
      field('time').disabled=empty
      $('inspectPrint').hidden=!done||this.draft.enabled
      $('phase').textContent=empty?'Enter a message':ready?'Ready to set':LABELS[a.stage]
      for(const b of $('stages').querySelectorAll('button')){
        const on=b.dataset.stage===a.stage
        b.classList.toggle('current',on);b.disabled=empty
        if(on)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')
      }
      $('app').dataset.stage=a.stage
      $('app').dataset.playing=String(playing)
      $('app').classList.toggle('complete',done)
    }
    $('amount').textContent=empty?'':a.stage==='set'?(ready?line.n+' sorts':a.count+' / '+line.n):done?'600 dpi':
      a.stage==='register'?'Plate 02':a.second?'02 · '+INKS[s.r.spot].name:'01 · '+INKS[s.r.ink].name
    field('time').value=String(a.t)
    field('time').setAttribute('aria-valuetext',LABELS[a.stage]+', '+Math.round(a.progress*100)+' percent')
    $('rail').style.setProperty('--p',a.progress*100+'%')
    $('app').dataset.impressions=String(a.passes)
  }
  seek=(t:number,interactive=false)=>{
    this.flush()
    if(!this.s.line.n)t=0
    this.s.seek(t);this.paint();this.redraw(interactive)
  }
  pause(){
    if(!this.playing)return
    this.playing=false;cancelAnimationFrame(this.rafPlay);this.rafPlay=0
    this.audio.hush();this.paint();this.redraw(false)
  }
  run(stopAt?:number){
    this.flush()
    if(this.playing){this.pause();return}
    const s=this.s
    if(!s.line.n)return
    if(s.a.stage==='done')s.seek(0)
    this.stopAt=stopAt??s.line.end
    this.playing=true
    this.audio.prime()
    this.audio.play(s.line,s.r.pressure,s.a.t,this.speed)
    this.last=performance.now()
    this.paint()
    this.rafPlay=requestAnimationFrame(this.frame)
  }
  frame=(now:number)=>{
    if(!this.playing)return
    const s=this.s
    const dt=clamp((now-this.last)/1000,0,this.software?.36:.122)
    this.last=now
    const t=Math.min(this.stopAt,s.a.t+dt*this.speed)
    if(this.raf){cancelAnimationFrame(this.raf);this.raf=0}
    s.seek(t);this.paint()
    this.render(true)
    if(t>=this.stopAt-.000001){this.pause();return}
    this.audio.sync(s.line,s.r.pressure,t,this.speed)
    this.rafPlay=requestAnimationFrame(this.frame)
  }
  step(){
    this.flush()
    const s=this.s
    if(s.a.stage==='done'){this.reset();return}
    const next=s.a.active.end
    if(this.playing)this.stopAt=next
    else this.run(next)
  }
  reset(){
    this.pause();this.seek(0);this.tap()
  }
  singleSort=()=>{
    this.flush()
    if(this.s.a.stage!=='set')return
    const {count,t}=this.s.a,{at,period,n,ink}=this.s.line
    const end=count>=n-1?ink:Math.min(ink,at+(count+.934)*period)
    this.pause();this.run(end)
  }
  changeSpeed(){
    this.speed=rates[(rates.indexOf(this.speed)+1)%rates.length]
    $('rate').textContent=this.speed+'×'
    if(this.playing)this.audio.play(this.s.line,this.s.r.pressure,this.s.a.t,this.speed)
    this.tap()
  }
  resetOrbit=()=>{
    this.s.orbit={x:0,y:0,scale:1}
    this.redraw(false,false)
  }
  toggleSound(){
    this.audio.enabled=!this.audio.enabled
    if(!this.audio.enabled)this.audio.hush()
    else {
      this.audio.prime();this.audio.click()
      if(this.playing)this.audio.play(this.s.line,this.s.r.pressure,this.s.a.t,this.speed)
    }
    setIcon('sound',this.audio.enabled?'sound':'mute')
    tooltip(button('sound'),this.audio.enabled?'Mute sound (M)':'Enable sound (M)')
    button('sound').setAttribute('aria-pressed',String(this.audio.enabled))
  }
  tap=()=>{this.audio.prime();this.audio.click()}
  startDrag=()=>{
    this.pause();this.dragging=true;this.audio.prime()
  }
  finishDrag=()=>{
    this.dragging=false;this.redraw(false,true)
  }
  previewSort=(i:number)=>{
    this.pause()
    if(this.draft.enabled)this.toggleDraft()
    if(this.cinema)this.toggleCinema()
    this.ticket.selectSort(i)
  }
  inspect=()=>{if(!this.draft.enabled)this.ticket.open('proof')}
  toggleCinema(){
    this.cinema=!this.cinema
    document.body.classList.toggle('cinema',this.cinema);$('show').hidden=!this.cinema
    this.ticket.fit();this.redraw(false)
  }
  toggleDraft(){
    this.flush()
    const on=!this.draft.enabled
    if(this.playing)this.pause()
    $('app').classList.toggle('blue',on)
    $('options').hidden=on;$('mechanism').hidden=!on
    $('blueprint').setAttribute('aria-pressed',String(on))
    $('blueprint').querySelector('span')!.textContent=on?'Workshop':'Mechanism'
    this.draft.switch(on)
    $('jump').hidden=on
    if(on&&this.s.a.stage==='done'){
      this.beforeInspector=this.s.a.t
      this.camera('wide');this.seek(this.s.line.ink)
    }
    if(!on){
      this.camera('auto');this.ticket.fit()
      if(this.beforeInspector!==null){this.seek(this.beforeInspector);this.beforeInspector=null}
    }
    this.paint();this.redraw(false)
  }
  camera(mode:Studio['cameraMode']){
    select('camera').value=mode
    this.s.cameraMode=mode;this.resetOrbit()
  }
  part(i:number){
    this.pause()
    this.draft.part=i;this.draft.update()
    const line=this.s.line
    const t=[line.at+line.period*.567,line.ink+.647,line.pull+.713,line.pull+TOUCH+.153][i]
    this.camera((['auto','bed','detail','wide'] as const)[i]);this.seek(t)
  }
  async capture(){
    this.pause();this.flush()
    const b=button('saveMachine')
    const {s}=this
    b.disabled=true
    try{
      const scale=Math.min(2680/s.el.clientWidth,2260/s.el.clientHeight)
      s.resize(scale);s.w.uniforms.quiet.value=0;s.draw(true)
      const blob=await new Promise<Blob>((resolve,reject)=>s.w.renderer.domElement.toBlob(b=>b?resolve(b):reject()))
      download(blob,'TYPECAST-mechanism.png');toast('Mechanism PNG ready')
    }catch{toast('The browser could not capture that view.')}
    finally{this.resolution=0;this.redraw(false);b.disabled=false}
  }
  bind(){
    const {s}=this
    const act=(id:string,fn:()=>void)=>button(id).onclick=fn
    act('sound',()=>this.toggleSound())
    act('hide',()=>this.toggleCinema());act('show',()=>this.toggleCinema())
    act('blueprint',()=>this.toggleDraft());act('return',()=>this.toggleDraft())
    act('saveMachine',()=>void this.capture())
    act('home',()=>this.reset());act('play',()=>this.run());act('rate',()=>this.changeSpeed())
    act('step',()=>this.step());act('next',()=>this.step())
    act('run',()=>{this.flush();if(s.a.stage==='done')void this.ticket.save();else this.run()})
    act('resetView',this.resetOrbit)
    const opts=$('options'),goTo=$('jump')
    act('jump',()=>{
      if(this.draft.enabled){this.toggleDraft();return}
      const top=opts.scrollTop>opts.scrollHeight-opts.clientHeight-28
      opts.scrollTo({top:top?0:opts.scrollHeight,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})
    })
    opts.addEventListener('scroll',()=>{
      const top=opts.scrollTop>opts.scrollHeight-opts.clientHeight-28
      goTo.querySelector('span')!.textContent=top?'Type':'Inks'
      tooltip(goTo,top?'Show type controls':'Show inks, stock and pressure')
    })
    select('camera').onchange=()=>this.camera(select('camera').value as Studio['cameraMode'])
    select('quality').onchange=()=>{
      this.quality=select('quality').value
      this.redraw(false)
    }
    const time=field('time')
    time.oninput=()=>{this.pause();this.seek(+time.value,true)}
    time.onchange=()=>this.redraw(false)
    for(const [i,hot] of this.draft.spots.entries())hot.onclick=()=>this.part(i)
    document.querySelectorAll<HTMLButtonElement>('[data-part]').forEach((b,i)=>b.onclick=()=>this.part(i))
    gestures(this)
    window.addEventListener('keydown',e=>{
      if(this.ticket.dialog.open)return
      const key=e.key.toLowerCase()
      const target=e.target as HTMLElement
      if(e.metaKey||e.ctrlKey){
        if(key==='z'||key==='y'){e.preventDefault();this.ticket.undo(e.shiftKey||key==='y')}
        else if(key==='enter'){e.preventDefault();this.ticket.message.blur();this.run()}
        return
      }
      if(e.key==='Escape'){
        if(this.cinema)this.toggleCinema()
        else if(this.draft.enabled)this.toggleDraft()
        else if(target.tagName==='TEXTAREA')target.blur()
        else this.pause()
        return
      }
      if(e.altKey||['INPUT','TEXTAREA','SELECT'].includes(target.tagName)||e.repeat)return
      if(e.code==='Space'&&target.tagName!=='BUTTON'){e.preventDefault();this.run()}
      else if(key==='n')this.step()
      else if(key==='h')this.toggleCinema()
      else if(key==='m')this.toggleSound()
      else if(key==='b')this.toggleDraft()
      else if(key==='r')this.resetOrbit()
      else if(key==='?')this.ticket.open('help')
      else if(key==='arrowright'||key==='arrowleft'){
        e.preventDefault();this.pause();this.seek(s.a.t+(key==='arrowright'?.17:-.17))
      }
    })
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.pause()})
    const observer=new ResizeObserver(()=>{
      this.ticket.fit()
      if(this.width!==s.el.offsetWidth||this.height!==s.el.offsetHeight)this.redraw(false)
    })
    observer.observe(s.el)
    s.w.renderer.domElement.addEventListener('webglcontextlost',e=>{
      e.preventDefault();this.pause();toast('Graphics paused. Waiting for the browser to recover…')
    })
    s.w.renderer.domElement.addEventListener('webglcontextrestored',()=>this.redraw(false))
  }
}
async function start(){
  await Promise.all(['400 20px Anton','900 20px Bodoni','500 14px Plex','400 18px Bevan','500 14px DM','700 14px DM'].map(f=>document.fonts.load(f).catch(()=>{})))
  try{
    const room=new Room()
    document.body.dataset.ready='yes'
    $('loading').hidden=true
  }catch(error){
    console.error(error)
    $('loadNote').textContent='This press needs a browser with WebGL 2 enabled.'
  }
}
void start()
