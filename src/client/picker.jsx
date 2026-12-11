import React,{useEffect,useRef,useState} from 'react'
export function Picker({ws,kind,xml,onSelect,onClose}){
  const [trail,setTrail]=useState([]),[entries,setEntries]=useState([]),[name,setName]=useState('diagram.drawio'),[error,setError]=useState(''),[busy,setBusy]=useState(true),[truncated,setTruncated]=useState(false)
  const dir=trail.at(-1),generation=useRef(0)
  useEffect(()=>{let live=true;ws.root().then(root=>{if(live)setTrail([root])}).catch(e=>{if(live){setError(e.message);setBusy(false)}});return()=>{live=false}},[ws])
  useEffect(()=>{if(!dir)return;const token=++generation.current;setBusy(true);setEntries([]);setError('');ws.entries(dir).then(v=>{if(generation.current===token){setEntries(v.entries);setTruncated(v.truncated)}}).catch(e=>{if(generation.current===token)setError(e.message)}).finally(()=>{if(generation.current===token)setBusy(false)});return()=>{generation.current++}},[ws,dir])
  async function create(){if(busy||!dir)return;setBusy(true);setError('');try{const v=await ws.create(dir,name,xml);onSelect(v.path,v.base)}catch(e){setError(e.message+' If creation partly succeeded, inspect Files before retrying.');setBusy(false)}}
  return <div className="dds-picker" role="dialog" aria-label="Workspace files"><div className="dds-bar"><strong>{kind==='open'?'Open workspace diagram':'Save workspace copy'}</strong><button disabled={busy} onClick={onClose}>Close</button></div>
    <p className="dds-path">{dir||'Loading root…'}</p><button disabled={busy||trail.length<2} onClick={()=>setTrail(t=>t.slice(0,-1))}>Parent</button>
    {error&&<p role="alert">{error}</p>}{truncated&&<p>Listing limited to first 500 entries.</p>}
    <div className="dds-list">{entries.map(e=><button key={e.path} disabled={busy||(!e.isDir&&kind!=='open')} onClick={()=>e.isDir?setTrail(t=>[...t,e.path]):onSelect(e.path)}>{e.isDir?'▸ ':''}{e.name}</button>)}</div>
    {kind!=='open'&&<label>New filename <input value={name} onChange={e=>setName(e.target.value)}/><button disabled={busy||!dir} onClick={create}>Create copy</button></label>}
  </div>
}
