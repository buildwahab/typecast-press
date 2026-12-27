import { build } from 'esbuild'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const rd = p=>readFile(p,'utf8')
const fonts = [
 ['Anton','anton',400], ['Bodoni','bodoni-moda',900], ['Bevan','bevan',400],
 ['Plex','ibm-plex-mono',500], ['DM','dm-sans',500], ['DM','dm-sans',700]
]
let css=''
for(const [family,id,w] of fonts) {
 const bin=await readFile('node_modules/@fontsource/'+id+'/files/'+id+'-latin-'+w+'-normal.woff2')
 css+='@font-face{font-family:'+family+';font-weight:'+w+';font-display:swap;src:url(data:font/woff2;base64,'+bin.toString('base64')+') format("woff2")}\n'
}
css+=await rd('src/style.css')
let licences=await rd('node_modules/three/LICENSE')
for(const id of new Set(fonts.map(x=>x[1]))) licences+='\n\n'+id+'\n'+await rd('node_modules/@fontsource/'+id+'/LICENSE')
const snippets=await Promise.all([
 ['case','const source=v(spec.x', '    })'],
 ['press','this.roll.position.z=z','\n    }'],
 ['kinematics','const b=Math.atan2(cy,cx)','  return {rocker'],
 ['cycle','const first=t>=line.pull+TOUCH','  const lift=']
].map(async ([file,start,end])=>{
 const text=await rd('src/'+file+'.ts')
 const at=text.indexOf(start),stop=text.indexOf(end,at+start.length)
 if(at<0||stop<0)throw Error('Invalid source excerpt in '+file)
 return '// '+file+'.ts\n'+text.slice(at,stop).replace(/\n +/g,'\n').trim()
}))
const js=await build({define:{MECHANISM_CODE:JSON.stringify(snippets)},entryPoints:['src/main.ts'],bundle:true,format:'iife',platform:'browser',write:false,target:'es2020',minify:true,legalComments:'inline',charset:'utf8'})
let html=(await rd('src/index.html')).replace('/*STYLE*/',()=>css).replace('/*SCRIPT*/',()=>js.outputFiles[0].text.replaceAll(/<\/script/gi,'<\\/script')).replace('/*NOTICES*/',()=>licences.replaceAll('&','&amp;').replaceAll('<','&lt;'))
await mkdir('build',{recursive:true})
await writeFile('build/TYPECAST.html',html)
await writeFile('build/NOTICES.txt',licences)
console.log('TYPECAST standalone built', Buffer.byteLength(html),'bytes')
