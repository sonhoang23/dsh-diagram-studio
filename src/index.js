import Schema from '@deepseek-ai/schemastery'
import {readFileSync} from 'node:fs'
import {EngineManager} from './server/engine-manager.mjs'
import {TunnelEngine} from './server/tunnel-engine.mjs'
import {engineRoute} from './server/route.mjs'
export const name='dsh-diagram-studio'
export const Config=Schema.object({})
export const inject=['webServer','connection']
export function apply(ctx){
  ctx.effect(()=>{
    const manifest=JSON.parse(readFileSync(new URL('../engine/manifest.json',import.meta.url),'utf8'))
    const manager=new EngineManager(manifest)
    const unregister=ctx.webServer.register(engineRoute(manager,ctx.connection))
    const tunnel=new TunnelEngine(manager,ctx.connection)
    const disposers=[unregister]
    try{disposers.push(ctx.webServer.register(tunnel.control()),ctx.webServer.register(tunnel.assets()))}catch(e){disposers.reverse().forEach(fn=>fn());tunnel.close();manager.dispose();throw e}
    return()=>{disposers.reverse().forEach(fn=>fn());tunnel.close();manager.dispose()}
  },name+': integrated engine lifecycle')
}
