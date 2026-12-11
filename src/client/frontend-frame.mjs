// Isolated opaque-origin frontend: no server route, port or Cloudflare hostname.
export const FRAME_KIND='dds:frontend-port:v1'
export function validFrameHello(event,source,nonce){
  return !!source&&event.source===source&&event.origin==='null'&&
    event.data?.kind===FRAME_KIND&&event.data?.nonce===nonce&&
    event.ports?.length===1
}
function escapeScript(value){return value.replace(/<\/script/gi,'<\\\/script').replace(/<!--/g,'<\\x21--')}
function escapeStyle(value){return value.replace(/<\/style/gi,'<\\\/style')}
export function frameHTML({script,css,origin,nonce}){
  if(typeof script!=='string'||!script.length||typeof css!=='string')throw Error('Missing verified bundled editor.')
  if(!/^https?:\/\/[^/]+$/.test(origin)||!/^[0-9a-f-]{36}$/.test(nonce))throw Error('Invalid frame handshake.')
  const bootstrap=`"use strict";
const targetOrigin=${JSON.stringify(origin)},token=${JSON.stringify(nonce)};
const channel=new MessageChannel(); const port=channel.port1;
let ui=null,baseline=null,readOnly=false,last=null,booted=false;\nlet lastWidth=0,lastHeight=0;\nfunction reflow(){\n  if(!ui)return;\n  const w=window.innerWidth,h=window.innerHeight;\n  if(w<1||h<1)return;\n  const graph=ui.editor.graph;\n  // The embedded upstream editor calculates its panes at startup. Keep\n  // them synchronized with the actual iframe viewport (not the DSH tab).\n  if(w!==lastWidth||h!==lastHeight){lastWidth=w;lastHeight=h;\n    if(typeof ui.refresh==='function')ui.refresh();\n    if(typeof ui.editor?.graph?.sizeDidChange==='function')graph.sizeDidChange();\n  }\n}\nwindow.addEventListener('resize',()=>requestAnimationFrame(reflow));
function tell(event,extra={}){port.postMessage({event,...extra})}
function fail(error){tell('error',{message:String(error?.message||error).slice(0,240)})}
window.addEventListener('error',e=>{fail(e.error||e.message)},false);
window.addEventListener('unhandledrejection',e=>{fail(e.reason)},false);
window.urlParams={offline:'1',local:'1',stealth:'1',pwa:'0',embed:'0',lang:'en'};
window.mxLanguage='en';
window.DRAWIO_PUBLIC_BUILD=true; window.EXPORT_URL=null;
window.DRAWIO_BASE_URL=null; window.DRAW_MATH_URL=null;
window.PROXY_URL=''; window.STENCIL_PATH='';window.SHAPES_PATH='';
window.IMAGE_PATH='';window.GRAPH_IMAGE_PATH='';window.STYLE_PATH='';
window.mxIntegrateCallback=function(){
  try{
    ui=new EditorUi(new Editor());
    const graph=ui.editor.graph;
    const originalSave=ui.saveFile?.bind(ui);
    ui.saveFile=function(){tell('save',{xml:ui.getFileData(true)})};
    graph.getModel().addListener(mxEvent.CHANGE,()=>{
      if(readOnly)return;
      clearTimeout(window.__ddsEditTimer);
      window.__ddsEditTimer=setTimeout(()=>{
        try{const xml=ui.getFileData(true);if(xml!==last){last=xml;tell('autosave',{xml})}}catch(e){fail(e)}
      },350);
    });
    booted=true;requestAnimationFrame(reflow);tell('init')
  }catch(e){fail(e)}
};
port.onmessage=function(ev){
  const m=ev.data;
  if(!m||typeof m!=='object'||!booted)return;
  try{
    if(m.action==='load'){
      if(typeof m.xml!=='string'||m.xml.length>2097152)throw Error('Invalid editor load')
      readOnly=!!m.readOnly; baseline=m.xml;
      ui.setFileData(m.xml);last=m.xml;\n      requestAnimationFrame(()=>{\n        if(window.innerWidth<700){\n          // Desktop-sized sidebars can consume almost all of a narrow iframe.\n          if(ui.format?.isVisible?.())ui.format.setVisible(false);\n          if(typeof ui.sidebar?.hide==='function')ui.sidebar.hide();\n        }\n        reflow();\n        if(window.innerWidth<700){\n          const graph=ui.editor.graph;\n          if(typeof graph.fit==='function')graph.fit();\n          if(typeof graph.center==='function')graph.center();\n        }\n      });
      if(readOnly)ui.editor.graph.setEnabled(false);
      tell('load')
    }else if(m.action==='insert'){
      if(readOnly)throw Error('Read-only diagram')
      const graph=ui.editor.graph,model=graph.getModel();
      model.beginUpdate()
      try{graph.insertVertex(graph.getDefaultParent(),null,'Box',80,80,140,70,'rounded=1;whiteSpace=wrap;html=1;')}
      finally{model.endUpdate()}
      tell('inserted')
    }else if(m.action==='snapshot'){
      tell(m.intent==='save'?'save':'snapshot',{xml:ui.getFileData(true),intent:m.intent||''})
    }else if(m.action==='fit'){
      reflow();ui.editor.graph.fit();if(typeof ui.editor.graph.center==='function')ui.editor.graph.center()
    }
  }catch(e){fail(e)}
};
port.start();
window.parent.postMessage({kind:${JSON.stringify(FRAME_KIND)},nonce:token},targetOrigin,[channel.port2]);
`
  const csp="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' data:; img-src data: blob:; font-src data:; connect-src 'none'; media-src 'none'; frame-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none';"
  return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<meta http-equiv="Content-Security-Policy" content="'+csp+'">'+
    '<style>html,body{width:100%;height:100%;margin:0;overflow:hidden}body{background:#fff}'+\n    '.geDiagramContainer{max-width:none!important}</style><style>'+
    escapeStyle(css)+'</style></head><body class="geEditor"><script>'+
    escapeScript(bootstrap)+'</script><script>'+escapeScript(script)+
    '</script></body></html>'
}
