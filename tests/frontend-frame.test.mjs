import test from 'node:test'
import assert from 'node:assert/strict'
import {FRAME_KIND,validFrameHello,frameHTML} from '../src/client/frontend-frame.mjs'
test('opaque frame handshake requires exact source, null origin, nonce and one port',()=>{
  const source={};const port={}
  const event={source,origin:'null',data:{kind:FRAME_KIND,nonce:'test'},ports:[port]}
  assert.equal(validFrameHello(event,source,'test'),true)
  assert.equal(validFrameHello({...event,source:{}},source,'test'),false)
  assert.equal(validFrameHello({...event,origin:'https://evil.example'},source,'test'),false)
  assert.equal(validFrameHello(event,source,'other'),false)
  assert.equal(validFrameHello({...event,ports:[]},source,'test'),false)
})
test('frontend frame hard-blocks network, file-system and inherited origin privileges',()=>{
 const html=frameHTML({script:'window.foo=1',css:'body{}',origin:'https://dsh.example',nonce:'12345678-1234-1234-1234-123456789abc'})
 assert.match(html,/connect-src 'none'/)
 assert.match(html,/frame-src 'none'/)
 assert.match(html,/targetOrigin="https:\/\/dsh.example"/)
 assert.doesNotMatch(html,/allow-same-origin|allow-popups/)
 assert.throws(()=>frameHTML({script:'',css:'',origin:'https://dsh.example',nonce:'12345678-1234-1234-1234-123456789abc'}))
})

test('mobile frontend reflows the upstream graph without changing iframe privilege boundaries',()=>{
 const html=frameHTML({script:'window.foo=1',css:'body{}',origin:'https://dsh.example',nonce:'12345678-1234-1234-1234-123456789abc'})
 assert.match(html,/window\.addEventListener\('resize'/)
 assert.match(html,/window\.innerWidth<700/)
 assert.match(html,/graph\.fit\(\)/)
 assert.match(html,/graph\.center/)
 assert.match(html,/ui\.sidebar\.hide\(\)/)
 assert.match(html,/sandbox|connect-src 'none'/)
 assert.doesNotMatch(html,/allow-same-origin|allow-popups/)
})
