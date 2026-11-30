import { execFileSync } from 'node:child_process';

/**
 * Applies migrations and clears rate-limit buckets left by earlier runs, so a local
 * re-run starts from the same state as CI. Data from earlier runs is otherwise kept:
 * every test uses its own unique accounts.
 */
export default function globalSetup() {
  const opts = { cwd: process.env.BACKEND_DIR, env: process.env, stdio: 'inherit' as const };
  execFileSync('npx', ['prisma', 'migrate', 'deploy'], opts);
  execFileSync('npx', ['prisma', 'db', 'execute', '--stdin', '--schema', 'prisma/schema.prisma'], {
    ...opts,
    input: 'DELETE FROM "RateLimitBucket";',
    stdio: ['pipe', 'inherit', 'inherit'],
  });
}
