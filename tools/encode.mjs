/** Encode a completed browser capture. Reuse only that capture's exact
 * original frames and PCM. High-precision chroma conversion avoids systematic
 * rounding toward darker colors on the full-range JPEG to Rec.709 handoff.
 */
import {readFile,stat} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

export async function encodeTake(dir,output){
 const {fps,rate,frames}=JSON.parse(await readFile(dir+'/metadata.json','utf8'))
 const poses=(await readFile(dir+'/poses.jsonl','utf8')).trim().split('\n')
 assert.equal(poses.length,frames)
 assert.equal(JSON.parse(poses.at(-1)).stage,'done')
 assert.equal((await stat(dir+'/effects.f32')).size,4*frames*rate/fps)
 await stat(dir+'/TYPECAST-PRESS-ON.png')
 execFileSync('ffmpeg',['-hide_banner','-v','error','-nostdin','-n','-framerate',String(fps),'-start_number','0','-i',dir+'/frame-%04d.jpg','-ar',String(rate),'-ac','1','-f','f32le','-i',dir+'/effects.f32','-filter_threads','2','-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p','-c:v','libx264','-preset','medium','-threads','3','-crf','16','-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-x264-params','colorprim=bt709:transfer=bt709:colormatrix=bt709','-c:a','aac','-ar','48000','-b:a','144k','-af','volume=3dB','-metadata','title=TYPECAST • Press On','-movflags','+faststart',output],{stdio:'inherit'})
 console.log('Wrote',output)
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  await encodeTake(resolve(process.env.MOVIE_DIR||'qa/film'),resolve(process.env.MP4||'qa/TYPECAST-demo.mp4'))
}
