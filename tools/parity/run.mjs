import scenarios from './scenarios.mjs';
import { writeFile } from 'node:fs/promises';

const targets = [process.env.PARITY_A ?? 'http://localhost:4101', process.env.PARITY_B ?? 'http://localhost:4102'];
const normalize = (value) => JSON.stringify(value)
  .replace(/[0-9a-f]{8}-[0-9a-f-]{27,}/gi, '<id>')
  .replace(/\d{4}-\d\d-\d\dT[^ ]+/g, '<timestamp>');
const results = [];
for (const scenario of scenarios) {
  const responses = [];
  for (const target of targets) {
    const response = await fetch(target + scenario.path, {
      method: scenario.method,
      headers: { 'content-type': 'application/json' },
      body: scenario.body === undefined ? undefined : JSON.stringify(scenario.body)
    });
    const text = await response.text();
    responses.push({ status: response.status, type: response.headers.get('content-type'), body: normalize(text) });
  }
  const pass = JSON.stringify(responses[0]) === JSON.stringify(responses[1]);
  results.push({ scenario: scenario.name, pass, a: responses[0], b: responses[1] });
}
const lines = ['# Parity report', '', '## Express versus Express proof', '', '| Scenario | Result |', '| --- | --- |'];
for (const result of results) lines.push(`| ${result.scenario} | ${result.pass ? 'PASS' : 'FAIL'} |`);
for (const result of results.filter((item) => !item.pass)) lines.push('', `## ${result.scenario}`, '', '```json', JSON.stringify(result, null, 2), '```');
await writeFile('docs/parity/REPORT.md', lines.join('\n') + '\n');
if (results.some((result) => !result.pass)) process.exitCode = 1;
