import {createHash} from 'node:crypto'
import {createReadStream,createWriteStream} from 'node:fs'
import {mkdir,mkdtemp,readFile,writeFile,rename,rm,stat} from 'node:fs/promises'
import {join,dirname} from 'node:path'
import {Readable,Transform} from 'node:stream'
import {pipeline} from 'node:stream/promises'
import yauzl from 'yauzl'

const MAX_WAR=512*1024*1024, MAX_UNPACKED=2*1024*1024*1024
export function safeEntry(name){
  if(typeof name!=='string'||!name||name.startsWith('/')||/[\\:\x00-\x1f]/.test(name))throw Error('Invalid archive entry.')
  const parts=name.replace(/\/$/,'').split('/')
  if(parts.some(p=>!p||p==='.'||p==='..'||/[ .]$/.test(p)||/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(p)))throw Error('Invalid archive entry.')
  return parts
}
async function extract(archive,dest,signal){
  await mkdir(dest)
  const zip=await new Promise((ok,no)=>yauzl.open(archive,{lazyEntries:true,autoClose:true,validateEntrySizes:true,strictFileNames:true},(e,z)=>e?no(e):ok(z)))
  await new Promise((ok,no)=>{
    let total=0,count=0,finished=false;const seen=new Set()
    function finish(e){if(finished)return;finished=true;if(e){zip.close();no(e)}else ok()}
    zip.on('error',finish);zip.on('end',()=>finish())
    zip.on('entry',entry=>{void (async()=>{
      signal.throwIfAborted()
      const parts=safeEntry(entry.fileName),key=parts.join('/').toLowerCase()
      if(seen.has(key)||++count>50000||(total+=entry.uncompressedSize)>MAX_UNPACKED)throw Error('Archive duplicate or limit exceeded.')
      seen.add(key)
      const mode=(entry.externalFileAttributes>>>16)&0xf000
      if(mode&&mode!==0x8000&&mode!==0x4000)throw Error('Unsupported archive entry type.')
      if(!['WEB-INF','META-INF'].includes(parts[0])){
        const target=join(dest,...parts)
        if(entry.fileName.endsWith('/'))await mkdir(target,{recursive:true})
        else{
          await mkdir(dirname(target),{recursive:true})
          const stream=await new Promise((ok,no)=>zip.openReadStream(entry,(e,s)=>e?no(e):ok(s)))
          await pipeline(stream,createWriteStream(target,{flags:'wx'}),{signal})
        }
      }
      if(!finished)zip.readEntry()
    })().catch(finish)})
    zip.readEntry()
  })
}
export async function downloadPinned(manifest,path,signal){
  let url=new URL(manifest.url)
  for(let i=0;i<6;i++){
    if(url.protocol!=='https:'||!['github.com','release-assets.githubusercontent.com','objects.githubusercontent.com'].includes(url.hostname)||url.username||url.password)throw Error('Unexpected upstream download origin.')
    const response=await fetch(url,{redirect:'manual',signal})
    if([301,302,303,307,308].includes(response.status)){
      const next=response.headers.get('location');await response.body?.cancel()
      if(!next)throw Error('Missing download redirect.')
      url=new URL(next,url);continue
    }
    if(!response.ok||!response.body)throw Error('Engine download HTTP '+response.status)
    let bytes=0
    await pipeline(Readable.fromWeb(response.body),new Transform({transform(chunk,_enc,cb){bytes+=chunk.length;cb(bytes>MAX_WAR?Error('Engine archive too large.'):null,chunk)}}),createWriteStream(path,{flags:'wx'}),{signal})
    return
  }
  throw Error('Too many redirects.')
}
export async function installed(root,manifest){
  try{return (await readFile(join(root,'.verified-sha256'),'utf8')).trim()===manifest.sha256&&(await stat(join(root,'index.html'))).isFile()}catch{return false}
}
export async function provision(cache,manifest,signal,download=downloadPinned){
  if(!/^\d+\.\d+\.\d+$/.test(manifest.version)||!/^[a-f0-9]{64}$/.test(manifest.sha256))throw Error('Invalid pinned engine manifest.')
  const root=join(cache,manifest.version)
  if(await installed(root,manifest))return root
  await mkdir(cache,{recursive:true,mode:0o700})
  const temp=await mkdtemp(join(cache,'.install-'))
  try{
    const war=join(temp,'engine.war'),web=join(temp,'web')
    await download(manifest,war,signal)
    const hash=createHash('sha256')
    for await(const chunk of createReadStream(war,{signal}))hash.update(chunk)
    if(hash.digest('hex')!==manifest.sha256)throw Error('Engine checksum mismatch.')
    await extract(war,web,signal)
    if(!(await stat(join(web,'index.html'))).isFile())throw Error('Engine index missing.')
    await writeFile(join(web,'.verified-sha256'),manifest.sha256,{flag:'wx'})
    signal.throwIfAborted()
    try{await rename(web,root)}catch{if(!await installed(root,manifest))throw Error('Engine cache exists or install failed. Existing files unchanged.')}
    return root
  }finally{await rm(temp,{recursive:true,force:true})}
}
