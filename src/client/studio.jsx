import React,{useEffect,useRef,useState} from 'react'
import {BLANK,MAX_XML,editorURL,decodeEvent,loadMessage,validXML,diagramName} from '../core/protocol.mjs'
import {saveGuarded,validRevision} from '../core/workspace.mjs'
import {Picker} from './picker.jsx'
import css from './studio.css'
function download(xml,name) {
  if (!validXML(xml)) throw Error('Invalid diagram XML.')
  const url=URL.createObjectURL(new Blob([xml],{type:'application/xml;charset=utf-8'}))
  const a=document.createElement('a');a.href=url;a.download=diagramName(name);document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}
export function Studio({ws=null,initialPath=null,initialXML=null,initialName='diagram.drawio'}={}) {
  const [mode,setMode]=useState('local'),[endpoint,setEndpoint]=useState('http://127.0.0.1:8080/'),[ack,setAck]=useState(false)
  const [active,setActive]=useState(null),[status,setStatus]=useState('Choose an editor mode.'),[name,setName]=useState(initialName),[focus,setFocus]=useState(false),[picker,setPicker]=useState(null),[busy,setBusy]=useState(false),[bound,setBound]=useState(null),[dirty,setDirty]=useState(false)
  const frame=useRef(null),seed=useRef(initialXML??BLANK),draft=useRef(initialXML??BLANK),session=useRef(null),loaded=useRef(false),timer=useRef(null),readGeneration=useRef(0),binding=useRef(null),saving=useRef(false),alive=useRef(true)
  const report=setStatus
  function bind(value){binding.current=value;setBound(value)}
  function exportDraft(xml=draft.current,filename=session.current?.name??name){try{download(xml,filename);report('Download requested. Verify the file on disk.')}catch(e){report(e.message)}}
  async function persist(xml){
    if(saving.current)return
    const b=binding.current
    if(!b){exportDraft(xml);return}
    if(!validXML(xml)){report('Invalid diagram.');return}
    saving.current=true;setBusy(true)
    try{
      const next=await saveGuarded(b.access,b.base,xml)
      if(!alive.current)return
      if(binding.current===b){bind({...b,base:next});setDirty(draft.current!==next.content)}
      report('Workspace saved: '+b.path)
    }catch(e){if(alive.current)report(e.message+' Draft retained; use Download draft.')}
    finally{saving.current=false;if(alive.current)setBusy(false)}
  }
  useEffect(()=>{
    alive.current=true
    const receive=event=>{
      const current=session.current
      if(!current)return
      const msg=decodeEvent(event,frame.current?.contentWindow,current.origin)
      if(!msg)return
      if(msg.event==='init'){
        if(loaded.current){report('Editor reinitialized. Download the last draft before reconnecting.');return}
        loaded.current=true
        frame.current.contentWindow.postMessage(loadMessage(current.xml,current.name),current.origin)
        report('Editor initialized; waiting for diagram load.')
      }else if(msg.event==='load'&&loaded.current){
        clearTimeout(timer.current);report('Editor loaded. Editor Save explicitly saves or downloads the XML.')
      }else if(loaded.current&&msg.xml){
        if(!validXML(msg.xml)){report('Invalid editor XML rejected. Last draft preserved.');return}
        clearTimeout(timer.current)
        draft.current=msg.xml;setDirty(msg.xml!==(binding.current?.base.content??current.xml))
        if(msg.event==='save')void persist(msg.xml)
        else report('Draft captured in memory; not saved to disk.')
      }else if(msg.event==='exit'){report('Editor requested exit. Download the latest draft before closing.')}
    }
    const unload=e=>{if(session.current||saving.current){e.preventDefault();e.returnValue=''}}
    window.addEventListener('message',receive);window.addEventListener('beforeunload',unload)
    return ()=>{alive.current=false;window.removeEventListener('message',receive);window.removeEventListener('beforeunload',unload);clearTimeout(timer.current);readGeneration.current++}
  },[])
  async function loadPath(path){
    if(!ws||session.current)return
    const generation=++readGeneration.current;setBusy(true);setPicker(null)
    try{
      const access=ws.access(path),base=await access.read()
      if(generation!==readGeneration.current)return
      if(!validXML(base.content))throw Error('Invalid or empty .drawio XML.')
      bind({path,access,base});seed.current=base.content;draft.current=base.content;setName(diagramName(path));setMode('local');setAck(false);report('Workspace file loaded. Start local editor.')
    }catch(e){if(generation===readGeneration.current)report(e.message)}
    finally{if(generation===readGeneration.current)setBusy(false)}
  }
  useEffect(()=>{if(initialPath&&ws)void loadPath(initialPath)},[initialPath,ws])
  function start(){
    try{
      if(!ack||busy)throw Error('Acknowledge the selected engine risk first.')
      if(mode==='sample'&&(binding.current||initialXML||initialPath))throw Error('Workspace data cannot use hosted sample.')
      const url=editorURL(mode,endpoint,location.origin)
      if(mode==='local')for(const [k,v] of Object.entries({offline:'1',local:'1',stealth:'1',pwa:'0',suppressNewWindows:'1'}))url.searchParams.set(k,v)
      const xml=mode==='sample'?BLANK:seed.current
      if(!validXML(xml))throw Error('Invalid initial XML.')
      readGeneration.current++
      const s={url:url.href,origin:url.origin,xml,name:diagramName(name)}
      loaded.current=false;draft.current=xml;session.current=s;setDirty(false);setActive(s)
      report('Connecting to editor…')
      timer.current=setTimeout(()=>report('Editor handshake timed out. Check URL, CSP, network and embed support.'),20000)
    }catch(e){report(e.message)}
  }
  function stop(){
    if(busy||saving.current||!window.confirm('Close editor? Unsaved changes, including edits not yet captured, may be lost.'))return
    clearTimeout(timer.current);session.current=null;setActive(null);setFocus(false);setAck(false);setDirty(false);seed.current=binding.current?.base.content??initialXML??BLANK;draft.current=seed.current;report('Editor closed.')
  }
  function changeMode(value){readGeneration.current++;setMode(value);setAck(false);bind(null);seed.current=BLANK;draft.current=BLANK;setName('diagram.drawio');report('Choose and acknowledge the selected engine.')}
  async function open(file){
    if(!file||mode!=='local'||session.current)return
    const generation=++readGeneration.current;setBusy(true)
    try{
      if(!/\.drawio$/i.test(file.name)||file.size>MAX_XML)throw Error('Choose a .drawio file up to 2 MiB.')
      const xml=await file.text()
      if(generation!==readGeneration.current||session.current)return
      if(!validXML(xml))throw Error('Invalid draw.io XML.')
      bind(null);seed.current=xml;draft.current=xml;setName(diagramName(file.name));report('File loaded into memory. Start local editor.')
    }catch(e){if(generation===readGeneration.current)report(e.message)}
    finally{if(generation===readGeneration.current)setBusy(false)}
  }
  return <section className={'dds-shell'+(focus?' dds-focus':'')} aria-label="Diagram Studio">
    <style>{css}</style>
    <header className="dds-bar"><strong>Diagram Studio</strong>{active&&<><span className="dds-filename">{bound?.path?.split(/[\\/]/).pop()??active.name}{dirty?' *':''}</span>{bound&&<button disabled={busy||!dirty||!validRevision(bound.base.mtimeMs)} onClick={()=>void persist(draft.current)}>Save captured draft</button>}<button onClick={()=>exportDraft(draft.current,active.name)}>Download draft</button>{ws&&mode==='local'&&<button disabled={busy} onClick={()=>setPicker('copy')}>Save As</button>}<button onClick={()=>setFocus(v=>!v)}>{focus?'Exit focus':'Focus'}</button><button disabled={busy} onClick={stop}>Close</button></>}</header>
    {!active?<div className="dds-setup">
      <h2>Open diagram editor</h2>
      {!initialPath&&!initialXML&&<label>Engine <select disabled={busy||!!bound} value={mode} onChange={e=>changeMode(e.target.value)}><option value="local">Local engine (experimental)</option><option value="sample">Online sample (experimental)</option></select></label>}
      {mode==='sample'?<p>Connects to embed.diagrams.net. Synthetic diagrams only. File import disabled.</p>:<>
        <label>Isolated local editor URL<input value={endpoint} onChange={e=>{setEndpoint(e.target.value);setAck(false)}} /></label>
        <p>Requires a compatible loopback editor. Offline isolation not yet verified; non-sensitive test files only.</p>
        {ws&&!initialPath&&!initialXML&&<button disabled={busy} onClick={()=>setPicker('open')}>Open from Workspace</button>}
        {bound?<p className="dds-path">Workspace: {bound.path}{!validRevision(bound.base.mtimeMs)&&' (read-only: no revision)'}</p>:!initialPath&&!initialXML&&<label>Import .drawio (optional)<input disabled={busy} type="file" accept=".drawio" onChange={e=>{void open(e.target.files?.[0]);e.target.value=''}}/></label>}
        {!bound&&!initialPath&&!initialXML&&<label>Filename<input value={name} onChange={e=>setName(e.target.value)}/></label>}
      </>}
      <label className="dds-check"><input type="checkbox" checked={ack} onChange={e=>setAck(e.target.checked)}/> I understand the experimental engine and data restrictions.</label>
      <button onClick={start} disabled={!ack||busy||(!!initialPath&&!bound)}>Start editor</button>
    </div>:<iframe ref={frame} className="dds-frame" title="Diagram editor" src={active.url} sandbox="allow-scripts allow-same-origin allow-downloads" referrerPolicy="no-referrer"/>}
    {picker&&ws&&<Picker ws={ws} kind={picker} xml={draft.current} onClose={()=>setPicker(null)} onSelect={(path,base)=>{setPicker(null);if(picker==='open')void loadPath(path);else report('Copy created: '+path+'; original binding unchanged.')}}/>}
    <footer role="status" className="dds-status">{status}</footer>
  </section>
}
