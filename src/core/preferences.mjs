export const DEFAULTS=Object.freeze({language:'en',theme:'auto',endpoint:'http://127.0.0.1:8080/'})
function safeEndpoint(raw){try{const u=new URL(raw);if(['http:','https:'].includes(u.protocol)&&['localhost','127.0.0.1','[::1]'].includes(u.hostname)&&!u.username&&!u.password&&!u.search&&!u.hash&&raw.length<256)return raw}catch{}return DEFAULTS.endpoint}
export function normalizePrefs(value){
  return {language:['en','vi'].includes(value?.language)?value.language:'en',theme:['auto','light','dark'].includes(value?.theme)?value.theme:'auto',endpoint:safeEndpoint(value?.endpoint)}
}
export function readPrefs(storage){try{return normalizePrefs(JSON.parse(storage.getItem('dsh-diagram-studio:preferences:v1')))}catch{return {...DEFAULTS}}}
export function writePrefs(storage,value){try{storage.setItem('dsh-diagram-studio:preferences:v1',JSON.stringify(normalizePrefs(value)));return true}catch{return false}}
