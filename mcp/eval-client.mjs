// Run the real MCP request/response protocol for the Python grounding evaluator.
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';

const [casesPath, graphPath, endpoint] = process.argv.slice(2);
const cases = JSON.parse(await readFile(casesPath, 'utf8')).cases;
const server = fileURLToPath(new URL('./server.mjs', import.meta.url));
const transport = endpoint
  ? new StreamableHTTPClientTransport(new URL(endpoint))
  : new StdioClientTransport({command:process.execPath,args:[server,graphPath],stderr:'pipe'});
const client = new Client({name:'tipitaka-grounding-eval',version:'1.0.0'});
try {
  await client.connect(transport);
  const {tools} = await client.listTools();
  const output = [];
  for (const {id,tool,args} of cases) {
    try {
      const result = await client.callTool({name:tool,arguments:args});
      if (result.isError) {
        output.push({id,error:result.content?.[0]?.text ?? 'MCP returned an error'});
      } else {
        const data = result.structuredContent ?? JSON.parse(result.content[0].text);
        output.push({id,data});
      }
    } catch (error) {
      output.push({id,error:error.message});
    }
  }
  process.stdout.write(JSON.stringify({tools,output}));
} finally {
  await client.close();
}
