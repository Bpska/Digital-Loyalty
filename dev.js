/**
 * HeyLane System - Unified Dev Launcher
 * Runs the backend API, frontend, and super-admin panel concurrently.
 * 
 * Usage:
 *   node dev.js
 *   npm run dev
 *   run.bat
 */

const { spawn, execSync } = require('child_process');
const path = require('path');
const readline = require('readline');
const startLocalDatastores = require('./scripts/start-local-datastores');

// ANSI Color Codes
const RESET = '\x1b[0m';
const BOLD = '\x1b[1m';
const CYAN = '\x1b[36m';
const GREEN = '\x1b[32m';
const BLUE = '\x1b[34m';
const YELLOW = '\x1b[33m';
const MAGENTA = '\x1b[35m';
const RED = '\x1b[31m';

function readPort(name, fallback) {
  const value = process.env[name];
  if (value === undefined) return fallback;
  const port = Number(value);
  if (!/^\d+$/.test(value) || port < 1 || port > 65535) {
    throw new Error(`${name} must be a port number between 1 and 65535.`);
  }
  return port;
}

const apiPort = readPort('PORT', 4000);
const frontendPort = readPort('FRONTEND_PORT', 3000);
const superAdminPort = readPort('SUPER_ADMIN_PORT', 5174);
const apiOrigin = `http://localhost:${apiPort}`;
const webEnv = process.env.PORT === undefined ? {} : {
  VITE_API_URL: process.env.VITE_API_URL ?? `${apiOrigin}/api/v1`,
  VITE_API_PROXY_TARGET: process.env.VITE_API_PROXY_TARGET ?? `http://127.0.0.1:${apiPort}`,
};

console.log(`${BOLD}${MAGENTA}====================================================${RESET}`);
console.log(`${BOLD}${MAGENTA}      🚀 Starting HeyLane ERP System               ${RESET}`);
console.log(`${BOLD}${MAGENTA}====================================================${RESET}`);
console.log(`${CYAN}• Backend API :${RESET} ${apiOrigin}/api/v1 (Docs: ${apiOrigin}/api/docs)`);
console.log(`${GREEN}• Frontend App:${RESET} http://localhost:${frontendPort}`);
console.log(`${BLUE}• Super Admin:${RESET} http://localhost:${superAdminPort}`);
console.log(`${YELLOW}Press Ctrl+C to stop all services.${RESET}\n`);

const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';

// Forward the API and frontend ports to an Android device connected via USB.
function setupAdbReverse() {
  const adbPaths = [
    'adb',
    path.join(process.env.LOCALAPPDATA || '', 'Android', 'Sdk', 'platform-tools', 'adb.exe'),
  ];
  for (const adb of adbPaths) {
    try {
      execSync(`"${adb}" reverse tcp:${apiPort} tcp:${apiPort}`, { stdio: 'ignore' });
      execSync(`"${adb}" reverse tcp:${frontendPort} tcp:${frontendPort}`, { stdio: 'ignore' });
      console.log(`${GREEN}✔ Android USB phone reverse proxy configured for port 4000 & 3000${RESET}`);
      break;
    } catch (_) {}
  }
}
setupAdbReverse();

const processes = [];

function killProcessTree(pid) {
  try {
    if (isWindows) {
      execSync(`taskkill /pid ${pid} /T /F`, { stdio: 'ignore' });
    } else {
      process.kill(-pid, 'SIGKILL');
    }
  } catch (e) {
    // Process already exited
  }
}

function startService(name, color, args, cwd, env = {}) {
  console.log(`${color}[${name}]${RESET} Launching in ${cwd}...`);

  const child = spawn(npmCmd, args, {
    cwd,
    detached: !isWindows,
    shell: isWindows,
    env: { ...process.env, ...env, FORCE_COLOR: '1' },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  processes.push({ name, child });

  const rlOut = readline.createInterface({ input: child.stdout });
  rlOut.on('line', (line) => {
    console.log(`${color}[${name}]${RESET} ${line}`);
  });

  const rlErr = readline.createInterface({ input: child.stderr });
  rlErr.on('line', (line) => {
    console.error(`${color}[${name}]${RESET} ${line}`);
  });

  child.on('error', (err) => {
    console.error(`${RED}[${name}] Failed to start: ${err.message}${RESET}`);
    shutdown(1);
  });

  child.on('close', (code, signal) => {
    if (shuttingDown) return;
    console.error(`${RED}[${name}] Exited unexpectedly (${signal || code}).${RESET}`);
    shutdown(code || 1);
  });

  return child;
}

async function launch() {
  await startLocalDatastores(__dirname);
  if (shuttingDown) return;

  startService('API', CYAN, ['run', 'start:dev'], path.join(__dirname, 'apps', 'api'));
  startService(
    'FRONTEND',
    GREEN,
    ['run', 'dev', '--', '--strictPort', '--port', String(frontendPort)],
    path.join(__dirname, 'frontend'),
    webEnv
  );
  startService(
    'SUPER-ADMIN',
    BLUE,
    ['run', 'dev', '--', '--strictPort', '--port', String(superAdminPort)],
    path.join(__dirname, 'super-admin'),
    webEnv
  );
}

// Stop the processes started by this launcher.
let shuttingDown = false;
function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\n${YELLOW}Stopping all HeyLane services...${RESET}`);

  for (const { name, child } of processes) {
    if (child && child.pid) {
      console.log(`${YELLOW}Stopping [${name}] (PID ${child.pid})...${RESET}`);
      killProcessTree(child.pid);
    }
  }

  process.exitCode = exitCode;
}

process.on('SIGINT', () => shutdown());
process.on('SIGTERM', () => shutdown());

launch().catch((error) => {
  console.error(`${RED}Development startup failed: ${error.message}${RESET}`);
  shutdown(1);
});
