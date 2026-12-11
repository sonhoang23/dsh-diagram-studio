import {isCandidateXML} from './protocol.mjs'
export const isDiagram = name => typeof name==='string' && /\.drawio$/i.test(name)
export const validRevision = n => typeof n==='number' && Number.isFinite(n) && n>=0
export function filename(name) {
  if (!isDiagram(name)||name.length>180||/[\\/:*?"<>|\x00-\x1f]/.test(name)||/^\.|[ .]$/.test(name)||/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name)) throw Error('Enter a safe single .drawio filename.')
  return name
}
export function directChild(parent,name,path) {
  if(typeof parent!=='string'||typeof path!=='string'||typeof name!=='string'||!name||name==='.'||name==='..'||/[\\/\x00]/.test(name))return false
  const normalize=s=>s.replace(/\\/g,'/').replace(/\/+$/,'')
  return normalize(path)===normalize(parent)+'/'+name
}
export class Conflict extends Error {}
export class RenameContention extends Error {}
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
export async function saveGuarded(access,base,xml,wait=pause) {
  if(!validRevision(base?.mtimeMs)||!isCandidateXML(xml))throw Error('Missing revision or invalid diagram.')
  for(let attempt=0;attempt<4;attempt++){
    const current=await access.read()
    if(current.content!==base.content||current.mtimeMs!==base.mtimeMs)throw new Conflict('File changed on disk. Download your draft, then reopen the current file.')
    if(xml===base.content)return base
    try{
      const mtimeMs=await access.write(xml,base.mtimeMs)
      if(!validRevision(mtimeMs))throw Error('Write status uncertain. Reopen and verify; do not retry blindly.')
      return {content:xml,mtimeMs}
    }catch(error){if(!(error instanceof RenameContention)||attempt===3)throw error;await wait([100,250,500][attempt])}
  }
  throw Error('Write retry exhausted.')
}
export async function createCopy(create,dir,name,xml) {
  filename(name)
  if(!isCandidateXML(xml))throw Error('Invalid XML.')
  const {path,access}=await create(dir,name)
  if(!directChild(dir,name,path))throw Error('Unexpected created path. Inspect workspace.')
  const base=await access.read()
  if(base.content!==''||!validRevision(base.mtimeMs))throw Error('Created file no longer empty or revision unavailable. Inspect workspace.')
  return {path,base:await saveGuarded(access,base,xml)}
}
