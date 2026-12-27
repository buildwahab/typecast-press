import * as T from 'three'
export const TAU = Math.PI*2
export const PI = Math.PI
export const {sin,cos,abs,sqrt,min,max,pow} = Math
export const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const clamp=(n:number,mn=0,mx=1)=>Math.max(mn,Math.min(mx,n))
export const lerp=(a:number,b:number,t:number)=>a+(b-a)*t
export function smooth(x:number){x=clamp(x); return x*x*(3-2*x)}
export function ramp(x:number,a:number,b:number){return smooth((x-a)/(b-a))}
export function easer(x:number){x=clamp(x);return x*x*x*(x*(6*x-15)+10)}
export function seed(s:number){
  return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296}
}
export function color(hex:number){return v(((hex>>16)&255)/255,((hex>>8)&255)/255,(hex&255)/255)}
export function canvas(w:number,h:number){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c.getContext('2d',{alpha:true,willReadFrequently:true})!
}
export function group(parent:T.Object3D,x=0,y=0,z=0){
  const g=new T.Group()
  g.position.set(x,y,z);parent.add(g);return g
}
export function rgba(n:number){return '#'+n.toString(16).padStart(6,'0')}

