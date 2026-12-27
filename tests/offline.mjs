/**
 * Inspect the distributable and the exact font files used by the bundler.
 * Browser tests additionally fail on any HTTP(S) request made by the page.
 */
import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {brotliDecompressSync} from 'node:zlib'
const sha=b=>createHash('sha256').update(b).digest('hex')
const entry=process.env.PRESS_ENTRY||'build/TYPECAST.html'
const html=await readFile(entry,'utf8')
const notices=await readFile('build/NOTICES.txt','utf8')
const deps=JSON.parse(await readFile('package-lock.json','utf8')).packages
const report={bytes:Buffer.byteLength(html),htmlSHA256:sha(html),noticesSHA256:sha(notices),three:deps['node_modules/three'].version,fonts:[]}
assert.ok(html.startsWith('<!doctype html>')||html.startsWith('<!DOCTYPE html>'))
assert.ok(html.includes('<template id="notices">'+notices.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</template>'))
assert.ok(html.includes('The MIT License'))
assert.equal((html.match(/SIL OPEN FONT LICENSE Version 1\.1/g)||[]).length,5)
assert.doesNotMatch(html,/<script\b[^>]*\bsrc\s*=|<(img|video|iframe|link|audio)\b[^>]+(src|href)\s*=\s*["'](?:https?:|\/|\.\/)/i)
const css=html.split('<style>')[1].split('</style>')[0]
assert.doesNotMatch(css,/@import\b|url\(\s*["']?(?:https?:|\/|\.\/)/i)
assert.equal((css.match(/data:font\/woff2;base64,/g)||[]).length,6)
const readName=w=>{
   assert.equal(w.toString('ascii',0,4),'wOF2')
   let at=48
   const size=()=>{
     let c=0
     for(let i=0;i<5;i++){const v=w[at++];c=c*128+(v&127);if(v<128)return c}
     throw Error('Malformed WOFF2 table length')
   }
   let cursor=0,from,to
   for(let i=0;i<w.readUInt16BE(12);i++){
      const f=w[at++],tag=f&63,transform=f>>6
      if(tag===63)at+=4
      const original=size()
      const length=([10,11].includes(tag)?transform===0:transform!==0)?size():original
      if(tag===5){from=cursor;to=cursor+length}
      cursor+=length
   }
   const names=brotliDecompressSync(w.subarray(at,at+w.readUInt32BE(20))).subarray(from,to)
   const start=names.readUInt16BE(4)
   for(let i=0;i<names.readUInt16BE(2);i++){
     const r=6+i*12
     if(names.readUInt16BE(r+6)!==0)continue
     const pos=start+names.readUInt16BE(r+10)
     const text=Buffer.from(names.subarray(pos,pos+names.readUInt16BE(r+8)))
     if(names.readUInt16BE(r)===1)return text.toString('latin1')
     return text.swap16().toString('utf16le')
   }
   throw Error('Missing embedded font notice')
}
for(const [name,weight] of [['anton',400],['bodoni-moda',900],['bevan',400],['ibm-plex-mono',500],['dm-sans',500],['dm-sans',700]]){
   const folder='node_modules/@fontsource/'+name
   const data=await readFile(folder+'/files/'+name+'-latin-'+weight+'-normal.woff2')
   assert.ok(css.includes('data:font/woff2;base64,'+data.toString('base64')))
   const copyright=readName(data)
   assert.ok(copyright.length>18&&copyright.includes('Copyright'))
   const license=await readFile(folder+'/LICENSE','utf8')
   assert.ok(license.includes('SIL OPEN FONT LICENSE Version 1.1'))
   assert.ok(notices.includes(license))
   report.fonts.push({name,weight,version:deps[folder].version,copyright,sha256:sha(data)})
}
const outlines=JSON.parse(await readFile('src/outlines.json','utf8'))
assert.equal(outlines.length,3)
for(const face of outlines)assert.equal(Object.keys(face).length,48)
report.glyphOutlines=outlines.reduce((sum,g)=>sum+Object.keys(g).length,0)
report.outlinesSHA256=sha(await readFile('src/outlines.json'))
await mkdir('qa',{recursive:true})
await writeFile('qa/offline.json',JSON.stringify(report,null,2))
console.log('Offline bundle verified',report.bytes,'bytes',report.fonts.length,'fonts',report.glyphOutlines,'outlines',report.htmlSHA256)
