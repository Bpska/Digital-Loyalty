const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { spawn } = require('node:child_process');
const readline = require('node:readline');
const path = require('node:path');
test('stdio bridge carries an MCP handshake and tool calls over authenticated HTTP', async (t) => {
  const methods = [];
  const server = http.createServer(async (request, reply) => {
    assert.equal(request.headers.authorization, 'Bearer test-only-credential');
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const body = JSON.parse(Buffer.concat(chunks).toString());
    methods.push(body.method);
    const result =
      body.method === 'initialize'
        ? {
            protocolVersion: '2025-11-25',
            capabilities: { tools: {} },
            serverInfo: { name: 'test-server', version: '1' },
          }
        : body.method === 'tools/list'
          ? { tools: [{ name: 'heylane_health' }] }
          : { content: [{ type: 'text', text: '{"status":"ok"}' }] };
    reply.setHeader('Content-Type', 'application/json');
    reply.end(JSON.stringify({ jsonrpc: '2.0', id: body.id, result }));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const child = spawn(
    process.execPath,
    [path.join(__dirname, 'heylane-mcp.cjs')],
    {
      env: {
        ...process.env,
        HEYLANE_MCP_URL: `http://127.0.0.1:${server.address().port}/mcp`,
        HEYLANE_MCP_TOKEN: 'test-only-credential',
      },
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'pipe'],
    }
  );
  t.after(() => child.kill());
  const lines = readline.createInterface({ input: child.stdout });
  const pending = new Map();
  lines.on('line', (line) => {
    const response = JSON.parse(line);
    pending.get(response.id)?.(response);
  });
  async function call(id, method, params = {}) {
    const response = new Promise((resolve) => pending.set(id, resolve));
    child.stdin.write(
      JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'
    );
    return response;
  }
  assert.equal(
    (await call(1, 'initialize', { protocolVersion: '2025-11-25' })).result
      .serverInfo.name,
    'test-server'
  );
  assert.equal(
    (await call(2, 'tools/list')).result.tools[0].name,
    'heylane_health'
  );
  assert.equal(
    JSON.parse(
      (await call(3, 'tools/call', { name: 'heylane_health', arguments: {} }))
        .result.content[0].text
    ).status,
    'ok'
  );
  assert.deepEqual(methods, ['initialize', 'tools/list', 'tools/call']);
});
