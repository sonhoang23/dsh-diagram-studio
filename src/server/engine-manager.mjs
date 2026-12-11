import {createServer} from 'node:http'
import {createReadStream} from 'node:fs'
import {realpath,stat,lstat} from 'node:fs/promises'
import {join,relative,sep,extname} from 'node:path'
import {homedir} from 'node:os'
import {pipeline} from 'node:stream/promises'
import {safeEntry,installed,provision} from './provision.mjs'

const CSP="default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self' blob:; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'none'"
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.xml':'application/xml','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.gif':'image/gif','.webp':'image/webp','.ico':'image/x-icon','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.wasm':'application/wasm','.txt':'text/plain; charset=utf-8','.pdf':'application/pdf'}
export function localParent(origin){
  const u=new URL(origin)
  if(!['http:','https:'].includes(u.protocol)||!['localhost','127.0.0.1','[::1]'].includes(u.hostname)||u.origin!==origin)throw Error('Managed engine requires a local DSH Web browser.')
  return u
}
export class EngineManager {
  constructor(manifest,{cache=join(homedir(),'.dsh','diagram-studio','engine'),download}={}){
    if(!/^\d+\.\d+\.\d+$/.test(manifest.version)||!/^[a-f0-9]{64}$/.test(manifest.sha256))throw Error('Invalid engine manifest.')
    this.manifest=manifest;this.cache=cache;this.root=join(cache,manifest.version);this.download=download;this.abort=new AbortController();this.server=null;this.origin=null;this.parent=null;this.pending=null;this.installPending=null;this.disposed=false
  }
  async status(){return {version:this.manifest.version,installed:await installed(this.root,this.manifest),running:!!this.server?.listening,installing:!!this.installPending||!!this.pending}}
  async ensureInstalled(accept=false){
    if(this.disposed)throw Error('Engine manager disposed.')
    if(await installed(this.root,this.manifest))return this.root
    if(this.installPending)return this.installPending
    if(!accept)throw Error('Engine not installed. Accept upstream evaluation terms first.')
    const task=provision(this.cache,this.manifest,AbortSignal.any([this.abort.signal,AbortSignal.timeout(180000)]),this.download)
    this.installPending=task
    try{return await task}finally{if(this.installPending===task)this.installPending=null}
  }
  async prepare(parentOrigin,accept=false){
    const parent=localParent(parentOrigin)
    if(this.disposed)throw Error('Engine manager disposed.')
    if(this.pending){await this.pending;return this.prepare(parentOrigin,accept)}
    if(this.server?.listening){if(this.parent!==parentOrigin)throw Error('Engine bound to another local DSH origin. Restart DSH or use external mode.');return {url:this.origin+'/',version:this.manifest.version}}
    const task=(async()=>{
      await this.ensureInstalled(accept)
      this.abort.signal.throwIfAborted()
      return this.serve(parent)
    })()
    this.pending=task
    try{return await task}finally{if(this.pending===task)this.pending=null}
  }
  async serve(parent){
    const root=await realpath(this.root)
    const host=parent.hostname==='localhost'?'127.0.0.1':'localhost'
    const server=createServer(async(req,res)=>{
      const reject=code=>{res.writeHead(code,{'cache-control':'no-store'});res.end()}
      try{
        if(!this.origin||req.headers.host!==new URL(this.origin).host||!['GET','HEAD'].includes(req.method))return reject(403)
        const raw=(req.url??'/').split('?')[0]
        if(!raw.startsWith('/')||raw.startsWith('//'))return reject(404)
        const path=decodeURIComponent(raw)
        const parts=path==='/'?['index.html']:safeEntry(path.slice(1))
        if(parts.some(p=>p.startsWith('.'))||['WEB-INF','META-INF'].includes(parts[0]))return reject(404)
        const target=join(root,...parts),actual=await realpath(target),rel=relative(root,actual)
        if(!rel||rel==='..'||rel.startsWith('..'+sep)||!actual.startsWith(root+sep))return reject(403)
        if(!(await lstat(target)).isFile())return reject(404)
        const info=await stat(actual)
        res.writeHead(200,{'content-type':MIME[extname(actual).toLowerCase()]??'application/octet-stream','content-length':String(info.size),'content-security-policy':CSP+'; frame-ancestors '+parent.origin,'referrer-policy':'no-referrer','x-content-type-options':'nosniff','cache-control':'no-cache'})
        if(req.method==='HEAD')res.end();else await pipeline(createReadStream(actual),res)
      }catch{if(!res.headersSent)reject(404);else res.destroy()}
    })
    this.server=server;this.parent=parent.origin
    try{await new Promise((ok,no)=>{server.once('error',no);server.listen(0,host,ok)})}catch(e){this.server=null;throw e}
    if(this.disposed){server.close();throw Error('Engine manager disposed.')}
    this.origin='http://'+host+':'+server.address().port
    server.on('error',()=>{})
    server.unref()
    return {url:this.origin+'/',version:this.manifest.version}
  }
  dispose(){this.disposed=true;this.abort.abort();this.server?.close();this.server?.closeAllConnections();this.server=null;this.origin=null}
}
