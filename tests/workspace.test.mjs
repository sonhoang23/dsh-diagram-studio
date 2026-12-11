import test from 'node:test'
import assert from 'node:assert/strict'
import {BLANK} from '../src/core/protocol.mjs'
import {filename,directChild,saveGuarded,createCopy,Conflict} from '../src/core/workspace.mjs'
const next=BLANK.replace('Page-1','Page-2')
test('safe filenames and child scope',()=>{assert.equal(filename('test.drawio'),'test.drawio');for(const n of ['../x.drawio','x.svg','CON.drawio','a/b.drawio','.x.drawio','a:b.drawio'])assert.throws(()=>filename(n));assert.ok(directChild('C:\\work','a.drawio','C:\\work\\a.drawio'));assert.ok(!directChild('/work','a.drawio','/work/sub/a.drawio'))})
test('exact revision and source checked before write',async()=>{let called=0;const base={content:BLANK,mtimeMs:1},access={read:async()=>base,write:async(xml,rev)=>{called++;assert.equal(rev,1);assert.equal(xml,next);return 2}};assert.deepEqual(await saveGuarded(access,base,next),{content:next,mtimeMs:2});assert.equal(called,1)})
test('stale or same-mtime external edit refuses write',async()=>{for(const current of [{content:BLANK,mtimeMs:2},{content:next,mtimeMs:1}])await assert.rejects(saveGuarded({read:async()=>current,write:async()=>assert.fail('write')},{content:BLANK,mtimeMs:1},next),Conflict)})
test('missing revision and unchanged draft',async()=>{const base={content:BLANK,mtimeMs:1},access={read:async()=>base,write:async()=>assert.fail('write')};await assert.rejects(saveGuarded(access,{content:BLANK},next));assert.equal(await saveGuarded(access,base,BLANK),base)})
test('exclusive create copy starts empty and preserves path',async()=>{const base={content:'',mtimeMs:1};const v=await createCopy(async(dir,name)=>({path:dir+'/'+name,access:{read:async()=>base,write:async()=>2}}),'/work','a.drawio',BLANK);assert.equal(v.path,'/work/a.drawio');assert.equal(v.base.content,BLANK)})
test('unexpected create and nonempty baseline refuse write',async()=>{for(const [path,content] of [['/outside/a.drawio',''],['/work/a.drawio',BLANK]])await assert.rejects(createCopy(async()=>({path,access:{read:async()=>({content,mtimeMs:1}),write:async()=>assert.fail('write')}}),'/work','a.drawio',BLANK))})
