// Real pinned engine in a synthetic host. No actual DSH runtime or user data.
import {chromium} from 'playwright'
import {createServer} from 'node:http'
import {readFile,mkdtemp,rm,mkdir,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {EngineManager} from '../src/server/engine-manager.mjs'
import {engineRoute} from '../src/server/route.mjs'
import {downloadPinned} from '../src/server/provision.mjs'
const appOrigin='http://127.0.0.1:4173'
const cache=await mkdtemp(join(tmpdir(),'dds-managed-eval-'))
const manifest=JSON.parse(await readFile('engine/manifest.json','utf8'))
let downloads=0,engineOrigin,manager,server,browser,page
const errors=[],external=new Set()
try{
  manager=new EngineManager(manifest,{cache,download:async(...args)=>{downloads++;await downloadPinned(...args)}})
  const route=engineRoute(manager,{requestRejection:req=>req.headers.origin===appOrigin?undefined:403})
  const [html,app]=await Promise.all([readFile('demo/index.html'),readFile('demo/app.js')])
  server=createServer((req,res)=>{
    if(req.url==='/diagram-studio/engine')return route.handler(req,res)
    if(req.url==='/app.js'){res.setHeader('content-type','text/javascript');res.end(app);return}
    res.setHeader('content-type','text/html');res.end(html)
  })
  await new Promise((ok,no)=>{server.once('error',no);server.listen(4173,'127.0.0.1',ok)})
  browser=await chromium.launch({headless:true})
  const context=await browser.newContext({viewport:{width:1280,height:800},acceptDownloads:true,serviceWorkers:'block'})
  await context.route('**/*',async route=>{
    const url=new URL(route.request().url())
    if(url.origin===appOrigin)return route.continue()
    if(manager.origin&&url.origin===manager.origin)return route.continue()
    if(['blob:','data:'].includes(url.protocol))return route.continue()
    external.add(url.origin);return route.abort()
  })
  page=await context.newPage();page.on('pageerror',e=>errors.push(e.message))
  await page.goto(appOrigin+'/?managed=1')
  await page.getByText('Engine not installed. Download once, then reuse the local cache.').waitFor()
  assert.equal(downloads,0);assert.equal(await page.locator('iframe').count(),0)
  await page.getByLabel('Template').selectOption('flow')
  await page.getByRole('checkbox',{name:/understand/i}).check()
  assert.equal(await page.getByRole('button',{name:'Start editor'}).isDisabled(),true)
  await page.getByRole('checkbox',{name:/accept the upstream evaluation terms/i}).check()
  await page.getByRole('button',{name:'Start editor'}).click()
  await page.getByRole('status').filter({hasText:'Editor loaded'}).waitFor({timeout:210000})
  assert.equal(downloads,1);engineOrigin=manager.origin;assert.ok(engineOrigin)
  assert.notEqual(new URL(engineOrigin).port,'8080')
  const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download XML'}).click()])
  assert.equal(download.suggestedFilename(),'flow.drawio')
  await page.getByRole('button',{name:'PNG',exact:true}).click()
  await page.getByRole('dialog',{name:'PNG preview'}).waitFor({timeout:20000})
  await page.getByRole('dialog',{name:'PNG preview'}).getByRole('button',{name:'Close'}).click()
  page.once('dialog',d=>d.accept())
  await page.getByRole('button',{name:'Close',exact:true}).click()
  await page.getByText('Engine installed; starts automatically when you open the editor.').waitFor()
  assert.equal(await page.getByRole('checkbox',{name:/accept the upstream evaluation terms/i}).count(),0)
  await page.getByRole('checkbox',{name:/understand/i}).check()
  await page.getByRole('button',{name:'Start editor'}).click()
  await page.getByRole('status').filter({hasText:'Editor loaded'}).waitFor({timeout:30000})
  assert.equal(downloads,1);assert.equal(manager.origin,engineOrigin)
  assert.equal(external.size,0,'Unexpected external browser requests: '+[...external].join(', '))
  assert.deepEqual(errors,[])
  await context.close()
  console.log('Managed real engine: consent, verified download, dynamic port, handshake, PNG, reuse passed')
}finally{
  await mkdir('artifacts/managed-evaluation',{recursive:true})
  if(page&&!page.isClosed())await page.screenshot({path:'artifacts/managed-evaluation/desktop.png'}).catch(()=>{})
  await writeFile('artifacts/managed-evaluation/diagnostics.json',JSON.stringify({downloads,engineOrigin,errors,external:[...external]},null,2))
  await browser?.close();manager?.dispose();server?.close();await rm(cache,{recursive:true,force:true})
}
