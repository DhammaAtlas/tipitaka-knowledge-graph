import {defineConfig} from 'vite';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const graphPath = fileURLToPath(new URL('../graph/verified_graph.json', import.meta.url));
function serveVerifiedGraph(server) {
  server.middlewares.use(async (req,res,next) => {
    if (req.url?.split('?')[0] !== '/graph/verified_graph.json') return next();
    const host = req.headers.host ?? '';
    const loopback = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::[0-9]+)?$/i;
    if (!loopback.test(host) || !['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress) ||
        (req.headers.origin && !['http://'+host,'https://'+host].includes(req.headers.origin)) ||
        ['cross-site','same-site'].includes(req.headers['sec-fetch-site'])) {
      res.statusCode=403; return res.end('The graph is available only from this local viewer.');
    }
    if (req.method !== 'GET') { res.statusCode=405; return res.end(); }
    try {
      const source=await readFile(graphPath);
      res.setHeader('Content-Type','application/json; charset=utf-8');
      res.setHeader('Cache-Control','no-store');
      res.end(source);
    } catch {
      res.statusCode=404;
      res.end('Generate graph/verified_graph.json using the pipeline in the repository README.');
    }
  });
}
export default defineConfig({server:{host:'127.0.0.1',cors:false},preview:{host:'127.0.0.1',cors:false},plugins:[{name:'local-verified-graph',configureServer:serveVerifiedGraph,configurePreviewServer:serveVerifiedGraph}]});
