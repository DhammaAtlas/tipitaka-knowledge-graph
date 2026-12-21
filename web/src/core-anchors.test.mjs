import test from 'node:test';
import assert from 'node:assert/strict';
import {compactCoreAnchors,restoreCoreAnchors} from './core-anchors.mjs';
const data={anchors:{'vv1.15#s06':'kn-vv/13-1'},record_metadata:{'vv1.15#s06':{bjt_anchor:'kn-vv/13-1',bjt_anchor_end:'kn-vv/13-2'}}};
test('core locator transport is lossless including range metadata',()=>{
 const wire=compactCoreAnchors(data);assert.equal(wire.anchors,undefined);
 const {anchor_encoding,...rest}=restoreCoreAnchors(JSON.parse(JSON.stringify(wire)));
 assert.equal(anchor_encoding,'record-locators-v1');assert.deepEqual(rest,data);
 assert.equal(restoreCoreAnchors(data),data);
});
test('invalid or ambiguous locators fail closed',()=>{
 assert.throws(()=>compactCoreAnchors({...data,anchors:{'vv1.15#s06':'kn-vv/13-2'}}),/disagree/);
 assert.throws(()=>restoreCoreAnchors({anchor_encoding:'record-locators-v1',record_metadata:{x:{bjt_anchor:'https://fake'}}}),/locator/);
});
