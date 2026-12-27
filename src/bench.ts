import * as T from 'three'
import {PI,TAU,v,group,seed,canvas,sin,cos,rgba} from './lib'
import {M,Forge,type Finish} from './forge'
import {raise,INKS,factory} from './type'
import {Workshop} from './surface'
import {swatch} from './print'

const STEEL:Finish=[0x514d46,3], BRONZE:Finish=[0xae6e31,2], LINEN:Finish=[0xbda37b,6]
function inkpot(f:Forge,r:number,color:number,opened:boolean){
  const s=r/.74
  f.lathe(M.iron,0,0,0,[[0,0],[r*.91,0],[r,.04],[r,.099],[r*.97,.116],[r*.97,.61*s],[r,.647*s],[r,.687*s],[r*.906,.701*s],[r*.89,.623*s],[r*.89,.526*s],[0,.526*s]],'y',36)
  f.cylinder([color,1],0,.36*s,0,r*.977,.354*s,'y',0,36)
  f.ring(BRONZE,0,.184*s,0,r*.981,.012,'y',36)
  f.ring(BRONZE,0,.541*s,0,r*.981,.012,'y',36)
  f.ring(M.gilt,0,.68*s,0,r*.967,.021,'y',44)
  if(opened){
    f.cylinder([color,1],0,.586*s,0,r*.915,.09*s,'y',.013,40)
    f.ring([color,1],0,.636*s,0,r*.846,.027,'y',36,4.4)
    f.ring([color,1],0,.636*s,0,r*.795,.014,'y',36,3.4)
    f.ring([color,1],0,.636*s,0,r*.759,.008,'y',36,2.4)
  }else{
    f.cylinder(M.bronze,0,.695*s,0,r*1.018,.141,'y',.021,48)
    f.cylinder(M.black,0,.766*s,0,r*.924,.047,'y',.019,48)
    f.ring(M.gilt,0,.791*s,0,r*.813,.011,'y',48)
  }
}
function folios(f:Forge,qty:number,w:number,d:number,rng:()=>number){
  for(let i=0;i<qty;i++){
    const tone:Finish=i%2?[0xb49365,0]:[0xc7ab7f,0]
    f.box(tone,rng()*.11,(i+.5)*.044,rng()*.13,w,.043,d,0,[0,rng()*.057-.03,0])
  }
}
function loupe(f:Forge){
  f.lathe(BRONZE,0,.008,0,[[.67,0],[.681,.114],[.669,.142],[.596,.149],[.581,.117],[.589,0],[.67,0]],'y',48)
  f.ring(M.gilt,0,.149,0,.674,.022,'y',48)
  f.ring(M.iron,0,.11,0,.602,.023,'y',48)
  f.bar(M.brass,[0,.077,.607],[0,.077,1.113],.089)
  f.lathe(M.ebony,0,.127,1.009,[[0,0],[.114,0],[.155,.118],[.138,.201],[.131,.219],[.141,1.057],[.167,1.118],[.162,1.194],[.091,1.23],[0,1.24]],'z',24)
  f.cylinder(M.brass,0,.124,1.075,.157,.16,'z',.012)
  f.cylinder(M.brass,0,.124,2.123,.166,.047,'z',.007)
}
function pencils(f:Forge){
  const pallet=[M.oxblood,M.black,M.oak]
  for(let i=0;i<3;i++){
    f.go(0,.086,-i*.221,[0,.031*i,0],()=>{
      f.cylinder(pallet[i],i*.318,0,0,.087,3.885,'x',0,6)
      f.cylinder(M.oak,2.093+i*.318,0,0,.087,.303,'x',0,6,.014)
      f.cylinder(M.black,2.264+i*.318,0,0,.017,.071,'x',0,7,.004)
      f.cylinder(M.brass,-1.831+i*.318,0,0,.091,.221,'x',.014,12)
    })
  }
}
function notes(){
  const c=canvas(840,560)
  c.fillStyle='#d6bd8c';c.fillRect(0,0,840,560)
  c.fillStyle='#44331e';c.font='900 73px Bodoni,serif';c.fillText('Specimens',41,106)
  c.fillRect(40,124,752,4);c.fillRect(40,136,752,1)
  const rows=['ABCDEFGHIJKLMNOPQRSTUVWXYZ','1234567890  &  INC.  /  01234','ABCDEFGH   PICA   48  pt','abcdefghijklmnopqrstuvwxyz','BOOK  &  DISPLAY     NO. 7']
  for(let i=0;i<rows.length;i++){
    c.font=i===0||i===4?'900 41px Bodoni,serif':i===1?'400 38px Anton,sans-serif':'400 33px Bevan,serif'
    c.fillText(rows[i],46,202+i*69,738)
  }
  c.fillRect(40,520,752,3)
  return c.canvas
}
function label(text:string,col:number){
  const c=canvas(360,360);c.translate(180,180)
  c.fillStyle='#d9bc83';c.beginPath();c.arc(0,0,177,0,TAU);c.fill()
  c.strokeStyle='#362011';c.lineWidth=4;c.beginPath();c.arc(0,0,163,0,TAU);c.stroke()
  c.fillStyle='#352415';c.textAlign='center'
  c.font='900 40px Bodoni,serif';c.fillText('TYPECAST',0,-68,247)
  c.fillStyle=rgba(col);c.font='400 71px Anton,sans-serif';c.fillText(text.toUpperCase(),0,32,288)
  c.fillStyle='#3b291c';c.font='500 23px Plex,monospace';c.fillText('PRINTING INK',0,89)
  return c.canvas
}
export function workshopBench(w:Workshop){
  const root=group(w.scene);root.name='Composing bench'
  const rng=seed(49671),f=new Forge()
  const paper=group(root,8.642,0,-.464)
  paper.rotation.y=-.297
  folios(f,6,3.901,5.23,rng)
  f.cast(paper,w.metal,'Folios')
  const notesheet=w.decal(paper,notes(),0,.269,0,4.996,3.552)
  notesheet.rotation.z=PI*.5
  f.go(.04,.273,.164,[0,.625,0],()=>loupe(f))
  f.cast(paper,w.metal,'Loupe')
  const tray=group(root,-7.053,0,-8.693)
  tray.rotation.y=.144
  folios(f,8,6.102,4.167,rng)
  f.cast(tray,w.metal,'Proof stack')
  const last={...factory(),text:'NO. 07',face:1,layout:1,ink:0,spot:1,stock:2}
  const flyer=w.decal(tray,swatch(last,804),.047,.356,.023,6.084,4.056,-PI/2,.48)
  flyer.rotation.z=.049
  f.go(-7.38,0,1.18,[0,.955,0],()=>pencils(f))
  f.go(7.891,0,-5.162,[0,.047,0],()=>inkpot(f,.737,INKS[1].color,true))
  f.go(9.089,0,-6.514,[0,-.516,0],()=>inkpot(f,.854,INKS[2].color,false))
  f.go(7.041,0,-6.833,[0,.122,0],()=>inkpot(f,.753,INKS[0].color,false))
  w.decal(root,label('Blue',INKS[2].color),9.089,.877,-6.514,1.327,1.327).rotation.z=-.41
  w.decal(root,label('Black',INKS[0].color),7.041,.807,-6.833,1.157,1.157).rotation.z=.364
  f.go(-5.948,0,4.995,[0,.42,0],()=>{
    f.box(BRONZE,0,.021,0,4.986,.079,.581,.028)
    for(let i=0;i<80;i++){
      const len=i%10===0?.396:i%5===0?.271:.144
      f.box(M.dark,(i-40)*.06,.061,-.29+len*.5,.012,.006,len)
    }
  })
  const letters=['T','C','E','R','&','S','A']
  for(let i=0;i<letters.length;i++){
    const x=i<4?-6.128+i*.634:6.848+(i-4)*.683
    const z=i<4?3.572+rng()*1.187:3.916-rng()*.341
    f.go(x,0,z,[0,(rng()-.5)*2,0],()=>{
      f.box(M.iron,0,.123,0,.503,.246,.699,.026)
      f.box(M.lead,0,.27,0,.471,.044,.665,.018)
      raise(f,0,letters[i],.551,0,.314,0,false)
    })
  }
  // A partitioned case in the far spill of the window light.
  f.go(.23,0,-10.666,[0,-.123,0],()=>{
    f.box(M.ebony,0,.306,0,11.238,.646,4.286,.09)
    f.box(M.rose,0,.681,0,11.102,.162,4.114,.042)
    for(let i=0;i<14;i++)for(let j=0;j<4;j++){
      const x=(i-6.5)*.787,z=(j-1.5)*1.013
      f.box(M.black,x,.768,z,.711,.04,.932)
      for(let k=-1;k<2;k++){
        if(rng()<.2)continue
        f.box(M.iron,x+k*.213,.785+rng()*.056,z,.181,.239,.82,0,[0,.106*rng(),0])
      }
    }
  })
  f.cast(root,w.metal,'Tools')
  // Very small skims of old ink on timber.
  const stain=canvas(512,512)
  stain.fillStyle='#351b0f'
  for(let i=0;i<483;i++){
    const a=rng()*TAU,rc=183+38*rng()
    stain.globalAlpha=.11+rng()*.61
    stain.beginPath();stain.arc(256+cos(a)*rc,256+sin(a)*rc,.41+rng()**4*6.41,0,TAU);stain.fill()
  }
  for(const [x,z,r] of [[6.9,-3.758,1.73],[-6.521,-.551,1.647],[-6.804,-.492,1.516]]){
    w.decal(root,stain.canvas,x,-.012,z,r,r)
  }
  return root
}
