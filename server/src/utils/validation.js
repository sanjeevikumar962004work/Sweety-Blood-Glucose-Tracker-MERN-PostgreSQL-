import { isFutureDate, isValidDateString } from './dateUtils.js';

export const SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
];

export const MAX_READINGS_PER_DAY = 4;
export const MIN_GLUCOSE_VALUE = 40;
export const MAX_GLUCOSE_VALUE = 600;

export function formatDuplicateSlotError(slot) {
  const article = /^[aeiou]/i.test(slot) ? 'an' : 'a';
  return `You already have ${article} ${slot} reading for this date.`;
}

export const VALID_ROLES = ['patient', 'doctor'];

export function validateRegistration(body = {}) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const requestedRole =
    body.role === undefined || body.role === null || body.role === ''
      ? 'patient'
      : String(body.role).trim().toLowerCase();

  if (requestedRole !== 'patient') {
    return {
      valid: false,
      status: 403,
      error: 'Doctor accounts cannot be self-registered. Please contact an administrator.',
    };
  }

  if (!name) {
    return { valid: false, status: 400, error: 'Please enter your name.' };
  }
  if (name.length > 120) {
    return { valid: false, status: 400, error: 'Name must be 120 characters or fewer.' };
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { valid: false, status: 400, error: 'Please enter a valid email address.' };
  }
  if (password.length < 6) {
    return { valid: false, status: 400, error: 'Password must be at least 6 characters.' };
  }

  return { valid: true, data: { name, email, password, role: 'patient' } };
}

export function validateLogin(body = {}) {
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const rawExpectedRole = body.expectedRole;

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { valid: false, error: 'Please enter a valid email address.' };
  }
  if (!password) {
    return { valid: false, error: 'Please enter your password.' };
  }

  let expectedRole = null;
  if (rawExpectedRole !== undefined && rawExpectedRole !== null && rawExpectedRole !== '') {
    const normalized = String(rawExpectedRole).trim().toLowerCase();
    if (!VALID_ROLES.includes(normalized)) {
      return { valid: false, error: 'Invalid login type.' };
    }
    expectedRole = normalized;
  }

  return { valid: true, data: { email, password, expectedRole } };
}

export function validateReadingInput(body = {}, todayStr) {
  const rawDate = typeof body.date === 'string' ? body.date.trim() : '';
  const rawSlot = typeof body.slot === 'string' ? body.slot.trim() : '';
  const rawValue = body.value;

  if (!rawDate) {
    return { valid: false, field: 'date', error: 'Please select a date.' };
  }

  if (!isValidDateString(rawDate)) {
    return { valid: false, field: 'date', error: 'Please enter a valid date.' };
  }

  if (isFutureDate(rawDate, todayStr)) {
    return { valid: false, field: 'date', error: 'Date cannot be in the future.' };
  }

  if (!SLOTS.includes(rawSlot)) {
    return { valid: false, field: 'slot', error: 'Please select a valid time slot.' };
  }

  if (
    rawValue === undefined ||
    rawValue === null ||
    (typeof rawValue === 'string' && rawValue.trim() === '')
  ) {
    return { valid: false, field: 'value', error: 'Please enter a glucose value.' };
  }

  const numericValue =
    typeof rawValue === 'number' ? rawValue : Number(String(rawValue).trim());

  if (
    !Number.isFinite(numericValue) ||
    !Number.isInteger(numericValue) ||
    numericValue < MIN_GLUCOSE_VALUE ||
    numericValue > MAX_GLUCOSE_VALUE
  ) {
    return {
      valid: false,
      field: 'value',
      error: 'Value must be between 40 and 600 mg/dl.',
    };
  }

  return {
    valid: true,
    data: {
      date: rawDate,
      slot: rawSlot,
      value: numericValue,
    },
  };
}
