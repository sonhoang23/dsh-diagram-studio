import React from 'react'
import {Studio} from './studio.jsx'
const ID='dsh-diagram-studio', KEY=ID+':native'
export const inject=[]
function NativeStudio({sessionId,useTabInfo}){
  const {tab}=useTabInfo()
  return <Studio key={(sessionId??'')+':'+tab.id}/>
}
export function apply(ctx){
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
}
