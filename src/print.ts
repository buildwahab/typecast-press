import {mask} from './art'
import {transferMask,type Contact} from './contact'
import {canvas,clamp,seed,rgba} from './lib'
import {W,H,INKS,STOCKS,type Recipe} from './type'

const TILE=960
let fiber:Uint8ClampedArray|undefined
// Height and absorbency of handmade paper, on a fixed (600 dpi) grain lattice.
// Each pass uses the same sheet and the same low spots in the cotton.
function paperGrain(){
  if(fiber)return fiber
  const rand=seed(380273),size=TILE*TILE
  const c=canvas(TILE,TILE)
  c.fillStyle='#818181';c.fillRect(0,0,TILE,TILE)
  const cloudy=(n:number,alpha:number)=>{
    const g=canvas(n,n),a=g.createImageData(n,n)
    for(let i=0;i<n*n;i++){
      const t=rand()*255
      a.data.set([t,t,t,255],i*4)
    }
    g.putImageData(a,0,0);c.globalAlpha=alpha
    c.drawImage(g.canvas,0,0,TILE,TILE)
  }
  cloudy(25,.12);cloudy(76,.137);cloudy(306,.33)
  c.lineCap='round'
  for(let k=0;k<18000;k++){
    const l=1+rand()**2*37,x=rand()*TILE,y=rand()*TILE,a=rand()*Math.PI*2
    const dx=l*Math.cos(a),dy=l*Math.sin(a)
    c.strokeStyle=rand()<.52?'#14120d':'#fffef9'
    c.globalAlpha=(.036+.22*rand()**2)
    c.lineWidth=.4+rand()*2.1
    c.beginPath();c.moveTo(x,y)
    c.quadraticCurveTo(x+dx*.6+dy*(rand()-.5)*.38,y+dy*.4,x+dx,y+dy);c.stroke()
  }
  const out=c.getImageData(0,0,TILE,TILE).data
  for(let i=0;i<size*4;i+=4){
    out[i+1]=rand()*255
    out[i+2]=rand()*255
    out[i+3]=rand()*255
  }
  fiber=out
  return out
}
export function swatch(r:Recipe,w:number,passes=2){
  const c=canvas(w,Math.round(w*H/W))
  c.fillStyle=rgba(STOCKS[r.stock].color);c.fillRect(0,0,c.canvas.width,c.canvas.height)
  if(passes>0)for(const spot of [false,true]){
    if(spot&&(r.duo&&passes===1||r.layout===2&&!r.duo))continue
    const a=mask(r,w,spot,true,r.duo)
    a.globalCompositeOperation='source-in'
    a.fillStyle=rgba(INKS[spot&&r.duo?r.spot:r.ink].color)
    a.fillRect(-W*.2,-H*.2,W*1.4,H*1.4)
    c.globalCompositeOperation='multiply'
    c.drawImage(a.canvas,0,0)
  }
  return c.canvas
}
function separate(color:number){return [(color>>16)&255,(color>>8)&255,color&255]}
function deposit(out:Uint8ClampedArray,r:Recipe,w:number,spot:boolean,record?:Contact){
  const c=record?transferMask(r,w,record,spot):mask(r,w,spot,true,r.duo)
  const h=c.canvas.height,m=c.getImageData(0,0,w,h).data
  const [cr,cg,cb]=separate(record?.color??INKS[spot&&r.duo?r.spot:r.ink].color)
  const red=1-cr/255,green=1-cg/255,blue=1-cb/255
  const grain=paperGrain(),p=(record?.pressure??r.pressure)*.01
  const narrow=Math.max(1,Math.round(w/W*(.57+.53*p)))*4
  const broad=Math.max(1,Math.round(w/W*(1.33+p*1.54)))*4
  const dx=narrow*(w+1),dy=broad*(w+1)
  const jitter=w/W*(1.23-.49*p)
  const step=3600/w
  for(let y=8;y<h-8;y++){
    const ty=((y*step)|0)%TILE*TILE
    for(let x=8;x<w-8;x++){
      const i=4*(y*w+x)+3
      if((m[i]|m[i+dy]|m[i-dy]|m[i+dx]|m[i-dx]|m[i+broad]|m[i-broad])===0)continue
      const g=(ty+((x*step)|0)%TILE)*4
      const fiber=(grain[g]-128)/128
      const speck=grain[g+1]/255-.5
      const pore=(grain[g+2]/255-.5)
      const spotty=grain[g+3]/255-.5
      const shiftX=Math.round((pore+fiber)*jitter),shiftY=Math.round((spotty+fiber)*jitter)
      const j=i+4*(shiftX+shiftY*w)
      const mask0=m[j]/255
      // A dark inner rim faces the key light. A broken bright rim catches it
      // across the deboss. A wider soft ridge carries outside the ink.
      const slope=(m[j+dx]-m[j-dx])*.00276+(m[j+dy]-m[j-dy])*.00116
      const ridge=(m[j+broad]+m[j-broad]+m[j+dy]+m[j-dy])*.00098-mask0
      const impression=(-slope*(18+p*58)+ridge*(5+p*10))*(1+fiber*.37)
      const skip=clamp((fiber*.67+pore*.48+speck*.40-.166-p*.407)*7)
      const load=clamp(.847+.207*p-fiber*.19-speck*.084+.1*ridge)
      const ink=load*mask0*(1-.96*skip)
      const relief=impression*(1-.52*ink)
      out[i-3]=out[i-3]*(1-red*ink)+relief
      out[i-2]=out[i-2]*(1-green*ink)+relief*.98
      out[i-1]=out[i-1]*(1-blue*ink)+relief*.92
    }
  }
  c.canvas.width=c.canvas.height=1
}
export function proof(r:Recipe,w=1800,passes=2,contacts?:Contact[]){
  const h=Math.round(w*H/W),c=canvas(w,h),data=c.createImageData(w,h),out=data.data
  const [red,green,blue]=separate(STOCKS[r.stock].color)
  const g=paperGrain(),step=3600/w
  for(let y=0;y<h;y++){
    const ty=((y*step)|0)%TILE*TILE
    for(let x=0;x<w;x++){
      const i=4*(y*w+x)
      const j=4*(ty+((x*step)|0)%TILE)
      const value=(g[j]-128)*.225+(g[j+1]-128)*.039+(g[j+2]-128)*.021
      out[i]=red+value;out[i+1]=green+value;out[i+2]=blue+value*.96;out[i+3]=255
    }
  }
  if(passes>0){
    deposit(out,r,w,false,contacts?.[0])
    if((!r.duo&&r.layout!==2)||(r.duo&&passes>1))deposit(out,r,w,true,contacts?.[r.duo?1:0])
  }
  c.putImageData(data,0,0)
  return c.canvas
}
// Encode the six-by-four inch stock size in the PNG itself.
export async function exportPng(r:Recipe,contacts:Contact[]){
  if(contacts.length!==(r.duo?2:1))throw new Error('Pull the press before exporting.')
  const c=proof(r,3600,2,contacts)
  const blob=await new Promise<Blob>((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(new Error('PNG encoding failed')),'image/png'))
  c.width=c.height=1
  const png=new Uint8Array(await blob.arrayBuffer())
  const phys=new Uint8Array(21),view=new DataView(phys.buffer)
  view.setUint32(0,9);phys.set([112,72,89,115],4)
  view.setUint32(8,23622);view.setUint32(12,23622);phys[16]=1
  let crc=0xffffffff
  for(const byte of phys.slice(4,17)){
    crc^=byte
    for(let k=0;k<8;k++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)
  }
  view.setUint32(17,(crc^0xffffffff)>>>0)
  const chunks:Uint8Array<ArrayBuffer>[]=[png.slice(0,33),phys]
  let at=33
  while(at+12<=png.length){
    const size=new DataView(png.buffer).getUint32(at)+12
    if(String.fromCharCode(...png.slice(at+4,at+8))!=='pHYs')chunks.push(png.slice(at,at+size))
    at+=size
  }
  return new Blob(chunks,{type:'image/png'})
}
