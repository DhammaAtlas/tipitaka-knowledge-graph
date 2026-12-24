// Regression guard, not a claim about the maximum supported corpus size.
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
const path=process.argv[2];
if(!path)throw Error('Specify the packaged Worker module.');
const body=readFileSync(path);
const rawBudget=2_000_000;
const gzipBudget=1_150_000;
const operationalGzipTarget=920_000;
const zipped=gzipSync(body,{level:9}).byteLength;
console.log(`Worker: ${body.byteLength}/${rawBudget} raw bytes; ${zipped}/${gzipBudget} gzip bytes.`);
console.log('Operational headroom target: '+zipped+' < '+operationalGzipTarget+' gzip bytes.');
if(body.byteLength>rawBudget||zipped>gzipBudget||zipped>=operationalGzipTarget)
 throw Error('Worker size budget exceeded. Externalize bulky data/assets before increasing the budget.');
