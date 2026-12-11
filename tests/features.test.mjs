import test from 'node:test'
import assert from 'node:assert/strict'
import {TEMPLATES,mermaidLoad} from '../src/core/templates.mjs'
import {normalizePrefs,readPrefs,writePrefs} from '../src/core/preferences.mjs'
import {isCandidateXML,decodeEvent} from '../src/core/protocol.mjs'
test('templates portable and unique',()=>{assert.equal(new Set(TEMPLATES.map(t=>t.id)).size,TEMPLATES.length);for(const t of TEMPLATES)assert.ok(isCandidateXML(t.xml))})
test('Mermaid descriptor preserves source and bounds input',()=>{const source='graph TD\nA-->B',m=JSON.parse(mermaidLoad(source,'x'));assert.equal(m.descriptor.data,source);assert.equal(m.sourceMetadata.value,source);assert.equal(m.descriptor.wrap,true);assert.throws(()=>mermaidLoad('','x'));assert.throws(()=>mermaidLoad('x'.repeat(65537),'x'))})
test('preferences only allow listed language/theme',()=>{assert.deepEqual(normalizePrefs({language:'bad',theme:'bad'}),{language:'en',theme:'auto',endpoint:'http://127.0.0.1:8080/'});let stored;const s={setItem:(k,v)=>stored=v,getItem:()=>stored};assert.ok(writePrefs(s,{language:'vi',theme:'dark',xml:'secret'}));assert.equal(readPrefs(s).language,'vi');assert.ok(!stored.includes('secret'))})
test('only PNG data URL accepted from exact origin',()=>{let src={},origin='http://127.0.0.1:8080',make=data=>({source:src,origin,data:JSON.stringify({event:'export',format:'png',data})});assert.equal(decodeEvent(make('data:image/svg+xml,<svg/>'),src,origin),null);assert.equal(decodeEvent(make('data:image/png;base64,iVBORw0KGgoAAA='),src,origin)?.event,'export')})
test('persist only approved local endpoint without secrets',()=>{assert.equal(normalizePrefs({endpoint:'https://192.168.1.10:8443/'}).endpoint,'https://192.168.1.10:8443/');assert.equal(normalizePrefs({endpoint:'http://user:secret@localhost:8080/'}).endpoint,'http://127.0.0.1:8080/');assert.equal(normalizePrefs({endpoint:'https://public.example/'}).endpoint,'http://127.0.0.1:8080/')})
