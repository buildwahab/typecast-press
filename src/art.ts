import {seed,PI,TAU,clamp,cos,sin,lerp,canvas} from './lib'
import {W,H,compose,trace,glyph,PX,registration,type Recipe} from './type'
type Pen=CanvasRenderingContext2D
type P=[number,number]
function dot(c:Pen,x:number,y:number,r:number){
  c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
}
function poly(c:Pen,points:P[]){
  c.beginPath();c.moveTo(...points[0])
  for(let i=1;i<points.length;i++)c.lineTo(...points[i])
  c.closePath();c.fill()
}
function stroke(c:Pen,points:P[],thick:number){
  c.lineWidth=thick;c.beginPath();c.moveTo(...points[0])
  for(let i=1;i<points.length;i++)c.lineTo(...points[i])
  c.stroke()
}
function slash(c:Pen,x:number,y:number,tx:number,ty:number,width:number){
  const a=Math.atan2(ty-y,tx-x),dx=sin(a)*width*.5,dy=-cos(a)*width*.5
  const mx=lerp(x,tx,.43),my=lerp(y,ty,.43)
  poly(c,[[x,y],[mx-dx,my-dy],[tx,ty],[mx+dx,my+dy]])
}
function star(c:Pen,x:number,y:number,r:number,inner=.26,n=4){
  const pts:P[]=[]
  for(let i=0;i<n*2;i++){const a=i*PI/n;pts.push([x+sin(a)*r*(i%2?inner:1),y-cos(a)*r*(i%2?inner:1)])}
  poly(c,pts)
}
function cut(c:Pen,erase=true){c.globalCompositeOperation=erase?'destination-out':'source-over'}
function pine(c:Pen,x:number,y:number,h:number,random:()=>number){
  const top=y-h
  poly(c,[[x,top],[x-h*.046,y],[x+h*.038,y]])
  for(let i=0;i<13;i++){
    const t=(i+2)/17,level=top+t*h
    for(const sign of [-1,1]){
      const size=sin(t*1.67)*h*(.085+.11*random())
      const right=x+size*sign,low=level+h*(.077+t*.084)*(.66+random()*.55)
      poly(c,[[x,level-h*.1],[right,low],[x+.56*size*sign,low-h*.011],[x+.73*size*sign,low+h*.025],[x,low-.02*h]])
    }
  }
}
function ridge(pts:P[],iterations:number,rough:number,random:()=>number){
  let out=pts
  for(let i=0;i<iterations;i++){
    const q:P[]=[]
    for(let k=1;k<out.length;k++){
      const a=out[k-1],b=out[k],m=lerp(.32,.68,random())
      q.push(a,[lerp(a[0],b[0],m),lerp(a[1],b[1],m)+(random()-.5)*Math.abs(b[0]-a[0])*rough])
    }
    q.push(out[out.length-1]);out=q
  }
  return out
}
function height(pts:P[],x:number){
  for(let j=1;j<pts.length;j++)if(x<=pts[j][0]){
    const a=pts[j-1],b=pts[j]
    return lerp(a[1],b[1],clamp((x-a[0])/(b[0]-a[0])))
  }
  return pts[pts.length-1][1]
}
// The same generated silhouettes cut the sky plate and the key plate.
const RIDGE=ridge([[129,450],[221,372],[278,376],[310,326],[378,266],[406,290],[438,262],
 [475,271],[548,173],[599,223],[612,253],[671,289],[690,274],[761,334],[811,363],
 [858,328],[882,331],[943,268],[970,284],[1058,210],[1078,221],[1119,179],[1180,219],[1235,288],
 [1277,292],[1336,365],[1373,347],[1491,446]],4,.36,seed(368))
