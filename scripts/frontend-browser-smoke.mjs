import {chromium} from 'playwright'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const origin='http://127.0.0.1:4189'
const app=await readFile('demo/frontend.js'),html=await readFile('demo/frontend.html')
const server=createServer((req,res)=>{
  if(req.url==='/frontend.js'){res.setHeader('content-type','text/javascript');res.end(app)}
  else{res.setHeader('content-type','text/html');res.end(html)}
})
await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(4189,'127.0.0.1',resolve)})
let browser
try{
  browser=await chromium.launch({headless:true})
  for(const viewport of [{width:1280,height:800},{width:390,height:844}]){
    const context=await browser.newContext({viewport,acceptDownloads:true})
    const requests=[]
    await context.route('**/*',route=>{
      const url=new URL(route.request().url())
      if(url.protocol==='about:'||url.protocol==='blob:'||url.origin===origin)return route.continue()
      requests.push(url.href);return route.abort()
    })
    const page=await context.newPage()
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(origin,{waitUntil:'domcontentloaded'})
    await page.getByRole('button',{name:'Open editor'}).click()
    try{
      await page.getByRole('status').filter({hasText:'Editor ready'}).waitFor({timeout:30000})
    }catch{
      throw Error('Upstream editor failed: '+(await page.locator('footer').innerText())+'; browser errors='+errors.slice(0,5).join(' | '))
    }
    assert.equal(await page.locator('iframe[sandbox="allow-scripts allow-downloads"]').count(),1)
    assert.deepEqual(requests,[],'frontend frame initiated a network request')
    const saved=async()=>{
      const [download]=await Promise.all([
        page.waitForEvent('download',{timeout:15000}),
        page.getByRole('button',{name:'Save',exact:true}).click()
      ])
      assert.match(download.suggestedFilename(),/\.drawio$/)
      return readFile(await download.path(),'utf8')
    }
    const before=await saved()
    await page.getByRole('button',{name:'Add box'}).click()
    const after=await saved()
    assert.notEqual(after,before,'inserted upstream mxGraph cell must change XML')
    assert.match(after,/<mxfile/)
    await context.close()
    console.log('Frontend-only real upstream smoke OK',viewport)
  }
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve))}
