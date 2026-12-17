import test from 'node:test';
import assert from 'node:assert/strict';
import { renderBetaNginx } from './render-beta-nginx.mjs';

test('renders HTTPS for beta IP with exact path/query-preserving page redirect', async () => {
  const config = await renderBetaNginx({ host: '16.179.61.140' });
  assert.match(config, /return 308 https:\/\/16\.179\.61\.140\$request_uri;/);
  assert.match(config, /listen 443 ssl/);
  assert.match(config, /live\/16\.179\.61\.140\/fullchain.pem/);
  assert.match(config, /proxy_pass http:\/\/127.0.0.1:6004/);
  assert.match(config, /proxy_set_header X-Forwarded-Proto https/);
  assert.match(config, /proxy_cookie_flags ~ secure/);
  assert.doesNotMatch(config, /__BETA_HOST__|__PANEL_PORT__/);
});
test('bootstrap only serves ACME, keeps login unavailable before valid TLS', async () => {
  const config = await renderBetaNginx({ host: '16.179.61.140', httpOnly: true });
  assert.match(config, /acme-challenge/);
  assert.match(config, /return 503/);
  assert.doesNotMatch(config, /listen 443|proxy_pass|return 308/);
});
test('renders a DNS host and alternate root-compose panel port', async () => {
  const config = await renderBetaNginx({ host: 'beta.example.com', panelPort: 3004 });
  assert.match(config, /server_name beta.example.com;/);
  assert.match(config, /127.0.0.1:3004/);
});
test('rejects unsafe host/port substitutions', async () => {
  for (const host of ['https://beta.example.com', 'x; include /etc/passwd;', 'beta.example.com:80', '../bad']) await assert.rejects(renderBetaNginx({ host }));
  await assert.rejects(renderBetaNginx({ host: 'beta.example.com', panelPort: 0 }));
});
