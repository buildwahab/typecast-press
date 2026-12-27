import * as T from 'three'
import {Forge,M,type Finish} from './forge'
import {Workshop} from './surface'
import {v,PI,TAU,cos,sin,seed,group,canvas} from './lib'
import {ARM,ROD,THROW,FROM,MEET,linkage,HINGE,SHAFT,FACE,HOME,ROLLER_R,PAPER_W,PAPER_H} from './kinematics'
function body(f:Forge){
  const rand=seed(97)
  f.box(M.desk,0,-.255,0,72,.48,68)
  // Piano-black shadow line, recessed cherry plinth and stepped iron shoe
  for(const [mat,w,y,h,d,b] of [[M.ebony,11.92,.099,.22,8.97,.097],[M.walnut,11.97,.22,.249,9.01,.092],[M.bronze,11.89,.323,.043,8.93,.021],[M.rose,11.84,.368,.087,8.88,.04],[M.oak,11.74,.396,.088,8.76,.04]] as [Finish,number,number,number,number,number][]){
    // A genuine through-slot lets the flywheel dip into the wooden shoe.
    const l=.18-w*.5,r=.18+w*.5,cut=3.714,a=-.91-d*.5,c=-.91+d*.5
    f.box(mat,(l+cut)*.5,y,-.91,cut-l,h,d,b)
    f.box(mat,(cut+r)*.5,y,(a+1.77)*.5,r-cut,h,1.77-a,b)
    f.box(mat,(cut+r)*.5,y,(2.62+c)*.5,r-cut,h,c-2.62,b)
  }
  for(const i of [-1,1]){
    f.box(M.gilt,.18,.442,-.91+i*4.211,11.44,.01,.024)
    f.box(M.gilt,.18+i*5.7,.442,i<0?-.91:-1.719,.023,.01,i<0?8.45:6.831)
    for(const j of [-1,1]){
      f.screw(.18+i*5.52,.443,-.91+j*4.05,.085)
      f.box(M.bronze,.18+i*5.77,.24,-.91+j*4.48,.33,.29,.05,.021)
    }
  }
  f.box(M.black,0,.516,-1.06,7.83,.19,7.59,.09)
  f.box(M.green,0,.65,-1.06,7.57,.25,7.44,.11)
  f.box(M.brass,0,.746,-1.05,7.48,.048,7.35,.018)
  f.box(M.forest,0,.923,-1.05,7.35,.348,7.22,.1)
  f.box(M.green,0,1.115,-1.05,7.52,.148,7.32,.051)
  f.box(M.bronze,0,1.159,-1.05,7.47,.044,7.27,.021)
  f.box(M.green,0,1.208,-1.05,7.39,.094,7.21,.04)
  f.box(M.black,0,1.25,0,5.781,.074,4.24,.03)
  f.box(M.iron,0,1.287,0,5.62,.108,3.97,.034)
  f.box(M.bronze,0,1.33,0,5.48,.057,3.82,.023)
  f.box(M.black,0,1.35,0,5.41,.024,3.742)
  // Chase rails, toothed tracks, quoin screws and index lines
  for(const i of [-1,1]){
    f.box(M.brass,0,1.405,1.866*i,5.6,.11,.102,.017)
    f.box(M.iron,0,1.405,1.948*i,5.57,.107,.054,.016)
    for(let j=-2;j<=2;j++)f.screw(j*1.27,1.461,1.866*i,.041,'y',M.nickel)
    f.box(M.brass,2.757*i,1.4,0,.116,.146,3.851,.018)
    f.box(M.black,2.937*i,1.372,-.182,.201,.239,5.347,.034)
    f.box(M.iron,2.902*i,1.525,-.182,.126,.249,5.345,.016)
    f.box(M.bronze,2.956*i,1.626,-.182,.034,.07,5.344)
    for(let k=-31;k<28;k++)f.box(M.steel,2.873*i,1.662,k*.089,.09,.04,.043)
    for(let k=-25;k<26;k++)f.box(M.iron,2.757*i,1.474,k*.071,.041+(k%5===0?.036:0),.005,.009)
    for(const j of [-1,1]){
      f.box(M.bronze,2.947*i,1.417,j===1?2.45:-2.858,.224,.248,.135,.021)
      f.screw(2.952*i,1.54,j===1?2.45:-2.858,.05,'y',M.steel)
    }
    f.box(M.black,i*3.476,1.254,0,.224,.034,3.78,.015)
    f.box(M.gilt,i*3.474,1.27,0,.025,.018,3.72)
    for(let j=-2;j<=2;j++)f.screw(i*3.478,1.268,j*.88,.074)
  }
  for(let i=0;i<60;i++){
    const z=(i-29.5)*.061
    f.box(i%3===1?M.iron:[0x303435,3],0,1.364,z,5.36,.018,.057)
  }
  for(let i=0;i<4;i++){
    const x=[-2.616,-2.254,2.254,2.616][i]
    f.screw(x,1.254,2.363,.065,'y',i%3?M.bronze:M.gilt,rand()*6)
  }
  // Hinge journal and straps
  f.cylinder(M.steel,HINGE,FACE,0,.13,5.58,'z',.024)
  for(const z of [-2.22,-.92,.92,2.22]){
    f.box(M.green,HINGE,1.45,z,.54,.42,.368,.061)
    f.cylinder(M.bronze,HINGE,FACE,z,.235,.36,'z',.023)
    f.cylinder(M.gilt,HINGE,FACE,z,.19,.397,'z',.02)
    f.cylinder(M.brass,HINGE,FACE,z,.238,.27,'z',.018)
  }
  f.box(M.forest,0,1.373,-4.233,6.99,.70,1.646,.051)
  // Flywheel bearing stand
  for(const z of [1.22,-1.47]){
    f.box(M.forest,SHAFT,.623,z,2.11,.38,.79,.099)
    f.box(M.brass,SHAFT,.783,z,1.977,.09,.733,.033)
    const arch=new T.Shape()
    arch.moveTo(-.89,0);arch.bezierCurveTo(-.4,.24,-.45,.6,-.36,.88)
    arch.absarc(0,.88,.36,PI,0,true)
    arch.bezierCurveTo(.45,.6,.4,.24,.89,0);arch.lineTo(-.89,0)
    f.plate(M.green,arch,SHAFT,.80,z,.47,.043)
    f.cylinder(M.black,SHAFT,FACE,z,.317,.69,'z',.025)
    f.cylinder(M.brass,SHAFT,FACE,z,.283,.72,'z',.034)
    for(const i of [-1,1])f.bolt(SHAFT+i*.84,.855,z,.105,'y')
  }
  f.cylinder(M.steel,SHAFT,FACE,-.17,.171,5.35,'z',.042)
  for(const z of [-2.41,-1.07,.82,1.67]){
    f.cylinder(M.bronze,SHAFT,FACE,z,.243,.15,'z',.026)
  }
  f.box(M.green,SHAFT,.903,-3.662,1.97,.912,2.28,.087)
  f.box(M.brass,SHAFT,1.321,-3.662,1.93,.117,2.24,.041)
  f.box(M.forest,SHAFT,1.414,-3.662,1.85,.11,2.13,.04)
}
function wheel(f:Forge){
  f.lathe(M.oxblood,0,0,0,[[1.23,-.18],[1.27,-.238],[1.46,-.238],[1.52,-.179],[1.523,.184],[1.47,.23],[1.27,.23],[1.23,.186],[1.23,-.18]],'z',96)
  f.lathe(M.steel,0,0,0,[[1.508,-.156],[1.54,-.121],[1.54,.13],[1.508,.16],[1.508,-.156]],'z',96)
  for(const s of [-1,1]){
    f.ring(M.gilt,0,0,.23*s,1.438,.013,'z',84)
    f.ring(M.brass,0,0,.23*s,1.305,.01,'z',84)
  }
  for(let i=0;i<6;i++){
    const a=i*TAU/6
    f.go(0,0,0,[0,0,a],()=>{
      const spoke=new T.Shape()
      spoke.moveTo(.097,.127);spoke.bezierCurveTo(.47,.02,.907,-.017,1.255,.228)
      spoke.lineTo(1.32,-.027);spoke.bezierCurveTo(.97,-.194,.53,-.174,.1,-.122);spoke.closePath()
      f.plate(M.oxblood,spoke,0,0,0,.164,.037)
      f.pipe(M.gilt,[[.265,-.033,.122],[.58,-.071,.122],[.94,-.021,.122],[1.271,.08,.122]],.012,12)
      f.screw(1.37,0,.233,.042,'z',M.brass)
    })
  }
  f.cylinder(M.oxblood,0,0,0,.33,.45,'z',.051)
  f.cylinder(M.bronze,0,0,.19,.262,.265,'z',.023)
  f.cylinder(M.brass,0,0,.29,.24,.1,'z',.02)
  f.cylinder(M.iron,0,0,.344,.166,.055,'z',.012,6)
  f.screw(0,0,.377,.098,'z',M.gilt)
  f.cylinder(M.bronze,THROW,0,.431,.145,.659,'z',.016)
  f.cylinder(M.gilt,THROW,0,.571,.164,.121,'z',.016)
}
function connector(f:Forge){
  f.box(M.bronze,ROD/2,0,0,ROD,.228,.126,.045)
  f.box(M.brass,ROD/2,0,.043,ROD-.32,.193,.078,.032)
  f.box(M.dark,ROD/2,0,.084,ROD-.79,.085,.017,.008)
  f.box(M.iron,ROD/2,0,.091,ROD-.87,.054,.009)
  for(const x of [0,ROD]){
    f.cylinder(M.bronze,x,0,0,.228,.173,'z',.029)
    f.cylinder(M.gilt,x,0,.078,.2,.073,'z',.012)
    f.cylinder(M.iron,x,0,.134,.139,.069,'z',.014)
    f.bolt(x,0,.17,.103,'z',M.steel)
  }
}
function handle(f:Forge){
  f.cylinder(M.brass,0,0,.112,.127,.318,'z',.02)
  f.lathe(M.rose,0,0,.256,[[0,0],[.091,0],[.119,.037],[.108,.133],[.159,.452],[.155,.526],[.119,.596],[0,.623]],'z',32)
  f.cylinder(M.gilt,0,0,.299,.126,.085,'z',.011)
  f.ring(M.brass,0,0,.742,.154,.012)
  f.screw(0,0,.869,.076,'z',M.brass)
}
function platen(f:Forge){
  const x=HINGE
  f.box(M.forest,x,-.274,0,6.12,.347,4.44,.139,undefined,2)
  f.box(M.brass,x,-.145,0,6.08,.135,4.389,.053)
  f.box(M.green,x,-.093,0,6.035,.097,4.335,.043)
  f.box(M.black,x,-.064,0,5.768,.075,3.967,.028)
  f.box(M.velvet,x,-.038,0,5.601,.054,3.772,.024)
  for(const i of [-1,1]){
    for(const j of [-1,1]){
      f.screw(x+2.893*i,-.043,2.012*j,.085,'y')
      f.bolt(x+2.645*i,-.446,1.854*j,.119,'y',M.bronze)
    }
    f.box(M.gilt,x,-.043,i*2.02,5.407,.006,.016)
    f.box(M.brass,x+2.89*i,-.043,0,.02,.006,3.598)
    f.box(M.green,x,-.477,i*1.784,5.584,.186,.198,.071)
    f.box(M.green,x+2.71*i,-.478,0,.188,.196,3.64,.065)
    f.bar(M.raised,[x+2.7*i,-.458,-1.74],[x-2.7*i,-.458,1.74],.086)
  }
  f.cylinder(M.black,x,-.468,0,.882,.172,'y',.055)
  f.ring(M.bronze,x,-.553,0,.73,.024,'y')
  f.ring(M.gilt,x,-.553,0,.684,.01,'y')
  for(const z of [-1.606,0,1.606]){
    f.box(M.green,-.27,-.15,z,.655,.41,.487,.05)
    f.cylinder(M.brass,0,0,z,.201,.567,'z',.024)
    f.cylinder(M.green,0,0,z,.219,.437,'z',.03)
  }
  f.pipe(M.brass,[[x-3,-.25,-.951],[x-3.344,-.25,-.889],[x-3.45,-.25,-.703],[x-3.45,-.25,.703],[x-3.344,-.25,.889],[x-3,-.25,.951]],.071)
  f.cylinder(M.rose,x-3.45,-.25,0,.13,1.318,'z',.041)
  for(const i of [-1,1])f.cylinder(M.gilt,x-3.45,-.25,i*.636,.149,.103,'z',.015)
}
function drum(f:Forge,spot=false){
  f.cylinder(M.steel,0,0,0,.081,5.98,'x',.014)
  f.cylinder(spot?[0xac2c16,11]:M.ink,0,0,0,ROLLER_R,5.49,'x',.028,64)
  for(const i of [-1,1]){
    f.cylinder(M.oxblood,2.746*i,0,0,.279,.078,'x',.012)
    f.cylinder(M.gilt,2.794*i,0,0,.203,.056,'x',.01)
    f.cylinder(M.iron,2.871*i,0,0,.281,.071,'x',.006,48)
    f.gear(M.brass,2.871*i,0,0,.331,.064,22,.56,'x')
    f.cylinder(M.brass,2.871*i,0,0,.247,.104,'x',.017)
    f.cylinder(M.green,2.871*i,0,0,.193,.128,'x',.012)
    f.cylinder(M.gilt,2.871*i,0,0,.14,.154,'x',.017)
    f.cylinder(M.bronze,2.908*i,0,0,.114,.176,'x',.021)
    f.cylinder(M.steel,2.991*i,0,0,.095,.028,'x',.008,6)
  }
}
export class Press {
  root=new T.Group()
  lid=group(this.root,HINGE,FACE,0)
  grip=group(this.root,0,0,3.018)
  wheel=group(this.root,SHAFT,FACE,2.18)
  arm=group(this.root,HINGE,FACE,2.745)
  rod=group(this.root,0,0,2.913)

