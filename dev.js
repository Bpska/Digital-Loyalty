/**
 * HeyLane System - Unified Dev Launcher
 * Runs both Backend NestJS Fastify API and Frontend React/Vite SPA concurrently.
 * 
 * Usage:
 *   node dev.js
 *   npm run dev
 *   run.bat
 */

const { spawn, execSync } = require('child_process');
const path = require('path');
const readline = require('readline');

// ANSI Color Codes
const RESET = '\x1b[0m';
const BOLD = '\x1b[1m';
const CYAN = '\x1b[36m';
const GREEN = '\x1b[32m';
const YELLOW = '\x1b[33m';
const MAGENTA = '\x1b[35m';
const RED = '\x1b[31m';

console.log(`${BOLD}${MAGENTA}====================================================${RESET}`);
console.log(`${BOLD}${MAGENTA}      🚀 Starting HeyLane ERP System               ${RESET}`);
console.log(`${BOLD}${MAGENTA}====================================================${RESET}`);
console.log(`${CYAN}• Backend API :${RESET} http://127.0.0.1:4000 (Docs: http://127.0.0.1:4000/docs)`);
console.log(`${GREEN}• Frontend App:${RESET} http://localhost:3000`);
console.log(`${YELLOW}Press Ctrl+C at any time to gracefully stop all services.${RESET}\n`);

const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';

// Automatically free ports 4000 & 3000 if an orphan node process is holding them
function freePortIfBusy(port) {
  try {
    if (isWindows) {
      const output = execSync(`netstat -ano -p tcp | findstr :${port}`, {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore']
      });
      const lines = output.trim().split('\n');
      for (const line of lines) {
        if (line.includes('LISTENING') || line.includes('Listen')) {
          const parts = line.trim().split(/\s+/);
          const pid = parts[parts.length - 1];
          if (pid && pid !== '0' && pid !== String(process.pid)) {
            console.log(`${YELLOW}Freeing busy port ${port} held by orphan PID ${pid}...${RESET}`);
            try {
              execSync(`taskkill /pid ${pid} /T /F`, { stdio: 'ignore' });
            } catch (e) {}
          }
        }
      }
    }
  } catch (err) {
    // Port not in use, proceed
  }
}

freePortIfBusy(4000);
freePortIfBusy(3000);

// If an Android device is connected via USB, automatically setup reverse proxy for ports 4000 & 3000
function setupAdbReverse() {
  const adbPaths = [
    'adb',
    path.join(process.env.LOCALAPPDATA || '', 'Android', 'Sdk', 'platform-tools', 'adb.exe'),
  ];
  for (const adb of adbPaths) {
    try {
      execSync(`"${adb}" reverse tcp:4000 tcp:4000`, { stdio: 'ignore' });
      execSync(`"${adb}" reverse tcp:3000 tcp:3000`, { stdio: 'ignore' });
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

function startService(name, color, command, args, cwd) {
  console.log(`${color}[${name}]${RESET} Launching in ${cwd}...`);

  const child = spawn(command, args, {
    cwd,
    shell: isWindows,
    env: { ...process.env, FORCE_COLOR: '1' },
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
  });

  child.on('close', (code) => {
    if (code !== 0 && code !== null) {
      console.log(`${YELLOW}[${name}] Exited with code ${code}${RESET}`);
    }
  });

  return child;
}

// 1. Start Backend API (NestJS + Fastify)
startService(
  'API',
  CYAN,
  npmCmd,
  ['run', 'start:dev'],
  path.join(__dirname, 'apps', 'api')
);

// 2. Start Frontend App (Vite + React)
startService(
  'FRONTEND',
  GREEN,
  npmCmd,
  ['run', 'dev'],
  path.join(__dirname, 'frontend')
);

// Graceful Shutdown
let shuttingDown = false;
function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\n${YELLOW}Stopping all HeyLane services...${RESET}`);

  for (const { name, child } of processes) {
    if (child && child.pid) {
      console.log(`${YELLOW}Stopping [${name}] (PID ${child.pid})...${RESET}`);
      killProcessTree(child.pid);
    }
  }

  console.log(`${GREEN}All services stopped cleanly.${RESET}`);
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
process.on('exit', shutdown);
