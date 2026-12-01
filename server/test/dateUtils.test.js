import { describe, expect, it } from 'vitest';
import {
  formatDateRange,
  formatDisplayDate,
  getReportDateRanges,
  isFutureDate,
  isValidDateString,
} from '../src/utils/dateUtils.js';

describe('Date Utils', () => {
  it('identifies valid and invalid date strings', () => {
    expect(isValidDateString('2026-10-15')).toBe(true);
    expect(isValidDateString('2024-02-29')).toBe(true); // leap year
    expect(isValidDateString('2025-02-29')).toBe(false); // non-leap year
    expect(isValidDateString('invalid')).toBe(false);
    expect(isValidDateString('2026-13-01')).toBe(false);
    expect(isValidDateString('2026-00-10')).toBe(false);
  });

  it('checks future dates correctly', () => {
    expect(isFutureDate('2026-10-16', '2026-10-15')).toBe(true);
    expect(isFutureDate('2026-10-15', '2026-10-15')).toBe(false);
    expect(isFutureDate('2026-10-14', '2026-10-15')).toBe(false);
  });

  it('formats display dates', () => {
    expect(formatDisplayDate('2026-10-15')).toBe('15 Oct 2026');
    expect(formatDateRange('2026-10-01', '2026-10-15')).toBe('1 Oct – 15 Oct 2026');
    expect(formatDateRange('2026-09-01', '2026-09-30')).toBe('1 Sep – 30 Sep 2026');
  });

  it('generates report date ranges exactly matching specification', () => {
    const ranges = getReportDateRanges('2026-10-15');

    expect(ranges.daily).toEqual({
      start: '2026-10-15',
      end: '2026-10-15',
      label: '15 Oct 2026',
    });

    expect(ranges.monthToDate).toEqual({
      start: '2026-10-01',
      end: '2026-10-15',
      label: '1 Oct – 15 Oct 2026',
    });

    expect(ranges.monthly).toEqual({
      start: '2026-09-01',
      end: '2026-09-30',
      label: '1 Sep – 30 Sep 2026',
    });
  });

  it('handles January roll-over into previous year December', () => {
    const ranges = getReportDateRanges('2026-01-10');

    expect(ranges.daily.start).toBe('2026-01-10');
    expect(ranges.monthToDate).toEqual({
      start: '2026-01-01',
      end: '2026-01-10',
      label: '1 Jan – 10 Jan 2026',
    });
    expect(ranges.monthly).toEqual({
      start: '2025-12-01',
      end: '2025-12-31',
      label: '1 Dec – 31 Dec 2025',
    });
  });
});
