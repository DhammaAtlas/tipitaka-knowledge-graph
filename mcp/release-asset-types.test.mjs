import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {releaseAssetType} from './release-asset-types.mjs';
import {createGraphAssetReader} from './graph-assets.mjs';

const body=Buffer.from([0,255,17,0,218,89,67]);
const info={size:body.length,sha256:createHash('sha256').update(body).digest('hex')};
const routes=[
 ['/assets/noto-sans-sinhala-sinhala-400-normal-C8XOyZMO.woff','font/woff'],
 ['/assets/noto-sans-sinhala-sinhala-400-normal-B-I-Ey6b.woff2','font/woff2'],
 ['/assets/cormorant-garamond-latin-600-normal-2CBVLo0M.woff','font/woff'],
 ['/assets/cormorant-garamond-latin-600-normal-Co1r35X9.woff2','font/woff2'],
 ['/licenses/noto-sans-sinhala-OFL.txt','text/plain; charset=utf-8'],
 ['/licenses/cormorant-garamond-OFL.txt','text/plain; charset=utf-8'],
 ['/assets/three.module-Cch2MlSt.js','text/javascript; charset=utf-8'],
 ['/licenses/three-MIT.txt','text/plain; charset=utf-8'],
];

test('external static assets are restricted to both font families, licenses and one hash-shaped Three vendor route',()=>{
 for(const [route,type] of routes)assert.equal(releaseAssetType(route),type);
 for(const route of ['/assets/index.js','/assets/index.css','/assets/three.module.js','/assets/3d-force-graph-sxlMDAc0.js','/assets/index-DGn084kJ.js','/assets/three.module-short.js','/assets/three.module-Cch2MlSt.js.map','/assets/three.module-../../foo.js','/assets/other.woff2','/assets/noto-sans-sinhala-sinhala-400-normal-../../foo.woff2','/licenses/custom.txt','/data/raw/kn-ud.json','/../../secret']){
  assert.equal(releaseAssetType(route),null);
  assert.throws(()=>createGraphAssetReader({[route]:info}),/Invalid graph asset manifest/);
 }
});

test('external fonts, license and Three vendor preserve exact bytes, MIME and scoped origin',async()=>{
 const reader=createGraphAssetReader(Object.fromEntries(routes.map(([route])=>[route,info])),{
  origin:'https://assets.example/release/',
  fetchImpl:async(url,opts)=>{
   const match=routes.find(([route])=>url.href==='https://assets.example/release'+route);
   assert.ok(match);
   assert.equal(opts.redirect,'manual');
   assert.equal(opts.headers.accept,match[1].split(';')[0]);
   return new Response(body);
  },
 });
 for(const [route,type] of routes){
  assert.equal(reader.type(route),type);
  assert.deepEqual(Buffer.from(await reader.bytes(route)),body);
  await assert.rejects(reader.json(route),/Not a graph JSON route/);
 }
 assert.equal(reader.type('/assets/index.js'),null);
});

test('fonts and vendor fail closed with wrong SHA-256/length and redirects',async()=>{
 for(const route of [routes[0][0],routes[6][0]]){
 for(const [content,pattern] of [[Buffer.alloc(body.length),/integrity/],[body.subarray(1),/shorter/],[Buffer.concat([body,body]),/larger/]]){
  const reader=createGraphAssetReader({[route]:info},{origin:'https://assets.example/release/',fetchImpl:async()=>new Response(content)});
  await assert.rejects(reader.bytes(route),pattern);
 }
 const reader=createGraphAssetReader({[route]:info},{origin:'https://assets.example/release/',fetchImpl:async()=>new Response(null,{status:302,headers:{location:'https://bad.example/'}})});
 await assert.rejects(reader.bytes(route),/302/);
 }
});
