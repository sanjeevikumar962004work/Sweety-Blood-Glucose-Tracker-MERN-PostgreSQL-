import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createDoctorAccount } from '../src/db/createDoctor.js';
import { closeDb, getDb, initDb } from '../src/db/index.js';
import { seedDatabase } from '../src/db/seed.js';

describe('Sweety API Integration Tests', () => {
  let app;
  let user1Token;
  let user1Id;
  let user2Token;
  let user2Id;

  beforeAll(async () => {
    // Initialize in-memory PostgreSQL for fast isolated tests
    await initDb({ inMemory: true, forceNew: true });
    app = createApp();
  });

  afterAll(async () => {
    await closeDb();
  });

  describe('Feature 1: Sign up and log in', () => {
    it('registers User 1 with hashed password and returns token', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Alice Baker',
          email: 'alice@example.com',
          password: 'secretPassword123',
        });

      expect(res.status).toBe(201);
      expect(res.body.user).toBeDefined();
      expect(res.body.user.name).toBe('Alice Baker');
      expect(res.body.user.email).toBe('alice@example.com');
      expect(res.body.token).toBeDefined();
      expect(res.body.user.password_hash).toBeUndefined(); // never expose password hash

      user1Token = res.body.token;
      user1Id = res.body.user.id;
    });

    it('rejects duplicate email registration', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Alice Imposter',
          email: 'alice@example.com',
          password: 'anotherPassword',
        });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already exists/i);
    });

    it('logs in registered User 1 with valid credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'alice@example.com',
          password: 'secretPassword123',
        });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeDefined();
      expect(res.body.user.email).toBe('alice@example.com');
    });

    it('rejects login with wrong password', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'alice@example.com',
          password: 'wrongPassword',
        });

      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Invalid email or password.');
    });

    it('registers User 2 for isolation tests', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Bob Carter',
          email: 'bob@example.com',
          password: 'secretPassword456',
        });

      expect(res.status).toBe(201);
      user2Token = res.body.token;
      user2Id = res.body.user.id;
    });

    it('denies access to protected routes without a token', async () => {
      const res = await request(app).get('/api/readings');
      expect(res.status).toBe(401);
    });
  });

  describe('Feature 2: Add, view, edit and delete readings + validations', () => {
    const TEST_DATE = '2026-10-15';

    it('validates: Value is required', async () => {
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({
          date: TEST_DATE,
          slot: 'Morning (fasting)',
          // missing value
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Please enter a glucose value.');
    });

    it('validates: Value must be a whole number between 40 and 600', async () => {
      // Below 40
      const res1 = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({
          date: TEST_DATE,
          slot: 'Morning (fasting)',
          value: 35,
        });

      expect(res1.status).toBe(400);
      expect(res1.body.error).toBe('Value must be between 40 and 600 mg/dl.');

      // Above 600
      const res2 = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({
          date: TEST_DATE,
          slot: 'Morning (fasting)',
          value: 650,
        });

      expect(res2.status).toBe(400);
      expect(res2.body.error).toBe('Value must be between 40 and 600 mg/dl.');
    });

    it('validates: Date cannot be in the future', async () => {
      // Assume local date is 2026-10-15 by sending a future date relative to any realistic calendar
      const futureDate = '2099-12-31';
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({
          date: futureDate,
          slot: 'Morning (fasting)',
          value: 100,
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Date cannot be in the future.');
    });

    it('successfully adds first reading: Morning (fasting)', async () => {
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({
          date: TEST_DATE,
          slot: 'Morning (fasting)',
          value: 95,
        });

      expect(res.status).toBe(201);
      expect(res.body.reading.value).toBe(95);
      expect(res.body.reading.slot).toBe('Morning (fasting)');
      expect(res.body.reading.reading_date).toBe(TEST_DATE);
    });

    it('validates: Only one reading per slot per day', async () => {
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({
          date: TEST_DATE,
          slot: 'Morning (fasting)',
          value: 102,
        });

      expect(res.status).toBe(409);
      expect(res.body.error).toBe(
        'You already have a Morning (fasting) reading for this date.'
      );
    });

    it('adds 2nd and 3rd readings for the day', async () => {
      const resBreakfast = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({
          date: TEST_DATE,
          slot: 'After breakfast',
          value: 140,
        });
      expect(resBreakfast.status).toBe(201);

      const resLunch = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({
          date: TEST_DATE,
          slot: 'After lunch',
          value: 125,
        });
      expect(resLunch.status).toBe(201);
    });

    it('adds 4th reading: After dinner', async () => {
      const resDinner = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({
          date: TEST_DATE,
          slot: 'After dinner',
          value: 110,
        });
      expect(resDinner.status).toBe(201);
    });

    it('validates: Maximum 4 readings per day', async () => {
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({
          date: TEST_DATE,
          slot: 'Morning (fasting)',
          value: 105,
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('You can add only 4 readings per day.');
    });

    it('User 2 can add a reading for the same date and slot (User Isolation)', async () => {
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${user2Token}`)
        .send({
          date: TEST_DATE,
          slot: 'Morning (fasting)',
          value: 88,
        });

      expect(res.status).toBe(201);
      expect(res.body.reading.value).toBe(88);
    });

    it('User 2 only sees their own reading, not User 1 readings', async () => {
      const res = await request(app)
        .get(`/api/readings?date=${TEST_DATE}`)
        .set('Authorization', `Bearer ${user2Token}`);

      expect(res.status).toBe(200);
      expect(res.body.readings).toHaveLength(1);
      expect(res.body.readings[0].value).toBe(88);
    });

    it('edits an existing reading', async () => {
      const listRes = await request(app)
        .get(`/api/readings?date=${TEST_DATE}`)
        .set('Authorization', `Bearer ${user1Token}`);

      const breakfast = listRes.body.readings.find(
        (r) => r.slot === 'After breakfast'
      );
      expect(breakfast).toBeDefined();

      const updateRes = await request(app)
        .put(`/api/readings/${breakfast.id}`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({
          date: TEST_DATE,
          slot: 'After breakfast',
          value: 135,
        });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.reading.value).toBe(135);
    });

    it('prevents User 2 from updating User 1 reading', async () => {
      const listRes = await request(app)
        .get(`/api/readings?date=${TEST_DATE}`)
        .set('Authorization', `Bearer ${user1Token}`);

      const user1ReadingId = listRes.body.readings[0].id;

      const hackRes = await request(app)
        .put(`/api/readings/${user1ReadingId}`)
        .set('Authorization', `Bearer ${user2Token}`)
        .send({
          date: TEST_DATE,
          slot: 'After breakfast',
          value: 200,
        });

      expect(hackRes.status).toBe(404);
    });

    it('deletes a reading', async () => {
      const listRes = await request(app)
        .get(`/api/readings?date=${TEST_DATE}`)
        .set('Authorization', `Bearer ${user1Token}`);

      const dinner = listRes.body.readings.find(
        (r) => r.slot === 'After dinner'
      );
      expect(dinner).toBeDefined();

      const deleteRes = await request(app)
        .delete(`/api/readings/${dinner.id}`)
        .set('Authorization', `Bearer ${user1Token}`);

      expect(deleteRes.status).toBe(200);
      expect(deleteRes.body.message).toMatch(/deleted/i);

      // Verify count is now 3
      const afterRes = await request(app)
        .get(`/api/readings?date=${TEST_DATE}`)
        .set('Authorization', `Bearer ${user1Token}`);
      expect(afterRes.body.readings).toHaveLength(3);
    });
  });

  describe('Feature 3: Reports', () => {
    const TEST_DATE = '2026-10-15';

    it('returns daily, month-to-date, and monthly reports with correct math and rounded average', async () => {
      // User 1 on TEST_DATE currently has:
      // Morning (fasting): 95
      // After breakfast: 135
      // After lunch: 125
      // Sum = 355, Count = 3, Avg = 355 / 3 = 118.3333... => rounded to 1 decimal: 118.3
      // Highest = 135, Lowest = 95

      const res = await request(app)
        .get(`/api/reports?date=${TEST_DATE}`)
        .set('Authorization', `Bearer ${user1Token}`);

      expect(res.status).toBe(200);

      // Daily Report
      expect(res.body.daily.count).toBe(3);
      expect(res.body.daily.highest).toBe(135);
      expect(res.body.daily.lowest).toBe(95);
      expect(res.body.daily.average).toBe(118.3);
      expect(res.body.daily.dateRange).toBe('15 Oct 2026');
      expect(res.body.daily.readings).toHaveLength(3);
      expect(res.body.daily.readings[0].slot).toBe('Morning (fasting)');

      // Month-to-date (1 Oct – 15 Oct 2026)
      expect(res.body.monthToDate.count).toBe(3);
      expect(res.body.monthToDate.highest).toBe(135);
      expect(res.body.monthToDate.lowest).toBe(95);
      expect(res.body.monthToDate.average).toBe(118.3);
      expect(res.body.monthToDate.dateRange).toBe('1 Oct – 15 Oct 2026');

      // Monthly (whole previous month: 1 Sep – 30 Sep 2026) - empty state
      expect(res.body.monthly.count).toBe(0);
      expect(res.body.monthly.highest).toBeNull();
      expect(res.body.monthly.lowest).toBeNull();
      expect(res.body.monthly.average).toBeNull();
      expect(res.body.monthly.dateRange).toBe('1 Sep – 30 Sep 2026');
    });

    it('includes previous month readings in monthly report', async () => {
      // Add a reading in September 2026 for User 1
      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({
          date: '2026-09-20',
          slot: 'Morning (fasting)',
          value: 104,
        });

      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({
          date: '2026-09-21',
          slot: 'After lunch',
          value: 156,
        });

      const res = await request(app)
        .get(`/api/reports?date=${TEST_DATE}`)
        .set('Authorization', `Bearer ${user1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.monthly.count).toBe(2);
      expect(res.body.monthly.highest).toBe(156);
      expect(res.body.monthly.lowest).toBe(104);
      // Avg: (104 + 156) / 2 = 130
      expect(res.body.monthly.average).toBe(130);
    });

    it('returns empty states for dates with no readings', async () => {
      const res = await request(app)
        .get('/api/reports?date=2025-05-10')
        .set('Authorization', `Bearer ${user1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.daily.count).toBe(0);
      expect(res.body.daily.highest).toBeNull();
      expect(res.body.daily.lowest).toBeNull();
      expect(res.body.daily.average).toBeNull();
      expect(res.body.daily.readings).toEqual([]);
      expect(res.body.monthlySeries).toEqual([]);
    });

    it('returns monthlySeries chronologically for chart rendering', async () => {
      const res = await request(app)
        .get(`/api/reports?date=${TEST_DATE}`)
        .set('Authorization', `Bearer ${user1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.monthlySeries).toHaveLength(3);
      expect(res.body.monthlySeries.map((r) => r.slot)).toEqual([
        'Morning (fasting)',
        'After breakfast',
        'After lunch',
      ]);
    });
  });

  describe('Bonus 1: Pagination on GET /api/readings', () => {
    it('paginates readings with page and limit query params', async () => {
      // User 1 currently has 5 readings total (3 on 2026-10-15, 2 on 2026-09-20/21)
      const page1 = await request(app)
        .get('/api/readings?page=1&limit=2')
        .set('Authorization', `Bearer ${user1Token}`);

      expect(page1.status).toBe(200);
      expect(page1.body.readings).toHaveLength(2);
      expect(page1.body.pagination).toEqual({
        page: 1,
        limit: 2,
        total: 5,
        totalPages: 3,
        hasNextPage: true,
        hasPrevPage: false,
      });

      const page3 = await request(app)
        .get('/api/readings?page=3&limit=2')
        .set('Authorization', `Bearer ${user1Token}`);

      expect(page3.status).toBe(200);
      expect(page3.body.readings).toHaveLength(1);
      expect(page3.body.pagination).toEqual({
        page: 3,
        limit: 2,
        total: 5,
        totalPages: 3,
        hasNextPage: false,
        hasPrevPage: true,
      });
    });

    it('rejects invalid page or limit values', async () => {
      const badPage = await request(app)
        .get('/api/readings?page=0&limit=20')
        .set('Authorization', `Bearer ${user1Token}`);
      expect(badPage.status).toBe(400);

      const badLimit = await request(app)
        .get('/api/readings?page=1&limit=200')
        .set('Authorization', `Bearer ${user1Token}`);
      expect(badLimit.status).toBe(400);
    });

    it('rejects malformed date query filters and inverted date ranges with 400', async () => {
      const badDate = await request(app)
        .get('/api/readings?date=not-a-date')
        .set('Authorization', `Bearer ${user1Token}`);
      expect(badDate.status).toBe(400);
      expect(badDate.body.error).toMatch(/YYYY-MM-DD/);

      const badStart = await request(app)
        .get('/api/readings?startDate=2026-02-30')
        .set('Authorization', `Bearer ${user1Token}`);
      expect(badStart.status).toBe(400);

      const inverted = await request(app)
        .get('/api/readings?startDate=2026-10-20&endDate=2026-10-10')
        .set('Authorization', `Bearer ${user1Token}`);
      expect(inverted.status).toBe(400);
      expect(inverted.body.error).toBe('startDate cannot be after endDate.');

      const combined = await request(app)
        .get('/api/readings?date=2026-10-15&startDate=2026-10-01')
        .set('Authorization', `Bearer ${user1Token}`);
      expect(combined.status).toBe(400);
    });
  });

  describe('Bonus 2: Security, Admin Doctor Provisioning & Patient Consent', () => {
    let doctorToken;

    it('blocks public self-registration as a doctor (privilege escalation prevention)', async () => {
      const escalationRes = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Sneaky User',
          email: 'sneaky@example.com',
          password: 'password123',
          role: 'doctor',
        });

      expect(escalationRes.status).toBe(403);
      expect(escalationRes.body.error).toMatch(/cannot be self-registered/i);
    });

    it('handles concurrent duplicate email registrations cleanly with 409', async () => {
      const payload = {
        name: 'Race Tester',
        email: 'race@example.com',
        password: 'password123',
      };

      const results = await Promise.all([
        request(app).post('/api/auth/register').send(payload),
        request(app).post('/api/auth/register').send(payload),
      ]);

      const statuses = results.map((r) => r.status).sort();
      expect(statuses).toEqual([201, 409]);
    });

    it('returns clean 400 for malformed JSON without exposing internal stack details', async () => {
      const badJsonRes = await request(app)
        .post('/api/auth/login')
        .set('Content-Type', 'application/json')
        .send('{"email": "broken');

      expect(badJsonRes.status).toBe(400);
      expect(badJsonRes.body.error).toBe('Invalid JSON request body.');
    });

    it('allows administratively provisioned doctor to log in and blocks patient access to doctor routes', async () => {
      const created = await createDoctorAccount(getDb(), {
        name: 'Dr. Priya Sharma',
        email: 'doctor@example.com',
        password: 'doctorPassword123',
      });
      expect(created.role).toBe('doctor');

      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'doctor@example.com',
          password: 'doctorPassword123',
          expectedRole: 'doctor',
        });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body.user.role).toBe('doctor');
      doctorToken = loginRes.body.token;

      // Doctor cannot log in through Patient Login
      const doctorAsPatientRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'doctor@example.com',
          password: 'doctorPassword123',
          expectedRole: 'patient',
        });
      expect(doctorAsPatientRes.status).toBe(403);
      expect(doctorAsPatientRes.body.error).toBe('This account is not registered as a patient.');
      expect(doctorAsPatientRes.body.token).toBeUndefined();

      // Patient cannot log in through Doctor Login
      const patientAsDoctorRes = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'alice@example.com',
          password: 'secretPassword123',
          expectedRole: 'doctor',
        });
      expect(patientAsDoctorRes.status).toBe(403);
      expect(patientAsDoctorRes.body.error).toBe('This account is not registered as a doctor.');
      expect(patientAsDoctorRes.body.token).toBeUndefined();

      // Patient User 1 cannot access doctor endpoints
      const forbiddenRes = await request(app)
        .get('/api/doctor/patients')
        .set('Authorization', `Bearer ${user1Token}`);
      expect(forbiddenRes.status).toBe(403);

      // Doctor cannot access patient-only consent routes
      const doctorForbiddenPatientRoute = await request(app)
        .get('/api/patient/doctors')
        .set('Authorization', `Bearer ${doctorToken}`);
      expect(doctorForbiddenPatientRoute.status).toBe(403);
    });

    it('requires patient consent before a doctor can view reports and allows patient revocation', async () => {
      // Doctor requests access to User 1 (alice@example.com)
      const assignRes = await request(app)
        .post('/api/doctor/patients')
        .set('Authorization', `Bearer ${doctorToken}`)
        .send({ email: 'alice@example.com' });

      expect(assignRes.status).toBe(201);
      expect(assignRes.body.patient.id).toBe(user1Id);
      expect(assignRes.body.patient.status).toBe('pending');

      // While pending, doctor sees pending status with 0 exposed reading stats
      const pendingListRes = await request(app)
        .get('/api/doctor/patients')
        .set('Authorization', `Bearer ${doctorToken}`);

      expect(pendingListRes.status).toBe(200);
      expect(pendingListRes.body.patients).toHaveLength(1);
      expect(pendingListRes.body.patients[0].status).toBe('pending');
      expect(pendingListRes.body.patients[0].total_readings).toBe(0);

      // Doctor is blocked from viewing reports until patient approves
      const blockedPendingReport = await request(app)
        .get(`/api/doctor/patients/${user1Id}/reports?date=2026-10-15`)
        .set('Authorization', `Bearer ${doctorToken}`);
      expect(blockedPendingReport.status).toBe(403);
      expect(blockedPendingReport.body.error).toMatch(/approval is required/i);

      // Patient views pending requests and approves
      const patientDoctorsRes = await request(app)
        .get('/api/patient/doctors')
        .set('Authorization', `Bearer ${user1Token}`);
      expect(patientDoctorsRes.status).toBe(200);
      expect(patientDoctorsRes.body.doctors).toHaveLength(1);
      expect(patientDoctorsRes.body.doctors[0].status).toBe('pending');

      const assignmentId = patientDoctorsRes.body.doctors[0].id;
      const approveRes = await request(app)
        .patch(`/api/patient/doctors/${assignmentId}`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ action: 'accept' });
      expect(approveRes.status).toBe(200);

      // After approval, doctor sees reading count and full reports
      const approvedListRes = await request(app)
        .get('/api/doctor/patients')
        .set('Authorization', `Bearer ${doctorToken}`);
      expect(approvedListRes.body.patients[0].status).toBe('accepted');
      expect(approvedListRes.body.patients[0].total_readings).toBe(5);

      const reportRes = await request(app)
        .get(`/api/doctor/patients/${user1Id}/reports?date=2026-10-15`)
        .set('Authorization', `Bearer ${doctorToken}`);

      expect(reportRes.status).toBe(200);
      expect(reportRes.body.patient.name).toBe('Alice Baker');
      expect(reportRes.body.daily.count).toBe(3);
      expect(reportRes.body.daily.average).toBe(118.3);

      // Block viewing unassigned User 2's reports
      const unassignedRes = await request(app)
        .get(`/api/doctor/patients/${user2Id}/reports?date=2026-10-15`)
        .set('Authorization', `Bearer ${doctorToken}`);
      expect(unassignedRes.status).toBe(403);

      // Patient revokes access
      const revokeRes = await request(app)
        .delete(`/api/patient/doctors/${assignmentId}`)
        .set('Authorization', `Bearer ${user1Token}`);
      expect(revokeRes.status).toBe(200);

      const afterRevokeReport = await request(app)
        .get(`/api/doctor/patients/${user1Id}/reports?date=2026-10-15`)
        .set('Authorization', `Bearer ${doctorToken}`);
      expect(afterRevokeReport.status).toBe(403);
    });
  });

  describe('Bonus 3: Concurrency, DB Trigger Invariant & Idempotent Seed', () => {
    it('enforces max 4 readings per day under concurrent requests and via PostgreSQL trigger', async () => {
      const CONCURRENT_DATE = '2026-10-10';
      const slots = [
        'Morning (fasting)',
        'After breakfast',
        'After lunch',
        'After dinner',
        'After lunch',
      ];

      const responses = await Promise.all(
        slots.map((slot, idx) =>
          request(app)
            .post('/api/readings')
            .set('Authorization', `Bearer ${user1Token}`)
            .send({
              date: CONCURRENT_DATE,
              slot,
              value: 100 + idx,
            })
        )
      );

      const createdCount = responses.filter((r) => r.status === 201).length;
      const rejected = responses.filter((r) => r.status !== 201);
      expect(createdCount).toBe(4);
      expect(rejected).toHaveLength(1);
      expect([400, 409]).toContain(rejected[0].status);

      // Direct DB insert bypass attempt must still fail at the PostgreSQL trigger level
      await expect(
        getDb().query(
          `INSERT INTO glucose_readings (user_id, reading_date, slot, value)
           VALUES ($1, $2, $3, $4)`,
          [user1Id, CONCURRENT_DATE, 'Morning (fasting)', 111]
        )
      ).rejects.toThrow(/You can add only 4 readings per day/i);
    });

    it('seeds demo patient, doctor, assignment, and sample readings idempotently', async () => {
      const firstRun = await seedDatabase(getDb());
      expect(firstRun.patient.email).toBe('patient@sweety.app');
      expect(firstRun.doctor.email).toBe('doctor@sweety.app');
      expect(firstRun.newlyInsertedCount).toBeGreaterThanOrEqual(22);

      const secondRun = await seedDatabase(getDb());
      expect(secondRun.newlyInsertedCount).toBe(0);
    });
  });
});
