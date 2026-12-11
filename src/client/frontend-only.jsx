import React,{useEffect,useMemo,useRef,useState} from 'react'
import {BLANK,MAX_XML,diagramName,validXML} from '../core/protocol.mjs'
import {saveGuarded,validRevision} from '../core/workspace.mjs'
import {readPrefs,writePrefs} from '../core/preferences.mjs'
import {TEMPLATES} from '../core/templates.mjs'
import {editorScript,editorCSS} from './generated/editor-assets.mjs'
import {frameHTML,validFrameHello} from './frontend-frame.mjs'
import {Picker} from './picker.jsx'
import css from './studio.css'

function download(xml,name){
  if(!validXML(xml))throw Error('Invalid diagram; download blocked.')
  const url=URL.createObjectURL(new Blob([xml],{type:'application/xml;charset=utf-8'}))
  const a=document.createElement('a');a.href=url;a.download=diagramName(name)
  document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}
export function FrontendStudio({ws=null,initialPath=null,initialXML=null,initialName='diagram.drawio',readOnly=false}={}){
  const [prefs,setPrefs]=useState(()=>readPrefs(localStorage))
  const [active,setActive]=useState(null),[status,setStatus]=useState('Frontend editor: ready to open.')
  const [name,setName]=useState(initialName),[busy,setBusy]=useState(false),[dirty,setDirty]=useState(false)
  const [bound,setBound]=useState(null),[picker,setPicker]=useState(null),[focus,setFocus]=useState(false)
  const [ready,setReady]=useState(false),[editingCopy,setEditingCopy]=useState(!readOnly)
  const [opened,setOpened]=useState(!initialPath)
  const frame=useRef(null),port=useRef(null),binding=useRef(null)
  const draft=useRef(initialXML??BLANK),seed=useRef(initialXML??BLANK)
  const saving=useRef(false),alive=useRef(true),loadGeneration=useRef(0)
  const tr=(en,vi)=>prefs.language==='vi'?vi:en
  useEffect(()=>{writePrefs(localStorage,prefs)},[prefs])
  function bind(value){binding.current=value;setBound(value)}
  async function loadPath(path){
    if(!ws||active)return
    const generation=++loadGeneration.current;setBusy(true);setOpened(false);setPicker(null)
    try{
      const access=ws.access(path),base=await access.read()
      if(generation!==loadGeneration.current)return
      if(!validXML(base.content))throw Error('Invalid or unsupported diagram XML.')
      bind({path,access,base});draft.current=base.content;seed.current=base.content
      setName(diagramName(path));setOpened(true);setDirty(false);setStatus('Loaded '+path)
    }catch(e){if(generation===loadGeneration.current)setStatus(e.message)}
    finally{if(generation===loadGeneration.current)setBusy(false)}
  }
  useEffect(()=>{if(initialPath&&ws)void loadPath(initialPath)},[initialPath,ws])
  async function importFile(file){
    if(!file||active)return
    setBusy(true)
    try{
      if(!/\.drawio$/i.test(file.name)||file.size>MAX_XML)throw Error('Select a .drawio file up to 2 MiB.')
      const xml=await file.text()
      if(!validXML(xml))throw Error('Invalid .drawio XML.')
      bind(null);seed.current=xml;draft.current=xml;setName(diagramName(file.name))
      setOpened(true);setDirty(false);setStatus('Local file loaded. Open the editor.')
    }catch(e){setStatus(e.message)}finally{setBusy(false)}
  }
  async function persist(xml){
    if(saving.current)return
    const b=binding.current
    if(!b){download(xml,name);setStatus('Download requested; workspace not bound.');return}
    if(!validXML(xml)){setStatus('Invalid editor XML; draft retained.');return}
    saving.current=true;setBusy(true)
    try{
      const base=await saveGuarded(b.access,b.base,xml)
      if(!alive.current)return
      if(binding.current===b){bind({...b,base});setDirty(draft.current!==base.content)}
      setStatus('Saved to workspace: '+b.path)
    }catch(e){if(alive.current)setStatus(e.message+' Draft retained; use Download.')}
    finally{saving.current=false;if(alive.current)setBusy(false)}
  }
  function start(){
    if(active||busy||!opened||!validXML(seed.current))return
    const nonce=crypto.randomUUID()
    port.current?.close();port.current=null
    setReady(false);setDirty(false)
    setActive({nonce,xml:seed.current,name,readOnly:readOnly&&!editingCopy})
    setStatus('Starting isolated frontend editor…')
  }
  function stop(){
    if(busy||!window.confirm('Close editor? Download any unsaved draft before closing.'))return
    port.current?.close();port.current=null;setActive(null);setReady(false);setFocus(false)
    seed.current=draft.current;setStatus('Editor closed. Draft retained in memory.')
  }
  function send(action,intent=''){
    if(!ready||!port.current)return
    port.current.postMessage({action,intent})
  }
  const activeRef=useRef(null)
  activeRef.current=active
  useEffect(()=>{
    alive.current=true
    let timeout
    function receive(event){
      const s=activeRef.current
      if(!s||!validFrameHello(event,frame.current?.contentWindow,s.nonce))return
      if(port.current){event.ports[0].close();return}
      const p=event.ports[0];port.current=p
      p.onmessage=message=>{
        if(activeRef.current!==s)return
        const data=message.data
        if(!data||typeof data!=='object')return
        if(data.event==='init'){
          p.postMessage({action:'load',xml:s.xml,readOnly:s.readOnly})
        }else if(data.event==='load'){
          clearTimeout(timeout);setReady(true);setStatus('Editor ready. Save writes to workspace only on request.')
        }else if(data.event==='error'){
          setStatus('Frontend editor: '+String(data.message).slice(0,240))
        }else if(['autosave','snapshot','save'].includes(data.event)){
          if(typeof data.xml!=='string'||!validXML(data.xml)){setStatus('Editor returned invalid XML. Draft preserved.');return}
          draft.current=data.xml;setDirty(data.xml!==(binding.current?.base.content??s.xml))
          if(data.event==='save'||data.intent==='save')void persist(data.xml)
          else if(data.intent==='download')download(data.xml,name)
          else if(data.intent==='copy')setPicker('copy')
        }
      }
      p.start()
    }
    window.addEventListener('message',receive)
    if(active)timeout=setTimeout(()=>setStatus('Editor startup timed out. Its CSP or upstream bundle may be incompatible with this DSH host.'),20000)
    const unload=e=>{if(activeRef.current||saving.current){e.preventDefault();e.returnValue=''}}
    window.addEventListener('beforeunload',unload)
    return()=>{alive.current=false;window.removeEventListener('message',receive);window.removeEventListener('beforeunload',unload);clearTimeout(timeout)}
  },[active?.nonce,name])
  const html=useMemo(()=>active?frameHTML({script:editorScript,css:editorCSS,origin:location.origin,nonce:active.nonce}):null,[active?.nonce])
  return <section data-theme={prefs.theme} className={'dds-shell'+(focus?' dds-focus':'')} aria-label="Diagram Studio">
    <style>{css}</style>
    <header className="dds-bar"><strong>Diagram Studio</strong>
      {active?<><span className="dds-filename">{bound?.path?.replaceAll(String.fromCharCode(92),'/').split('/').pop()??active.name}{dirty?' *':''}</span>
        <button disabled={!ready||active.readOnly} onClick={()=>send('insert')}>{tr('Add box','Thêm khối')}</button>
        <button disabled={!ready||busy||active.readOnly} onClick={()=>send('snapshot','save')}>{tr('Save','Lưu')}</button>
        {ws&&<button disabled={!ready||busy||active.readOnly} onClick={()=>send('snapshot','copy')}>{tr('Save As','Lưu thành')}</button>}
        <button disabled={!ready} onClick={()=>send('snapshot','download')}>{tr('Download','Tải về')}</button>
        <button disabled={!ready} onClick={()=>send('fit')}>{tr('Fit','Vừa khung')}</button>
        <button onClick={()=>setFocus(v=>!v)}>{focus?tr('Exit focus','Thu nhỏ'):tr('Focus','Toàn màn hình')}</button>
        <button disabled={busy} onClick={stop}>{tr('Close','Đóng')}</button>
      </>:<span className="dds-filename">{name}</span>}
    </header>
    {!active?<div className="dds-setup">
      <h2>{tr('Edit diagram','Chỉnh sửa sơ đồ')}</h2>
      <p>{tr('All editor assets run inside this plugin. No server, port or Cloudflare setup.','Editor chạy trong plugin. Không cần server, port hay cấu hình Cloudflare.')}</p>
      <div className="dds-prefs"><label>{tr('Language','Ngôn ngữ')} <select value={prefs.language} onChange={e=>setPrefs(p=>({...p,language:e.target.value}))}><option value="en">English</option><option value="vi">Tiếng Việt</option></select></label>
      <label>{tr('Theme','Giao diện')} <select value={prefs.theme} onChange={e=>setPrefs(p=>({...p,theme:e.target.value}))}><option value="auto">Auto</option><option value="light">Light</option><option value="dark">Dark</option></select></label></div>
      {readOnly&&<label><input type="checkbox" checked={editingCopy} onChange={e=>setEditingCopy(e.target.checked)}/> {tr('Edit an independent copy','Chỉnh sửa bản sao độc lập')}</label>}
      {ws&&!initialPath&&!initialXML&&<button disabled={busy} onClick={()=>setPicker('open')}>{tr('Open workspace file','Mở file workspace')}</button>}
      {!initialPath&&!initialXML&&<><label>{tr('Import .drawio','Nhập .drawio')} <input type="file" accept=".drawio" disabled={busy} onChange={e=>{void importFile(e.target.files?.[0]);e.target.value=''}}/></label>
        <label>{tr('Template','Mẫu')} <select value="" onChange={e=>{const t=TEMPLATES.find(x=>x.id===e.target.value);if(t){bind(null);seed.current=t.xml;draft.current=t.xml;setName(t.id+'.drawio');setOpened(true)}}}><option value="">Choose template</option>{TEMPLATES.map(t=><option value={t.id} key={t.id}>{t.label}</option>)}</select></label>
        <label>{tr('File name','Tên file')} <input value={name} onChange={e=>setName(e.target.value)}/></label>
      </>}
      {bound&&<p className="dds-path">{bound.path}{!validRevision(bound.base.mtimeMs)?' (cannot save without revision)':''}</p>}
      <button disabled={!opened||busy} onClick={start}>{tr('Open editor','Mở editor')}</button>
    </div>:<iframe ref={frame} className="dds-frame" title="Isolated diagram editor" srcDoc={html} sandbox="allow-scripts allow-downloads" referrerPolicy="no-referrer" />}
    {picker&&ws&&<Picker ws={ws} kind={picker} xml={draft.current} onClose={()=>setPicker(null)} onSelect={path=>{setPicker(null);if(picker==='open')void loadPath(path);else setStatus('Copy created: '+path+'. Current file binding unchanged.')}}/>}
    <footer role="status" className="dds-status">{busy?'Working… ':''}{status}</footer>
  </section>
}
