const { spawn } = require('node:child_process');
const path = require('node:path');
const { startAndroidApiBridge } = require('./android-api-bridge.cjs');
const apiPort = require('./dev-api-port.cjs');

async function main() {
  const apiUrl = `http://127.0.0.1:${apiPort}/api/v1`;
  try {
    const response = await fetch(`${apiUrl}/health/ready`, { signal: AbortSignal.timeout(5000) });
    const health = await response.json();
    if (!response.ok || health.status !== 'ok') throw new Error('API dependencies are not ready');
  } catch {
    console.error('The local backend is unavailable. Start it with npm run dev, then retry npm run dev:mobile.');
    process.exitCode = 1;
    return;
  }

  console.log('Backend API, PostgreSQL and Redis are ready.');
  const bridge = startAndroidApiBridge({ ports: [Number(apiPort)] });
  await bridge.ready;
  const flutterArgs = ['run', `--dart-define=API_BASE_URL=${apiUrl}`, ...process.argv.slice(2)];
  const windows = process.platform === 'win32';
  // PowerShell invokes flutter.bat without concatenating unescaped shell args.
  const quote = value => `'${value.replace(/'/g, "''")}'`;
  const command = windows ? 'powershell.exe' : 'flutter';
  const args = windows
    ? ['-NoLogo', '-NoProfile', '-Command',
      `$ErrorActionPreference = 'Stop'; & 'flutter' ${flutterArgs.map(quote).join(' ')}; exit $LASTEXITCODE`]
    : flutterArgs;
  const flutter = spawn(command, args, {
    cwd: path.join(__dirname, '..', 'mobile', 'customer_app'),
    stdio: 'inherit',
  });
  flutter.once('error', error => {
    bridge.stop();
    console.error(`Could not start Flutter: ${error.message}`);
    process.exitCode = 1;
  });
  flutter.once('exit', code => {
    bridge.stop();
    process.exitCode = code ?? 1;
  });
  process.once('exit', () => bridge.stop());
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
