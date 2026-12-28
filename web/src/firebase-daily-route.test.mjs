import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
test('Firebase only rewrites exact daily routes and keeps static source boundaries', async () => {
  const {hosting}=JSON.parse(await readFile(new URL('../../firebase.json', import.meta.url),'utf8'));
  assert.equal(hosting.target,'tipitaka');
  assert.equal(hosting.public,'web/dist');
  assert.deepEqual(hosting.rewrites,[{source:'/daily',destination:'/index.html'},{source:'/daily/',destination:'/index.html'}]);
  for (const route of ['/api/mcp','/data/core_graph.json','/assets/example.js','/unknown']) assert.ok(hosting.rewrites.every(r=>r.source!==route));
});
