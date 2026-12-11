const wrap=(body,name)=>'<mxfile><diagram id="page-1" name="'+name+'"><mxGraphModel grid="1" page="1"><root><mxCell id="0"/><mxCell id="1" parent="0"/>'+body+'</root></mxGraphModel></diagram></mxfile>'
const node=(id,label,x,y,style='rounded=1;whiteSpace=wrap;html=0;')=>'<mxCell id="'+id+'" value="'+label+'" style="'+style+'" vertex="1" parent="1"><mxGeometry x="'+x+'" y="'+y+'" width="140" height="56" as="geometry"/></mxCell>'
const edge=(id,a,b)=>'<mxCell id="'+id+'" edge="1" parent="1" source="'+a+'" target="'+b+'" style="edgeStyle=orthogonalEdgeStyle;endArrow=block;"><mxGeometry relative="1" as="geometry"/></mxCell>'
export const TEMPLATES=Object.freeze([
{id:'flow',label:'Simple workflow',xml:wrap(node('a','Start',80,40)+node('b','Review',80,140)+node('c','Done',80,240)+edge('e1','a','b')+edge('e2','b','c'),'Workflow')},
{id:'architecture',label:'Three-tier architecture',xml:wrap(node('a','Client',80,40)+node('b','API',80,140)+node('c','Database',80,240,'shape=cylinder3;whiteSpace=wrap;html=0;')+edge('e1','a','b')+edge('e2','b','c'),'Architecture')},
{id:'org',label:'Organization chart',xml:wrap(node('a','Lead',180,40)+node('b','Team A',60,140)+node('c','Team B',300,140)+edge('e1','a','b')+edge('e2','a','c'),'Organization')}
])
export function mermaidLoad(source,title){
  if(typeof source!=='string'||!source.trim()||new TextEncoder().encode(source).length>65536)throw Error('Mermaid source must be 1–65536 bytes.')
  return JSON.stringify({action:'load',descriptor:{format:'mermaid',data:source,wrap:true},sourceMetadata:{key:'mermaidSource',value:source},title,autosave:1,noExitBtn:1,saveAndExit:0})
}
