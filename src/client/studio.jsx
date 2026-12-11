import React,{useEffect,useRef,useState} from 'react'
import {BLANK,MAX_XML,editorURL,decodeEvent,loadMessage,validXML,diagramName} from '../core/protocol.mjs'
import {saveGuarded,validRevision} from '../core/workspace.mjs'
import {readPrefs,writePrefs} from '../core/preferences.mjs'
import {TEMPLATES,mermaidLoad} from '../core/templates.mjs'
import {Picker} from './picker.jsx'
import css from './studio.css'
function download(xml,name) {
  if (!validXML(xml)) throw Error('Invalid diagram XML.')
  const url=URL.createObjectURL(new Blob([xml],{type:'application/xml;charset=utf-8'}))
  const a=document.createElement('a');a.href=url;a.download=diagramName(name);document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}
export function Studio({ws=null,initialPath=null,initialXML=null,initialName='diagram.drawio',readOnly=false}={}) {
  const [prefs,setPrefs]=useState(()=>readPrefs(localStorage)),[mode,setMode]=useState('local'),[endpoint,setEndpoint]=useState(()=>readPrefs(localStorage).endpoint),[ack,setAck]=useState(false),[proposal,setProposal]=useState(''),[proposalKind,setProposalKind]=useState('xml'),[mermaid,setMermaid]=useState(''),[review,setReview]=useState(false),[preview,setPreview]=useState(null),[editingCopy,setEditingCopy]=useState(!readOnly)
  const [active,setActive]=useState(null),[status,setStatus]=useState('Choose an editor mode.'),[name,setName]=useState(initialName),[focus,setFocus]=useState(false),[picker,setPicker]=useState(null),[busy,setBusy]=useState(false),[bound,setBound]=useState(null),[dirty,setDirty]=useState(false),[ready,setReady]=useState(false),[captured,setCaptured]=useState(false)
  const frame=useRef(null),seed=useRef(initialXML??BLANK),draft=useRef(initialXML??BLANK),session=useRef(null),loaded=useRef(false),timer=useRef(null),readGeneration=useRef(0),binding=useRef(null),saving=useRef(false),alive=useRef(true),exportPending=useRef(false),exportTimer=useRef(null),pickerOpen=useRef(false)
  const report=setStatus
  const tr=(en,vi)=>prefs.language==='vi'?vi:en
  useEffect(()=>{writePrefs(localStorage,{...prefs,endpoint})},[prefs,endpoint])
  function send(value){const s=session.current;if(s&&loaded.current)frame.current?.contentWindow?.postMessage(JSON.stringify(value),s.origin)}
  function requestPreview(){if(!ready||exportPending.current)return;exportPending.current=true;send({action:'export',format:'png'});report('PNG requested from editor.');exportTimer.current=setTimeout(()=>{exportPending.current=false;report('PNG export timed out. Try the editor Export menu.')},15000)}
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
        const payload=current.mermaid?mermaidLoad(current.mermaid,current.name):JSON.stringify({...JSON.parse(loadMessage(current.xml,current.name)),...(current.readOnly?{readOnly:true,noSaveBtn:1,autosave:0}:{})})
        frame.current.contentWindow.postMessage(payload,current.origin)
        report('Editor initialized; waiting for diagram load.')
      }else if(msg.event==='load'&&loaded.current){
        clearTimeout(timer.current);setReady(true);report('Editor loaded. Editor Save explicitly saves or downloads the XML.')
      }else if(msg.event==='export'&&exportPending.current){exportPending.current=false;clearTimeout(exportTimer.current);setPreview(msg.data);report('PNG preview ready.')}else if(loaded.current&&msg.xml&&!current.readOnly){
        if(!validXML(msg.xml)){report('Invalid editor XML rejected. Last draft preserved.');return}
        clearTimeout(timer.current)
        draft.current=msg.xml;setCaptured(true);setDirty(msg.xml!==(binding.current?.base.content??current.xml))
        if(msg.event==='save'&&!pickerOpen.current)void persist(msg.xml)
        else report('Draft captured in memory; not saved to disk.')
      }else if(msg.event==='exit'){report('Editor requested exit. Download the latest draft before closing.')}
    }
    const unload=e=>{if(session.current||saving.current){e.preventDefault();e.returnValue=''}}
    window.addEventListener('message',receive);window.addEventListener('beforeunload',unload)
    return ()=>{alive.current=false;window.removeEventListener('message',receive);window.removeEventListener('beforeunload',unload);clearTimeout(timer.current);clearTimeout(exportTimer.current);readGeneration.current++}
  },[])
  async function loadPath(path){
    if(!ws||session.current)return
    const generation=++readGeneration.current;setBusy(true);setPicker(null)
    try{
      const access=ws.access(path),base=await access.read()
      if(generation!==readGeneration.current)return
      if(!validXML(base.content))throw Error('Invalid or empty .drawio XML.')
      setMermaid('');setReview(false);bind({path,access,base});seed.current=base.content;draft.current=base.content;setName(diagramName(path));setMode('local');setAck(false);report('Workspace file loaded. Start local editor.')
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
      if(mode==='local'){url.searchParams.set('lang',prefs.language);if(prefs.theme!=='auto')url.searchParams.set('dark',prefs.theme==='dark'?'1':'0')}
      const s={url:url.href,origin:url.origin,xml,name:diagramName(name),readOnly:!editingCopy,mermaid:mode==='local'?mermaid:''}
      loaded.current=false;setReady(false);setCaptured(!s.mermaid);draft.current=xml;session.current=s;setDirty(false);setActive(s)
      report('Connecting to editor…')
      timer.current=setTimeout(()=>report('Editor handshake timed out. Check URL, CSP, network and embed support.'),20000)
    }catch(e){report(e.message)}
  }
  function stop(){
    if(busy||saving.current||!window.confirm('Close editor? Unsaved changes, including edits not yet captured, may be lost.'))return
    clearTimeout(timer.current);clearTimeout(exportTimer.current);session.current=null;setReady(false);setCaptured(false);setActive(null);setFocus(false);setAck(false);setDirty(false);seed.current=binding.current?.base.content??initialXML??BLANK;draft.current=seed.current;setMermaid('');setPreview(null);exportPending.current=false;report('Editor closed.')
  }
  function changeMode(value){setMermaid('');setProposal('');setReview(false);readGeneration.current++;setMode(value);setAck(false);bind(null);seed.current=BLANK;draft.current=BLANK;setName('diagram.drawio');report('Choose and acknowledge the selected engine.')}
  async function open(file){
    if(!file||mode!=='local'||session.current)return
    const generation=++readGeneration.current;setBusy(true)
    try{
      if(!/\.drawio$/i.test(file.name)||file.size>MAX_XML)throw Error('Choose a .drawio file up to 2 MiB.')
      const xml=await file.text()
      if(generation!==readGeneration.current||session.current)return
      if(!validXML(xml))throw Error('Invalid draw.io XML.')
      bind(null);setMermaid('');seed.current=xml;draft.current=xml;setName(diagramName(file.name));report('File loaded into memory. Start local editor.')
    }catch(e){if(generation===readGeneration.current)report(e.message)}
    finally{if(generation===readGeneration.current)setBusy(false)}
  }
  function stageProposal(){try{if(busy||binding.current)throw Error('Open a new independent draft first.');if(proposalKind==='xml'){if(!validXML(proposal))throw Error('Invalid draw.io XML.');seed.current=proposal;draft.current=proposal;setMermaid('')}else{mermaidLoad(proposal,'proposal.drawio');seed.current=BLANK;draft.current=BLANK;setMermaid(proposal)}setName('proposal.drawio');setReview(false);setAck(false);report('Proposal staged as independent draft. Review in editor before saving.')}catch(e){report(e.message)}}
  return <section data-theme={prefs.theme} className={'dds-shell'+(focus?' dds-focus':'')} aria-label="Diagram Studio">
    <style>{css}</style>
    <header className="dds-bar"><strong>Diagram Studio</strong>{active&&<><span className="dds-filename">{bound?.path?.split(/[\\/]/).pop()??active.name}{dirty?' *':''}</span>{bound&&<button disabled={busy||!dirty||!validRevision(bound.base.mtimeMs)} onClick={()=>void persist(draft.current)}>Save captured draft</button>}<button disabled={!captured} onClick={()=>exportDraft(draft.current,active.name)}>{tr('Download XML','Tải XML')}</button><button disabled={!ready} onClick={()=>send({action:'fit',border:16,maxScale:1})}>{tr('Fit','Vừa khung')}</button><button disabled={!ready} onClick={requestPreview}>PNG</button>{ws&&mode==='local'&&<button disabled={busy||!captured} onClick={()=>{pickerOpen.current=true;setPicker('copy')}}>Save As</button>}<button onClick={()=>setFocus(v=>!v)}>{focus?tr('Exit focus','Thoát toàn màn hình'):tr('Focus','Toàn màn hình')}</button><button disabled={busy||!!picker} onClick={stop}>{tr('Close','Đóng')}</button></>}</header>
    {!active?<div className="dds-setup">
      <h2>{tr('Open diagram editor','Mở trình chỉnh sửa')}</h2><div className="dds-prefs"><label>{tr('Language','Ngôn ngữ')} <select value={prefs.language} onChange={e=>setPrefs(p=>({...p,language:e.target.value}))}><option value="en">English</option><option value="vi">Tiếng Việt</option></select></label><label>{tr('Theme','Giao diện')} <select value={prefs.theme} onChange={e=>setPrefs(p=>({...p,theme:e.target.value}))}><option value="auto">Auto</option><option value="light">Light</option><option value="dark">Dark</option></select></label></div>{readOnly&&<label><input type="checkbox" checked={editingCopy} onChange={e=>{setEditingCopy(e.target.checked);setAck(false)}}/> Edit independent copy (never writes original)</label>}
      {!initialPath&&!initialXML&&<label>Engine <select disabled={busy||!!bound} value={mode} onChange={e=>changeMode(e.target.value)}><option value="local">Local engine (experimental)</option><option value="sample">Online sample (experimental)</option></select></label>}
      {mode==='sample'?<p>Connects to embed.diagrams.net. Synthetic diagrams only. File import disabled.</p>:<>
        <label>Isolated local / private LAN HTTPS URL<input value={endpoint} onChange={e=>{setEndpoint(e.target.value);setAck(false)}} /></label>
        <p>Requires compatible loopback editor or an explicitly configured trusted private LAN HTTPS engine. Offline isolation not yet verified; non-sensitive test files only.</p>
        {ws&&!initialPath&&!initialXML&&<button disabled={busy} onClick={()=>setPicker('open')}>Open from Workspace</button>}
        {bound?<p className="dds-path">Workspace: {bound.path}{!validRevision(bound.base.mtimeMs)&&' (read-only: no revision)'}</p>:!initialPath&&!initialXML&&<label>Import .drawio (optional)<input disabled={busy} type="file" accept=".drawio" onChange={e=>{void open(e.target.files?.[0]);e.target.value=''}}/></label>}
        {!bound&&!initialPath&&!initialXML&&<><label>Template <select value="" onChange={e=>{const t=TEMPLATES.find(x=>x.id===e.target.value);if(t){seed.current=t.xml;draft.current=t.xml;setMermaid('');setName(t.id+'.drawio');setAck(false);report('Template staged: '+t.label)}}}><option value="">Choose template</option>{TEMPLATES.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</select></label><button onClick={()=>setReview(v=>!v)}>Import Mermaid / AI XML proposal</button>{review&&<div className="dds-proposal"><label>Format<select value={proposalKind} onChange={e=>setProposalKind(e.target.value)}><option value="xml">Draw.io XML</option><option value="mermaid">Mermaid source</option></select></label><textarea rows={7} value={proposal} onChange={e=>setProposal(e.target.value)} placeholder="Paste generated diagram source"/><p>Stages an independent draft; no automatic workspace write. Conversion may be lossy.</p><button onClick={stageProposal}>Review in editor</button></div>}{mermaid&&<p>Mermaid conversion staged. Save only after reviewing output.</p>}</>}{!bound&&!initialPath&&!initialXML&&<label>Filename<input value={name} onChange={e=>setName(e.target.value)}/></label>}
      </>}
      <label className="dds-check"><input type="checkbox" checked={ack} onChange={e=>setAck(e.target.checked)}/> I understand the experimental engine and data restrictions.</label>
      <button onClick={start} disabled={!ack||busy||!!picker||(!!initialPath&&!bound)}>{tr('Start editor','Mở editor')}</button>
    </div>:<iframe ref={frame} className="dds-frame" title="Diagram editor" src={active.url} sandbox="allow-scripts allow-same-origin allow-downloads" referrerPolicy="no-referrer"/>}
    {preview&&<div className="dds-picker" role="dialog" aria-label="PNG preview"><div className="dds-bar"><strong>PNG preview</strong><a href={preview} download="diagram.png">Download PNG</a><button onClick={()=>setPreview(null)}>Close</button></div><img src={preview} alt="Diagram PNG preview" style={{maxWidth:'100%',maxHeight:'75vh',objectFit:'contain'}}/></div>}{picker&&ws&&<Picker ws={ws} kind={picker} xml={draft.current} onClose={()=>{pickerOpen.current=false;setPicker(null)}} onSelect={(path,base)=>{pickerOpen.current=false;setPicker(null);if(picker==='open')void loadPath(path);else report('Copy created: '+path+'; original binding unchanged.')}}/>}
    <footer role="status" className="dds-status">{status}</footer>
  </section>
}
