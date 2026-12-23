// Visual detail only; every verified link and node remains in the graph and
// retains its native hit identity. Keep expensive curved tubes for emphasis.
export function linkWidthFor({mode,focusActive,focused,hovered,flying}){
 if(hovered)return 2.3;
 if(flying)return 2.25;
 if(focused)return mode==='galaxy'?1.15:1.45;
 return mode==='galaxy'?0:focusActive?.07:.17;
}
export function nodeDetailFor({mode,node,focused,bridge}){
 if(mode==='galaxy')return focused||node.type==='Collection'?'high':'low';
 return mode==='full'&&!focused&&!bridge?'low':'high';
}
export function emphasizedParticleIds(links,focusEdges,semantic,limit=12){
 return new Set(links.filter(e=>focusEdges.has(e.id)&&semantic(e)).slice(0,limit).map(e=>e.id));
}
