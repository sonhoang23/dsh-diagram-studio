import {MAX_XML,isCandidateXML} from '../core/protocol.mjs'
import {isDiagram,validRevision,directChild,filename,createCopy,RenameContention} from '../core/workspace.mjs'
const renameError=/^cannot write "[^\r\n]+": (?:EPERM|EBUSY): [^\r\n]+, rename '[^\r\n]+\.dsh-sidebar-tmp-[0-9a-f-]{36}\.tmp' -> '[^\r\n]+'$/i
async function envelope(response,write=false){
  const result=await response.json().catch(()=>null)
  if(!response.ok||result?.ok!==true||result.value===undefined){const message=result?.error?.message;if(write&&response.status===400&&result?.ok===false&&result.error?.code==='fs-error'&&typeof message==='string'&&renameError.test(message))throw new RenameContention(message);throw Error(message||'HTTP '+response.status)}
  return result.value
}
export function workspace(service,scope){
  if(!scope?.sessionId)throw Error('No workspace session.')
  const scoped={sessionId:scope.sessionId,...(scope.cwd?{cwd:scope.cwd}:{})}
  const call=async(method,payload)=>envelope(await fetch(service.hostRouteUrl('sidebar/api/'+method),{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...payload,...scoped})}))
  const access=path=>{
    if(!isDiagram(path))throw Error('Expected .drawio file.')
    const payload={path,...scoped}
    return {
      async read(){
        const v=await call('fs.read',{path})
        if(v.kind!=='text'||typeof v.content!=='string'||new TextEncoder().encode(v.content).length>MAX_XML)throw Error('File is binary or oversized.')
        return {content:v.content,mtimeMs:v.mtimeMs}
      },
      async write(xml,mtime){
        if(!isCandidateXML(xml)||!validRevision(mtime))throw Error('Invalid write payload.')
        const query=new URLSearchParams({...payload,expectedMtimeMs:String(mtime)})
        const v=await envelope(await fetch(service.hostRouteUrl('sidebar/write?'+query),{method:'POST',headers:{'content-type':'text/plain; charset=utf-8'},body:xml}),true)
        return v.mtimeMs
      }
    }
  }
  return {
    access,
    async root(){const v=await call('session.cwd',{});if(v.sessionId!==scope.sessionId||typeof v.cwd!=='string'||!v.cwd)throw Error('No workspace root.');return v.cwd},
    async entries(dir){const v=await call('fs.tree',{path:dir});if(!Array.isArray(v.entries))throw Error('Invalid listing.');return {entries:v.entries.filter(e=>e&&!e.hidden&&!e.isSymlink&&!e.broken&&e.isSymlink===false&&directChild(dir,e.name,e.path)&&(e.isDir===true||isDiagram(e.name))).slice(0,500),truncated:!!v.truncated||v.entries.length>500}},
    async create(dir,name,xml){return createCopy(async(parent,n)=>{filename(n);const v=await call('fs.createFile',{path:parent,name:n});if(!directChild(parent,n,v.path))throw Error('Unexpected create path. Inspect Files.');return {path:v.path,access:access(v.path)}},dir,name,xml)}
  }
}
