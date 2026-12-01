import { describe, expect, it } from 'vitest';
import { getTodayDateString } from '../utils/date.js';
import { validateReading } from '../utils/validation.js';

describe('Client-side validateReading', () => {
  const today = getTodayDateString();

  it('rejects missing or empty value', () => {
    const res = validateReading({
      date: today,
      slot: 'Morning (fasting)',
      value: '',
    });
    expect(res.valid).toBe(false);
    expect(res.error).toBe('Please enter a glucose value.');
  });

  it('rejects values outside 40 to 600 range', () => {
    const low = validateReading({
      date: today,
      slot: 'Morning (fasting)',
      value: 30,
    });
    expect(low.valid).toBe(false);
    expect(low.error).toBe('Value must be between 40 and 600 mg/dl.');

    const high = validateReading({
      date: today,
      slot: 'Morning (fasting)',
      value: 700,
    });
    expect(high.valid).toBe(false);
    expect(high.error).toBe('Value must be between 40 and 600 mg/dl.');
  });

  it('rejects future dates', () => {
    const res = validateReading({
      date: '2099-01-01',
      slot: 'Morning (fasting)',
      value: 110,
    });
    expect(res.valid).toBe(false);
    expect(res.error).toBe('Date cannot be in the future.');
  });

  it('rejects duplicate slot on same date', () => {
    const existing = [
      { id: 1, reading_date: today, slot: 'After lunch', value: 120 },
    ];
    const res = validateReading({
      date: today,
      slot: 'After lunch',
      value: 130,
      existingReadings: existing,
    });
    expect(res.valid).toBe(false);
    expect(res.error).toBe('You already have an After lunch reading for this date.');
  });

  it('rejects adding more than 4 readings per day', () => {
    const existing = [
      { id: 1, reading_date: today, slot: 'Morning (fasting)', value: 90 },
      { id: 2, reading_date: today, slot: 'After breakfast', value: 120 },
      { id: 3, reading_date: today, slot: 'After lunch', value: 130 },
      { id: 4, reading_date: today, slot: 'After dinner', value: 110 },
    ];
    const res = validateReading({
      date: today,
      slot: 'Morning (fasting)',
      value: 95,
      existingReadings: existing,
    });
    expect(res.valid).toBe(false);
    expect(res.error).toBe('You can add only 4 readings per day.');
  });

  it('accepts valid input', () => {
    const res = validateReading({
      date: today,
      slot: 'After lunch',
      value: 125,
      existingReadings: [],
    });
    expect(res.valid).toBe(true);
  });
});
