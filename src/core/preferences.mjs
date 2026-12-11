export const DEFAULTS=Object.freeze({language:'en',theme:'auto',endpoint:'http://127.0.0.1:8080/'})
export function normalizePrefs(value){
  return {language:['en','vi'].includes(value?.language)?value.language:'en',theme:['auto','light','dark'].includes(value?.theme)?value.theme:'auto',endpoint:typeof value?.endpoint==='string'&&value.endpoint.length<256?value.endpoint:DEFAULTS.endpoint}
}
export function readPrefs(storage){try{return normalizePrefs(JSON.parse(storage.getItem('dsh-diagram-studio:preferences:v1')))}catch{return {...DEFAULTS}}}
export function writePrefs(storage,value){try{storage.setItem('dsh-diagram-studio:preferences:v1',JSON.stringify(normalizePrefs(value)));return true}catch{return false}}
