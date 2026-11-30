// Starts the backend for the e2e run and copies its output to a log file, which the
// tests read to follow links from emails (the backend's dev mailer prints them).
// Needs DATABASE_URL pointing at a disposable database.
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const dir = process.env.BACKEND_DIR;
const logFile = process.env.E2E_BACKEND_LOG;
if (!dir || !fs.existsSync(dir)) throw new Error(`BACKEND_DIR not found: ${dir}`);
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL must point at a disposable test database');

const frontend = process.env.E2E_BASE_URL ?? 'http://localhost:4180';
const env = {
  ...process.env,
  NODE_ENV: 'development',
  PORT: process.env.E2E_BACKEND_PORT ?? '3000',
  JWT_SECRET: crypto.randomBytes(32).toString('hex'), // fresh per run; never a real secret
  CLIENT_URL: frontend,
  APP_URL: frontend,
  DATABASE_URL_UNPOOLED: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL,
};
delete env.RESEND_API_KEY; // emails go to the log, never to a provider
delete env.DEMO_MODE;

fs.mkdirSync(path.dirname(logFile), { recursive: true, mode: 0o700 });
const log = fs.createWriteStream(logFile, { flags: 'w', mode: 0o600 });
const child = spawn('npx', ['ts-node', 'src/index.ts'], { cwd: dir, env, stdio: ['ignore', 'pipe', 'pipe'] });
for (const stream of [child.stdout, child.stderr]) {
  stream.on('data', (chunk) => { process.stdout.write(chunk); log.write(chunk); });
}
child.on('exit', (code) => process.exit(code ?? 1));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
