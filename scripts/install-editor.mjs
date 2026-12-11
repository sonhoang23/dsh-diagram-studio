import {readFile} from 'node:fs/promises'
import {EngineManager} from '../src/server/engine-manager.mjs'
if(!process.argv.includes('--accept-evaluation-terms'))throw Error('Read upstream evaluation terms in engine manifest and rerun with --accept-evaluation-terms.')
const manager=new EngineManager(JSON.parse(await readFile(new URL('../engine/manifest.json',import.meta.url),'utf8')))
try{console.log('Verified static editor:',await manager.ensureInstalled(true))}finally{manager.dispose()}
