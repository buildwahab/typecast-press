import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
await mkdir('qa',{recursive:true})
await build({stdin:{contents:`
  export * from './src/kinematics'
  export * from './src/cycle'
  export * from './src/type'
  export * from './src/foley'
`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',outfile:'qa/mechanics.mjs'})
const m=await import(pathToFileURL(resolve('qa/mechanics.mjs')))
const {linkage,FROM,MEET,ROD,THROW,ARM,HINGE,SHAFT,FACE,OPEN,CASE,MAXLINE,compose,factory,
  cycle,timeline,TOUCH,HOLD,TURN,clean,foley}=m
let worst=0,placements=0,times=0,links=0,jobs=0
for(let i=0;i<=8192;i++){
  const phase=FROM-i/8192*(2*Math.PI)
  const state=linkage(phase)
  const rocker=Math.hypot(state.barX-HINGE,state.barY-FACE)
  const crank=Math.hypot(state.pinX-SHAFT,state.pinY-FACE)
  const rod=Math.hypot(state.barX-state.pinX,state.barY-state.pinY)
  worst=Math.max(worst,Math.abs(rocker-ARM),Math.abs(crank-THROW),Math.abs(rod-ROD))
  assert.ok(state.platen<=-OPEN+1e-11&&state.platen>=-Math.PI-1e-11)
  links++
}
assert.ok(worst<1e-10)
assert.ok(Math.abs(linkage(FROM).platen+OPEN)<1e-12)
assert.ok(Math.abs(linkage(MEET).platen+Math.PI)<1e-12)
assert.equal(CASE.length,48)
assert.equal(clean('hello é✶\nTake♥\n3').value,'HELLO E\nTAKE♥')
assert.equal(clean('ABCDEFGHIJKLMNOPQRSTUVWXYZ').value.length,14)
for(const face of [0,1,2])for(const layout of [0,1,2])for(const tracking of [-3,0,8]){
  for(const c of CASE)for(const text of [c,c.repeat(14),c+'\n'+c.repeat(14),'WWWWWWWWWWWWWW\n'+c]){
    const r={...factory(),text,face,layout,tracking}
    const sorts=compose(r)
    assert.equal(sorts.length,text.replaceAll('\n','').length)
    for(const [i,s] of sorts.entries()){
      assert.ok(s.width>.012 && s.height>0 && Number.isFinite(s.z))
      assert.ok(Math.abs(s.x)+s.width/2<2.68)
      assert.ok(Math.abs(s.z)+s.height/2<1.72)
      if(i>0){
        const prev=sorts[i-1]
        if(prev.line===s.line)assert.ok(s.x-prev.x-(s.width+prev.width)/2>-.0001)
        else assert.ok(s.z-prev.z-(s.height+prev.height)/2>-.0001)
      }
      placements++
    }
    jobs++
  }
}
for(const n of [1,2,7,14,28])for(const duo of [false,true]){
  const line=timeline(n,duo)
  for(let t=0;t<line.end;t+=.017){
    const a=cycle(line,t)
    for(const k of ['change','count','force','lift','crank','progress','passes'])assert.ok(Number.isFinite(a[k]),k+' was nonfinite')
    assert.ok(Number.isFinite(a.roll.z)&&Number.isFinite(a.roll.front))
    if(a.stage!=='set')assert.equal(a.count,n)
    if(a.stage==='pull'||a.stage==='strike')assert.ok(Math.abs(a.roll.z-m.HOME)<1e-5)
    if(a.passes>0)assert.ok(t>=line.pull+TOUCH)
    if(a.passes>1)assert.ok(duo&&t>=line.strike+TOUCH)
    times++
  }
  assert.equal(cycle(line,line.pull+TOUCH-.001).passes,0)
  assert.equal(cycle(line,line.pull+TOUCH+.001).passes,1)
  assert.equal(cycle(line,line.end).passes,duo?2:1)
  assert.equal(cycle(line,line.end).stage,'done')
  assert.equal(cycle(line,0).passes,0)
}
let rangeChecks=0
for(let n=1;n<=28;n++)for(const duo of [false,true]){
  const line=timeline(n,duo)
  for(const segment of line.segments){
    const rounded=Number(segment.start.toPrecision(15))
    assert.equal(cycle(line,rounded).stage,segment.stage)
    assert.equal(cycle(line,Math.max(0,segment.start-1e-10)).stage,segment.stage)
    rangeChecks+=2
  }
}
const line=timeline(7,true)
const audio=foley(line,67)
const repeat=foley(line,67)
let power=0,peak=0
for(let i=0;i<audio.length;i++){
 assert.ok(Number.isFinite(audio[i])&&audio[i]===repeat[i])
 peak=Math.max(peak,Math.abs(audio[i]));power+=audio[i]*audio[i]
}
const rms=Math.sqrt(power/audio.length)
assert.ok(peak<=1 && peak>.15&&rms>.002)
const report={rangeChecks,links,worstDistanceError:worst,jobs,placements,sampledPoses:times,audioSamples:audio.length,audioPeak:peak,audioRms:rms}
await writeFile('qa/geometry-audit.json',JSON.stringify(report,null,2))
console.log('Numerical checks passed',report)
