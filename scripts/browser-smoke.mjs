import {chromium} from 'playwright'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const origin='http://127.0.0.1:4173',engine='http://127.0.0.1:8080'
const mock=`<!doctype html><button id="save">Save</button><script>
const parentOrigin='${origin}';let xml='';
function emit(value){parent.postMessage(JSON.stringify(value),parentOrigin)}
window.addEventListener('message',e=>{if(e.origin!==parentOrigin||e.source!==parent)return;const m=JSON.parse(e.data);if(m.action==='load'){xml=m.xml||'<mxfile><diagram name="Converted"><mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/></root></mxGraphModel></diagram></mxfile>';emit({event:'load'});}if(m.action==='export')emit({event:'export',format:'png',data:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a/2sAAAAASUVORK5CYII='});});
document.getElementById('save').onclick=()=>{emit({event:'autosave',xml});emit({event:'save',xml});};emit({event:'init'});
</script>`;
const app=await readFile('demo/app.js'),html=await readFile('demo/index.html');
const server=createServer((req,res)=>{if(req.url==='/app.js'){res.setHeader('content-type','text/javascript');res.end(app)}else{res.setHeader('content-type','text/html');res.end(html)}})
const editor=createServer((req,res)=>{res.setHeader('content-type','text/html');res.end(mock)})
const listen=(s,port)=>new Promise((resolve,reject)=>{s.once('error',reject);s.listen(port,'127.0.0.1',resolve)})
let browser
try{
  await listen(server,4173);await listen(editor,8080)
  browser=await chromium.launch({headless:true})
  for(const viewport of [{width:1280,height:800},{width:390,height:844}]){
    const context=await browser.newContext({viewport,acceptDownloads:true})
    await context.route('**/*',route=>{const u=new URL(route.request().url());return [origin,engine].includes(u.origin)?route.continue():route.abort()})
    const page=await context.newPage()
    const errors=[];page.on('pageerror',e=>errors.push(e.message))
    await page.goto(origin)
    assert.equal(await page.locator('iframe').count(),0)
    await page.getByRole('checkbox',{name:/understand/i}).check()
    await page.getByRole('button',{name:'Start editor'}).click()
    await page.getByRole('status').filter({hasText:'Editor loaded'}).waitFor()
    const frame=page.frameLocator('iframe')
    const [download]=await Promise.all([page.waitForEvent('download'),frame.getByRole('button',{name:'Save'}).click()])
    assert.match(download.suggestedFilename(),/\.drawio$/)
    await page.getByRole('button',{name:'PNG',exact:true}).click()
    await page.getByRole('dialog',{name:'PNG preview'}).waitFor()
    await page.getByRole('dialog',{name:'PNG preview'}).getByRole('button',{name:'Close'}).click()
    await page.getByRole('button',{name:'Focus',exact:true}).click()
    assert.ok(await page.locator('.dds-focus').isVisible())
    const bounds=await page.locator('iframe').boundingBox()
    assert.ok(bounds.height>viewport.height*.55)
    page.once('dialog',d=>d.accept())
    await page.getByRole('button',{name:'Close',exact:true}).click()
    await page.getByLabel('Language').selectOption('vi')
    await page.reload()
    assert.equal(await page.getByLabel('Ngôn ngữ').inputValue(),'vi')
    assert.deepEqual(errors,[])
    await context.close()
    console.log('Mock editor browser smoke passed',viewport)
  }
}finally{
  await browser?.close();server.close();editor.close()
}
