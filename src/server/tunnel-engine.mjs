import {randomBytes} from 'node:crypto'
import {readFile,realpath,lstat,stat} from 'node:fs/promises'
import {createReadStream} from 'node:fs'
import {join,relative,sep,extname} from 'node:path'
import {pipeline} from 'node:stream/promises'
import {safeEntry} from './provision.mjs'
export const CONTROL='/diagram-studio/tunnel'
export const ASSETS='/diagram-studio/engine-assets'
const TOKEN=/^[a-f0-9]{64}$/
const TTL=8*60*60*1000, MAX_SESSIONS=64
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.xml':'application/xml','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.gif':'image/gif','.webp':'image/webp','.ico':'image/x-icon','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.wasm':'application/wasm','.txt':'text/plain; charset=utf-8','.pdf':'application/pdf','.cur':'image/x-icon'}
function response(res,status,value){res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','x-dds-host':'0.3.1'});res.end(JSON.stringify(value))}
export function parentOrigin(req){
  const origin=req.headers.origin
  if(typeof origin!=='string')throw Error('Browser Origin required.')
  const url=new URL(origin)
  if(url.origin!==origin||url.username||url.password||!['https:','http:'].includes(url.protocol)||url.host!==req.headers.host)throw Error('Same-host DSH browser required.')
  if(url.protocol==='http:'&&!['localhost','127.0.0.1','[::1]'].includes(url.hostname))throw Error('Remote DSH requires HTTPS.')
  if(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')throw Error('Cross-site control denied.')
  return origin
}
export function sandboxCSP(origin,path){
  const asset=origin+path
  return "sandbox allow-scripts allow-downloads; default-src 'none'; script-src "+asset+" 'unsafe-inline' 'unsafe-eval' blob:; style-src "+asset+" 'unsafe-inline'; img-src "+asset+" data: blob:; font-src "+asset+" data:; connect-src "+asset+"; worker-src blob:; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors "+origin
}
export function bridgeScript(origin,nonce){
  // The opaque frame initiates a MessageChannel to the exact parent origin.
  // No wildcard target and no access to parent DOM/storage.
  return '<script>(function(){if(parent===window)return;const origin='+JSON.stringify(origin)+',nonce='+JSON.stringify(nonce)+';const channel=new MessageChannel();channel.port1.onmessage=function(e){if(typeof e.data!=="string"||e.data.length>16777216)return;window.dispatchEvent(new MessageEvent("message",{data:e.data,origin:origin,source:parent}));};parent.postMessage({type:"dds-tunnel-bridge",nonce:nonce},origin,[channel.port2]);})();</script>'
}
export class TunnelEngine {
  constructor(manager,connection,{now=Date.now}={}){this.manager=manager;this.connection=connection;this.now=now;this.sessions=new Map();this.error=null;this.install=null;this.closed=false}
  close(){this.closed=true;this.sessions.clear()}
  prune(){for(const [key,v] of this.sessions)if(v.expires<=this.now())this.sessions.delete(key)}
  issue(origin){
    this.prune()
    if(this.closed||this.sessions.size>=MAX_SESSIONS)throw Error('Too many trial engine sessions.')
    const token=randomBytes(32).toString('hex'),nonce=randomBytes(32).toString('hex')
    this.sessions.set(token,{origin,nonce,expires:this.now()+TTL})
    return {path:ASSETS+'/'+token+'/',nonce,version:this.manager.manifest.version}
  }
  control(){return {kind:'exact',path:CONTROL,handler:async(req,res)=>{
    try{
      if(this.closed||typeof this.connection?.requestRejection!=='function'||this.connection.requestRejection(req)!==undefined)return response(res,403,{ok:false,error:'Forbidden'})
      if(req.method==='GET')return response(res,200,{ok:true,value:{host:'dsh-diagram-studio',version:'0.3.1'}})
      if(req.method!=='POST'||req.headers['content-type']?.split(';')[0]!=='application/json')return response(res,405,{ok:false,error:'POST JSON required'})
      const origin=parentOrigin(req)
      let body='';for await(const chunk of req){body+=String(chunk);if(body.length>1024)return response(res,413,{ok:false,error:'Request too large'})}
      const value=JSON.parse(body),status=await this.manager.status()
      if(value?.action==='open'&&status.installed)return response(res,200,{ok:true,value:this.issue(origin)})
      if(value?.action==='open')return response(res,409,{ok:false,error:'Static editor not installed. Run npm run editor:install -- --accept-evaluation-terms on the DSH host.'})
      if(value?.action==='status')return response(res,200,{ok:true,value:{...status,installing:!!this.install||status.installing,error:this.error}})
      if(value?.action!=='prepare')return response(res,400,{ok:false,error:'Unknown action'})
      if(status.installed)return response(res,200,{ok:true,value:this.issue(origin)})
      if(value.accept!==true)return response(res,400,{ok:false,error:'Accept upstream evaluation terms first.'})
      if(!this.install){this.error=null;this.install=this.manager.ensureInstalled(true).catch(e=>{this.error=String(e.message??e).slice(0,200)}).finally(()=>{this.install=null})}
      return response(res,202,{ok:true,value:{installing:true}})
    }catch(e){return response(res,400,{ok:false,error:String(e.message??e).slice(0,200)})}
  }}}
  assets(){return {kind:'prefix',path:ASSETS,handler:async(req,res)=>{
    const reject=code=>{res.writeHead(code,{'cache-control':'no-store','x-content-type-options':'nosniff'});res.end()}
    try{
      if(this.closed||!['GET','HEAD'].includes(req.method))return reject(403)
      const raw=(req.url??'').split('?')[0]
      if(!raw.startsWith(ASSETS+'/'))return reject(404)
      const tail=raw.slice(ASSETS.length+1),slash=tail.indexOf('/')
      if(slash<0)return reject(404)
      const token=tail.slice(0,slash);if(!TOKEN.test(token))return reject(404)
      this.prune();const session=this.sessions.get(token);if(!session)return reject(404)
      if(req.headers.host!==new URL(session.origin).host)return reject(403)
      const assetPath=ASSETS+'/'+token+'/',name=decodeURIComponent(tail.slice(slash+1))
      const parts=safeEntry(name||'index.html')
      if(parts.some(p=>p.startsWith('.'))||['WEB-INF','META-INF'].includes(parts[0]))return reject(404)
      const root=await realpath(this.manager.root),file=join(root,...parts),actual=await realpath(file),rel=relative(root,actual)
      if(!rel||rel==='..'||rel.startsWith('..'+sep)||!actual.startsWith(root+sep)||!(await lstat(file)).isFile())return reject(404)
      const extension=extname(actual).toLowerCase()
      // Never expose arbitrary active upstream HTML endpoints. Only the pinned entry.
      if(extension==='.html'&&parts.join('/')!=='index.html')return reject(404)
      const headers={'content-type':MIME[extension]??'application/octet-stream','content-security-policy':sandboxCSP(session.origin,assetPath),'referrer-policy':'no-referrer','x-content-type-options':'nosniff','cache-control':'no-store','access-control-allow-origin':'null','cross-origin-resource-policy':'cross-origin','permissions-policy':'camera=(), microphone=(), geolocation=(), payment=(), usb=()'}
      if(parts.join('/')==='index.html'){
        const html=await readFile(actual,'utf8')
        if(!/<head\b[^>]*>/i.test(html))return reject(500)
        const body=html.replace(/<head\b[^>]*>/i,m=>m+bridgeScript(session.origin,session.nonce))
        res.writeHead(200,{...headers,'content-length':String(Buffer.byteLength(body))})
        return res.end(req.method==='HEAD'?undefined:body)
      }
      const info=await stat(actual)
      res.writeHead(200,{...headers,'content-length':String(info.size)})
      if(req.method==='HEAD')res.end();else await pipeline(createReadStream(actual),res)
    }catch{if(!res.headersSent)reject(404);else res.destroy()}
  }}}
}