function sky(c:Pen){
  const x=810,y=297,r=189,rand=seed(8013)
  dot(c,x,y,r)
  for(let j=-43;j<=43;j++){
    const a=-PI/2+j*.036
    const length=Math.min(644,1/Math.sqrt((cos(a)/693)**2+(sin(a)/248)**2))
    const turn=j%4===0?1:j%2===0?.88:.74
    const end=r+17+(length-r-17)*turn*(.84+rand()*.16)
    const start=r+14+rand()*6
    slash(c,x+start*cos(a),y+start*sin(a),x+end*cos(a),y+end*sin(a),j%4===0?5.8:3.4)
  }
  cut(c)
  for(let j=0;j<11;j++){
    c.fillRect(557,236+j*15,520,2.7+j*.74)
  }
  poly(c,[...RIDGE.map(([a,b])=>[a,b-6] as P),[1510,550],[113,550]])
  cut(c,false)
  for(const [a,b,s] of [[327,183,20],[389,133,13],[1293,185,18],[1240,136,10],[251,266,8],[1375,282,8]]){
    star(c,a,b,s,.20)
  }
  for(const j of [-1,1]){
    slash(c,810+117*j,1004,810+680*j,1004,4.7)
    dot(c,810+90*j,1004,4.1)
    star(c,810+55*j,1004,10.5,.33)
  }
  star(c,810,1004,23,.24,8)
}
function mountains(c:Pen){
  const rand=seed(182)
  c.save()
  c.beginPath();c.rect(112,96,1396,444);c.clip()
  poly(c,[...RIDGE,[1491,475],[130,475]])
  // Etched facets of pale snow, divided into angular slips.
  cut(c)
  const peaks:P[]=[[309,326],[378,266],[438,262],[548,173],[690,274],[943,268],[1058,210],[1119,179],[1277,292],[1373,347]]
  for(const [x,y] of peaks){
    const side=x<810?1:-1
    const len=(440-y)*(.65+.32*rand())
    const lip=(s:number,v:number):P=>[x+len*s*side,y+len*v]
    const snow=[lip(.012,.04),lip(.33,.38),lip(.43,.59),lip(.73,.78),lip(.90,1),
      lip(.43,.68),lip(.5,.83),lip(.13,.51),lip(.17,.69),lip(-.04,.31),lip(-.15,.48),lip(-.081,.26),lip(-.24,.35)]
    poly(c,snow)
    for(let j=0;j<23;j++){
      const top=rand()*.68,off=(rand()-.43)*top*len
      const tx=x+side*off,ty=y+top*len
      const reach=.11+rand()*.49,dir=off>0?side:-side
      slash(c,tx,ty,tx+len*reach*dir*(.37+rand()*.94),ty+len*reach,rand()*6+1.2)
    }
    cut(c,false)
    for(let j=0;j<16;j++){
      const top=.1+rand()*.52,off=(rand()*.43+.13)*top*len
      const tx=x+side*off,ty=y+top*len
      const reach=.12+rand()*.27
      slash(c,tx,ty,tx+len*reach*side*.72,ty+len*reach,rand()*4.4+.8)
    }
    cut(c)
  }
  for(let i=0;i<210;i++){
    const x=181+rand()*1264,y=height(RIDGE,x)+9+rand()*145,l=9+rand()*80
    const dx=x<810?-1:1
    slash(c,x,y,x+dx*l*.88,y+l,1+rand()*2.7)
  }
  cut(c,false)
  // The lake and a pair of ridges beyond the tree line.
  cut(c);c.fillRect(143,427,1321,120);cut(c,false)
  for(let j=0;j<64;j++){
    const x=479+rand()*663,y=431+rand()*96
    slash(c,x-68*rand(),y,x+37+rand()*110,y+(rand()-.5)*3,rand()*4+1)
  }
  for(const side of [1,-1]){
    c.save()
    if(side===-1){c.translate(1620,0);c.scale(-1,1)}
    const pts=ridge([[116,405],[261,373+rand()*24],[384,374],[469,395],[539,396],[685,448+rand()*17],[794,456]],3,.193,rand)
    cut(c)
    stroke(c,pts,12)
    cut(c,false)
    poly(c,[...pts,[744,475],[633,475],[522,490],[130,495]])
    for(let i=0;i<57;i++){
      const x=136+rand()*534
      pine(c,x,height(pts,x)+13,rand()*31+12,rand)
    }
    cut(c)
    for(let i=0;i<59;i++){
      const x=126+rand()*485,y=height(pts,x)+rand()*48+11
      slash(c,x,y,x+21+rand()*112,y+rand()*31,2+rand()*3)
    }
    cut(c,false)
    const front=ridge([[118,423],[242,424],[328,456],[387,463],[518,496],[605,498],[764,527]],3,.139,rand)
    cut(c);stroke(c,front,10);cut(c,false)
    poly(c,[...front,[712,536],[215,535],[120,524]])
    for(let i=0;i<54;i++){
      const x=142+rand()*466
      const size=13+(610-x)*(.017+.14*rand())
      pine(c,x,height(front,x)+8,size,rand)
    }
    for(const [x,h] of [[181,171],[228,118],[315,99],[349,137],[415,73],[475,68]]){
      pine(c,x,height(front,x)+7,h*(.88+.26*rand()),rand)
    }
    cut(c)
    for(let j=0;j<44;j++){
      const x=129+rand()*420,y=height(front,x)+4+rand()*73
      slash(c,x,y,x+16+rand()*69,y+rand()*6,1.2+rand()*3.2)
    }
    cut(c,false);c.restore()
  }
  c.restore()
  for(const [x,y,r] of [[748,217,22],[802,181,28],[873,198,16]]){
    c.beginPath();c.moveTo(x-r,y-r*.44);c.quadraticCurveTo(x-r*.26,y-.28*r,x,y-r*.041)
    c.quadraticCurveTo(x+r*.41,y-r*.52,x+r,y-r*.46)
    c.quadraticCurveTo(x+r*.33,y-r*.29,x,y+r*.22)
    c.quadraticCurveTo(x-r*.33,y-r*.19,x-r,y-r*.44);c.fill()
  }
}
function deco(c:Pen,spot:boolean){
  // Mirrored fan corners, hand-drawn scrolls and paired hairline rules.
  for(const sx of [-1,1])for(const sy of [-1,1]){
    c.save();c.translate(sx<0?W:0,sy<0?H:0);c.scale(sx,sy)
    if(!spot){
      stroke(c,[[60,542],[60,159],[159,60],[811,60]],5.3)
      stroke(c,[[78,542],[78,162],[162,78],[811,78]],2.8)
      stroke(c,[[115,473],[115,258],[258,115],[659,115]],2.7)
      stroke(c,[[132,442],[132,269],[269,132],[631,132]],2.4)
      star(c,115,495,9)
      star(c,678,115,9)
      for(let i=0;i<11;i++){
        const d=15.5*i;dot(c,267+d,155,4.1-i*.24)
      }
      for(let i=0;i<8;i++)dot(c,155,267+i*15.5,3.9-i*.29)
    }else{
      c.save();c.translate(118,118)
      for(let k=1;k<12;k++){
        const a=k/12*PI/2,r=58+Math.sin(a*2)*22
        slash(c,cos(a)*8,sin(a)*8,cos(a)*r,sin(a)*r,6.8)
      }
      c.restore()
      poly(c,[[63,63],[125,63],[63,125]])
      dot(c,110,110,9)
      stroke(c,[[95,248],[95,163],[163,95],[251,95]],5)
      slash(c,195,211,178,228,5)
      for(let k=0;k<3;k++){
        slash(c,706,115+k*13,800-k*19,115+k*13,6.2)
        slash(c,115+k*11,524,115+k*11,490-k*8,5.2)
      }
    }
    c.restore()
  }
  if(spot)for(const i of [-1,1]){
    star(c,810,540+i*403,39,.26,8);star(c,810+i*697,540,22,.29)
  }
}
export function drawType(c:Pen,r:Recipe){
  for(const s of compose(r)){
    c.save();c.translate(W*.5+s.x*PX,H*.5+(s.z+s.baseline)*PX)
    const scale=s.cap*PX/1000
    c.scale(scale,-scale);c.beginPath();trace(glyph(s.face,s.letter),c);c.fill('nonzero');c.restore()
  }
}
export function drawPlate(c:Pen,r:Recipe,spot:boolean){
  if(r.layout===0)spot?sky(c):mountains(c)
  if(r.layout===1)deco(c,spot)
}
export function mask(r:Recipe,w:number,spot:boolean,showType=true,register=true){
  const c=canvas(w,Math.round(w*H/W))
  c.scale(w/W,w/W)
  if(spot&&register){const shift=registration(r);c.translate(shift.x,shift.y)}
  c.fillStyle='#fff';c.strokeStyle='#fff';c.lineJoin='round'
  if(showType&&(!spot||r.layout===2))drawType(c,r)
  drawPlate(c,r,spot)
  return c
}

