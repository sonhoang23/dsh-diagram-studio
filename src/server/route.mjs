import {localParent} from './engine-manager.mjs'
export const ENGINE_PATH='/diagram-studio/engine'
function reply(res,status,value){res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'});res.end(JSON.stringify(value))}
export function engineRoute(manager,connection){
  return {kind:'exact',path:ENGINE_PATH,handler:async(req,res)=>{
    try{
      if(typeof connection?.requestRejection!=='function'||connection.requestRejection(req)!==undefined)return reply(res,403,{ok:false,error:'Forbidden'})
      if(req.method!=='POST'||req.headers['content-type']!=='application/json')return reply(res,405,{ok:false,error:'POST JSON required'})
      const parent=localParent(req.headers.origin)
      if(req.headers.host!==parent.host)return reply(res,403,{ok:false,error:'Local same-host DSH browser required'})
      let body=''
      for await(const chunk of req){body+=String(chunk);if(body.length>1024)return reply(res,413,{ok:false,error:'Request too large'})}
      const value=JSON.parse(body)
      if(value?.action==='status')return reply(res,200,{ok:true,value:await manager.status()})
      if(value?.action==='prepare')return reply(res,200,{ok:true,value:await manager.prepare(parent.origin,value.accept===true)})
      return reply(res,400,{ok:false,error:'Unknown engine action'})
    }catch(e){return reply(res,400,{ok:false,error:String(e?.message??e).slice(0,400)})}
  }}
}
