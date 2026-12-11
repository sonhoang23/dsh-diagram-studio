await import('./vendor-frontend.mjs')
import {build} from 'esbuild'
import {mkdir} from 'node:fs/promises'
await mkdir('lib',{recursive:true})
await build({entryPoints:['src/index.js'],outfile:'lib/index.js',bundle:true,platform:'node',format:'esm',external:['@deepseek-ai/schemastery','@deepseek-ai/cordis'],banner:{js:"import {createRequire as __ddsCreateRequire} from 'node:module'; const require=__ddsCreateRequire(import.meta.url);"},target:'node24'})
const browser={bundle:true,platform:'browser',target:'es2022',jsx:'automatic',loader:{'.css':'text'},define:{'process.env.NODE_ENV':'"production"'},minify:true}
await build({...browser,entryPoints:['src/client/index.jsx'],outfile:'lib/client.js',format:'cjs',external:['react','react/jsx-runtime','react-dom','react-dom/client','@deepseek-ai/cordis'],banner:{js:'window.__ModuleLoader__.load({ id: "dsh-diagram-studio", factory: (require) => { var module = { exports: {} }; var exports = module.exports;'},footer:{js:'return module.exports; } });'}})
await build({...browser,entryPoints:['src/demo.jsx'],outfile:'demo/app.js',format:'esm'})

await build({...browser,entryPoints:['src/frontend-demo.jsx'],outfile:'demo/frontend.js',format:'esm'})
