// A core transport can omit its duplicate anchor map only when every retained
// record has the same audited locator. Collection shards keep explicit maps.
export const coreAnchorEncoding='record-locators-v1';
const validAnchor=/^[a-z][a-z0-9-]{1,34}\/(0|[1-9][0-9]{0,4})-(0|[1-9][0-9]{0,4})$/;
export function restoreCoreAnchors(raw){
 if(!Object.hasOwn(raw??{},'anchor_encoding'))return raw;
 if(raw.anchor_encoding!==coreAnchorEncoding||Object.hasOwn(raw,'anchors')||
    !raw.record_metadata||typeof raw.record_metadata!=='object'||Array.isArray(raw.record_metadata))
  throw Error('Invalid core locator encoding.');
 const anchors=Object.fromEntries(Object.entries(raw.record_metadata).map(([ref,row])=>{
  if(typeof row?.bjt_anchor!=='string'||!validAnchor.test(row.bjt_anchor))throw Error('Invalid encoded core locator.');
  return [ref,row.bjt_anchor];
 }));
 return {...raw,anchors};
}
export function compactCoreAnchors(raw){
 const {anchors,...wire}=raw;
 if(!anchors||Object.hasOwn(raw,'anchor_encoding'))throw Error('Missing original core locators.');
 const encoded={...wire,anchor_encoding:coreAnchorEncoding};
 const rebuilt=restoreCoreAnchors(encoded).anchors;
 if(Object.keys(rebuilt).length!==Object.keys(anchors).length||
    Object.entries(rebuilt).some(([ref,anchor])=>!Object.hasOwn(anchors,ref)||anchors[ref]!==anchor))
  throw Error('Core locator maps disagree.');
 return encoded;
}
