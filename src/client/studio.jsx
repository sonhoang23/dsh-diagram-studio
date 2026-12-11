import React, {useEffect,useRef,useState} from 'react'
import {BLANK,MAX_XML,editorURL,decodeEvent,loadMessage,validXML,diagramName} from '../core/protocol.mjs'
import css from './studio.css'
function download(xml,name) {
  if (!validXML(xml)) throw Error('Invalid diagram XML.')
  const url=URL.createObjectURL(new Blob([xml],{type:'application/xml;charset=utf-8'}))
  const a=document.createElement('a');a.href=url;a.download=diagramName(name);document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}
export function Studio() {
  const [mode,setMode]=useState('sample'),[endpoint,setEndpoint]=useState('http://127.0.0.1:8080/'),[ack,setAck]=useState(false)
  const [active,setActive]=useState(null),[status,setStatus]=useState('Choose an editor mode.'),[name,setName]=useState('diagram.drawio'),[hasDraft,setHasDraft]=useState(false),[focus,setFocus]=useState(false)
  const frame=useRef(null),seed=useRef(BLANK),draft=useRef(BLANK),session=useRef(null),loaded=useRef(false),timer=useRef(null),readGeneration=useRef(0),shell=useRef(null)
  function report(message){setStatus(message)}
  function save(xml,filename){try{download(xml,filename);report('Download requested. Verify the saved file; no workspace write.')}catch(e){report(e.message)}}
  useEffect(()=>{
    const receive=event=>{
      const current=session.current
      if(!current)return
      const msg=decodeEvent(event,frame.current?.contentWindow,current.origin)
      if(!msg)return
      if(msg.event==='init'){
        if(loaded.current){report('Editor reinitialized. Export the last draft before reconnecting.');return}
        loaded.current=true
        frame.current.contentWindow.postMessage(loadMessage(current.xml,current.name),current.origin)
        report('Editor initialized; waiting for diagram load.')
      }else if(msg.event==='load'&&loaded.current){
        clearTimeout(timer.current);report('Editor loaded. Use its Save button to download XML.')
      }else if(loaded.current&&msg.xml){
        if(!validXML(msg.xml)){report('Invalid editor XML rejected. Last draft preserved.');return}
        draft.current=msg.xml;setHasDraft(true)
        if(msg.event==='save')save(msg.xml,current.name)
        else report('Draft captured in memory; not saved to disk.')
      }else if(msg.event==='exit'){report('Editor requested exit. Download the latest draft before closing.')}
    }
    const unload=e=>{if(session.current){e.preventDefault();e.returnValue=''}}
    window.addEventListener('message',receive);window.addEventListener('beforeunload',unload)
    return ()=>{window.removeEventListener('message',receive);window.removeEventListener('beforeunload',unload);clearTimeout(timer.current);readGeneration.current++}
  },[])
  function start(){
    try{
      if(!ack)throw Error('Acknowledge the selected engine risk first.')
      const url=editorURL(mode,endpoint,location.origin)
      const xml=mode==='sample'?BLANK:seed.current
      if(!validXML(xml))throw Error('Invalid initial XML.')
      readGeneration.current++
      const s={url:url.href,origin:url.origin,xml,name:diagramName(name)}
      loaded.current=false;draft.current=xml;session.current=s;setHasDraft(true);setActive(s)
      report('Connecting to editor…')
      timer.current=setTimeout(()=>report('Editor handshake timed out. Check URL, CSP, network and embed support.'),20000)
    }catch(e){report(e.message)}
  }
  function stop(){
    if(!window.confirm('Close the editor? Unsaved changes, including edits not yet captured by autosave, may be lost.'))return
    clearTimeout(timer.current);session.current=null;setActive(null);setHasDraft(false);setFocus(false);setAck(false);report('Editor closed.')
  }
  function changeMode(value){readGeneration.current++;setMode(value);setAck(false);seed.current=BLANK;setName('diagram.drawio');report('Choose and acknowledge the selected engine.')}
  async function open(file){
    if(!file||mode!=='local'||session.current)return
    const generation=++readGeneration.current
    try{
      if(!/\.drawio$/i.test(file.name)||file.size>MAX_XML)throw Error('Choose a .drawio file up to 2 MiB.')
      const xml=await file.text()
      if(generation!==readGeneration.current||session.current)return
      if(!validXML(xml))throw Error('Invalid draw.io XML.')
      seed.current=xml;setName(diagramName(file.name));report('File loaded into memory. Start the local editor to edit.')
    }catch(e){if(generation===readGeneration.current)report(e.message)}
  }
  return <section ref={shell} className={'dds-shell'+(focus?' dds-focus':'')} aria-label="Diagram Studio">
    <style>{css}</style>
    <header className="dds-bar"><strong>Diagram Studio</strong>{active&&<><span className="dds-filename">{active.name}</span><button onClick={()=>save(draft.current,active.name)} disabled={!hasDraft}>Download draft</button><button onClick={()=>setFocus(v=>!v)}>{focus?'Exit focus':'Focus'}</button><button onClick={stop}>Close</button></>}</header>
    {!active?<div className="dds-setup">
      <h2>Open diagram editor</h2>
      <label>Engine <select value={mode} onChange={e=>changeMode(e.target.value)}><option value="sample">Online sample (experimental)</option><option value="local">Local engine (experimental)</option></select></label>
      {mode==='sample'?<p>Connects to embed.diagrams.net. Use synthetic diagrams only. Do not enter confidential data. File import is disabled in this mode.</p>:<>
        <label>Isolated local editor URL<input value={endpoint} onChange={e=>{setEndpoint(e.target.value);setAck(false)}} /></label>
        <p>Requires a separately installed compatible editor on this browser device. Local embedding and offline isolation are not yet verified. Use non-sensitive test files only.</p>
        <label>Import .drawio (optional)<input type="file" accept=".drawio" onChange={e=>{void open(e.target.files?.[0]);e.target.value=''}}/></label>
        <label>Filename<input value={name} onChange={e=>setName(e.target.value)}/></label>
      </>}
      <label className="dds-check"><input type="checkbox" checked={ack} onChange={e=>setAck(e.target.checked)}/> I understand the experimental engine and data restrictions.</label>
      <button onClick={start} disabled={!ack}>Start editor</button>
    </div>:<iframe ref={frame} className="dds-frame" title="Diagram editor" src={active.url} sandbox="allow-scripts allow-same-origin allow-downloads" referrerPolicy="no-referrer"/>}
    <footer role="status" className="dds-status">{status}</footer>
  </section>
}
