export const MAX_XML = 2 * 1024 * 1024
export const HOSTED = 'https://embed.diagrams.net'
export const BLANK = '<mxfile><diagram name="Page-1" id="page-1"><mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/></root></mxGraphModel></diagram></mxfile>'
export function editorURL(mode, endpoint, parentOrigin) {
  if (mode !== 'sample' && mode !== 'local') throw Error('Unknown engine mode.')
  const url = new URL(mode === 'sample' ? HOSTED + '/' : endpoint)
  if (mode === 'local' && (!['http:', 'https:'].includes(url.protocol) ||
      !['localhost','127.0.0.1','[::1]'].includes(url.hostname) ||
      url.username || url.password || url.search || url.hash)) throw Error('Use an isolated loopback editor URL without credentials, query or fragment.')
  if (url.origin === parentOrigin) throw Error('Editor must be on a different origin from DSH.')
  for (const [key,value] of Object.entries({embed:'1',proto:'json',spin:'1',libraries:'1',noExitBtn:'1',saveAndExit:'0'})) url.searchParams.set(key,value)
  return url
}
export function isCandidateXML(xml) {
  return typeof xml === 'string' && xml.length <= MAX_XML &&
    new TextEncoder().encode(xml).length <= MAX_XML &&
    !/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(xml) &&
    /^(?:\uFEFF)?\s*(?:<\?xml[^?]*\?>\s*)?<(?:mxfile|mxGraphModel)(?:\s|>)/.test(xml)
}
export function validXML(xml, Parser = globalThis.DOMParser) {
  if (!isCandidateXML(xml) || !Parser) return false
  const doc = new Parser().parseFromString(xml,'application/xml')
  return !doc.querySelector('parsererror') && ['mxfile','mxGraphModel'].includes(doc.documentElement?.nodeName)
}
export function decodeEvent(event, source, origin) {
  if (!source || event.source !== source || event.origin !== origin ||
    typeof event.data !== 'string' || event.data.length > 16 * 1024 * 1024) return null
  try {
    const value = JSON.parse(event.data)
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null
    if (value.event === 'export' && value.format === 'png' && typeof value.data === 'string' && value.data.length <= 12*1024*1024 && /^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/=]*$/.test(value.data)) return {event:'export',data:value.data}
    if (value.event === 'init' || value.event === 'load' || value.event === 'exit') return {event:value.event}
    if (['save','autosave'].includes(value.event) && isCandidateXML(value.xml)) return {event:value.event,xml:value.xml}
  } catch {}
  return null
}
export function loadMessage(xml, title) {
  if (!isCandidateXML(xml)) throw Error('Expected bounded draw.io XML.')
  return JSON.stringify({action:'load',xml,title,autosave:1,noExitBtn:1,saveAndExit:0})
}
export function diagramName(name) {
  const clean = String(name).split(/[\\/]/).pop().replace(/[\x00-\x1f\x7f]/g,'').trim().slice(0,180)
  return clean.toLowerCase().endsWith('.drawio') ? clean : (clean || 'diagram') + '.drawio'
}
