import * as T from 'three'
import {v,canvas} from './lib'
import {drawPlate} from './art'
import {PX,W,H,type Recipe} from './type'
import type {Slug} from './case'
import type {Pose} from './cycle'

type PlateMap={spot:boolean;affine:[number,number,number,number,number,number]}
export interface Contact{
  paths:Path2D[]
  plates:PlateMap[]
  blocks:number
  triangles:number
  pass:number
  color:number
  pressure:number
  height:number
  firstFace:number[]
  mirrored:number[]
}
// A contact is an immutable geometric record of one actual pull. Every vertex of
// every raised face is projected through the current sheet's inverse transform.
// The mask contains no text and never needs a font or a camera.
export function takeContact(card:T.Mesh,slugs:Slug[],plates:T.Mesh[],pose:Pose,ink:T.Vector3,pressure:number):Contact{
  card.updateWorldMatrix(true,false)
  const toPaper=card.matrixWorld.clone().invert()
  const record:Contact={paths:[],plates:[],blocks:0,triangles:0,pass:pose.passes,
    color:(Math.round(ink.x*255)<<16)|(Math.round(ink.y*255)<<8)|Math.round(ink.z*255),
    pressure:Math.round(pressure*pose.force),height:0,firstFace:[],mirrored:[]}
  const p=v()
  for(const slug of slugs){
    const mesh=slug.mesh
    mesh.updateWorldMatrix(true,false)
    const relative=toPaper.clone().multiply(mesh.matrixWorld)
    const center=p.set(0,.001,0).applyMatrix4(relative)
    if(!Number.isFinite(center.y))throw new Error('Invalid contact transform')
    if(center.y>.001||center.y<-.023||mesh.position.z>pose.roll.front)continue
    record.height=center.y
    record.firstFace.push(center.x)
    record.mirrored.push(mesh.position.x)
    const geometry=mesh.geometry
    const pos=geometry.getAttribute('position'),finish=geometry.getAttribute('alloy'),idx=geometry.index!
    const path=new Path2D()
    let count=0
    for(let i=0;i<idx.count;i+=3){
      // Only the cap of the metal letter (material family 8) picks up ink.
      if(finish.getW(idx.getX(i))!==8)continue
      for(let j=0;j<3;j++){
        p.fromBufferAttribute(pos,idx.getX(i+j)).applyMatrix4(relative)
        const x=W*.5+p.x*PX,y=H*.5+p.z*PX
        if(!j)path.moveTo(x,y);else path.lineTo(x,y)
      }
      path.closePath();count++
    }
    if(count){record.paths.push(path);record.blocks++;record.triangles+=count}
  }
  // The decorative reliefs are planar woodcut masks. Transfer their exact
  // drawing coordinates via the registered physical placement of each die.
  for(const plate of plates){
    if(plate.name!=='Key relief'&&plate.name!=='Spot relief')continue
    plate.updateWorldMatrix(true,false)
    const relative=toPaper.clone().multiply(plate.matrixWorld)
    p.set(0,0,0).applyMatrix4(relative)
    if(p.y>.001||p.y<-.023)continue
    const el=relative.elements
    const a=el[0],b=el[2],c=-el[4],d=-el[6]
    const tx=W*.5+p.x*PX-a*W*.5-c*H*.5
    const ty=H*.5+p.z*PX-b*W*.5-d*H*.5
    record.plates.push({spot:plate.name==='Spot relief',affine:[a,b,c,d,tx,ty]})
  }
  return record
}
export function transferMask(r:Recipe,width:number,record:Contact,spot:boolean){
  const c=canvas(width,Math.round(width*H/W))
  c.scale(width/W,width/W)
  c.strokeStyle=c.fillStyle='#fff'
  c.lineJoin='round'
  // For one-ink decorated jobs the two reliefs touch at the same time. Keep
  // their cutaways independent while accumulating them on the same stock.
  if(!spot||record.pass>1)for(const path of record.paths)c.fill(path,'nonzero')
  for(const plate of record.plates){
    if(plate.spot!==spot)continue
    c.save();c.transform(...plate.affine);drawPlate(c,r,spot);c.restore()
  }
  return c
}
