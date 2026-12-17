import fastify from 'fastify';
import { trustedProxyConfig } from './trusted-proxy';

describe('original request protocol at a trusted proxy', () => {
  it.each(['', '  '])('trusts no forwarded headers without deployment configuration %j', async value => {
    const server = fastify({ trustProxy: trustedProxyConfig(value) });
    server.get('/', req => ({ protocol: req.protocol }));
    const result = await server.inject({ url: '/', headers: { 'x-forwarded-proto': 'https' } });
    expect(result.json()).toEqual({ protocol: 'http' });
    await server.close();
  });
  it('recognizes HTTPS from the configured edge but ignores an untrusted sender', async () => {
    const server = fastify({ trustProxy: trustedProxyConfig('127.0.0.1/32,172.30.80.0/24') });
    server.get('/', req => ({ protocol: req.protocol }));
    for (const remoteAddress of ['127.0.0.1', '172.30.80.2']) {
      expect((await server.inject({ url: '/', remoteAddress, headers: { 'x-forwarded-proto': 'https' } })).json()).toEqual({ protocol: 'https' });
    }
    expect((await server.inject({ url: '/', remoteAddress: '198.51.100.10', headers: { 'x-forwarded-proto': 'https' } })).json()).toEqual({ protocol: 'http' });
    await server.close();
  });
  it('accepts Compose private networks', () => expect(trustedProxyConfig('loopback,uniquelocal')).toEqual(['loopback', 'uniquelocal']));
  it.each(['true', '*', '0.0.0.0/33', '::1/129', '127.0.0.1/bad', '127.0.0.1,,::1'])('fails configuration with an invalid trust range %s', value => {
    expect(() => trustedProxyConfig(value)).toThrow(/TRUSTED_PROXY_CIDRS/);
  });
});
