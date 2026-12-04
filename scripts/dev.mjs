import { spawn } from 'node:child_process';

const procs = [
  spawn('npm', ['run', 'dev', '--prefix', 'server'], { stdio: 'inherit' }),
  spawn('npm', ['run', 'dev', '--prefix', 'client'], { stdio: 'inherit' }),
];

const shutdown = () => {
  for (const p of procs) p.kill('SIGTERM');
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
