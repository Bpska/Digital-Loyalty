#!/usr/bin/env node
// Standard MCP stdio bridge. Credentials belong in the agent's environment.
const readline = require('node:readline');
const endpoint =
  process.env.HEYLANE_MCP_URL || 'http://127.0.0.1:4000/api/v1/mcp';
const token = process.env.HEYLANE_MCP_TOKEN;
const target = new URL(endpoint);
if (
  target.protocol !== 'https:' &&
  !['127.0.0.1', 'localhost', '[::1]'].includes(target.hostname)
) {
  process.stderr.write('Remote MCP endpoints require HTTPS.\n');
  process.exit(1);
}
if (!token) {
  process.stderr.write(
    'Set HEYLANE_MCP_TOKEN to an agent credential from the master panel.\n'
  );
  process.exit(1);
}
let protocolVersion;
const input = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
});
input.on('line', async (line) => {
  let message;
  try {
    message = JSON.parse(line);
  } catch {
    process.stdout.write(
      JSON.stringify({
        jsonrpc: '2.0',
        id: null,
        error: { code: -32700, message: 'Parse error' },
      }) + '\n'
    );
    return;
  }
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      redirect: 'error',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        Authorization: `Bearer ${token}`,
        ...(protocolVersion ? { 'MCP-Protocol-Version': protocolVersion } : {}),
      },
      body: JSON.stringify(message),
      signal: AbortSignal.timeout(20000),
    });
    if (response.status === 202) return;
    if (!response.ok)
      throw new Error(`MCP connection failed (HTTP ${response.status})`);
    const result = await response.json();
    if (message.method === 'initialize')
      protocolVersion = result.result?.protocolVersion;
    if (message.id !== undefined)
      process.stdout.write(JSON.stringify(result) + '\n');
  } catch (error) {
    if (message.id !== undefined)
      process.stdout.write(
        JSON.stringify({
          jsonrpc: '2.0',
          id: message.id,
          error: { code: -32603, message: error.message },
        }) + '\n'
      );
    else process.stderr.write('MCP notification could not be delivered.\n');
  }
});
