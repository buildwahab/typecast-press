import {canvas,clamp,rgba} from './lib'
import {clean,compose,factory,FACES,INKS,LAYOUTS,MAXLINE,MM,PX,STOCKS,W,H,type Recipe} from './type'
import {swatch,proof,exportPng} from './print'
import type {Contact} from './contact'
export const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id)! as T
export const button=(name:string)=>$<HTMLButtonElement>(name)
export const field=(name:string)=>$<HTMLInputElement>(name)
export const select=(name:string)=>$<HTMLSelectElement>(name)
export const icon=(id:string)=>'<svg aria-hidden="true"><use href="#i-'+id+'"/></svg>'
export function setIcon(id:string,key:string){
  const use=$(id).querySelector('use')
  if(use?.getAttribute('href')!=='#i-'+key)use?.setAttribute('href','#i-'+key)
}
export function copyCanvas(dst:HTMLCanvasElement,img:HTMLCanvasElement){
  dst.width=img.width;dst.height=img.height
  dst.getContext('2d')!.drawImage(img,0,0)
}
export function download(blob:Blob,name:string){
  const url=URL.createObjectURL(blob)
  const a=document.createElement('a');a.href=url;a.download=name;a.hidden=true
  document.body.appendChild(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),45000)
}
export function tooltip(el:HTMLElement,text:string){el.title=text;el.setAttribute('aria-label',text)}
const meter=canvas(1,1)
let noteTimeout:number
export function toast(msg:string){
  const el=$('toast')
  el.textContent=msg;el.hidden=false
  window.clearTimeout(noteTimeout);noteTimeout=window.setTimeout(()=>el.hidden=true,2600)
}
function rangeStyle(i:HTMLInputElement){
  const frac=(+i.value-(+i.min))/(+i.max-(+i.min))
  i.style.setProperty('--v',(frac*100).toFixed(1)+'%')
}
export class Ticket{
  r=factory()
  past:Recipe[]=[]
  future:Recipe[]=[]
  draft:Recipe=factory()
  dialogMode:'help'|'register'|'plan'|'proof'='plan'
  busy=false
  message=$<HTMLTextAreaElement>('message')
  dialog=$<HTMLDialogElement>('dialog')
  private timer=0
  private painting=0
  constructor(public change:(r:Recipe,quick:boolean)=>void,public stop:()=>void,public click:()=>void,public contacts:()=>Contact[]){
    const message=this.message
    let focusWasPointer=false
    message.addEventListener('pointerdown',()=>{focusWasPointer=document.activeElement!==message})
    message.addEventListener('click',()=>{if(focusWasPointer){message.select();focusWasPointer=false}})
    message.addEventListener('focus',()=>{if(!focusWasPointer)message.select()})
    const type=()=>{
      const {value,truncated}=clean(message.value)
      const pos=clean(message.value.slice(0,message.selectionStart)).value.length
      message.value=value;message.setSelectionRange(pos,pos)
      if(truncated)toast('Use A–Z, numbers or symbols. Two lines of 14 max.')
      this.set({text:value},true)
    }
    message.addEventListener('input',e=>{if(!(e as InputEvent).isComposing)type()})
    message.addEventListener('compositionend',type)
    message.addEventListener('beforeinput',e=>{
      if(e.inputType==='historyUndo'||e.inputType==='historyRedo'){e.preventDefault();this.undo(e.inputType==='historyRedo')}
    })
    button('undo').onclick=()=>this.undo()
    button('redo').onclick=()=>this.undo(true)
    button('tight').onclick=()=>this.set({tracking:Math.max(-3,this.r.tracking-1)})
    button('loose').onclick=()=>this.set({tracking:Math.min(8,this.r.tracking+1)})
    document.querySelectorAll<HTMLButtonElement>('[data-face]').forEach((b,i)=>b.onclick=()=>this.set({face:i}))
    document.querySelectorAll<HTMLButtonElement>('[data-layout]').forEach((b,i)=>b.onclick=()=>this.set({layout:i}))
    for(const [j,id] of ['primary','second'].entries()){
      const row=$(id)
      const index=document.createElement('span');index.textContent='0'+(j+1);index.setAttribute('aria-hidden','true');row.appendChild(index)
      INKS.forEach((ink,i)=>{
        const b=document.createElement('button')
        tooltip(b,(j?'Second ink, ':'First ink, ')+ink.name)
        b.style.setProperty('--color',rgba(ink.color))
        b.dataset.ink=String(i);b.innerHTML=icon('check')
        b.onclick=()=>{
          const {ink,spot}=this.r
          if(j===0)this.set({ink:i,spot:spot===i?ink:spot})
          else this.set({spot:i,ink:ink===i?spot:ink})
        }
        row.appendChild(b)
      })
    }
    button('duo').onclick=()=>this.set({duo:!this.r.duo})
    select('stock').onchange=()=>this.set({stock:+select('stock').value})
    field('pressure').oninput=()=>this.showPressure(+field('pressure').value)
    field('pressure').onchange=()=>this.set({pressure:+field('pressure').value})
    button('align').onclick=()=>this.open('register')
    button('preview').onclick=()=>this.open('plan')
    button('inspectPrint').onclick=()=>this.open('proof')
    button('help').onclick=()=>this.open('help')
    button('close').onclick=button('cancel').onclick=()=>this.dialog.close()
    this.dialog.onclick=e=>{
      if(e.target===this.dialog){
        const {left,right,top,bottom}=this.dialog.getBoundingClientRect()
        if(e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom)this.dialog.close()
      }
    }
    button('apply').onclick=()=>{
      if(this.dialogMode==='register')this.set({dx:this.draft.dx,dy:this.draft.dy})
      if(this.dialogMode==='proof'){void this.save();return}
      this.dialog.close()
    }
    for(const name of ['dx','dy'] as const){
      field(name).oninput=()=>{this.draft[name]=+field(name).value;this.offsets()}
    }
    button('zero').onclick=()=>{this.draft.dx=this.draft.dy=0;this.offsets()}
    const sheet=$('sheet')
    let origin:{x:number;y:number;dx:number;dy:number;id:number}|undefined
    const shift=(x:number,y:number)=>{
      if(!origin)return
      const scale=sheet.clientWidth/W
      const calc=(d:number,s:number)=>Math.round(clamp(d+s/(scale*MM),-2.5,2.5)*10)/10
      this.draft.dx=calc(origin.dx,x-origin.x);this.draft.dy=calc(origin.dy,y-origin.y);this.offsets()
    }
    sheet.onpointerdown=e=>{
      if(this.dialogMode==='register'){
        origin={x:e.clientX,y:e.clientY,dx:this.draft.dx,dy:this.draft.dy,id:e.pointerId}
        sheet.setPointerCapture(e.pointerId)
      }else if(this.dialogMode==='proof'){
        const zoom=!sheet.classList.contains('zoomed')
        sheet.classList.toggle('zoomed',zoom);sheet.style.cursor=zoom?'zoom-out':'zoom-in'
      }
    }
    sheet.onpointermove=e=>{
      if(origin&&origin.id===e.pointerId)shift(e.clientX,e.clientY)
      if(this.dialogMode==='proof'){
        const rect=sheet.getBoundingClientRect()
        $('previewImg').style.transformOrigin=(e.clientX-rect.x)/rect.width*100+'% '+(e.clientY-rect.y)/rect.height*100+'%'
      }
    }
    sheet.onpointerup=sheet.onpointercancel=()=>origin=undefined
    this.render()
  }
  set(change:Partial<Recipe>,quick=false){
    const next={...this.r,...change}
    if(JSON.stringify(next)===JSON.stringify(this.r))return
    this.past.push(this.r);if(this.past.length>100)this.past.shift()
    this.future=[]
    this.r=next;this.render();this.change(this.r,quick)
    this.click()
  }
  undo(forward=false){
    const from=forward?this.future:this.past
    const to=forward?this.past:this.future
    if(!from.length)return
    to.push(this.r);this.r=from.pop()!
    this.render();this.change(this.r,true);this.click()
  }
  selectSort(index:number){
    const text=this.r.text
    let j=-1
    for(let i=0;i<text.length;i++){
      if(text[i].trim())j++
      if(j===index){this.message.focus();this.message.setSelectionRange(i,i+1);this.message.scrollIntoView({block:'nearest'});return}
    }
  }
  showPressure(n:number){
    field('pressure').value=String(n);$('pressureVal').textContent=String(n)
    rangeStyle(field('pressure'))
  }
  fit(){
    const m=this.message,r=this.r
    const capHeight=m.clientHeight>80?29:m.clientHeight>68?24:21
    const family=FACES[r.face]
    meter.font=(r.face===1?'900 ':'400 ')+capHeight+'px '+family
    const longest=Math.max(1,...m.value.split('\n').map(s=>meter.measureText(s).width))
    const size=clamp(capHeight*(m.clientWidth-29)/longest,10,capHeight)
    m.style.fontFamily=family+',serif'
    m.style.fontWeight=r.face===1?'900':'400'
    m.style.fontSize=size+'px'
    const lines=m.value.includes('\n')?2:1
    const pad=Math.max(5,(m.clientHeight-size*1.18*lines)*.5)
    m.style.paddingTop=pad.toFixed(1)+'px'
    m.style.lineHeight='1.18';m.style.paddingBottom='0px'
  }
  render(){
    const r=this.r,m=this.message
    if(m.value!==r.text)m.value=r.text
    this.fit()
    $('count').textContent=r.text.split('\n').map(line=>line.length).join(' + ')+' / '+(r.text.includes('\n')?28:14)
    button('undo').disabled=!this.past.length;button('redo').disabled=!this.future.length
    button('tight').disabled=r.tracking<=-3;button('loose').disabled=r.tracking>=8
    $('tracking').style.letterSpacing=(r.tracking*.44)+'px'
    $('tracking').title='Tracking '+(r.tracking>0?'+':'')+r.tracking
    for(const id of ['face','layout'] as const){
      document.querySelectorAll<HTMLButtonElement>('[data-'+id+']').forEach((b,i)=>b.setAttribute('aria-pressed',String(r[id]===i)))
    }
    for(const id of ['primary','second']){
      $(id).querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String((id==='primary'?r.ink:r.spot)===i)))
    }
    button('duo').setAttribute('aria-checked',String(r.duo))
    $('second').hidden=$('align').hidden=!r.duo
    $('inkNames').textContent=INKS[r.ink].name+(r.duo?' + '+INKS[r.spot].name:'')
    $('align').lastChild!.textContent=r.dx||r.dy?'Register •':'Register'
    select('stock').value=String(r.stock)
    this.showPressure(r.pressure)
    this.thumbs()
  }
  thumbs(){
    document.querySelectorAll<HTMLCanvasElement>('#layouts canvas').forEach((c,i)=>{
      const preview=swatch({...this.r,layout:i},210)
      copyCanvas(c,preview);preview.width=preview.height=1
    })
  }
  open(mode:Ticket['dialogMode']){
    this.stop()
    this.dialogMode=mode
    this.draft={...this.r}
    const help=mode==='help',align=mode==='register',done=mode==='proof'
    $('manual').hidden=!help;$('plan').hidden=help
    this.dialog.classList.toggle('large',done)
    $('eyebrow').textContent=help?'TYPECAST · OPERATOR’S GUIDE':done?'IMPRESSION · 6 × 4 IN':align?'SECOND PASS · '+INKS[this.r.spot].name.toUpperCase():'JOB TICKET'
    $('dialogTitle').textContent=help?'How to print':done?'Printed proof':align?'Register the ink':'Layout preview'
    $('registerControls').hidden=!align
    $('cancel').hidden=!align
    $('apply').textContent=align?'Apply':done?'Save PNG':'Done'
    $('previewInfo').textContent=done?'Tap the paper to magnify. Move across it to inspect the impression.':align?'Drag the print or move the sliders to shift the second impression. The first ink stays fixed.':'A preview of the layout. The press adds paper grain, ink variation and the pressure of the impression.'
    $('sheet').classList.remove('zoomed')
    $('sheet').style.cursor=align?'move':done?'zoom-in':'default'
    $('previewImg').style.transformOrigin='50% 50%'
    if(!help){
      if(align)this.offsets()
      else this.paintPreview(done)
    }
    this.dialog.showModal()
  }
  offsets(){
    for(const name of ['dx','dy'] as const){
      const val=this.draft[name]
      field(name).value=String(val);rangeStyle(field(name))
      $(name[1]+'Val').textContent=(val>0?'+':'')+val.toFixed(1)+' mm'
    }
    if(!this.painting)this.painting=requestAnimationFrame(()=>{this.painting=0;this.paintPreview(false)})
  }
  paintPreview(final:boolean){
    const img=final?proof(this.draft,1800,2,this.contacts()):swatch(this.draft,1020)
    copyCanvas($<HTMLCanvasElement>('previewImg'),img)
    img.width=img.height=1
  }
  async save(){
    if(this.busy)return
    this.busy=true
    const r={...this.r},name=r.text.trim().toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'proof'
    const records=this.contacts().slice()
    const prev=button('apply').textContent;button('apply').disabled=true
    button('apply').textContent='Preparing…'
    toast('Preparing a 3,600 × 2,400 print…')
    try{
      await new Promise(res=>setTimeout(res,56))
      const blob=await exportPng(r,records)
      download(blob,'TYPECAST-'+name+'.png')
      toast('PNG ready · 6 × 4 inches at 600 dpi')
    }catch{toast('Could not encode the print. Try closing other tabs.')}
    finally{
      this.busy=false
      button('apply').disabled=false;button('apply').textContent=prev
    }
  }
}
