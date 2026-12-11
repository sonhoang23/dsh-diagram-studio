import React,{useMemo,useSyncExternalStore} from 'react'
import {registerNativeDocument} from './native-document.jsx'
import {FrontendStudio} from './frontend-only.jsx'
import {workspace} from './workspace.mjs'
import {isDiagram} from '../core/workspace.mjs'
const ID='dsh-diagram-studio', KEY=ID+':native', FILE=ID+':file'
export const inject=[]
let optional
const listeners=new Set()
const subscribe=fn=>{listeners.add(fn);return()=>listeners.delete(fn)}
const get=()=>optional
const publish=v=>{optional=v;listeners.forEach(fn=>fn())}
function NativeStudio({sessionId,useTabInfo}){
  const {tab}=useTabInfo(),service=useSyncExternalStore(subscribe,get,get)
  const ws=useMemo(()=>service&&sessionId?workspace(service,{sessionId}):null,[service,sessionId])
  return <FrontendStudio key={(sessionId??'')+':'+tab.id} ws={ws}/>
}
function WorkspaceStudio({service,scope,path}){
  const ws=useMemo(()=>workspace(service,scope),[service,scope.sessionId,scope.cwd])
  return <FrontendStudio key={scope.sessionId+':'+(scope.cwd??'')+':'+path} ws={ws} initialPath={path}/>
}
function registerSidebar(service){
  const disposers=[]
  const icon=()=> <span aria-label="Diagram">◇</span>
  const open=(path,sessionId)=>{if(sessionId&&isDiagram(path))service.openTab({type:FILE,id:FILE+':'+path,title:'Diagram: '+path.split(/[\\/]/).pop(),path},{sessionId})}
  try{
    disposers.push(service.registerFileViewer({id:ID+':viewer',title:'Diagram Studio',icon,exts:['drawio'],priority:100,fetchStrategy:'fsRead',component:p=>p.largeFile||p.content===undefined?<p>File is too large or not text.</p>:<WorkspaceStudio service={service} scope={p.scope} path={p.path}/>}))
    disposers.push(service.registerTab({id:FILE,title:'Diagram Studio',hidden:true,icon,dedupeKey:t=>t.path,component:p=>p.tab.path&&isDiagram(p.tab.path)?<WorkspaceStudio service={service} scope={p.scope} path={p.tab.path}/>:<p>Select a .drawio file.</p>}))
    disposers.push(service.registerFileAction({id:ID+':open',label:'Open in Diagram Studio',icon,order:53,when:r=>!r.isDir&&!!r.sessionId&&isDiagram(r.path),run:r=>open(r.path,r.sessionId)}))
    disposers.push(service.registerTabAction({id:ID+':open-tab',label:'Diagram',title:'Open in Diagram Studio',icon,order:53,when:t=>!t.isDir&&t.tabType==='editor'&&isDiagram(t.path),run:t=>open(t.path,t.sessionId)}))
  }catch(e){disposers.reverse().forEach(d=>d());throw e}
  return()=>disposers.reverse().forEach(d=>d())
}
export function apply(ctx){
  registerNativeDocument(ctx)
  ctx.effect(()=>{
    const seat=ctx.inject(['slots','sidebarRightTabs'],injected=>{
      const {slots,sidebarRightTabs:tabs}=injected
      if(!tabs||!slots)return
      const disposeTab=tabs.register({id:KEY,kind:ID,keepMounted:true,priority:'extension',title:()=> 'Diagram Studio',guide:[{id:KEY,title:()=> 'Diagram Studio',description:()=> 'Visual diagram editing (experimental)',order:73}]})
      try{
        const disposeSlot=slots.inject('sidebar.right.pane.tab',()=>slots.register({name:'sidebar.right.pane.tab',key:KEY,inject:sessionId=>({sessionId})},NativeStudio))
        return ()=>{disposeSlot();disposeTab()}
      }catch(e){disposeTab();throw e}
    })
    return ()=>{void seat.dispose()}
  },ID+':native studio')
  ctx.effect(()=>{
    const seat=ctx.inject(['betterSidebar'],injected=>{
      const service=injected.betterSidebar
      if(!service)return
      const dispose=registerSidebar(service);publish(service)
      return()=>{if(optional===service)publish(undefined);dispose()}
    })
    return()=>{void seat.dispose()}
  },ID+':optional Better Sidebar')
}
