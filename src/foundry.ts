import * as T from 'three'
import {v,group,PI,TAU,sin,cos,seed,canvas,clamp,lerp} from './lib'
import {M,Forge} from './forge'
import {HINGE,SHAFT,FACE,HOME} from './kinematics'
import {Workshop} from './surface'
import type {Press} from './press'
import type {Pose} from './cycle'
import type {Recipe} from './type'

type Ink=CanvasRenderingContext2D
function arcText(c:Ink,text:string,r:number,mid:number,div:number,reverse=false){
  for(let i=0;i<text.length;i++){
    const a=mid+(reverse?-1:1)*(i-(text.length-1)*.5)*div
    c.save();c.rotate(a);c.translate(0,-r)
    if(reverse)c.rotate(PI)
    c.fillText(text[i],0,0)
    c.restore()
  }
}
function circle(c:Ink,r:number,w:number){
  c.lineWidth=w;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke()
}
function tick(c:Ink,angle:number,ra:number,rb:number,w:number){
  c.beginPath();c.moveTo(sin(angle)*ra,-cos(angle)*ra);c.lineTo(sin(angle)*rb,-cos(angle)*rb)
  c.lineWidth=w;c.stroke()
}
function rosette(c:Ink){
  c.strokeStyle=c.fillStyle='#e3b872'
  c.textAlign='center';c.textBaseline='middle'
  circle(c,491,6);circle(c,469,2);circle(c,349,3);circle(c,332,1.8)
  for(let i=0;i<180;i++)tick(c,i*TAU/180,465,i%3===0?442:453,i%3===0?4:2)
  for(let i=0;i<180;i++)tick(c,i*TAU/180,329,i%3===0?298:314,2)
  c.font='bold 72px Georgia,serif';arcText(c,'TYPECAST',400,0,.222)
  c.font='bold 56px Georgia,serif';arcText(c,'LETTERPRESS',395,PI,.192,true)
  c.font='bold 71px Georgia,serif'
  for(const sign of [-1,1]){c.fillText('✦',sign*399,-6);c.fillText('·',sign*368,-135);c.fillText('·',sign*368,122)}
  c.save();c.beginPath()
  for(let i=0;i<=2048;i++){
    const t=i/2048*TAU,r=219+cos(16*t)*53
    const x=r*cos(t),y=r*sin(t)
    if(i===0)c.moveTo(x,y);else c.lineTo(x,y)
  }
  for(let i=0;i<3;i++){
    c.lineWidth=4;c.stroke();c.rotate(.073)
  }
  c.restore();circle(c,173,5);circle(c,161,2)
  c.font='900 274px Bodoni,serif';c.fillText('T',0,8)
}
function badge(){
  const c=canvas(1024,1024);c.translate(512,512);rosette(c)
  return c.canvas
}
function nameplate(){
  const c=canvas(1400,160)
  c.translate(700,80)
  c.strokeStyle=c.fillStyle='#f3c784'
  c.lineWidth=3
  c.beginPath();c.roundRect(-684,-66,1368,132,17);c.stroke()
  c.textAlign='center';c.textBaseline='middle'
  c.font='89px Anton,sans-serif'
  c.fillText('T Y P E C A S T',0,7)
  c.font='500 39px Plex,monospace'
  c.fillText('NO.   01',-437,2);c.fillText('6  ×  4  IN',445,2)
  for(const i of [-1,1]){
    c.fillRect(i*292-1.5,-45,3,90)
    c.font='bold 55px Georgia,serif';c.fillText('✦',i*570,4)
  }
  return c.canvas
}
function gauge(){
  const c=canvas(768,768)
  c.translate(384,384)
  const grad=c.createRadialGradient(-60,-78,77,0,0,384)
  grad.addColorStop(0,'#fff3d7');grad.addColorStop(.77,'#ead4a5');grad.addColorStop(.91,'#c8af7e');grad.addColorStop(1,'#65452d')
  c.fillStyle=grad;c.beginPath();c.arc(0,0,384,0,TAU);c.fill()
  c.strokeStyle='#6b4829';circle(c,347,4);circle(c,328,2)
  c.textAlign='center';c.textBaseline='middle'
  c.font='bold 43px Plex,monospace'
  for(let j=0;j<=50;j++){
    const a=-PI*.73+j*1.46*PI/50
    c.strokeStyle=c.fillStyle=j>40?'#a32a13':'#2c251d'
    tick(c,a,318,j%5===0?252:283,j%5===0?8:3.6)
    if(j%5===0)c.fillText(String(j*2),sin(a)*214,-cos(a)*214)
  }
  c.beginPath();c.arc(0,0,325,.418,PI*.23);c.lineWidth=13;c.stroke()
  c.fillStyle='#3a291c';c.font='700 41px Georgia,serif';c.fillText('TYPECAST',0,114)
  c.font='500 30px Plex,monospace';c.fillText('PRESSURE',0,162);c.fillText('0 – 100',0,228)
  c.font='bold 65px Georgia,serif';c.fillText('✦',0,-104)
  return c.canvas
}
function gaugeMount(f:Forge){
  f.cylinder(M.forest,SHAFT,1.576,-3.941,.746,.225,'y',.036)
  f.cylinder(M.brass,SHAFT,1.736,-3.941,.621,.193,'y',.029)
  f.cylinder(M.black,SHAFT,1.876,-3.941,.37,.349,'y',.049)
  f.cylinder(M.gilt,SHAFT,2.093,-3.941,.304,.385,'y',.027,8)
  for(const i of [-1,1])for(const j of [-1,1])f.bolt(SHAFT+i*.716,1.472,-3.674+j*.879,.089,'y')
  f.pipe(M.bronze,[[SHAFT,1.671,-4.227],[5.403,1.888,-4.316],[5.877,2.068,-4.404],[5.913,2.663,-4.302],[5.65,2.879,-4.127],[5.25,2.895,-4.057]],.076,30)
  f.pipe(M.brass,[[3.293,2.137,-4.694],[3.738,2.351,-4.694],[3.955,2.196,-4.45],[4.107,1.73,-4.053],[4.508,1.673,-4.034]],.059)
  f.pipe(M.bronze,[[5.441,1.54,-3.363],[5.617,1.953,-2.95],[5.585,1.924,-2.288],[5.27,1.87,-1.578],[5.026,1.643,-1.443]],.077,28)
  for(const z of [-2.818,-2.411]){
    f.cylinder(M.gilt,5.612,1.931,z,.097,.079,'z',.014,8)
  }
  f.cylinder(M.dark,4.162,1.267,-2.046,.174,.756,'y',.02)
  f.cylinder(M.gilt,4.162,1.711,-2.046,.137,.361,'y',.018,8)
  f.ring(M.oxblood,4.162,1.942,-2.046,.367,.058,'y',32)
  for(let i=0;i<4;i++){
    const a=i*PI/2
    f.bar(M.brass,[4.162,1.942,-2.046],[4.162+cos(a)*.33,1.942,-2.046+sin(a)*.33],.033)
  }
  f.bolt(4.162,1.953,-2.046,.1,'y')
}
function drive(f:Forge){
  f.gear(M.brass,0,0,0,.811,.143,36,.732)
  f.cylinder(M.iron,0,0,0,.307,.254,'z',.018,36)
  f.cylinder(M.bronze,0,0,.116,.275,.112,'z',.021)
  f.cylinder(M.brass,0,0,-.124,.277,.089,'z',.014)
  f.ring(M.bronze,0,0,.065,.65,.017,'z')
  for(let j=0;j<8;j++){
    const a=j*TAU/8
    f.go(0,0,0,[0,0,a],()=>{
      f.box(M.bronze,.421,0,0,.447,.128,.113,.023)
      f.screw(.672,0,.078,.041,'z',M.steel)
    })
  }
}
function pinion(f:Forge){
  f.gear(M.steel,0,0,0,.409,.211,18,.43)
  f.cylinder(M.bronze,0,0,0,.191,.364,'z',.017)
  f.cylinder(M.brass,0,0,.15,.264,.112,'z',.018)
  f.bolt(0,0,.207,.137,'z',M.steel)
}
function decorations(f:Forge){
  // The removable brass plate at the operator's edge.
  f.box(M.bronze,0,1.279,2.267,3.92,.073,.46,.03)
  f.box(M.gilt,0,1.304,2.267,3.883,.062,.436,.027)
  f.box(M.black,0,1.335,2.267,3.809,.027,.401,.012)
  for(const sign of [-1,1]){
    f.screw(sign*1.759,1.351,2.267,.047)
    for(let j=0;j<6;j++){
      f.box(M.bronze,sign*3.365,.939,-.823+j*.395,.113,.052,.31,.013)
    }
  }
  f.box(M.rose,3.811,.633,-.318,1.111,.352,1.483,.089)
  f.box(M.forest,3.837,1.179,-.311,.428,1.016,1.191,.055)
  f.cylinder(M.iron,3.621,FACE,-.336,.108,1.512,'z',.014)
  for(const i of [-1,1]){
    f.box(M.green,3.721,1.458,-.366+i*.491,.574,.51,.267,.066)
    f.cylinder(M.green,3.621,FACE,-.366+i*.491,.211,.273,'z',.024)
    f.bolt(3.623,FACE,-.191+i*.491,.137,'z',M.brass)
  }
  f.cylinder(M.iron,SHAFT,FACE,.419,.371,.198,'z',.018)
  f.cylinder(M.gilt,SHAFT,FACE,.508,.311,.066,'z',.017)
  // Oiler with lacquered cap and copper return line.
  f.cylinder(M.bronze,SHAFT,2.047,1.177,.096,.199,'y',.01)
  f.cylinder(M.gilt,SHAFT,2.214,1.177,.134,.149,'y',.012,8)
  f.ball(M.oxblood,SHAFT,2.327,1.177,.13,[1,.68,1])
  f.cylinder(M.brass,SHAFT,2.29,1.177,.148,.032,'y',.005)
  f.box(M.rose,-4.53,.511,-3.54,1.632,.123,2.352,.044)
  f.box(M.iron,-4.53,.58,-3.54,1.538,.047,2.251,.021)
  f.box(M.forest,-4.53,.606,-3.54,1.487,.049,2.172,.021)
  for(let i=0;i<8;i++){
    const z=-4.394+i*.239
    f.box(M.black,-4.53,.635,z,1.107,.014,.115,.005)
    f.box(M.bronze,-4.53,.647,z+.057,1.159,.024,.021,.009)
  }
  for(let i=0;i<12;i++){
    const z=.941-i*.328
    f.box(M.green,-4.148,.584,z,.578,.278,.237,.026)
    f.bolt(-4.136,.731,z,.069,'y',M.brass)
  }
  f.box(M.bronze,-4.348,.624,.044,.094,.271,3.933,.018)
  f.box(M.bronze,-3.91,.624,.044,.094,.271,3.933,.018)
}
export class Foundry{
  case:T.Group
  needle:T.Group
  drive:T.Group
  pinion:T.Group
  pointer:T.Group
  constructor(public w:Workshop,press:Press){
    const mat=w.metal,root=press.root,f=new Forge()
    this.case=group(root,SHAFT,2.913,-3.954)
    this.case.rotation.x=-.383;this.case.rotation.y=-.134
    this.needle=group(this.case,0,0,.294)
    this.drive=group(root,SHAFT,FACE,-.357)
    this.pinion=group(root,3.621,FACE,-.357)
    this.pointer=group(root,3.496,1.297,1.862)
    gaugeMount(f);decorations(f);f.cast(root,mat,'Foundry details')
    f.cylinder(M.green,0,0,-.096,1.075,.393,'z',.067,64)
    f.cylinder(M.bronze,0,0,.079,1.062,.231,'z',.045,64)
    f.cylinder(M.black,0,0,.169,.943,.109,'z',.021,64)
    f.ring(M.brass,0,0,.212,.951,.085,'z',80)
    f.ring(M.gilt,0,0,.26,.897,.018,'z',72)
    for(let i=0;i<8;i++){
      const a=TAU*(i+.5)/8
      f.screw(.993*cos(a),.993*sin(a),.274,.038,'z',M.nickel)
    }
    f.cast(this.case,mat,'Pressure gauge')
    w.decal(this.case,gauge(),0,0,.232,1.791,1.791,0)
    const arrow=new T.Shape()
    arrow.moveTo(0,.765);arrow.lineTo(.041,.01);arrow.lineTo(.054,-.19);arrow.lineTo(-.054,-.19);arrow.lineTo(-.041,.01);arrow.closePath()
    f.plate(M.oxblood,arrow,0,0,.001,.017,.003)
    f.cylinder(M.iron,0,0,.001,.104,.067,'z',.009,24)
    f.screw(0,0,.039,.064,'z',M.gilt)
    f.cast(this.needle,mat,'Needle')
    drive(f);f.cast(this.drive,mat,'Countergear')
    pinion(f);f.cast(this.pinion,mat,'Pinion')
    w.decal(root,nameplate(),0,1.351,2.267,3.764,.401,-PI/2,1)
    const emblem=w.decal(press.lid,badge(),HINGE,-.557,0,1.321,1.321,PI/2,1)
    emblem.rotation.z=PI
    f.box(M.oxblood,0,0,0,.291,.066,.15,.023)
    f.screw(0,.04,0,.043)
    f.cast(this.pointer,mat,'Travel')
  }
  pose(r:Recipe,a:Pose){
    const dt=a.t-a.active.start-1.192
    const spring=(a.stage==='pull'||a.stage==='strike')&&dt>0?.085*sin(dt*44)*Math.exp(-6*dt):0
    this.needle.rotation.z=.73*PI-1.46*PI*(r.pressure/100)*clamp(.123+.877*a.force+spring)
    this.drive.rotation.z=a.crank
    this.pinion.rotation.z=-2*a.crank+PI/18
    this.pointer.position.z=-1.944+3.837*clamp((a.roll.z-HOME)/4.84)
  }
}
