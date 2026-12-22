import test from 'node:test';
import assert from 'node:assert/strict';
import {compactCoreNodeColumns,restoreCoreNodeColumns} from './core-node-columns.mjs';
const core={record_encoding:'varint-columns-v5',frontcode_encoding:'front-code-v2',nodes:[
 ['cp1.1',2,'පාලි','සිංහල','Conduct of Akitti'],
 [[4,'2'],2,[3,'පාලි'],[3,'පරිවර්තනය',1],[11,'Saṅkha']],
 ['sila',0,'සීල','ශීලය','Ethical Conduct','Label','canonical',['sila']]
]};
test('browser node columns preserve mixed tuples and older uncolumned cores',()=>{
 assert.deepEqual(restoreCoreNodeColumns(compactCoreNodeColumns(core)),core);
 assert.strictEqual(restoreCoreNodeColumns(core),core);
});
test('browser node columns reject a malformed length, row or version',()=>{
 const good=compactCoreNodeColumns(core);
 const [tails,cols]=good.nodes;
 for(const broken of [
  {...good,node_column_encoding:'unknown'},
  {...good,nodes:[tails,[cols[0].slice(1),cols[1],cols[2]]]},
  {...good,nodes:[[[null],...tails.slice(1)],cols]},
 ])assert.throws(()=>restoreCoreNodeColumns(broken),/Invalid browser core node columns/);
});
