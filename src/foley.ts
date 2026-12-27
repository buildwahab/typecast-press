import {PI,TAU,clamp,cos,sin,seed} from './lib'
import {TOUCH,HOLD,ROLL_TIME,TURN,type Timeline} from './cycle'
// Contact sounds, not a score. Each impact excites a few quickly decaying,
// inharmonic modes plus a burst of filtered surface noise.
export const SAMPLE_RATE=24000
export function foley(line:Timeline,pressure:number){
  const random=seed(88041)
  const buf=new Float32Array(Math.ceil((line.end+.21)*SAMPLE_RATE))
  const noise=()=>random()*2-1
  function hit(t:number,power:number,hz:number,duration:number,hard=.47){
    const offset=Math.floor(t*SAMPLE_RATE)
    const len=Math.ceil(duration*SAMPLE_RATE)
    const f=TAU*hz/SAMPLE_RATE
    let low=0
    for(let j=0;j<len&&offset+j<buf.length;j++){
      const a=j/len,x=f*j
      const impulse=noise()
      low+=.33*(impulse-low)
      const grit=(impulse-low)*Math.exp(-a*32)*.68
      const modes=sin(x)*.64+sin(x*2.437)*.27+sin(x*4.109)*.12
      buf[offset+j]+=power*(hard*grit+(1-hard*.5)*(low*.51+modes*.502)*Math.exp(-a*6.5))*Math.min(j/6,1)
    }
  }
  function friction(t:number,duration:number,power:number,bright:number,pulses:number){
    const off=Math.round(t*SAMPLE_RATE),n=Math.round(duration*SAMPLE_RATE)
    let lo=0,fast=0
    for(let j=0;j<n&&off+j<buf.length;j++){
      const phase=j/n
      const velocity=Math.max(0,sin(PI*phase))
      const source=noise()
      lo+=.024*(source-lo)
      fast+=bright*(source-fast)
      const chatter=pulses?(.647+.353*Math.pow(.5+.5*cos((1-cos(PI*phase))*pulses*PI),4)):1
      buf[off+j]+=(fast-lo*.76)*velocity*power*chatter
    }
  }
  // Ratchets and the magnetic pickup returning to the next well.
  hit(.012,.29,296,.091,.511)
  for(let i=0;i<line.n;i++){
    const dt=line.period,t=line.at+i*dt
    friction(t,dt*.216,.086,.12,11)
    hit(t+dt*.282,.228,634+random()*94,.081)
    hit(t+dt*.332,.099,1480+random()*160,.043,.748)
    friction(t+dt*.33,dt*.529,.121,.112,27)
    hit(t+dt*.856,.51,277+random()*51,.138,.477)
    hit(t+dt*.875,.35,811+random()*121,.094,.619)
    hit(t+dt*.917,.18,1498+random()*127,.061,.49)
  }
  hit(line.ink-.239,.427,213,.169)
  hit(line.ink-.182,.242,575,.119,.66)
  for(const t of [line.ink,line.spot]){
    if(!Number.isFinite(t))continue
    hit(t+.129,.319,199,.124)
    friction(t+.129,1.064,.353,.072,48)
    friction(t+.178,.924,.078,.463,28)
    hit(t+1.171,.329,211,.129)
    hit(t+1.238,.162,581,.108)
    friction(t+1.231,.954,.301,.095,48)
    friction(t+1.334,.822,.072,.428,32)
    hit(t+2.119,.52,149,.204,.331)
    hit(t+2.174,.199,437,.077)
  }
  for(const t of [line.pull,line.strike]){
    if(!Number.isFinite(t))continue
    friction(t,TOUCH,.237,.078,24)
    for(let j=0;j<11;j++){
      const phase=Math.acos(1-2*(j+.51)/11)/PI
      hit(t+phase*TOUCH,.066+random()*.088,343+random()*42,.082,.72)
    }
    hit(t+TOUCH-.116,.278,194,.186,.292)
    hit(t+TOUCH-.036,.415,95,.218,.48)
    hit(t+TOUCH,.789+pressure*.0016,58,.396,.092)
    hit(t+TOUCH+.015,.472,149,.266,.29)
    hit(t+TOUCH+.061,.183,422,.188,.43)
    hit(t+TOUCH+HOLD,.289,242,.141,.591)
    friction(t+TOUCH+HOLD,.639,.156,.256,0)
    friction(t+TOUCH+HOLD,1.19,.301,.047,22)
    hit(t+TURN-.081,.31,133,.177,.396)
    hit(t+TURN-.031,.195,374,.147)
  }
  if(line.duo){
    hit(line.register+.217,.176,635,.147)
    friction(line.register+1.047,1.073,.218,.201,11)
    hit(line.register+1.076,.198,480,.104)
    hit(line.register+2.074,.353,219,.157)
    hit(line.register+2.134,.301,562,.158,.59)
  }
  hit(line.deliver+.046,.243,591,.132,.711)
  friction(line.deliver+.059,.362,.186,.48,0)
  friction(line.deliver+.194,1.252,.143,.356,0)
  friction(line.deliver+.79,.709,.099,.504,0)
  // Short, unequal wooden enclosure reflections.
  for(let i=buf.length-1;i>=0;i--){
    const blend=buf[i]+(buf[i-401]||0)*.201+(buf[i-749]||0)*.112+(buf[i-1343]||0)*.066
    buf[i]=Math.tanh(blend*1.248)*.867
  }
  return buf
}
export class Acoustics{
  enabled=true
  ctx?:AudioContext
  buffer?:AudioBuffer
  lastClick?:AudioBuffer
  source?:AudioBufferSourceNode
  gain?:GainNode
  start=0
  rate=1
  prime(){
    if(!this.enabled||!window.AudioContext)return
    try{
      if(!this.ctx)this.ctx=new AudioContext({latencyHint:'interactive'})
      if(this.ctx.state==='suspended')void this.ctx.resume().catch(()=>{})
    }catch{this.enabled=false}
  }
  dirty(){this.hush();this.buffer=undefined}
  hush(){
    if(this.source&&this.ctx){
      const when=this.ctx.currentTime
      this.gain?.gain.setTargetAtTime(0,when,.005)
      try{this.source.stop(when+.026)}catch{}
      this.source=undefined
    }
  }
  load(line:Timeline,pressure:number){
    if(!this.ctx||this.buffer)return
    const data=foley(line,pressure)
    const b=this.ctx.createBuffer(1,data.length,SAMPLE_RATE)
    b.getChannelData(0).set(data)
    this.buffer=b
  }
  play(line:Timeline,pressure:number,time:number,rate:number){
    if(!this.enabled||!this.ctx)return
    this.hush()
    this.load(line,pressure)
    const ctx=this.ctx
    const voice=this.source=ctx.createBufferSource()
    const gain=this.gain=ctx.createGain();voice.buffer=this.buffer!
    voice.playbackRate.value=this.rate=rate
    voice.connect(gain);gain.connect(ctx.destination)
    gain.gain.setValueAtTime(.001,ctx.currentTime);gain.gain.linearRampToValueAtTime(1,ctx.currentTime+.007)
    this.start=ctx.currentTime-time/rate
    voice.start(0,time)
  }
  sync(line:Timeline,pressure:number,time:number,rate:number){
    if(this.ctx&&this.source&&Math.abs(time-(this.ctx.currentTime-this.start)*rate)>.32){
      this.play(line,pressure,time,rate)
    }
  }
  click(strength=.29,hz=431){
    if(!this.ctx||!this.enabled)return
    const c=this.ctx,n=3008,b=c.createBuffer(1,n,SAMPLE_RATE),out=b.getChannelData(0)
    const rand=seed(9284)
    for(let i=0;i<n;i++){
      const a=i/n,x=TAU*hz*i/SAMPLE_RATE
      out[i]=strength*Math.exp(-a*8)*(.48*sin(x)+.21*sin(x*3.47)+.41*(rand()-.5))
    }
    this.lastClick=b
    const src=c.createBufferSource();src.buffer=b;src.connect(c.destination);src.start()
  }
}
