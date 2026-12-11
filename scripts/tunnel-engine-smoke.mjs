// Actual pinned Draw.io in an opaque same-host sandbox, synthetic test only.
import {chromium,webkit} from 'playwright'
import {createServer} from 'node:http'
import {readFile,mkdtemp,rm,mkdir,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {EngineManager} from '../src/server/engine-manager.mjs'
import {TunnelEngine,CONTROL,ASSETS} from '../src/server/tunnel-engine.mjs'
const origin='http://127.0.0.1:4173',cache=await mkdtemp(join(tmpdir(),'dds-tunnel-eval-'))
const manifest=JSON.parse(await readFile('engine/manifest.json','utf8'))
let manager,tunnel,server,browser,page,apiHits=0
const diagnostics=[]
try{
  manager=new EngineManager(manifest,{cache})
  await manager.ensureInstalled(true)
  tunnel=new TunnelEngine(manager,{requestRejection:req=>req.headers.origin===origin?undefined:403})
  const control=tunnel.control(),assets=tunnel.assets()
  const [html,app]=await Promise.all([readFile('demo/index.html'),readFile('demo/app.js')])
  server=createServer((req,res)=>{
    const path=(req.url??'').split('?')[0]
    if(path===CONTROL)return control.handler(req,res)
    if(path.startsWith(ASSETS+'/'))return assets.handler(req,res)
    if(path==='/private-api'){apiHits++;res.end('private');return}
    if(path==='/app.js'){res.setHeader('content-type','text/javascript');res.end(app);return}
    res.setHeader('content-type','text/html');res.end(html)
  })
  await new Promise((ok,no)=>{server.once('error',no);server.listen(4173,'127.0.0.1',ok)})
  for(const [name,type,viewport] of [['chromium',chromium,{width:1280,height:800}],['webkit',webkit,{width:390,height:844}]]){
    browser=await type.launch({headless:true})
    const context=await browser.newContext({viewport,acceptDownloads:true,serviceWorkers:'block'})
    const outside=[],errors=[],failed=[]
    const entry={name,outside,errors,failed};diagnostics.push(entry)
    await context.route('**/*',route=>{const u=new URL(route.request().url());if(u.origin===origin||['blob:','data:'].includes(u.protocol))return route.continue();outside.push(u.origin);return route.abort()})
    page=await context.newPage()
    page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))});page.on('requestfailed',r=>failed.push(r.url().replace(/\/engine-assets\/[a-f0-9]{64}\//,'/engine-assets/[redacted]/').slice(0,180)+' '+r.failure()?.errorText))
    await page.goto(origin+'/?managed=1')
    await page.evaluate(()=>localStorage.setItem('dsh-private-canary','synthetic-secret'))
    await page.getByRole('button',{name:'Test via existing DSH tunnel'}).click()
    await page.getByText('Draw.io '+manifest.version+' · Installed').waitFor()
    await page.getByRole('checkbox',{name:/synthetic-only/}).check()
    await page.getByRole('button',{name:'Start tunnel trial'}).click()
    const iframe=page.locator('iframe[title="Tunnel diagram editor"]')
    await iframe.waitFor()
    assert.equal(await iframe.getAttribute('sandbox'),'allow-scripts allow-downloads')
    const frame=await (await iframe.elementHandle()).contentFrame()
    await frame.waitForLoadState('domcontentloaded')
    const isolation=await frame.evaluate(async()=>{
      const denied=fn=>{try{fn();return false}catch{return true}}
      const dom=denied(()=>parent.document.body),storage=denied(()=>localStorage.getItem('dsh-private-canary')),cookie=denied(()=>document.cookie)
      let apiBlocked=false;try{await fetch(location.origin+'/private-api')}catch{apiBlocked=true}
      let controlBlocked=false;try{await fetch(location.origin+'/diagram-studio/tunnel',{method:'POST',headers:{'content-type':'application/json'},body:'{"action":"status"}'})}catch{controlBlocked=true}
      return {origin:self.origin,dom,storage,cookie,apiBlocked,controlBlocked}
    })
    entry.isolation=isolation
    assert.deepEqual(isolation,{origin:'null',dom:true,storage:true,cookie:true,apiBlocked:true,controlBlocked:true})
    assert.equal(apiHits,0)
    await page.getByText('Editor loaded (synthetic trial).',{exact:true}).waitFor({timeout:45000})
    const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download sample XML'}).click()])
    assert.equal(download.suggestedFilename(),'tunnel-sample.drawio')
    await page.getByRole('button',{name:'PNG',exact:true}).click()
    await page.getByRole('dialog',{name:'Tunnel PNG preview'}).waitFor({timeout:20000})
    assert.ok(await page.getByRole('img',{name:'Tunnel sample PNG'}).evaluate(img=>img.complete&&img.naturalWidth>0))
    assert.equal(outside.length,0)
    assert.equal(manager.origin,null,'Tunnel must not start an extra listener')
    await mkdir('artifacts/tunnel-evaluation',{recursive:true})
    await page.screenshot({path:'artifacts/tunnel-evaluation/'+name+'.png'})
    entry.result='passed'
    console.log(name+' opaque same-host: isolation, handshake, PNG, no extra engine port passed')
    await context.close();await browser.close();browser=null;page=null
  }
}finally{
  await mkdir('artifacts/tunnel-evaluation',{recursive:true})
  if(page&&!page.isClosed())await page.screenshot({path:'artifacts/tunnel-evaluation/failure.png'}).catch(()=>{})
  await writeFile('artifacts/tunnel-evaluation/diagnostics.json',JSON.stringify(diagnostics,null,2))
  await browser?.close();tunnel?.close();manager?.dispose();server?.close();await rm(cache,{recursive:true,force:true})
}