  primary=group(this.root,0,FACE+ROLLER_R,HOME)
  secondary=group(this.root,0,FACE+ROLLER_R+.767,HOME)
  exchange=group(this.root,0,FACE+ROLLER_R+.3835,HOME)
  roll=this.primary
  constructor(public w:Workshop){
    w.scene.add(this.root);const mat=w.metal
    const f=new Forge()
    body(f);f.cast(this.root,mat,'Press frame')
    wheel(f);f.cast(this.wheel,mat,'Flywheel')
    connector(f);f.cast(this.rod,mat,'Connecting link')
    f.box(M.green,ARM/2,0,0,ARM,.338,.194,.078)
    f.box(M.gilt,ARM/2,0,.091,ARM,.214,.019,.009)
    for(const x of [0,ARM]){
      f.cylinder(M.green,x,0,0,.254,.25,'z',.025)
      f.cylinder(M.brass,x,0,.107,.214,.098,'z',.018)
      f.bolt(x,0,.167,.153,'z',M.steel)
    }
    f.cast(this.arm,mat,'Rocker')
    platen(f);f.cast(this.lid,mat,'Platen')
    handle(f);f.cast(this.grip,mat,'Crank')
    drum(f);f.cast(this.primary,mat,'Inking roller, key')
    drum(f,true);f.cast(this.secondary,mat,'Inking roller, spot')
    for(const sign of [-1,1]){
      const x=sign*3.126
      f.box(M.bronze,x,1.836,HOME,.227,1.17,.286,.074)
      f.box(M.green,x,1.847,HOME,.254,1.153,.201,.076)
      f.cylinder(M.brass,x,FACE+ROLLER_R+.3835,HOME,.186,.248,'x',.019)
      f.cylinder(M.iron,x+sign*.11,FACE+ROLLER_R+.3835,HOME,.116,.164,'x',.021)
      f.box(M.brass,x,1.429,HOME,.324,.278,.509,.061)
    }
    f.cast(this.root,mat,'Roller rack')
    for(const sign of [-1,1]){
      const x=sign*3.035
      f.box(M.gilt,x,0,0,.106,.828,.16,.036)
      f.cylinder(M.iron,x,0,0,.125,.142,'x',.019)
      for(const i of [-1,1]){
        f.cylinder(M.bronze,x,i*.3835,0,.148,.084,'x',.01)
        f.cylinder(M.gilt,x,i*.3835,0,.114,.119,'x',.012)
        f.cylinder(M.iron,x,i*.3835,0,.076,.127,'x',.012,6)
      }
    }
    f.cast(this.exchange,mat,'Inking roller cradle')
    this.apply(FROM,HOME)
  }
  apply(crank:number,z:number,change=0,duo=true){
    const a=linkage(crank)
    this.grip.position.set(a.pinX,a.pinY,3.018)
    this.wheel.rotation.z=a.crank
    this.lid.rotation.z=a.platen
    this.arm.rotation.z=a.rocker
    this.rod.position.x=a.barX;this.rod.position.y=a.barY
    this.rod.rotation.z=a.bar
    // The second ink waits in a paired cradle. It turns into the rail
    // as the first drum lifts away, before either bearing can travel.
    const turn=change*PI
    const rise=.3835*(1-cos(turn)),shift=.3835*sin(turn)
    this.primary.position.set(0,FACE+ROLLER_R+rise,HOME-shift)
    this.secondary.position.set(0,FACE+ROLLER_R+.767-rise,HOME+shift)
    this.primary.rotation.x=this.secondary.rotation.x=turn
    this.secondary.visible=this.exchange.visible=duo
    this.exchange.rotation.x=turn
    this.roll=change>.5?this.secondary:this.primary
    if(change===0||change===1){
      this.roll.position.z=z
      this.roll.rotation.x=turn+(z-HOME)/ROLLER_R
    }
  }
}
