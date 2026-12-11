export function supportsManaged(origin){
  try{const u=new URL(origin);return ['http:','https:'].includes(u.protocol)&&['localhost','127.0.0.1','[::1]'].includes(u.hostname)}catch{return false}
}
export function routeURL(base){
  const url=new URL(base);url.search='';url.hash=''
  if(!url.pathname.endsWith('/'))url.pathname+='/'
  return new URL('diagram-studio/engine',url)
}
export async function managedRequest(action,accept=false,{base=document.baseURI,request=fetch,signal}={}){
  if(!supportsManaged(new URL(base).origin))throw Error('Managed engine is available only in a local DSH Web browser.')
  const response=await request(routeURL(base),{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({action,accept:accept===true}),signal})
  const payload=await response.json().catch(()=>null)
  if(!response.ok||payload?.ok!==true||!payload.value)throw Error(payload?.error||'Managed engine unavailable. Check DSH host and plugin installation.')
  return payload.value
}
