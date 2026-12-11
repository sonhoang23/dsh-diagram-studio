import React,{useEffect,useRef,useState} from 'react'
import {tunnelRequest,prepareTunnel,tunnelURL,bridgePort} from './tunnel-client.mjs'
import {TEMPLATES} from '../core/templates.mjs'
import {decodeEvent,loadMessage,validXML} from '../core/protocol.mjs'
const SAMPLE=TEMPLATES[0].xml
export function TunnelTrial({onClose}){
  const [status,setStatus]=useState(null),[error,setError]=useState(''),[terms,setTerms]=useState(false),[ack,setAck]=useState(false),[busy,setBusy]=useState(false),[active,setActive]=useState(null),[ready,setReady]=useState(false),[message,setMessage]=useState('Checking engine…'),[preview,setPreview]=useState(null)
  const frame=useRef(null),current=useRef(null),port=useRef(null),draft=useRef(SAMPLE),timer=useRef(null),exportTimer=useRef(null),exportPending=useRef(false),started=useRef(false),controller=useRef(null),alive=useRef(true)
  useEffect(()=>{
    alive.current=true
    const abort=new AbortController()
    tunnelRequest('status',false,{signal:abort.signal}).then(v=>{if(!abort.signal.aborted){setStatus(v);setMessage(v.installed?'Engine ready on DSH host.':'Engine must be installed once on DSH host.')}}).catch(e=>{if(!abort.signal.aborted){setError(e.message);setMessage('Editor route unavailable. Close and retry.')}})
    function receive(e){
      const s=current.current,source=frame.current?.contentWindow
      if(!s)return
      const candidate=bridgePort(e,source,s.nonce)
      if(candidate){if(port.current){candidate.close();return}port.current=candidate;return}
      const msg=decodeEvent(e,source,'null')
      if(!msg||!port.current)return
      if(msg.event==='init'&&!started.current){started.current=true;port.current.postMessage(loadMessage(SAMPLE,'tunnel-sample.drawio'));setMessage('Editor initialized; loading synthetic diagram…')}
      else if(msg.event==='load'&&started.current){clearTimeout(timer.current);setReady(true);setMessage('Editor loaded (synthetic trial).')}
      else if(started.current&&msg.xml&&validXML(msg.xml)){draft.current=msg.xml;setMessage('Sample draft captured. No workspace write.')}
      else if(msg.event==='export'&&exportPending.current){exportPending.current=false;clearTimeout(exportTimer.current);setPreview(msg.data);setMessage('PNG preview ready.')}
    }
    window.addEventListener('message',receive)
    return()=>{alive.current=false;abort.abort();controller.current?.abort();window.removeEventListener('message',receive);port.current?.close();clearTimeout(timer.current);clearTimeout(exportTimer.current)}
  },[])
  async function start(){
    if(busy||active||!ack||!status||(!status.installed&&!terms))return
    setBusy(true);setError('');setMessage('Preparing host engine…')
    const abort=new AbortController();controller.current=abort
    try{
      const value=await prepareTunnel(terms,abort.signal,v=>{if(alive.current){setStatus(v);setMessage('Installing engine on DSH host…')}})
      if(!alive.current||abort.signal.aborted)return
      const s={url:tunnelURL(value,location.origin),nonce:value.nonce}
      current.current=s;setActive(s);setMessage('Connecting through existing DSH tunnel…')
      timer.current=setTimeout(()=>setMessage('Editor handshake timed out. Check sandbox, Cloudflare Access and browser console.'),30000)
    }catch(e){if(alive.current&&!abort.signal.aborted){setError(e.message);setMessage('Engine preparation failed.')}}
    finally{if(alive.current)setBusy(false)}
  }
  function png(){
    if(!ready||exportPending.current||!port.current)return
    exportPending.current=true;port.current.postMessage(JSON.stringify({action:'export',format:'png'}))
    exportTimer.current=setTimeout(()=>{exportPending.current=false;setMessage('PNG export timed out.')},15000)
  }
  function download(){if(!validXML(draft.current))return;const url=URL.createObjectURL(new Blob([draft.current],{type:'application/xml'})),a=document.createElement('a');a.href=url;a.download='tunnel-sample.drawio';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)}
  return <section className="dds-shell" aria-label="Cloudflare tunnel trial">
    <header className="dds-bar"><strong>Tunnel engine · Trial</strong>{ready&&<><button onClick={download}>Download sample XML</button><button onClick={png}>PNG</button></>}<button onClick={onClose}>Close trial</button></header>
    {!active?<div className="dds-setup"><h2>Test via existing DSH tunnel</h2><p>No extra hostname, port, Python or engine URL. This trial opens a synthetic workflow only; it never reads or saves your workspace file.</p>{status&&<p>Draw.io {status.version} · {status.installed?'Installed':'Not installed'}</p>}{error&&<p role="alert">{error}</p>}{status&&!status.installed&&<><a href="https://github.com/jgraph/drawio/blob/v32.8.3/README.md" target="_blank" rel="noreferrer">Upstream evaluation terms</a><label className="dds-check"><input type="checkbox" checked={terms} disabled={busy} onChange={e=>setTerms(e.target.checked)}/>I accept the evaluation terms and authorize the pinned download.</label></>}<label className="dds-check"><input type="checkbox" checked={ack} disabled={busy} onChange={e=>setAck(e.target.checked)}/>I understand this is a synthetic-only compatibility trial.</label><button disabled={busy||!status||!ack||(!status.installed&&!terms)} onClick={()=>void start()}>Start tunnel trial</button></div>:<iframe ref={frame} title="Tunnel diagram editor" className="dds-frame" src={active.url} sandbox="allow-scripts allow-downloads" referrerPolicy="no-referrer"/>}
    {preview&&<div className="dds-picker" role="dialog" aria-label="Tunnel PNG preview"><div className="dds-bar"><strong>PNG preview</strong><a href={preview} download="tunnel-sample.png">Download PNG</a><button onClick={()=>setPreview(null)}>Close</button></div><img src={preview} alt="Tunnel sample PNG" style={{maxWidth:'100%',maxHeight:'75vh',objectFit:'contain'}}/></div>}
    <footer role="status" className="dds-status">{message}</footer>
  </section>
}
