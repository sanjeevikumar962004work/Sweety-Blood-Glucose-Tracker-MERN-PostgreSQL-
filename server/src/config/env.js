import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SERVER_ROOT = path.resolve(__dirname, '../..');

dotenv.config({ path: path.join(SERVER_ROOT, '.env') });

const KNOWN_INSECURE_SECRETS = new Set([
  'sweety-dev-secret-change-me',
  'replace-with-a-strong-random-secret',
  'your-long-random-secret-key',
  'change-this-in-production-sweety-secret',
  'secret',
  'changeme',
]);

function resolvePgliteDir(rawDir) {
  const dir = rawDir || './.pglite-data';
  if (dir === 'memory://') return dir;
  return path.isAbsolute(dir) ? dir : path.resolve(SERVER_ROOT, dir);
}

export const config = {
  port: Number(process.env.PORT) || 5000,
  jwtSecret: process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'sweety-dev-secret-change-me'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  databaseUrl: process.env.DATABASE_URL || '',
  pgliteDir: resolvePgliteDir(process.env.PGLITE_DIR),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  nodeEnv: process.env.NODE_ENV || 'development',
};

export function validateEnv(targetConfig = config) {
  if (targetConfig.nodeEnv === 'production') {
    const secret = targetConfig.jwtSecret ? targetConfig.jwtSecret.trim() : '';
    if (!secret || secret.length < 16 || KNOWN_INSECURE_SECRETS.has(secret)) {
      throw new Error(
        'Production security error: JWT_SECRET must be set to a strong, unique secret of at least 16 characters.'
      );
    }
  }
}
