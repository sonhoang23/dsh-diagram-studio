import React from 'react'
import {FrontendStudio} from './frontend-only.jsx'
import {MAX_XML,validXML,diagramName} from '../core/protocol.mjs'
const ID='dsh-diagram-studio:document',SLOT='sidebar.right.tab.document'
function NativeDocument({resourceAddress,content}){
  if(content?.kind!=='bytes')return <p role="status">Reading diagram…</p>
  try{
    if(!resourceAddress?.startsWith('dsh-resource://file/session/')||content.data.byteLength>MAX_XML)throw Error('Unsupported or oversized resource.')
    const xml=new TextDecoder('utf-8',{fatal:true}).decode(content.data)
    if(!validXML(xml))throw Error('Invalid draw.io document.')
    const name=diagramName(decodeURIComponent(resourceAddress.split(/[?#]/)[0].split('/').pop()))
    return <div style={{height:'100%',minHeight:0,minWidth:0}}><FrontendStudio key={resourceAddress} initialXML={xml} initialName={name} readOnly/></div>
  }catch(e){return <p role="alert">{e.message}</p>}
}
export function registerNativeDocument(ctx){
  ctx.inject(['slots','documentPreviews'],scope=>{
    const {slots,documentPreviews}=scope
    scope.effect(()=>slots.inject(SLOT,()=>slots.register({name:SLOT,key:ID},NativeDocument)),ID+':body')
    scope.effect(()=>documentPreviews.register({id:ID,extensions:['drawio'],priority:'extension',title:()=> 'Diagram',loading:'bytes-complete',wrap:false}),ID+':metadata')
  })
}
