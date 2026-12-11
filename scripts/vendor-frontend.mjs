// Build-time only: pin the upstream integration bundle without runtime network access.
import {createHash} from 'node:crypto'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
const revision='v32.8.3'
const upstream='https://raw.githubusercontent.com/jgraph/drawio/'+revision+'/src/main/webapp/'
const assets=[
  ['js/integrate.min.js','45c17d64f7bcce55e2f0225aef48b934dff44ae3'],
  ['styles/grapheditor.css','44144a1140d650de1885329173469df6adb38aa6'],
  ['mxgraph/css/common.css','0932d7eb8bffff4059aaf7653a6ade1ecf62b016']
]
function gitHash(bytes){return createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')}
const directory='src/client/generated'
await mkdir(directory,{recursive:true})
const collected=[]
for(const [path,sha] of assets){
  const output=join(directory,path.replaceAll('/','-'))
  let bytes
  try{bytes=await readFile(output);if(gitHash(bytes)!==sha)bytes=null}catch{}
  if(!bytes){
    const response=await fetch(upstream+path,{signal:AbortSignal.timeout(120000)})
    if(!response.ok)throw Error('Upstream download refused: '+path+' HTTP '+response.status)
    bytes=Buffer.from(await response.arrayBuffer())
    if(gitHash(bytes)!==sha)throw Error('Pinned upstream SHA mismatch: '+path)
    await writeFile(output,bytes)
  }
  collected.push(bytes.toString('utf8'))
}
await writeFile(join(directory,'editor-assets.mjs'),
  '// GENERATED FROM PINNED UPSTREAM; DO NOT EDIT OR COMMIT.\n'+
  'export const editorScript='+JSON.stringify(collected[0])+';\n'+
  'export const editorCSS='+JSON.stringify(collected[1]+'\n'+collected[2])+';\n')
console.log('Verified and generated pinned frontend editor '+revision)
