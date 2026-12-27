import * as T from 'three'
import {M,Forge} from './forge'
import {v,PI,group,canvas,rgba,ramp,lerp,sin,cos} from './lib'
import {mask} from './art'
import {proof} from './print'
import type {Contact} from './contact'
import {INKS,STOCKS,type Recipe,registration,compose,PX} from './type'
import {FACE,HINGE,PAPER_W,PAPER_H} from './kinematics'
import {Workshop} from './surface'
import type {Pose} from './cycle'
import type {Press} from './press'

function release(mesh:T.Mesh){
  mesh.removeFromParent()
  mesh.geometry.dispose()
  if(mesh.material instanceof T.ShaderMaterial && mesh.material.uniforms.image){
    mesh.material.uniforms.image.value.dispose()
    mesh.material.dispose()
  }
}
export class Forme {
  root:T.Group
  key:T.Group
  spot:T.Group
  plates:T.Mesh[]=[]
  constructor(public w:Workshop,parent:T.Group){
    this.root=group(parent);this.key=group(this.root,0,FACE,0);this.spot=group(this.root,0,FACE,0)
  }
  set(r:Recipe){
    for(const mesh of this.plates)release(mesh)
    this.plates=[]
    const f=new Forge(),mat=this.w.metal
    const block=(x:number,z:number,w:number,d:number)=>{
      f.box(M.iron,x,1.463,z,w,.18,d,.017)
      f.box(M.bronze,x,1.555,z,w-.015,.031,d-.012,.008)
      f.box([0x735435,2],x,1.578,z,w-.045,.032,d-.052,.008)
    }
    if(r.layout===0){
      block(0,-.888,5.191,1.791)
      block(0,1.566,5.142,.273)
      for(const i of [-1,1])for(const j of [-1,1])f.screw(i*2.47,1.596,-.888+j*.754,.044,'y',M.steel)
    }else if(r.layout===1){
      for(const i of [-1,1]){
        block(0,i*1.442,5.34,.614)
        block(i*2.402,0,.537,2.259)
      }
    }
    const chars=compose(r)
    for(const id of new Set(chars.map(s=>s.line))){
      const arr=chars.filter(s=>s.line===id)
      const left=arr[0],length=Math.abs(left.x)*2+left.width
      for(const i of [-1,1]){
        const d=(r.layout===1?4.209:5.218)-length
        if(d>.065){
          const x=i*(length*.5+d*.249)
          f.box(M.bronze,x,1.424,left.z,d*.46,.113,left.height,.015)
          f.box(M.iron,x,1.482,left.z,d*.39,.045,left.height*.84,.012)
          if(d>.25)f.screw(x,1.506,left.z,Math.min(.071,d*.084))
        }
        f.box(M.brass,0,1.46,left.z+i*(left.height*.5+.026),length+.063,.13,.039,.009)
      }
      for(let i=1;i<arr.length;i++){
        const a=arr[i-1],b=arr[i]
        const gap=b.x-a.x-(a.width+b.width)*.5
        if(gap>.03)f.box(M.iron,-(a.x+.5*(a.width+gap)),1.471,a.z,gap-.018,.181,a.height,.011)
      }
    }
    if(f.ps.length)this.plates.push(f.cast(this.root,mat,'Chase furniture'))
    if(r.layout===2)return
    for(const spot of [false,true]){
      const img=mask(r,1620,spot,false,false)
      img.globalCompositeOperation='source-in'
      img.fillStyle=spot?'#d99b50':'#c2b59b'
      img.fillRect(0,0,1620,1080)
      const part=spot?this.spot:this.key
      // A bevel and a relief face share the woodcut contour.
      const decal=this.w.decal(part,img.canvas,0,.001,0,PAPER_W,PAPER_H,-PI/2,2)
      decal.scale.x=-1;decal.name=spot?'Spot relief':'Key relief'
      this.plates.push(decal)
    }
  }
  pose(r:Recipe,a:Pose){
    this.key.position.y=FACE-a.change*.164
    this.spot.position.y=FACE-(r.duo?1-a.change:0)*.164
  }
}
export const DELIVER=v(.07,3.43,1.19), ANGLE=.812
export class Stock {
  card:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>
  clips:T.Group[]=[]
  textures:Array<T.CanvasTexture|undefined>=[]
  contacts:Contact[]=[]
  stamp=-1
  constructor(public w:Workshop,public press:Press){
    const blank=canvas(3,2)
    const card=w.decal(press.root,blank.canvas,0,0,0,PAPER_W,PAPER_H,0)
    card.geometry.dispose()
    card.geometry=new T.PlaneGeometry(PAPER_W,PAPER_H,44,30)
    card.geometry.rotateX(-PI/2)
    card.material.transparent=false;card.material.depthWrite=true
    card.layers.set(0)
    card.name='Paper'
    this.card=card
    for(const i of [-1,1])for(const j of [-1,1]){
      const clip=group(press.lid,HINGE+2.534*i,0,j*1.935)
      clip.rotation.y=j===1?0:PI
      const f=new Forge()
      f.box(M.bronze,0,.011,-.078,.221,.049,.304,.016)
      f.box(M.gilt,0,.016,-.144,.181,.054,.196,.012)
      f.box(M.brass,0,.016,-.247,.167,.034,.078,.012)
      f.screw(0,.042,0,.059,'y',M.steel)
      f.cast(clip,w.metal,'Frisket')
      this.clips.push(clip)
    }
  }
  clear(){
    for(const texture of this.textures)texture?.dispose()
    this.textures=[];this.contacts=[];this.stamp=-1
  }
  warm(r:Recipe,passes:number){
    if(this.textures[passes])return
    const img=proof(r,passes?1800:900,passes,this.contacts)
    const t=new T.CanvasTexture(img)
    t.anisotropy=4
    this.textures[passes]=t
  }
  display(r:Recipe,a:Pose){
    if(this.stamp!==a.passes){
      this.stamp=a.passes
      this.warm(r,a.passes)
      this.card.material.uniforms.image.value=this.textures[a.passes]!
    }
  }
  pose(r:Recipe,a:Pose){
    const shift=registration(r)
    const p=this.card.position,q=this.card.quaternion
    const lid=this.press.lid
    const t=a.lift
    const lifting=ramp(t,.034,.676),turn=ramp(t,.149,.931)
    const arc=sin(ramp(t,.044,1)*PI)
    p.set(HINGE-shift.x/PX*a.change,(.002+.000061*r.pressure*a.force)+.291*lifting,-shift.y/PX*a.change)
    p.applyQuaternion(lid.quaternion).add(lid.position)
    p.lerp(DELIVER,ramp(t,.089,1))
    p.y+=arc*.401;p.z+=arc*.327
    q.copy(lid.quaternion).slerp(new T.Quaternion().setFromAxisAngle(v(1,0,0),ANGLE),turn)
    const bend=sin(t*PI)
    const aPos=this.card.geometry.getAttribute('position')
    for(let i=0;i<aPos.count;i++){
      const x=aPos.getX(i)/PAPER_W,z=aPos.getZ(i)/PAPER_H
      aPos.setY(i,(.249*x*x+.101*z*z-.014)*bend+.068*sin(z*3+1.4)*bend+.041*x*x*turn)
    }
    aPos.needsUpdate=true
    this.card.geometry.computeVertexNormals()
    for(const clip of this.clips)clip.rotation.x=1.04*ramp(t,0,.087)+.578*sin(a.change*PI)
  }
}
