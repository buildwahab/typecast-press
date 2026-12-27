import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {TAU,PI,v,color,cos,sin,abs,max,min} from './lib'
export type Finish=readonly [number,number]
export const M={
 // sRGB base tint, surface family
 green:[0x1c433e,1], forest:[0x102d2a,1], raised:[0x295850,1], black:[0x1b2020,1],
 brass:[0xd3994a,2], gilt:[0xe3af5d,2], bronze:[0x956334,2], dark:[0x613d22,2],
 steel:[0x94908a,3], nickel:[0xc5bcae,3], iron:[0x45484a,3], lead:[0x75777a,3],
 walnut:[0x754127,4], oak:[0x975e34,4], rose:[0x5c281b,4], ebony:[0x2a160f,4],
 tyre:[0x232225,5], rubber:[0x641b0f,5], velvet:[0x592b26,6], oxblood:[0x8e281b,1],
 paper:[0xfbeaca,0], blackink:[0x151713,0],
 ink:[0x9c2619,7], face:[0xe9ddbf,8], relief:[0xe1b25a,9], desk:[0x804526,10]
} as const satisfies Record<string,Finish>
type Point=[number,number,number]
export type Axis='x'|'y'|'z'
const AX={x:[0,0,-PI/2],z:[PI/2,0,0],y:[0,0,0]} as Record<Axis,Point>
const temp=v(),n=v()
const one=v(1,1,1)
function matrix(x:number,y:number,z:number,rot:Point):T.Matrix4{
  return new T.Matrix4().compose(v(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(...rot)),one)
}
// Accumulate triangles into one rigid draw per moving mechanical part. All surfaces
// share a shader. The last component of alloy selects the finishing process.
export class Forge {
  ps:number[]=[]; ns:number[]=[]; av:number[]=[];uv:number[]=[];ix:number[]=[]
  transform=new T.Matrix4()
  go(x:number,y:number,z:number,rot:Point,run:()=>void){
    const old=this.transform
    this.transform=old.clone().multiply(matrix(x,y,z,rot))
    run()
    this.transform=old
    return this
  }
  put(g:T.BufferGeometry,m:Finish,x=0,y=0,z=0,rot:Point=[0,0,0],wear=1){
    const mt=this.transform.clone().multiply(matrix(x,y,z,rot))
    const nm=new T.Matrix3().getNormalMatrix(mt)
    const a=g.getAttribute('position'),b=g.getAttribute('normal')
    const c=color(m[0]),start=this.ps.length/3
    for(let i=0;i<a.count;i++){
      temp.fromBufferAttribute(a,i);n.fromBufferAttribute(b,i)
      const ax=abs(n.x),ay=abs(n.y),az=abs(n.z)
      let edge=Math.sqrt(1-max(ax,ay,az))
      temp.applyMatrix4(mt);n.applyMatrix3(nm).normalize()
      let sx=abs(n.x),sy=abs(n.y),sz=abs(n.z)
      this.uv.push(sx>sy&&sx>sz?temp.z:temp.x,sy>sx&&sy>sz?temp.z:temp.y,edge*wear)
      this.ps.push(temp.x,temp.y,temp.z);this.ns.push(n.x,n.y,n.z)
      this.av.push(c.x,c.y,c.z,m[1])
    }
    if(g.index){for(let i=0;i<g.index.count;i++)this.ix.push(start+g.index.getX(i))}
    else {for(let i=0;i<a.count;i++)this.ix.push(start+i)}
    return this
  }
  box(m:Finish,x:number,y:number,z:number,w:number,h:number,d:number,bevel=0,rot:Point=[0,0,0],smooth=1){
    const geom=bevel>0? new RoundedBoxGeometry(w,h,d,smooth,bevel):new T.BoxGeometry(w,h,d)
    return this.put(geom,m,x,y,z,rot)
  }
  cylinder(m:Finish,x:number,y:number,z:number,r:number,h:number,axis:Axis='y',bevel=0,steps=32,r2=r){
    if(!bevel) return this.put(new T.CylinderGeometry(r2,r,h,steps),m,x,y,z,AX[axis],0.1)
    const b=min(bevel,h*.47,r*.47,r2*.47),e=h/2
    return this.lathe(m,x,y,z,[[0,-e],[r-b,-e],[r-b*.26,-e+b*.26],[r,-e+b],[r2,e-b],[r2-b*.26,e-b*.26],[r2-b,e],[0,e]],axis,steps)
  }
  lathe(m:Finish,x:number,y:number,z:number,profile:[number,number][],axis:Axis='y',steps=48){
    return this.put(new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a,b)),steps),m,x,y,z,AX[axis],.25)
  }
  ring(m:Finish,x:number,y:number,z:number,r:number,th:number,axis:Axis='z',steps=48,turn=TAU){
    const rot:Point=axis==='x'?[0,PI/2,0]:axis==='y'?[-PI/2,0,0]:[0,0,0]
    return this.put(new T.TorusGeometry(r,th,8,steps,turn),m,x,y,z,rot,.15)
  }
  ball(m:Finish,x:number,y:number,z:number,r:number,scale:Point=[1,1,1],steps=16){
    const g=new T.SphereGeometry(r,steps,Math.ceil(steps*.75));g.scale(...scale)
    return this.put(g,m,x,y,z,[0,0,0],.15)
  }
  bar(m:Finish,a:Point,b:Point,r:number,steps=12,r2=r){
    const start=v(...a),end=v(...b),dif=end.clone().sub(start),mid=start.add(end).multiplyScalar(.5)
    const g=new T.CylinderGeometry(r2,r,dif.length(),steps)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(v(0,1,0),dif.normalize()))
    return this.put(g,m,mid.x,mid.y,mid.z,[0,0,0],.15)
  }
  pipe(m:Finish,pts:Point[],r:number,steps=24,closed=false){
    const path=new T.CatmullRomCurve3(pts.map(p=>v(...p)),closed)
    return this.put(new T.TubeGeometry(path,steps,r,8,closed),m,0,0,0,[0,0,0],.14)
  }
  plate(m:Finish,shape:T.Shape,x:number,y:number,z:number,depth:number,bevel=.01,rot:Point=[0,0,0],div=12){
    const g=new T.ExtrudeGeometry(shape,{depth,curveSegments:div,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1})
    g.translate(0,0,-depth/2)
    return this.put(g,m,x,y,z,rot,.32)
  }
  screw(x:number,y:number,z:number,r:number,axis:Axis='y',m:Finish=M.gilt,slot=(x+y)*12+z){
    this.go(x,y,z,AX[axis],()=>{
      this.cylinder(M.black,0,-r*.025,0,r*1.19,r*.1,'y',0,16)
      this.cylinder(m,0,r*.08,0,r,r*.3,'y',r*.13,16)
      this.box(M.dark,0,r*.231,0,r*1.82,.002,r*.19,0,[0,slot,0])
    })
    return this
  }
  bolt(x:number,y:number,z:number,r:number,axis:Axis='z',m:Finish=M.brass){
    this.go(x,y,z,AX[axis],()=>{
      this.cylinder(M.iron,0,0,0,r*1.24,r*.14,'y',0,18)
      this.cylinder(m,0,r*.32,0,r,r*.57,'y',r*.08,6)
      this.cylinder(M.steel,0,r*.61,0,r*.51,r*.10,'y',0,12)
    })
    return this
  }
  gear(m:Finish,x:number,y:number,z:number,r:number,d:number,count:number,hub=.5,axis:Axis='z'){
    const shape=new T.Shape()
    const step=TAU/count,h=r*step*.30
    for(let i=0;i<count;i++){
      for(const [phase,dh] of [[0,0],[.17,.04],[.32,.98],[.65,.98],[.8,.05]]){
        const a=(i+phase)*step,rr=r-h*(1-dh)
        if(!i&&!phase)shape.moveTo(rr*cos(a),rr*sin(a));else shape.lineTo(rr*cos(a),rr*sin(a))
      }
    }
    shape.closePath()
    const hole=new T.Path()
    hole.absarc(0,0,r*hub,0,TAU,true);shape.holes.push(hole)
    const rot:Point=axis==='x'?[0,PI/2,0]:axis==='y'?[-PI/2,0,0]:[0,0,0]
    return this.plate(m,shape,x,y,z,d,.004,rot,16)
  }
  geometry(){
    const g=new T.BufferGeometry()
    const set=(name:string,a:number[],size:number)=>g.setAttribute(name,new T.Float32BufferAttribute(a,size))
    set('position',this.ps,3);set('normal',this.ns,3);set('alloy',this.av,4);set('grain',this.uv,3)
    g.setIndex(this.ix)
    this.ps=[];this.ns=[];this.av=[];this.uv=[];this.ix=[]
    return g
  }
  cast(parent:T.Object3D,mat:T.Material,name='cast'){
    const mesh=new T.Mesh(this.geometry(),mat)
    mesh.name=name;parent.add(mesh)
    return mesh
  }
}

