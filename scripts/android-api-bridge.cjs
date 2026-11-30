const { execFile } = require('node:child_process');
const { existsSync } = require('node:fs');
const path = require('node:path');
const { promisify } = require('node:util');

const execute = promisify(execFile);

function adbExecutable() {
  const sdkRoots = [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk'),
  ];
  for (const root of sdkRoots.filter(Boolean)) {
    const executable = path.join(root, 'platform-tools', process.platform === 'win32' ? 'adb.exe' : 'adb');
    if (existsSync(executable)) return executable;
  }
  return 'adb';
}

// Reverse mappings disappear after a USB reconnect or an adb restart.
// Check each authorized device rather than relying on a single startup command.
function startAndroidApiBridge({ ports = [4000], log = console.log } = {}) {
  const adb = adbExecutable();
  let stopped = false;
  let timer;
  let lastError;
  const run = (...args) => execute(adb, args, { windowsHide: true, timeout: 5000 });

  async function sync() {
    try {
      const { stdout } = await run('devices');
      const devices = stdout.split(/\r?\n/)
        .map(line => line.trim().split(/\s+/))
        .filter(([, state]) => state === 'device')
        .map(([serial]) => serial);
      for (const serial of devices) {
        if (stopped) return;
        const { stdout: mappings } = await run('-s', serial, 'reverse', '--list');
        for (const port of ports) {
          if (stopped) return;
          const endpoint = `tcp:${port}`;
          const mapped = mappings.split(/\r?\n/).some(line => {
            const fields = line.trim().split(/\s+/);
            return fields[1] === endpoint && fields[2] === endpoint;
          });
          if (!mapped) {
            await run('-s', serial, 'reverse', endpoint, endpoint);
            log(`[Android] ${serial}: localhost:${port} connected to this computer`);
          }
        }
      }
      lastError = undefined;
    } catch (error) {
      const message = error.code === 'ENOENT'
        ? 'adb was not found; install Android platform-tools or set ANDROID_HOME'
        : 'USB connection unavailable; checking again when the device reconnects';
      if (message !== lastError) log(`[Android] ${message}`);
      lastError = message;
    } finally {
      if (!stopped) timer = setTimeout(sync, 3000);
    }
  }

  const ready = sync();
  return {
    ready,
    stop() {
      stopped = true;
      clearTimeout(timer);
    },
  };
}

module.exports = { startAndroidApiBridge };
