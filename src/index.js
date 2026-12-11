import Schema from '@deepseek-ai/schemastery'
import manifest from '../engine/manifest.json' with {type:'json'}
import {EngineManager} from './server/engine-manager.mjs'
import {TunnelEngine} from './server/tunnel-engine.mjs'
import {engineRoute} from './server/route.mjs'
export const name='dsh-diagram-studio'
export const Config=Schema.object({})
export const inject=['webServer','connection']
export function apply(ctx){
  ctx.effect(()=>{
    const manager=new EngineManager(manifest)
    const unregister=ctx.webServer.register(engineRoute(manager,ctx.connection))
    const tunnel=new TunnelEngine(manager,ctx.connection)
    const disposers=[unregister]
    try{disposers.push(ctx.webServer.register(tunnel.control()),ctx.webServer.register(tunnel.assets()))}catch(e){disposers.reverse().forEach(fn=>fn());tunnel.close();manager.dispose();throw e}
    ctx.logger?.info?.('dsh-diagram-studio: host routes registered (v0.3.1)')
    return()=>{disposers.reverse().forEach(fn=>fn());tunnel.close();manager.dispose()}
  },name+': integrated engine lifecycle')
}
