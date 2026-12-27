/**
 * Optional independent media checks after verify-capture.mjs. Decode actual
 * movie pixels and samples. Compare each frame to its source at 1/10 scale
 * and compare the decoded sound track to the browser's original PCM buffers.
 */
import {execFileSync} from 'node:child_process'
import {readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const dir=resolve(process.env.MOVIE_DIR||'qa/film')
const video=resolve(process.env.MP4||'qa/TYPECAST-demo.mp4')
const meta=JSON.parse(await readFile(dir+'/metadata.json','utf8'))
const audit=JSON.parse(await readFile(dir+'/verification.json','utf8'))
const poses=(await readFile(dir+'/poses.jsonl','utf8')).trim().split('\n').map(row=>JSON.parse(row))
const {fps,frames,rate}=meta
const w=Math.floor(meta.width/10),h=Math.floor(meta.height/10)
const frameBytes=w*h*3
function decode(args){
  return execFileSync('ffmpeg',['-v','error','-xerror','-nostdin','-threads','2','-filter_threads','2',...args,'pipe:1'],{maxBuffer:Math.max(36e6,frameBytes*frames+65536)})
}
function rgb(input,matrix,range){
  return decode([...input,'-an','-vf','scale='+w+':'+h+':flags=area+accurate_rnd+full_chroma_int:in_color_matrix='+matrix+':in_range='+range+':out_range=full,format=rgb24','-threads','2','-f','rawvideo'])
}
const reference=rgb(['-framerate',String(fps),'-start_number','0','-i',dir+'/frame-%04d.jpg'],'bt601','full')
const decoded=rgb(['-i',video],'bt709','tv')
assert.equal(reference.length,frameBytes*frames)
assert.equal(decoded.length,reference.length)
let sum=0,worst=0,worstFrame=-1,travel=0,travelFrame=-1
let liveRenders=0
for(let i=0;i<frames;i++){
   let error=0
   for(let k=i*frameBytes;k<(i+1)*frameBytes;k++)error+=Math.abs(reference[k]-decoded[k])
   error/=frameBytes
   if(error>worst){worst=error;worstFrame=i}
   sum+=error
   if(i>meta.masterStart&&poses[i].t>poses[i-1].t){
     assert.equal(poses[i].exposure-poses[i-1].exposure,1,'Missing browser draw at frame '+i)
     const d=Math.hypot(...poses[i].camera.map((x,k)=>x-poses[i-1].camera[k]))
     if(d>travel){travelFrame=i;travel=d}
     liveRenders++
   }
}
const sourceBuffer=await readFile(dir+'/effects.f32')
const decodedBuffer=decode(['-i',video,'-vn','-ac','1','-ar',String(rate),'-f','f32le'])
const samples=b=>new Float32Array(b.buffer,b.byteOffset,b.byteLength/4)
const a=samples(sourceBuffer),b=samples(decodedBuffer)
assert.ok(Math.abs(a.length-b.length)<rate/fps)
let x=0,y=0,xy=0
for(let i=0;i<Math.min(a.length,b.length);i++){x+=a[i]*a[i];y+=b[i]*b[i];xy+=a[i]*b[i]}
const correlation=xy/Math.sqrt(x*y)
const contacts=audit.atContact.map(contact=>{
   const left=Math.round((contact.seconds-.087)*rate),right=Math.round((contact.seconds+.081)*rate)
   let peak=0,at=0
   for(let i=left;i<right;i++)if(Math.abs(b[i])>peak){peak=Math.abs(b[i]);at=i}
   return {frame:contact.frame,audiblePeak:peak,peakFrameDelta:(at/rate-contact.seconds)*fps}
})
const result={videoSHA256:audit.videoSHA256,comparedFrames:frames,thumbnail:[w,h],
 meanAbsoluteRGBError:sum/frames,maxFrameMeanRGBError:worst,worstFrame,
 liveRenders,maxCameraStep:travel,travelFrame,pcmSampleRate:rate,pcmCorrelation:correlation,contacts}
console.log(JSON.stringify(result,null,2))
assert.ok(worst<7&&sum/frames<3,'Excessive difference from browser frames')
assert.ok(travel<2&&liveRenders>20*fps,'Unexpected discontinuity in the camera motion')
assert.ok(correlation>.95,'Check audio alignment')
for(const c of contacts)assert.ok(c.audiblePeak>.4&&Math.abs(c.peakFrameDelta)<1.5,'Check contact sync')
await writeFile(dir+'/media-check.json',JSON.stringify(result,null,2))
