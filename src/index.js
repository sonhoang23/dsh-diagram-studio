import Schema from '@deepseek-ai/schemastery'
import {readFileSync} from 'node:fs'
import {EngineManager} from './server/engine-manager.mjs'
import {engineRoute} from './server/route.mjs'
export const name='dsh-diagram-studio'
export const Config=Schema.object({})
export const inject=['webServer','connection']
export function apply(ctx){
  ctx.effect(()=>{
    const manifest=JSON.parse(readFileSync(new URL('../engine/manifest.json',import.meta.url),'utf8'))
    const manager=new EngineManager(manifest)
    const unregister=ctx.webServer.register(engineRoute(manager,ctx.connection))
    return()=>{unregister();manager.dispose()}
  },name+': integrated engine lifecycle')
}
