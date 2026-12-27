/** Verify the recorded take using browser telemetry, original frame hashes,
 * decoded video frames, decoded audio levels and the browser's PNG download.
 */
import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const dir=resolve(process.env.MOVIE_DIR||'qa/film')
const video=resolve(process.env.MP4||'qa/TYPECAST-demo.mp4')
const digest=data=>createHash('sha256').update(data).digest('hex')
const json=async name=>JSON.parse(await readFile(dir+'/'+name,'utf8'))
const meta=await json('metadata.json')
const {masterStart:start,frames,fps}=meta
const rows=(await readFile(dir+'/poses.jsonl','utf8')).trim().split('\n').map(s=>JSON.parse(s))
const sounds=await json('sound-events.json')
assert.equal(rows.length,frames)
assert.equal(rows[0].typed,'WILD TYPE')
assert.equal(rows[23].draft,true)
assert.equal(rows[70].draft,false)
assert.equal(rows[123].typed,'PRESS ON.')
assert.equal(rows[134].typed,'PRESS ON')
assert.equal(digest(await readFile(process.env.PRESS_ENTRY||meta.entry)),meta.sourceID)
const active=rows.slice(start)
let transitions=[],flights=[],steps=[],atContact=[],maxTimeError=0
for(const [i,r] of rows.entries()){
  assert.equal(r.frame,i)
  assert.ok(r.camera.every(Number.isFinite))
  assert.ok([r.crank,r.roller,r.swap,r.pressure].every(Number.isFinite))
  if(i<start)continue
  assert.equal(r.order,'PRESS ON')
  const expected=Math.min(r.finish,(Math.round(i*1000/fps)-Math.round(start*1000/fps))/1000)
  maxTimeError=Math.max(maxTimeError,Math.abs(r.t-expected))
  if(r.stage!==transitions.at(-1)?.stage)transitions.push({stage:r.stage,frame:i,seconds:i/fps})
  if(i>start&&r.t>rows[i-1].t)assert.ok(r.exposure>rows[i-1].exposure,'No draw for frame '+i)
  if(r.lift>=0&&flights.at(-1)!==r.lift)flights.push(r.lift)
  if(steps.at(-1)!==r.blocks)steps.push(r.blocks)
  if(r.impressions>atContact.length)atContact.push({frame:i,seconds:i/fps,pose:r.t,data:r.contact.at(-1)})
}
assert.ok(maxTimeError<.005)
assert.deepEqual(transitions.map(s=>s.stage),['set','ink','pull','register','spot','strike','deliver','done'])
assert.deepEqual(flights,[0,1,2,3,4,5,6])
assert.deepEqual(steps,[0,1,2,3,4,5,6,7])
assert.deepEqual(atContact.map(s=>[s.data.blocks,s.data.plates]),[[7,1],[0,1]])
assert.ok(atContact[0].data.triangles>100)
assert.equal(active.at(-1).playing,false)
assert.equal(active.at(-1).impressions,2)
assert.equal(sounds.filter(s=>s.key==='lastClick').length,10)
assert.equal(sounds.find(s=>s.key==='buffer')?.frame,start)
const audio=await readFile(dir+'/effects.f32')
assert.equal(audio.length,frames/fps*meta.rate*4)
let peak=0
for(let i=0;i<audio.length;i+=4)peak=Math.max(peak,Math.abs(audio.readFloatLE(i)))
assert.ok(peak>.2&&peak<.7)
const frameDigests=[],duplicated=[]
for(let i=0;i<frames;i++){
  const jpeg=await readFile(dir+'/frame-'+String(i).padStart(4,'0')+'.jpg')
  assert.equal(jpeg.readUInt16BE(0),0xffd8)
  assert.equal(jpeg.readUInt16BE(jpeg.length-2),0xffd9)
  const hash=digest(jpeg)
  if(i>start&&rows[i].t>rows[i-1].t&&hash===frameDigests.at(-1))duplicated.push(i)
  frameDigests.push(hash)
}
await writeFile(dir+'/frame-hashes.txt',frameDigests.map((h,i)=>h+'  frame-'+String(i).padStart(4,'0')+'.jpg').join('\n')+'\n')
const image=await readFile(dir+'/TYPECAST-PRESS-ON.png')
assert.equal(image.readUInt32BE(16),3600)
assert.equal(image.readUInt32BE(20),2400)
assert.equal(image.toString('ascii',37,41),'pHYs')
assert.equal(image.readUInt32BE(41),23622)
const png=digest(image)
let matchesDesktop
try{
  const accept=JSON.parse(await readFile(process.env.AUDIT||'qa/acceptance/result.json','utf8'))
  const desktop=accept.projects.find(s=>s.name==='desktop')
  if(desktop&&accept.browser===meta.browser)matchesDesktop=png===desktop.print.sha256
}catch(err){if(err.code!=='ENOENT')throw err}
assert.notEqual(matchesDesktop,false)
const info=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-show_streams','-show_format','-of','json',video],{encoding:'utf8'}))
const stream=info.streams.find(s=>s.codec_type==='video')
const mic=info.streams.find(s=>s.codec_type==='audio')
assert.equal(+stream.nb_read_frames,frames)
assert.equal(stream.codec_name,'h264')
assert.equal(stream.pix_fmt,'yuv420p')
assert.equal(stream.width,meta.width)
assert.equal(stream.height,meta.height)
assert.equal(stream.avg_frame_rate,fps+'/1')
assert.equal(mic.codec_name,'aac')
assert.ok(Math.abs(+info.format.duration-frames/fps)<.05)
const decoded=spawnSync('ffmpeg',['-hide_banner','-nostdin','-xerror','-threads','3','-i',video,'-af','volumedetect','-f','null','-'],{encoding:'utf8'})
assert.equal(decoded.status,0,decoded.stderr.slice(-1200))
const meanDB=Number(decoded.stderr.match(/mean_volume: ([-.\d]+) dB/)?.[1])
const peakDB=Number(decoded.stderr.match(/max_volume: ([-.\d]+) dB/)?.[1])
assert.ok(meanDB>-45&&meanDB<-12)
assert.ok(peakDB<0&&peakDB>-9)
const result={...meta,seconds:+info.format.duration,decodedFrames:+stream.nb_read_frames,codec:stream.codec_name,
 format:stream.pix_fmt,audio:mic.codec_name,sampleRate:+mic.sample_rate,sourcePeak:peak,meanDB,peakDB,transitions,
 flights,steps,atContact,maxTimeError,identicalAdjacentFramesDuringMotion:duplicated,
 printSHA256:png,matchesDesktop,videoSHA256:digest(await readFile(video))}
await writeFile(dir+'/verification.json',JSON.stringify(result,null,2))
console.log(result)
