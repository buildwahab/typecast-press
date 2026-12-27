import * as T from 'three'
import {PI,v,clamp} from './lib'
import {Studio} from './studio'
import {HINGE,SHAFT,FACE} from './kinematics'

declare const MECHANISM_CODE:string[]
const notes=[
  'The magnetic shoe takes one solid sort from its well. The same block moves to the mirrored position in the chase.',
  'Each pass advances the ink front across the raised faces. The roller turns through its travel divided by its radius.',
  'The crank pin and the rocker form two circles. Their intersection fixes the rod length and the angle of the lid.',
  'The sheet pivots through the type-height plane. Only full contact transfers a separation onto the paper.'
]
export class Drafting{
  enabled=false
  part=0
  line=new T.LineBasicMaterial({color:new T.Color().setRGB(.42,.747,.767),transparent:true,opacity:.629,depthWrite:false})
  focus=new T.LineBasicMaterial({color:new T.Color().setRGB(.997,.765,.417),transparent:true,opacity:.93,depthWrite:false})
  wires=new Map<T.Mesh,T.LineSegments>()
  spots:HTMLButtonElement[]=[]
  constructor(public s:Studio,public labels:HTMLElement){
    for(let i=0;i<4;i++){
      const b=document.createElement('button')
      b.type='button';b.className='hot';b.textContent='0'+(i+1)
      b.setAttribute('aria-label',['Carrier','Roller','Linkage','Platen'][i]+' detail')
      labels.appendChild(b)
      this.spots.push(b)
    }
  }
  switch(on:boolean){
    const {s}=this
    this.enabled=on
    s.w.metal.polygonOffset=on
    s.w.metal.polygonOffsetFactor=1.12
    s.w.metal.polygonOffsetUnits=1
    this.labels.hidden=!on
    s.bench.visible=!on
    s.w.uniforms.blue.value=on?1:0
    if(on)this.update()
    for(const g of this.wires.values())g.visible=on
  }
  update(){
    if(!this.enabled)return
    const s=this.s,w=s.w
    for(const [m,e] of this.wires){
      if(!m.parent){e.geometry.dispose();this.wires.delete(m)}
    }
    const solids:T.Mesh[]=[]
    s.press.root.traverse(o=>{if(o instanceof T.Mesh && (o.material===w.metal||o===s.paper.card))solids.push(o)})
    for(const mesh of solids){
      if(!this.wires.has(mesh)){
        const g=new T.EdgesGeometry(mesh.geometry,23)
        const wire=new T.LineSegments(g,this.line)
        wire.name='Machining edges';wire.layers.set(1)
        wire.renderOrder=3;wire.frustumCulled=false
        const dynamic=mesh===s.paper.card
        if(!dynamic)mesh.add(wire)
        else {g.dispose();continue}
        this.wires.set(mesh,wire)
      }
      const focus=[
        ['Pick rod','Shuttle','Slide','Magnet','Reach','Sort ','Case','Overhead rail'],
        ['Inking roller','Travel'],
        ['Crank','Connecting link','Rocker','Flywheel','Pinion','Countergear'],
        ['Platen','Frisket','Chase furniture','Pressure gauge','Needle']
      ][this.part].some(x=>mesh.name.startsWith(x))
      this.wires.get(mesh)!.material=focus?this.focus:this.line
    }
    document.getElementById('partDesc')!.textContent=notes[this.part]
    document.getElementById('source')!.textContent=MECHANISM_CODE[this.part]
    document.querySelector('#mechanism .jobline')!.lastChild!.textContent='0'+(this.part+1)+' / 04'
    document.querySelectorAll<HTMLButtonElement>('[data-part]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===this.part)))
  }
  paint(){
    if(!this.enabled)return
    const {s}=this
    const p=s.press,t=s.tray
    const anchors=[t.knot.getWorldPosition(v()),p.roll.localToWorld(v(1.833,0,0)),p.grip.getWorldPosition(v()),p.lid.localToWorld(v(-2.231,0,.894))]
    const width=s.el.offsetWidth,h=s.el.offsetHeight
    this.spots.forEach((b,i)=>{
      const a=anchors[i].project(s.w.camera),x=(a.x+1)*width/2,y=(1-a.y)*h/2
      b.style.left=x+'px';b.style.top=y+'px';b.classList.toggle('active',i===this.part)
      b.hidden=x<18||x>width-18||y<.092*h||y>.86*h
    })
    const pad=(x:number)=>x.toFixed(2).padStart(7,' ')
    const readout=[
      'X / Z       '+pad(t.pad.position.x)+' / '+pad(t.pad.position.z)+'\nSORT         '+s.a.count+' of '+s.line.n,
      'POSITION    '+pad(s.a.roll.z)+'\nROTATION    '+pad(p.roll.rotation.x*180/PI)+'°',
      'CRANK       '+pad(((-s.a.crank*180/PI)+360)%360)+'°\nROCKER      '+pad(p.arm.rotation.z*180/PI)+'°',
      'PLATEN      '+pad(-p.lid.rotation.z*180/PI)+'°\nIMPRESSION  '+pad(s.a.force*s.r.pressure)
    ]
    document.getElementById('telemetry')!.textContent=readout[this.part]
  }
}
