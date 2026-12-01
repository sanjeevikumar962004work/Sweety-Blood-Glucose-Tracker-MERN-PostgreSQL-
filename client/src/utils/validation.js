import { getTodayDateString, SLOTS } from './date.js';

export function validateReading({ date, slot, value, existingReadings = [], currentReadingId = null }) {
  const today = getTodayDateString();

  if (!date) {
    return { valid: false, field: 'date', error: 'Please select a date.' };
  }

  if (date > today) {
    return { valid: false, field: 'date', error: 'Date cannot be in the future.' };
  }

  if (!slot || !SLOTS.includes(slot)) {
    return { valid: false, field: 'slot', error: 'Please select a valid time slot.' };
  }

  if (value === undefined || value === null || String(value).trim() === '') {
    return { valid: false, field: 'value', error: 'Please enter a glucose value.' };
  }

  const num = Number(String(value).trim());
  if (!Number.isFinite(num) || !Number.isInteger(num) || num < 40 || num > 600) {
    return { valid: false, field: 'value', error: 'Value must be between 40 and 600 mg/dl.' };
  }

  // Check max 4 readings per day
  const sameDateReadings = existingReadings.filter(
    (r) => r.reading_date === date && (!currentReadingId || r.id !== currentReadingId)
  );
  if (sameDateReadings.length >= 4) {
    return {
      valid: false,
      field: 'date',
      error: 'You can add only 4 readings per day.',
    };
  }

  // Check duplicate slot on this date
  const duplicate = existingReadings.find(
    (r) => r.reading_date === date && r.slot === slot && (!currentReadingId || r.id !== currentReadingId)
  );
  if (duplicate) {
    const article = /^[aeiou]/i.test(slot) ? 'an' : 'a';
    return {
      valid: false,
      field: 'slot',
      error: `You already have ${article} ${slot} reading for this date.`,
    };
  }

  return { valid: true };
}
