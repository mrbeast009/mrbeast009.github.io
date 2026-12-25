// Starts the data server and the Vite dev server together, so one command runs
// the whole app: real market data plus the live-reloading web interface.

import { spawn } from 'node:child_process';

const children = [];

function run(command, args, name) {
  const child = spawn(command, args, { stdio: 'inherit' });
  child.on('exit', (code) => {
    if (code !== 0 && code !== null) console.error(`${name} stopped with code ${code}.`);
  });
  children.push(child);
  return child;
}

function shutdown() {
  children.forEach((child) => {
    if (!child.killed) child.kill();
  });
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

run(process.execPath, ['server/index.mjs'], 'Data server');
run(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5173'], 'Web server');
