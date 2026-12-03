const { execFileSync, spawnSync } = require('node:child_process');
const { existsSync, readFileSync } = require('node:fs');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const { parseEnv } = require('node:util');

function redisIsReady(port) {
  try {
    return execFileSync('redis-cli', ['-h', '127.0.0.1', '-p', port, 'ping'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 1000,
    }).trim() === 'PONG';
  } catch {
    return false;
  }
}

async function startRedis(dataDir, port, evictionPolicy) {
  if (redisIsReady(port)) return;

  const logFile = path.join(dataDir, 'redis.log');
  execFileSync('redis-server', [
    '--bind', '127.0.0.1', '--port', port, '--dir', dataDir,
    '--appendonly', 'yes', '--maxmemory-policy', evictionPolicy,
    '--daemonize', 'yes', '--logfile', logFile,
    '--pidfile', path.join(dataDir, 'redis.pid'),
  ], { stdio: 'inherit' });

  for (let attempt = 0; attempt < 20; attempt += 1) {
    if (redisIsReady(port)) return;
    await delay(100);
  }
  throw new Error(`Redis did not become ready on port ${port}. See ${logFile}.`);
}

async function startLocalDatastores(projectDir) {
  const localDir = path.join(projectDir, '.local');
  const postgresDir = path.join(localDir, 'postgres');
  const versionFile = path.join(postgresDir, 'PG_VERSION');
  const envFile = path.join(projectDir, 'apps', 'api', '.env');
  if (process.platform !== 'darwin' || !existsSync(versionFile) || !existsSync(envFile)) return;

  const env = { ...parseEnv(readFileSync(envFile, 'utf8')), ...process.env };
  const usesLocalPort = (key, port) => {
    const url = URL.parse(env[key] ?? '');
    return url?.hostname === '127.0.0.1' && url.port === port;
  };

  if (usesLocalPort('DATABASE_URL', '55432')) {
    const version = readFileSync(versionFile, 'utf8').trim();
    const pgCtl = `/Library/PostgreSQL/${version}/bin/pg_ctl`;
    const { status, error } = spawnSync(pgCtl, [
      '-D', postgresDir, 'status',
    ], { stdio: 'ignore' });
    if (error) throw error;
    if (status === 3) {
      execFileSync(pgCtl, [
        '-D', postgresDir, '-l', path.join(postgresDir, 'server.log'), '-w', 'start',
      ], { stdio: 'inherit' });
    } else if (status !== 0) {
      throw new Error(`Could not check PostgreSQL status for ${postgresDir}.`);
    }
  }

  const cacheDir = path.join(localDir, 'redis-cache');
  const queueDir = path.join(localDir, 'redis-queue');
  if (usesLocalPort('REDIS_CACHE_URL', '56379') && existsSync(cacheDir)) {
    await startRedis(cacheDir, '56379', 'allkeys-lru');
  }
  if (usesLocalPort('REDIS_QUEUE_URL', '56380') && existsSync(queueDir)) {
    await startRedis(queueDir, '56380', 'noeviction');
  }
}

module.exports = startLocalDatastores;
