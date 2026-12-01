import { describe, expect, it } from 'vitest';
import { validateEnv } from '../src/config/env.js';
import {
  formatDuplicateSlotError,
  validateLogin,
  validateReadingInput,
  validateRegistration,
} from '../src/utils/validation.js';

describe('Validation Utils', () => {
  const TODAY = '2026-10-15';

  describe('validateReadingInput', () => {
    it('rejects missing or empty glucose value', () => {
      const res = validateReadingInput({ date: TODAY, slot: 'Morning (fasting)' }, TODAY);
      expect(res.valid).toBe(false);
      expect(res.error).toBe('Please enter a glucose value.');
    });

    it('rejects empty string value', () => {
      const res = validateReadingInput(
        { date: TODAY, slot: 'Morning (fasting)', value: '   ' },
        TODAY
      );
      expect(res.valid).toBe(false);
      expect(res.error).toBe('Please enter a glucose value.');
    });

    it('rejects values below 40', () => {
      const res = validateReadingInput(
        { date: TODAY, slot: 'Morning (fasting)', value: 39 },
        TODAY
      );
      expect(res.valid).toBe(false);
      expect(res.error).toBe('Value must be between 40 and 600 mg/dl.');
    });

    it('rejects values above 600', () => {
      const res = validateReadingInput(
        { date: TODAY, slot: 'Morning (fasting)', value: 601 },
        TODAY
      );
      expect(res.valid).toBe(false);
      expect(res.error).toBe('Value must be between 40 and 600 mg/dl.');
    });

    it('rejects non-integer values', () => {
      const res = validateReadingInput(
        { date: TODAY, slot: 'Morning (fasting)', value: 120.5 },
        TODAY
      );
      expect(res.valid).toBe(false);
      expect(res.error).toBe('Value must be between 40 and 600 mg/dl.');
    });

    it('rejects non-numeric values', () => {
      const res = validateReadingInput(
        { date: TODAY, slot: 'Morning (fasting)', value: 'abc' },
        TODAY
      );
      expect(res.valid).toBe(false);
      expect(res.error).toBe('Value must be between 40 and 600 mg/dl.');
    });

    it('rejects future dates', () => {
      const res = validateReadingInput(
        { date: '2026-10-16', slot: 'Morning (fasting)', value: 100 },
        TODAY
      );
      expect(res.valid).toBe(false);
      expect(res.error).toBe('Date cannot be in the future.');
    });

    it('rejects invalid date format', () => {
      const res = validateReadingInput(
        { date: '2026-02-31', slot: 'Morning (fasting)', value: 100 },
        TODAY
      );
      expect(res.valid).toBe(false);
      expect(res.error).toBe('Please enter a valid date.');
    });

    it('rejects invalid slot', () => {
      const res = validateReadingInput(
        { date: TODAY, slot: 'Midnight snack', value: 100 },
        TODAY
      );
      expect(res.valid).toBe(false);
      expect(res.error).toBe('Please select a valid time slot.');
    });

    it('accepts valid input', () => {
      const res = validateReadingInput(
        { date: TODAY, slot: 'After lunch', value: '145' },
        TODAY
      );
      expect(res.valid).toBe(true);
      expect(res.data).toEqual({
        date: TODAY,
        slot: 'After lunch',
        value: 145,
      });
    });

    it('accepts boundary values 40 and 600', () => {
      expect(
        validateReadingInput({ date: TODAY, slot: 'Morning (fasting)', value: 40 }, TODAY).valid
      ).toBe(true);
      expect(
        validateReadingInput({ date: TODAY, slot: 'After dinner', value: 600 }, TODAY).valid
      ).toBe(true);
    });
  });

  describe('formatDuplicateSlotError', () => {
    it('formats correct English grammar for vowels and consonants', () => {
      expect(formatDuplicateSlotError('After lunch')).toBe(
        'You already have an After lunch reading for this date.'
      );
      expect(formatDuplicateSlotError('Morning (fasting)')).toBe(
        'You already have a Morning (fasting) reading for this date.'
      );
      expect(formatDuplicateSlotError('After breakfast')).toBe(
        'You already have an After breakfast reading for this date.'
      );
      expect(formatDuplicateSlotError('After dinner')).toBe(
        'You already have an After dinner reading for this date.'
      );
    });
  });

  describe('validateRegistration and validateLogin', () => {
    it('validates registration fields', () => {
      expect(validateRegistration({}).valid).toBe(false);
      expect(validateRegistration({ name: 'Jane', email: 'bademail', password: 'pass' }).valid).toBe(false);
      const ok = validateRegistration({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'password123',
      });
      expect(ok.valid).toBe(true);
      expect(ok.data.role).toBe('patient');
    });

    it('rejects self-registration as doctor or privileged role', () => {
      const doctorAttempt = validateRegistration({
        name: 'Evil User',
        email: 'evil@example.com',
        password: 'password123',
        role: 'doctor',
      });
      expect(doctorAttempt.valid).toBe(false);
      expect(doctorAttempt.status).toBe(403);
      expect(doctorAttempt.error).toMatch(/cannot be self-registered/i);

      const adminAttempt = validateRegistration({
        name: 'Evil Admin',
        email: 'admin@example.com',
        password: 'password123',
        role: 'admin',
      });
      expect(adminAttempt.valid).toBe(false);
      expect(adminAttempt.status).toBe(403);
    });

    it('validates login fields', () => {
      expect(validateLogin({}).valid).toBe(false);
      expect(validateLogin({ email: 'jane@example.com', password: '' }).valid).toBe(false);
      expect(validateLogin({ email: 'jane@example.com', password: 'password123' }).valid).toBe(true);
    });
  });

  describe('validateEnv', () => {
    it('rejects missing, short, or placeholder JWT secrets in production', () => {
      expect(() => validateEnv({ nodeEnv: 'production', jwtSecret: '' })).toThrow(/JWT_SECRET/);
      expect(() => validateEnv({ nodeEnv: 'production', jwtSecret: 'short' })).toThrow(/JWT_SECRET/);
      expect(() =>
        validateEnv({ nodeEnv: 'production', jwtSecret: 'change-this-in-production-sweety-secret' })
      ).toThrow(/JWT_SECRET/);
    });

    it('accepts strong JWT secret in production', () => {
      expect(() =>
        validateEnv({
          nodeEnv: 'production',
          jwtSecret: '9f8d7c6b5a4e3d2c1b0a9f8e7d6c5b4a',
        })
      ).not.toThrow();
    });
  });
});
