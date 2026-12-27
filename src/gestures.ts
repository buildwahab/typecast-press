import * as T from 'three'
import {clamp,PI,TAU,v,lerp} from './lib'
import {HOME,END,FROM,MEET,FACE,SHAFT} from './kinematics'
import {HOLD,TOUCH,ROLL_TIME,TURN} from './cycle'
import {Studio} from './studio'
const inverse=(x:number)=>.5-Math.sin(Math.asin(1-2*clamp(x))/3)
interface Host{
  s:Studio;startDrag:()=>void;finishDrag:()=>void;seek:(t:number,interactive?:boolean)=>void
  resetOrbit:()=>void;redraw:(moving:boolean,shadows?:boolean)=>void
  previewSort:(i:number)=>void;singleSort:()=>void;inspect:()=>void;tap:()=>void
}
export function gestures(host:Host){
  const {s}=host
  const area=s.el,ray=new T.Raycaster(),zPlane=new T.Plane(v(0,0,1),-2.611)
  const pointers=new Map<number,T.Vector2>()
  let mode='orbit',start=new T.Vector2(),prev=new T.Vector2(),rot=0,angle=0
  let moved=false,sort=-1,scale=1,distance=1
  let wheelTimer=0,wheelAt=0,rollerAt=0,rollerSpan=1,rollerHome=0
  const point=(e:PointerEvent)=>new T.Vector2(e.clientX,e.clientY)
  const gap=()=>{const a=[...pointers.values()];return a[0].distanceTo(a[1])}
  const updateRay=(e:PointerEvent)=>{
    const r=area.getBoundingClientRect()
    ray.setFromCamera(new T.Vector2((e.clientX-r.x)/r.width*2-1,1-(e.clientY-r.y)/r.height*2),s.w.camera)
  }
  const wheelAngle=()=>{
    const p=ray.ray.intersectPlane(zPlane,v())
    return p?Math.atan2(p.y-FACE,p.x-SHAFT):0
  }
  function hit(obj:T.Object3D){
    return ray.intersectObject(obj,true).length>0
  }
  area.onpointerdown=e=>{
    if(e.button!==0)return
    area.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,point(e))
    if(pointers.size===2){
      mode='pinch';distance=gap();scale=s.orbit.scale;moved=true;return
    }
    if(pointers.size>2)return
    mode='orbit';moved=false;sort=-1
    start=point(e);prev.copy(start)
    updateRay(e)
    const a=s.a
    if((a.stage==='ink'||a.stage==='spot')&&hit(s.press.roll)){
      mode='roller'
      const home=v(0,FACE+.3,HOME).project(s.w.camera)
      const end=v(0,FACE+.3,END).project(s.w.camera)
      rollerSpan=Math.max(33,(home.y-end.y)*.5*area.clientHeight)
      const u=clamp((a.roll.z-HOME)/(END-HOME))
      rollerAt=a.t-a.active.start>1.168?2-u:u
      rollerHome=a.active.start
      host.startDrag()
    }else if((a.stage==='pull'||a.stage==='strike')&&(hit(s.press.wheel)||hit(s.press.grip))){
      mode='wheel';wheelAt=a.active.start
      angle=wheelAngle();rot=clamp(FROM-a.crank,0,TAU)
      host.startDrag()
    }else if(a.stage==='done'&&hit(s.paper.card)){
      mode='proof'
    }else {
      const pickup=ray.intersectObjects(s.tray.slugs.map(a=>a.mesh),false)[0]
      if(pickup){
        sort=s.tray.slugs.findIndex(g=>g.mesh===pickup.object)
      }
      if(a.stage==='set'&&(hit(s.tray.knot)||hit(s.tray.carrier)))mode='single'
    }
  }
  area.onpointermove=e=>{
    if(!pointers.has(e.pointerId))return
    const curr=point(e);pointers.set(e.pointerId,curr)
    if(curr.distanceTo(start)>4)moved=true
    if(!moved)return
    const delta=curr.clone().sub(prev)
    prev=curr
    if(mode==='pinch'){
      if(pointers.size===2){s.orbit.scale=clamp(scale*distance/Math.max(1,gap()),.46,1.93);host.redraw(true,false)}
    }else if(mode==='roller'){
      const p=clamp(rollerAt+(curr.y-start.y)/rollerSpan,0,1)
      const back=rollerAt>1?clamp(rollerAt+(start.y-curr.y)/rollerSpan,1,2):p
      if(p>=.992&&rollerAt<1){
        rollerAt=1.001;start.copy(curr);host.tap()
      }
      host.seek(rollerHome+(back>1?1.286+inverse(back-1)*.844:.142+inverse(p)*1.018),true)
    }else if(mode==='wheel'){
      updateRay(e)
      const now=wheelAngle()
      const before=rot
      rot=clamp(rot+Math.atan2(Math.sin(angle-now),Math.cos(angle-now)),0,TAU)
      angle=now
      const meet=FROM-MEET
      const t=rot<meet?inverse(rot/meet)*TOUCH:TOUCH+HOLD+inverse((rot-meet)/(TAU-meet))*(TURN-TOUCH-HOLD)
      if(before<meet&&rot>=meet)host.tap()
      host.seek(wheelAt+t,true)
    }else{
      s.orbit.x-=delta.x/area.clientWidth*3.35
      s.orbit.y=clamp(s.orbit.y+delta.y/area.clientHeight*2.178,-1.011,1.124)
      host.redraw(true,false)
    }
  }
  const end=(e:PointerEvent)=>{
    if(!pointers.has(e.pointerId))return
    pointers.delete(e.pointerId)
    if(pointers.size)return
    if(e.type!=='pointercancel'&&mode==='wheel'&&rot>TAU-.32)host.seek(wheelAt+TURN)
    if(e.type!=='pointercancel'&&mode==='roller'&&s.a.t-rollerHome>2.02)host.seek(rollerHome+ROLL_TIME)
    if(!moved&&e.type!=='pointercancel'){
      if(sort>=0)host.previewSort(sort)
      else if(mode==='single')host.singleSort()
      else if(mode==='proof')host.inspect()
    }
    host.finishDrag()
  }
  area.onpointerup=end;area.onpointercancel=end;area.onlostpointercapture=end
  area.ondblclick=()=>host.resetOrbit()
  area.addEventListener('wheel',e=>{
    e.preventDefault()
    s.orbit.scale=clamp(s.orbit.scale*Math.exp(clamp(e.deltaY,-200,200)*.00102),.46,1.93)
    host.redraw(true,false)
    window.clearTimeout(wheelTimer);wheelTimer=window.setTimeout(()=>host.redraw(false,false),193)
  },{passive:false})
}
