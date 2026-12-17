const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { parseEnv } = require('node:util');

function readPort(file) {
  try {
    return parseEnv(readFileSync(file, 'utf8')).PORT;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

module.exports = process.env.PORT
  ?? readPort(join(__dirname, '..', 'apps', 'api', '.env'))
  ?? readPort(join(__dirname, '..', 'apps', '.env'))
  ?? '4000';
