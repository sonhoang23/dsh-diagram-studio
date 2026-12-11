const CAP=/^\/diagram-studio\/engine-assets\/[a-f0-9]{64}\/$/
const NONCE=/^[a-f0-9]{64}$/
export function supportsTunnel(origin){try{const u=new URL(origin);return u.protocol==='https:'||(u.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(u.hostname))}catch{return false}}
export function controlURL(base){const u=new URL(base);u.search='';u.hash='';if(!u.pathname.endsWith('/'))u.pathname+='/';return new URL('diagram-studio/tunnel',u)}
export async function tunnelRequest(action,accept=false,{origin=location.origin,base=typeof document==='undefined'?origin+'/':document.baseURI,request=fetch,signal}={}){
  if(!supportsTunnel(origin))throw Error('Tunnel trial requires HTTPS or local DSH Web.')
  const target=controlURL(base);if(target.origin!==origin)throw Error('Invalid DSH page base.')
  const response=await request(target,{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({action,accept:accept===true}),signal:signal?AbortSignal.any([signal,AbortSignal.timeout(15000)]):AbortSignal.timeout(15000)})
  const payload=await response.json().catch(()=>null)
  if(!response.ok||payload?.ok!==true||!payload.value)throw Error(payload?.error||('Editor route HTTP '+response.status+' ('+(response.headers.get('content-type')||'unknown response')+'). Host marker: '+(response.headers.get('x-dds-host')||'missing')+'. Route: '+target.pathname+'. Check DSH server startup log.'))
  return payload.value
}
export function tunnelURL(value,origin){
  if(!supportsTunnel(origin)||!CAP.test(value?.path)||!NONCE.test(value?.nonce))throw Error('Invalid tunnel capability.')
  const url=new URL(value.path,origin)
  for(const [k,v] of Object.entries({embed:'1',proto:'json',spin:'1',libraries:'1',noExitBtn:'1',saveAndExit:'0',offline:'1',local:'1',stealth:'1',pwa:'0',drafts:'0',suppressNewWindows:'1'}))url.searchParams.set(k,v)
  return url.href
}
export function bridgePort(event,source,nonce){
  if(!source||event.source!==source||event.origin!=='null'||event.data?.type!=='dds-tunnel-bridge'||event.data.nonce!==nonce||event.ports?.length!==1)return null
  return event.ports[0]
}
const wait=(ms,signal)=>new Promise((ok,no)=>{if(signal.aborted)return no(signal.reason);const abort=()=>{clearTimeout(timer);no(signal.reason)};const timer=setTimeout(()=>{signal.removeEventListener('abort',abort);ok()},ms);signal.addEventListener('abort',abort,{once:true})})
export async function prepareTunnel(accept,signal,onProgress){
  let value=await tunnelRequest('prepare',accept,{signal})
  if(!value.installing)return value
  for(let i=0;i<100;i++){
    await wait(2000,signal)
    const status=await tunnelRequest('status',false,{signal});onProgress(status)
    if(status.installed)return tunnelRequest('prepare',false,{signal})
    if(status.error)throw Error(status.error)
    if(!status.installing)throw Error('Engine install did not finish.')
  }
  throw Error('Engine install timeout. Reopen and check status.')
}
