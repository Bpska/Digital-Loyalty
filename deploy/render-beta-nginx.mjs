import { readFile } from 'node:fs/promises';
import { isIP } from 'node:net';

export async function renderBetaNginx({ host, panelPort = 6004, httpOnly = false }) {
  // IPv4 is supported for the supplied beta; DNS names support a later domain.
  if (!host || !(isIP(host) === 4 || (host.length <= 253 && host.includes('.') && host.split('.').every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))))) {
    throw new Error('Provide an IPv4 address or DNS hostname without a scheme, path, or port.');
  }
  if (!Number.isInteger(Number(panelPort)) || Number(panelPort) < 1 || Number(panelPort) > 65535) throw new Error('Invalid panel port.');
  const template = await readFile(new URL('./nginx/beta.conf.template', import.meta.url), 'utf8');
  if (httpOnly) {
    // Bootstrap ACME only; never serve the sign-in page before TLS is installed.
    return template.split('\nserver {\n    listen 443 ssl;')[0]
      .replace('if ($request_method !~ ^(GET|HEAD)$) { return 426; }\n        return 308 https://__BETA_HOST__$request_uri;', 'return 503;')
      .replaceAll('__BETA_HOST__', host);
  }
  return template.replaceAll('__BETA_HOST__', host).replaceAll('__PANEL_PORT__', String(panelPort));
}

if (process.argv[1] && new URL(import.meta.url).pathname.toLowerCase().endsWith(process.argv[1].replaceAll('\\', '/').toLowerCase())) {
  const args = process.argv.slice(2);
  const host = args[args.indexOf('--host') + 1];
  const panelPort = args.includes('--panel-port') ? Number(args[args.indexOf('--panel-port') + 1]) : 6004;
  try { process.stdout.write(await renderBetaNginx({ host, panelPort, httpOnly: args.includes('--http-only') })); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
