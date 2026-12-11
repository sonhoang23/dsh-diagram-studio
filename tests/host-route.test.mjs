import test from 'node:test'
import assert from 'node:assert/strict'
import {controlURL} from '../src/client/tunnel-client.mjs'
test('DSH control URL respects page base',()=>{assert.equal(controlURL('https://example.test/').href,'https://example.test/diagram-studio/tunnel');assert.equal(controlURL('https://example.test/proxy/3080?token=x').href,'https://example.test/proxy/3080/diagram-studio/tunnel')})
