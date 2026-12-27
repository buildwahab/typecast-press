import * as T from 'three'
import {PI,group,v,ramp,lerp,sin,cos,clamp,color} from './lib'
import {Workshop} from './surface'
import {workshopBench} from './bench'
import {Press} from './press'
import {Foundry} from './foundry'
import {Typecase} from './case'
import {Forme,Stock,DELIVER,ANGLE} from './form'
import {type Recipe,factory,INKS,compose} from './type'
import {timeline,cycle,TOUCH,type Timeline,type Pose} from './cycle'
import {takeContact} from './contact'
import {FACE} from './kinematics'

interface Lens {aim:T.Vector3;dist:number;azimuth:number;pitch:number;stop:number}
const lens=(x:number,y:number,z:number,dist:number,azimuth:number,pitch:number,stop=18):Lens=>({aim:v(x,y,z),dist,azimuth,pitch,stop})
function mixCam(a:Lens,b:Lens,t:number){
  return {aim:a.aim.clone().lerp(b.aim,t),dist:lerp(a.dist,b.dist,t),azimuth:lerp(a.azimuth,b.azimuth,t),pitch:lerp(a.pitch,b.pitch,t),stop:lerp(a.stop,b.stop,t)}
}
function director(line:Timeline,pose:Pose){
  const {t}=pose
  const initial=lens(-.59,2.08,-.727,22.11,.232,.723,21)
  const set=lens(.06,2.2,-1.474,13.33,.142,1.01,19)
  const form=lens(0,1.622,.04,8.625,-.039,1.213,18)
  const roll=lens(.12,1.682,.12,9.764,.212,.939,15)
  const stroke=lens(.248,1.71,.344,16.765,.298,.598,16)
  const reveal=lens(-1.397,2.56,-.136,18.41,.413,.706,16)
  const card=lens(DELIVER.x,DELIVER.y,DELIVER.z,7.71,0,PI/2-ANGLE,36)
  let camera=mixCam(initial,set,ramp(t,.249,Math.min(line.ink-.09,2.62)))
  if(line.ink>4.8){
    const rail=lens(.184,2.037,-.827,11.703,-.299,.673,17)
    camera=mixCam(camera,rail,ramp(t,1.711,line.ink-1.966))
  }
  camera=mixCam(camera,form,ramp(t,Math.min(line.ink-.583,Math.max(2.074,line.ink-2.13)),line.ink+.241))
  camera=mixCam(camera,roll,ramp(t,line.ink+.026,line.ink+1.241))
  camera=mixCam(camera,stroke,ramp(t,line.ink+1.245,line.pull+.18))
  camera=mixCam(camera,reveal,ramp(t,line.pull+1.341,line.pull+2.804))
  if(line.duo){
    const exchange=lens(.149,2.102,-1.66,11.76,.185,.895,19)
    camera=mixCam(camera,exchange,ramp(t,line.register+.473,line.register+1.493))
    camera=mixCam(camera,form,ramp(t,line.register+1.589,line.spot+.08))
    camera=mixCam(camera,roll,ramp(t,line.spot+.086,line.spot+1.241))
    camera=mixCam(camera,stroke,ramp(t,line.spot+1.245,line.strike+.18))
    camera=mixCam(camera,reveal,ramp(t,line.strike+1.341,line.strike+2.804))
  }
  camera=mixCam(camera,card,ramp(t,line.deliver+.04,line.end-.049))
  // Follow the arc of the departing sheet, then let it settle at eye level.
  const sweep=sin(pose.lift*PI)
  camera.aim.x-=sweep*1.526
  camera.aim.y+=sweep*.43
  const recoil=(dt:number,gain:number)=>dt>=0&&dt<.43?gain*sin(61*dt)*Math.exp(-18*dt):0
  let bounce=recoil(t-line.pull-TOUCH,.046)+recoil(t-line.strike-TOUCH,.046)
  if(pose.count)bounce+=recoil(t-line.at-(pose.count-.139)*line.period,.013)
  camera.aim.y+=bounce
  return camera
}
export class Studio{
  w:Workshop
  bench:T.Group
  press:Press
  details:Foundry
  tray:Typecase
  forme:Forme
  paper:Stock
  r:Recipe=factory()
  line=timeline(0,true)
  a=cycle(this.line,0)
  cameraMode:'auto'|'wide'|'bed'|'detail'='auto'
  orbit={x:0,y:0,scale:1}
  constructor(public el:HTMLElement){
    const w=this.w=new Workshop(el)
    this.bench=workshopBench(w)
    this.press=new Press(w)
    this.details=new Foundry(w,this.press)
    this.tray=new Typecase(w,this.press.root)
    this.forme=new Forme(w,this.press.root)
    this.paper=new Stock(w,this.press)
    this.prepare(this.r)
  }
  prepare(recipe:Recipe){
    this.r={...recipe}
    this.tray.set(recipe)
    this.forme.set(recipe)
    this.line=timeline(this.tray.slugs.length,recipe.duo)
    this.paper.clear()
    this.seek(0)
  }
  resize(scale=1){
    this.w.size(this.el.offsetWidth,this.el.offsetHeight,scale)
  }
  seek(t:number){
    const {r,line}=this
    const a=this.a=cycle(line,t)
    // A scrub can jump over an entire stroke. Evaluate its contact pose
    // first, then restore the requested position before rendering.
    while(this.paper.contacts.length<a.passes){
      const at=(this.paper.contacts.length===0?line.pull:line.strike)+TOUCH+.123
      const contact=cycle(line,at)
      this.position(contact)
      const data=takeContact(this.paper.card,this.tray.slugs,this.forme.plates,contact,this.w.uniforms.ink.value,r.pressure)
      this.paper.contacts.push(data)
    }
    this.position(a)
    this.paper.display(r,a)
    return a
  }
  private position(a:Pose){
    const {r,line}=this
    const u=this.w.uniforms
    u.primaryInk.value.copy(color(INKS[r.ink].color))
    u.secondaryInk.value.copy(color(INKS[r.spot].color))
    u.ink.value.copy(a.second?u.secondaryInk.value:u.primaryInk.value)
    u.inkFront.value=a.roll.front
    u.passID.value=a.change
    this.press.apply(a.crank,a.roll.z,a.change,r.duo)
    this.details.pose(r,a)
    this.tray.pose(a.t-line.at,line.period,r.layout===2?0:a.change)
    this.forme.pose(r,a)
    this.paper.pose(r,a)
  }
  frame(){
    const w=this.w,cam=w.camera
    const line=this.line,a=this.a
    let shot=director(line,a)
    if(this.cameraMode==='wide')shot=director(line,cycle(line,0))
    if(this.cameraMode==='bed')shot=lens(0,1.696,.013,9.136,.034,1.313,13)
    if(this.cameraMode==='detail')shot=lens(1.451,1.614,.832,13.55,.67,.434,19)
    const yaw=shot.azimuth+this.orbit.x,pitch=clamp(shot.pitch+this.orbit.y,.079,1.54)
    const stagePad=this.el.offsetHeight<500?1.218:1.136
    const framing=document.body.classList.contains('cinema')?1.012:stagePad
    const dist=shot.dist*Math.max(framing,1.376/cam.aspect)*this.orbit.scale
    const target=shot.aim
    cam.position.set(dist*sin(yaw)*cos(pitch),dist*sin(pitch),dist*cos(yaw)*cos(pitch)).add(target)
    const height=this.el.offsetHeight,width=this.el.offsetWidth
    const margin=document.body.classList.contains('cinema')?0:(height<500?.014:.021)
    cam.setViewOffset(width,height,0,height*margin,width,height)
    cam.lookAt(target);cam.updateMatrixWorld()
    w.post.focus.value=dist
    w.post.aperture.value=w.uniforms.blue.value?0:shot.stop
  }
  draw(shadows=true){
    this.frame();this.w.render(shadows)
  }
}
