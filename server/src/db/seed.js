import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcrypt';
import { closeDb, initDb } from './index.js';

export const DEMO_PATIENT = {
  name: 'Alice Demo',
  email: 'patient@sweety.app',
  password: 'SweetyDemo123!',
  role: 'patient',
};

export const DEMO_DOCTOR = {
  name: 'Priya Nair',
  email: 'doctor@sweety.app',
  password: 'SweetyDoctor123!',
  role: 'doctor',
};

function formatDateYMD(year, month1Based, day) {
  return `${year}-${String(month1Based).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function buildSampleReadings(referenceDate = new Date()) {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth() + 1; // 1..12
  const todayDay = referenceDate.getDate();

  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const prevMonthDays = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();

  const entries = [];

  // Previous calendar month readings (for Monthly Report)
  const prevDays = [4, 10, 18, Math.min(25, prevMonthDays)];
  const prevValues = [
    [94, 138, 128, 114],
    [98, 145, 134, 120],
    [91, 129, 122, 109],
    [102, 152, 141, 118],
  ];
  const slots = [
    'Morning (fasting)',
    'After breakfast',
    'After lunch',
    'After dinner',
  ];

  prevDays.forEach((day, idx) => {
    const dateStr = formatDateYMD(prevYear, prevMonth, day);
    slots.forEach((slot, sIdx) => {
      entries.push({ date: dateStr, slot, value: prevValues[idx][sIdx] });
    });
  });

  // Current month readings up to today (for Month-to-Date, Monthly Chart, Pagination, and Daily)
  // Always keep <= today so no future dates are ever seeded
  const currentMonthDayCandidates = [1, 2, 4, 7, 10, 14].filter((d) => d < todayDay);

  currentMonthDayCandidates.forEach((day, idx) => {
    const dateStr = formatDateYMD(year, month, day);
    const offset = (idx % 3) * 4;
    entries.push({ date: dateStr, slot: 'Morning (fasting)', value: 92 + offset });
    entries.push({ date: dateStr, slot: 'After breakfast', value: 132 + offset });
    entries.push({ date: dateStr, slot: 'After lunch', value: 124 + offset });
  });

  // Ensure at least 22+ total readings even if today is day 1 of the month by adding extra prev-month days
  if (entries.length < 22) {
    const extraPrevDays = [2, 7, 14, 21];
    extraPrevDays.forEach((day, idx) => {
      const dateStr = formatDateYMD(prevYear, prevMonth, day);
      entries.push({ date: dateStr, slot: 'Morning (fasting)', value: 95 + idx });
      entries.push({ date: dateStr, slot: 'After lunch', value: 126 + idx * 2 });
    });
  }

  // Seed 3 slots for today (leaving 'After dinner' open so a reviewer can immediately add a 4th reading)
  const todayStr = formatDateYMD(year, month, todayDay);
  entries.push({ date: todayStr, slot: 'Morning (fasting)', value: 96 });
  entries.push({ date: todayStr, slot: 'After breakfast', value: 136 });
  entries.push({ date: todayStr, slot: 'After lunch', value: 124 });

  return entries;
}

async function upsertUser(db, { name, email, password, role }) {
  const existing = await db.query(
    'SELECT id, name, email, role FROM users WHERE email = $1',
    [email]
  );

  if (existing.rows.length > 0) {
    return existing.rows[0];
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const inserted = await db.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role`,
    [name, email, passwordHash, role]
  );

  return inserted.rows[0];
}

export async function seedDatabase(db, referenceDate = new Date()) {
  const patient = await upsertUser(db, DEMO_PATIENT);
  const doctor = await upsertUser(db, DEMO_DOCTOR);

  await db.query(
    `INSERT INTO doctor_patient_assignments (doctor_id, patient_id, status)
     VALUES ($1, $2, 'accepted')
     ON CONFLICT (doctor_id, patient_id) DO UPDATE SET status = 'accepted'`,
    [doctor.id, patient.id]
  );

  const existingRows = await db.query(
    `SELECT to_char(reading_date, 'YYYY-MM-DD') AS reading_date, slot
     FROM glucose_readings
     WHERE user_id = $1`,
    [patient.id]
  );
  const existingKeys = new Set(
    existingRows.rows.map((r) => `${r.reading_date}::${r.slot}`)
  );

  const sampleReadings = buildSampleReadings(referenceDate);
  let insertedCount = 0;

  for (const item of sampleReadings) {
    const key = `${item.date}::${item.slot}`;
    if (existingKeys.has(key)) {
      continue;
    }

    const res = await db.query(
      `INSERT INTO glucose_readings (user_id, reading_date, slot, value)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, reading_date, slot) DO NOTHING
       RETURNING id`,
      [patient.id, item.date, item.slot, item.value]
    );
    if (res.rows.length > 0) {
      insertedCount += 1;
      existingKeys.add(key);
    }
  }

  return {
    patient,
    doctor,
    seededReadingsCount: sampleReadings.length,
    newlyInsertedCount: insertedCount,
  };
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectExecution) {
  (async () => {
    try {
      const db = await initDb();
      const summary = await seedDatabase(db);
      // eslint-disable-next-line no-console
      console.log('Sweety database seeded successfully:');
      // eslint-disable-next-line no-console
      console.log(`  Patient login : ${DEMO_PATIENT.email} / ${DEMO_PATIENT.password}`);
      // eslint-disable-next-line no-console
      console.log(`  Doctor login  : ${DEMO_DOCTOR.email} / ${DEMO_DOCTOR.password}`);
      // eslint-disable-next-line no-console
      console.log(`  Readings ready: ${summary.seededReadingsCount} (${summary.newlyInsertedCount} newly inserted)`);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Failed to seed database:', err);
      process.exitCode = 1;
    } finally {
      await closeDb();
    }
  })();
}
