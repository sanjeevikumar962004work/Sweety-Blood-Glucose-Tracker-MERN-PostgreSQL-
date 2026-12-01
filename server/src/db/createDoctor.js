import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcrypt';
import { closeDb, initDb } from './index.js';

/**
 * Administratively provisions a doctor account.
 * Doctor accounts cannot be self-registered through the public API.
 */
export async function createDoctorAccount(db, { name, email, password }) {
  const cleanName = typeof name === 'string' ? name.trim() : '';
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const rawPassword = typeof password === 'string' ? password : '';

  if (!cleanName) {
    throw new Error('Doctor name is required.');
  }
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('A valid doctor email is required.');
  }
  if (rawPassword.length < 8) {
    throw new Error('Doctor password must be at least 8 characters.');
  }

  const existing = await db.query('SELECT id, role FROM users WHERE email = $1', [cleanEmail]);
  if (existing.rows.length > 0) {
    throw new Error(`An account with email ${cleanEmail} already exists.`);
  }

  const passwordHash = await bcrypt.hash(rawPassword, 10);
  const result = await db.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, 'doctor')
     RETURNING id, name, email, role, created_at`,
    [cleanName, cleanEmail, passwordHash]
  );

  return result.rows[0];
}

function parseCliArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith('--') && i + 1 < argv.length) {
      args[token.slice(2)] = argv[i + 1];
      i += 1;
    }
  }
  return args;
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectExecution) {
  (async () => {
    try {
      const { name, email, password } = parseCliArgs(process.argv.slice(2));
      const db = await initDb();
      const doctor = await createDoctorAccount(db, { name, email, password });
      // eslint-disable-next-line no-console
      console.log(`Doctor account created: ${doctor.name} (${doctor.email}) [id=${doctor.id}]`);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Error creating doctor account:', err.message);
      // eslint-disable-next-line no-console
      console.error('Usage: npm run create-doctor -- --name "Priya Nair" --email "doctor@example.com" --password "StrongPassword123!"');
      process.exitCode = 1;
    } finally {
      await closeDb();
    }
  })();
}
