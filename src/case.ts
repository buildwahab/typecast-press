import * as T from 'three'
import {group,PI,TAU,v,ramp,cos,sin,lerp,clamp,seed} from './lib'
import {Forge,M} from './forge'
import {type Sort,type Recipe,CASE,compose,sortGeometry,raise,glyph} from './type'
import {FACE} from './kinematics'
import type {Workshop} from './surface'

const RAKE=.594
const BACK=-4.62,LEDGE=2.712
const RAIL=-6.193,OVER=4.797,SAFE=4.116

export interface Slug {mesh:T.Mesh;spec:Sort;source:T.Vector3;goal:T.Vector3}
const park=v(2.91,SAFE,RAIL+.45)

function rack(f:Forge){
  f.box(M.ebony,0,-.301,0,6.79,.441,3.706,.079)
  f.box(M.brass,0,-.151,0,6.698,.167,3.654,.038)
  f.box(M.walnut,0,-.057,0,6.592,.158,3.554,.035)
  f.box(M.black,0,.018,0,6.28,.048,3.307)
  for(const i of [-1,1]){
    f.box(M.oak,i*3.183,.081,0,.179,.232,3.553,.026)
    f.box(M.brass,i*3.183,.189,0,.132,.042,3.523,.018)
    f.box(M.oak,0,.066,i*1.655,6.391,.212,.169,.022)
    f.box(M.bronze,0,.149,i*1.657,6.245,.079,.084,.013)
    f.box(M.steel,0,.146,i*1.595,6.224,.081,.035)
    for(const j of [-1,1]){
      f.screw(3.184*i,.214,j*1.599,.051)
      f.screw(3.184*i,.214,j*.23,.051)
    }
  }
  for(let j=-15;j<=15;j++){
    f.box(M.rose,0,.039,j*.099,6.173,.029,.095)
    f.box(M.bronze,0,.054,j*.099+.04,6.168,.006,.008)
  }
  for(const i of [-1,1]){
    f.box(M.bronze,i*2.835,.069,0,.064,.065,3.17,.008)
    for(let j=-7;j<=7;j++){
      f.box(M.oak,i*2.964,.111,j*.217,.189,.144,.181,.015)
      f.screw(i*2.964,.183,j*.217,.046)
    }
  }
}
function rackContents(f:Forge,slugs:Slug[]){
  // Removable brass partitions fit each order. Material does not change
  // dimensions between its storage well and the chase.
  const bands=[...new Set(slugs.map(a=>a.spec.line))]
  let used=.36
  for(const id of bands){
    const line=slugs.filter(s=>s.spec.line===id)
    const center=line[0].source.z,h=line[0].spec.height
    used=Math.max(used,Math.abs(center)+h*.5+.06)
    for(const s of line){
      const {x,width}=s.spec
      f.box(M.iron,x,.061,center,width*.935,.02,h*.96)
      f.box(M.dark,x,.068,center,.02,.01,h*.87)
      f.box(M.bronze,x+width*.5,.101,center,.008,.149,h+.021)
    }
    for(const i of [-1,1]){
      const edge = line[line.length-1].spec
      const w=edge.x+edge.width/2
      f.box(M.bronze,i*w,.133,center,.047,.159,h+.066,.011)
      f.box(M.brass,0,.145,center+i*(h*.5+.018),5.59,.191,.031,.006)
      f.box(M.walnut,(w+2.76)*.5*i,.131,center,Math.max(.022,2.76-w-.055),.148,h-.013,.012)
      if(w<2.54){
        f.screw((w+2.76)*.5*i,.207,center,.052)
      }
    }
  }
  // A small reserve case occupies the free space above and below the order.
  const room=1.552-used
  if(room<.246)return
  let count=0
  for(const i of [-1,1]){
    const rows=room>.68?2:1
    for(let j=0;j<rows;j++){
      const z=i*(used+room*(j+.5)/rows)
      const columns=rows===2?12:17
      const w=5.5/columns
      const d=Math.min(room/rows-.026,.474)
      for(let k=0;k<columns;k++){
        const x=(k-(columns-1)*.5)*w
        f.box(M.iron,x,.131,z,w-.028,.203,d,.017)
        f.box(M.lead,x,.227,z,w-.044,.045,d-.031,.012)
        f.box(M.bronze,x+w*.5,.137,z,.015,.199,d+.026)
        const ch=CASE[count%CASE.length],cap=Math.min((w-.085)/glyph(0,ch).w,d*.693)
        raise(f,0,ch,cap,x,.281,z,false)
        count++
      }
    }
  }
}
function gantry(f:Forge){
  const z=RAIL
  for(const i of [-1,1]){
    const x=3.479*i
    f.box(M.black,x,1.034,z+.411,.79,1.572,1.133,.09)
    f.box(M.brass,x,1.768,z+.316,.751,.146,.716,.033)
    f.box(M.green,x,2.44,z+.1,.516,1.706,.545,.09)
    f.bar(M.bronze,[x,1.39,-4.54],[x,2.92,-5.29],.128,24)
    // Fluted turned columns with collars
    f.lathe(M.green,x,3.576,z,[[0,-1.01],[.29,-1.01],[.31,-.93],[.31,-.707],[.224,-.537],[.189,-.363],[.156,.715],[.233,.893],[.23,1.1],[0,1.1]],'y',32)
    for(let j=0;j<10;j++){
      const a=j/10*TAU
      f.bar(M.brass,[x+.183*cos(a),3.158,z+.183*sin(a)],[x+.168*cos(a),4.264,z+.168*sin(a)],.014,6)
    }
    for(const y of [3.037,4.354]){
      f.cylinder(M.brass,x,y,z,.257,.078,'y',.016)
      f.cylinder(M.bronze,x,y+.088,z,.223,.086,'y',.01)
    }
    f.box(M.green,x,OVER,z,.617,.631,.658,.121)
    f.cylinder(M.bronze,x,OVER,z+.291,.283,.17,'z',.032)
    f.cylinder(M.gilt,x,OVER,z+.36,.206,.101,'z',.013)
    f.bolt(x,OVER,z+.432,.116,'z',M.steel)
    f.cylinder(M.gilt,x,5.128,z,.199,.093,'y',.013)
    f.ball(M.brass,x,5.261,z,.116)
    f.box(M.forest,x,1.808,-3.36,.361,.924,1.772,.065)
    f.pipe(M.bronze,[[i*3.455,1.399,-2.976],[i*3.5,2.29,-3.148],[i*3.503,2.585,-4.05],[i*3.503,3.597,-6.07]],.07)
  }
  f.box(M.green,0,OVER+.146,z-.113,6.527,.372,.328,.048)
  f.box(M.brass,0,OVER+.273,z+.058,6.453,.033,.034)
  f.box(M.brass,0,OVER+.038,z+.058,6.453,.022,.034)
  f.cylinder(M.nickel,0,OVER-.124,z+.173,.077,6.498,'x',.007)
  f.cylinder(M.bronze,0,OVER+.18,z+.17,.043,6.481,'x')
  for(let i=-30;i<=30;i++){
    f.box(M.gilt,i*.104,OVER+.385,z-.115,.062,.089,.163)
  }
}
function shuttle(f:Forge){
  f.box(M.green,0,0,-.048,.669,.698,.644,.071)
  f.box(M.gilt,0,.052,.26,.611,.511,.132,.038)
  f.box(M.forest,0,.047,.319,.55,.46,.101,.019)
  f.box(M.iron,0,.007,.34,.504,.267,.084,.009)
  for(const i of [-1,1]){
    f.cylinder(M.brass,i*.316,-.122,.171,.141,.151,'x',.022)
    f.bolt(i*.199,.191,.362,.052,'z')
  }
  f.cylinder(M.rose,0,.365,0,.188,.104,'y',.042)
  f.cylinder(M.gilt,0,.434,0,.117,.066,'y',.018)
}
function head(f:Forge){
  f.box(M.bronze,0,-.032,0,.458,.265,.458,.053)
  f.box(M.green,0,.014,0,.391,.253,.384,.038)
  f.cylinder(M.brass,0,.062,0,.163,.305,'y',.02)
  f.cylinder(M.gilt,0,.248,0,.129,.092,'y',.027)
  f.cylinder(M.iron,0,-.17,0,.152,.143,'y',.014)
  f.bolt(0,-.021,.211,.098,'z',M.nickel)
}
export class Typecase{
  base:T.Group; storage:T.Group; bank:T.Group; carrier:T.Group; tracks:T.Group; knot:T.Group; spindle:T.Group; pad:T.Group
  slugs:Slug[]=[]
  inserts?:T.Mesh
  lifted=-1
  travel=0
  constructor(public w:Workshop,root:T.Group){
    this.base=group(root)
    this.storage=group(root,0,LEDGE,BACK);this.storage.rotation.x=RAKE
    this.bank=group(root);this.carrier=group(root,0,OVER,RAIL)
    this.tracks=group(root,0,OVER,RAIL+.245)
    this.knot=group(root,0,OVER,0);this.spindle=group(root,0,OVER-.109,0)
    this.pad=group(root)
    const f=new Forge(),mat=w.metal
    gantry(f);f.cast(this.base,mat,'Overhead rail')
    rack(f);f.cast(this.storage,mat,'Case')
    shuttle(f);f.cast(this.carrier,mat,'Shuttle')
    for(const i of [-1,1]){
      f.cylinder(M.steel,i*.155,0,.5,.043,1,'z',0,12)
    }
    f.box(M.bronze,0,.002,.5,.131,.082,1)
    f.box(M.gilt,0,.049,.5,.059,.015,1)
    f.cast(this.tracks,mat,'Reach')
    head(f);f.cast(this.knot,mat,'Slide')
    f.cylinder(M.nickel,0,-.5,0,.067,1,'y',0,16)
    f.cylinder(M.bronze,0,-.219,0,.093,.439,'y',0,16)
    f.cast(this.spindle,mat,'Pick rod')
    f.cylinder(M.iron,0,.108,0,.092,.139,'y',.018,16)
    f.cylinder(M.gilt,0,.048,0,.117,.07,'y',.012,18)
    f.cylinder(M.black,0,.013,0,.113,.024,'y',0,18)
    f.cast(this.pad,mat,'Magnet')
    this.setHead(park,0)
  }
  set(r:Recipe){
    const specs=compose(r)
    this.bank.clear()
    for(const slug of this.slugs)slug.mesh.geometry.dispose()
    if(this.inserts){this.inserts.removeFromParent();this.inserts.geometry.dispose()}
    const z0=specs.length?((specs[0].z-specs[0].height*.5)+(specs.at(-1)!.z+specs.at(-1)!.height*.5))*.5:0
    this.slugs=specs.map(spec=>{
      const mesh=new T.Mesh(sortGeometry(spec),this.w.metal)
      mesh.name='Sort '+spec.letter;mesh.scale.x=-1
      this.bank.add(mesh)
      const source=v(spec.x,.39,spec.z-z0)
      return {spec,mesh,source,goal:v(-spec.x,FACE,spec.z)}
    })
    const f=new Forge()
    rackContents(f,this.slugs)
    this.inserts=f.cast(this.storage,this.w.metal,'Reserve type')
    for(const slug of this.slugs){
      slug.source.applyAxisAngle(v(1,0,0),RAKE).add(this.storage.position)
    }
    this.pose(0,1,0)
  }
  private setHead(p:T.Vector3,tilt:number){
    this.carrier.position.x=this.tracks.position.x=this.knot.position.x=this.spindle.position.x=p.x
    this.knot.position.z=this.spindle.position.z=p.z
    this.tracks.scale.z=Math.max(.01,p.z-RAIL-.248)
    this.spindle.scale.y=Math.max(.035,OVER-p.y-.221)
    this.pad.position.copy(p);this.pad.rotation.x=tilt
  }
  pose(t:number,period:number,lower:number){
    const n=this.slugs.length
    const cursor=clamp(t/period,0,n+1)
    const idx=Math.floor(cursor),phase=cursor-idx
    this.lifted=-1
    let head=park.clone(),tilt=0
    if(idx<=n&&n){
      if(idx>0){head=this.slugs[idx-1].goal.clone();head.y=SAFE}
      const next=idx<n?this.slugs[idx].source:park
      const stage=next.clone();stage.y=SAFE
      head.lerp(stage,ramp(phase,0,idx<n?.203:.58))
      if(idx<n){
        const {source,goal}=this.slugs[idx]
        head.lerp(source,ramp(phase,.204,.284))
        tilt=RAKE*ramp(phase,.09,.232)*(1-ramp(phase,.366,.55))
        if(phase>=.284){
          const slide=ramp(phase,.382,.736)
          head.copy(source).lerp(goal,slide)
          const bloom=ramp(phase,.284,.427)
          head.y=lerp(source.y,SAFE,bloom)
          head.z+=.189*ramp(phase,.284,.405)*(1-slide)
          head.y=lerp(head.y,goal.y,ramp(phase,.68,.859))
          if(phase<.861)this.lifted=idx
          head.y+=ramp(phase,.899,1)*(SAFE-goal.y)
        }
      }
    }
    this.setHead(head,tilt)
    for(const [i,s] of this.slugs.entries()){
      const delivered=i<idx||(i===idx&&phase>=.861)
      const active=i===this.lifted
      s.mesh.position.copy(delivered?s.goal:active?head:s.source)
      s.mesh.rotation.x=delivered?0:active?tilt:RAKE
      if(delivered){
        s.mesh.position.y-=lower*.174
        if(i===idx)s.mesh.position.y+=sin(clamp((phase-.861)/.077)*PI)*.012
      }
    }
    this.travel=cursor
  }
}
