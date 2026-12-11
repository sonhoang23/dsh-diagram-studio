// Synthetic evaluation only. Requires user-provisioned pinned engine on port 8080.
import {chromium} from 'playwright'
import {createServer} from 'node:http'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const appOrigin='http://127.0.0.1:4173',engineOrigin='http://127.0.0.1:8080'
const [html,app]=await Promise.all([readFile('demo/index.html'),readFile('demo/app.js')])
const server=createServer((req,res)=>{if(req.url==='/app.js'){res.setHeader('content-type','text/javascript');res.end(app)}else{res.setHeader('content-type','text/html');res.end(html)}})
let browser,page
const errors=[],external=new Set(),failed=[]
try{
  const response=await fetch(engineOrigin)
  assert.ok(response.ok,'Provision and start the pinned engine before running the test.')
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(4173,'127.0.0.1',resolve)})
  browser=await chromium.launch({headless:true})
  const context=await browser.newContext({viewport:{width:1280,height:800},acceptDownloads:true,serviceWorkers:'block'})
  await context.route('**/*',route=>{
    const u=new URL(route.request().url())
    if([appOrigin,engineOrigin].includes(u.origin))return route.continue()
    if(['data:','blob:'].includes(u.protocol))return route.continue()
    external.add(u.origin);return route.abort()
  })
  page=await context.newPage()
  page.on('pageerror',e=>errors.push(e.message))
  page.on('requestfailed',req=>failed.push(req.url().slice(0,240)+' '+req.failure()?.errorText))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
  await page.goto(appOrigin)
  await page.getByLabel('Template').selectOption('flow')
  await page.getByRole('checkbox',{name:/understand/i}).check()
  await page.getByRole('button',{name:'Start editor'}).click()
  await page.getByRole('status').filter({hasText:'Editor loaded'}).waitFor({timeout:30000})
  console.log('Actual pinned editor init/load handshake passed')
  await page.getByRole('button',{name:'Fit',exact:true}).click()
  // Validate independent XML export from the captured initial template.
  const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download XML'}).click()])
  assert.equal(download.suggestedFilename(),'flow.drawio')
  const xml=await readFile(await download.path(),'utf8')
  assert.ok(xml.includes('Workflow')&&xml.includes('Review'))
  console.log('Captured initial XML round-trip download passed')
  await page.getByRole('button',{name:'PNG',exact:true}).click()
  await page.getByRole('dialog',{name:'PNG preview'}).waitFor({timeout:20000})
  const img=page.getByRole('img',{name:'Diagram PNG preview'})
  await img.waitFor()
  assert.ok(await img.evaluate(el=>el.complete&&el.naturalWidth>0),'PNG must decode')
  console.log('Actual engine PNG export decoded')
  assert.equal(external.size,0,'Engine attempted external network requests: '+[...external].join(', '))
  console.log('No external requests observed by page routing (not an OS-level isolation proof)')
}finally{
  await mkdir('artifacts/engine-evaluation',{recursive:true})
  if(page)await page.screenshot({path:'artifacts/engine-evaluation/desktop.png'}).catch(()=>{})
  await writeFile('artifacts/engine-evaluation/diagnostics.json',JSON.stringify({errors,external:[...external],failed},null,2))
  await browser?.close()
  server.close()
}
