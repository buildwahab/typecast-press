import * as T from 'three'
import outlines from './outlines.json'
import {PI,clamp,min,max} from './lib'
import {Forge,M} from './forge'

export const CASE="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&!?.,'-+:/♥★"
export const MAXLINE=14
export const FACES=['Anton','Bodoni','Bevan']
export const LAYOUTS=['Alpine','Deco','Type']
export const INKS=[
  {name:'Carbon',color:0x171d21},{name:'Vermilion',color:0xc4301b},
  {name:'Prussian blue',color:0x154775},{name:'Pine',color:0x13503e},
  {name:'Aubergine',color:0x6f2742},{name:'Ochre',color:0xb47317}
]
export const STOCKS=[{name:'Cotton',color:0xf5e8cd},{name:'Porcelain',color:0xf7f7f0},{name:'Kraft',color:0xc49461}]
export interface Recipe {
  text:string;face:number;layout:number;ink:number;spot:number;duo:boolean
  pressure:number;dx:number;dy:number;stock:number;tracking:number
}
export const factory=():Recipe=>({text:'WILD TYPE',face:0,layout:0,ink:0,spot:1,duo:true,pressure:67,dx:0,dy:0,stock:0,tracking:0})
export const PX=300, W=1620, H=1080, MM=W/152.4
export type Glyph={w:number;t:number;b:number;p:number[]}
const table=outlines as Record<string,Glyph>[]
export function glyph(face:number,ch:string){return table[face][ch]}
export function clean(raw:string){
  const str=raw.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase()
    .replace(/[’‘`]/g,"'").replace(/[−–—]/g,'-').replace(/[\t\u00a0]/g,' ').replace(/\r/g,'')
    .replace(/[❤♡]/g,'♥').replace(/[☆]/g,'★').replace(/[\uFE0F]/g,'')
  const lines=str.split('\n').slice(0,2).map(x=>[...x].filter(c=>c===' '||CASE.includes(c)).join('').slice(0,MAXLINE))
  return {value:lines.join('\n'),truncated:lines.join('\n')!==str}
}
// Layout is defined on the sheet. Sorts occupy the horizontally mirrored positions
// when seen from the bed. All coordinates are physical, in 300 design units per unit.
export interface Sort { letter:string;face:number;x:number;z:number;cap:number;width:number;height:number;baseline:number;line:number }
export function compose(r:Recipe){
  const lines=clean(r.text).value.split('\n').map(s=>s.trim()).filter(Boolean)
  const alpine=r.layout===0, deco=r.layout===1
  const box=alpine?[119,591,1382,360]:deco?[187,205,1246,670]:[113,112,1394,856]
  const space=lines.length>1?Math.min(47,box[3]*.081):0
  const rowH=(box[3]-space)/lines.length
  const result:Sort[]=[]
  for(const [line,str] of lines.entries()){
    const track=[.094,.081,.078][r.face]+r.tracking*.014
    const widths=[...str].map(c=>c===' '?.36:glyph(r.face,c).w+track)
    const full=widths.reduce((a,b)=>a+b,0)
    let high=.504,low=-.504
    for(const c of str)if(c!==' '){ const g=glyph(r.face,c);high=max(high,g.t);low=min(low,g.b) }
    const cap=min(rowH/(high-low),box[2]/full)
    let x=(W-cap*full)/2
    const center=box[1]+line*(rowH+space)+rowH*.5
    for(const [i,c] of [...str].entries()){
      const width=widths[i]*cap
      if(c!==' ')result.push({letter:c,face:r.face,x:(x+width*.5-W*.5)/PX,
        z:(center-H*.5)/PX,cap:cap/PX,width:width/PX,height:(high-low+.044)*cap/PX,
        baseline:(high+low)*.5*cap/PX,line})
      x+=width
    }
  }
  return result
}
// One source for both outline extrusion and transfer masks. The pen uses
// thousandths of cap height, with positive Y pointing towards the cap line.
export function trace(g:Glyph,pen:{moveTo:(x:number,y:number)=>unknown,lineTo:(x:number,y:number)=>unknown,quadraticCurveTo:(a:number,b:number,c:number,d:number)=>unknown,bezierCurveTo:(a:number,b:number,c:number,d:number,e:number,f:number)=>unknown,closePath?:()=>void}){
  const p=g.p
  let i=0
  while(i<p.length){
    const code=p[i++]
    if(code===0)pen.moveTo(p[i++],p[i++])
    else if(code===1)pen.lineTo(p[i++],p[i++])
    else if(code===2)pen.quadraticCurveTo(p[i++],p[i++],p[i++],p[i++])
    else if(code===3)pen.bezierCurveTo(p[i++],p[i++],p[i++],p[i++],p[i++],p[i++])
    else pen.closePath?.()
  }
}
const outlinesCache=new Map<string,T.Shape[]>()
function shapes(face:number,c:string){
  const key=face+c
  if(!outlinesCache.has(key)){
    const shape=new T.ShapePath()
    trace(glyph(face,c),shape)
    outlinesCache.set(key,shape.toShapes(false))
  }
  return outlinesCache.get(key)!
}
export function raise(f:Forge,face:number,c:string,cap:number,x:number,y:number,z:number,live=true){
  const g=new T.ExtrudeGeometry(shapes(face,c),{depth:live?.055*1000/cap:41,steps:1,curveSegments:live?9:3,bevelEnabled:false})
  g.scale(cap/1000,cap/1000,cap/1000)
  g.rotateX(-PI/2)
  const h=live?.055:cap*.041
  f.put(g,M.bronze,x,y-h,z)
  const front=new T.ShapeGeometry(shapes(face,c),live?9:3)
  front.scale(cap/1000,cap/1000,1);front.rotateX(-PI/2)
  f.put(front,live?M.face:M.nickel,x,y+.001,z)
}
export function sortGeometry(s:Sort){
  const f=new Forge()
  const w=s.width-.006,d=s.height
  const b=clamp(w*.07,.003,.022)
  f.box(M.iron,0,-.205,0,w,.218,d,b)
  f.box(M.lead,0,-.107,0,w-.003,.11,d-.003,b)
  f.box(M.iron,0,-.054,0,w*.93,.014,d*.982,.005)
  f.box(M.bronze,0,-.19,d*.5,w*.91,.024,.005)
  f.box(M.black,0,-.19,d*.5+.002,w*.54,.019,.006)
  raise(f,s.face,s.letter,s.cap,0,0,s.baseline)
  return f.geometry()
}
export function registration(r:Recipe){
  return {x:r.dx*MM+(r.layout===2?17:0),y:r.dy*MM+(r.layout===2?14:0)}
}
