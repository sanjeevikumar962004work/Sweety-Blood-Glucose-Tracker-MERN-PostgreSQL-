const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function pad2(num) {
  return String(num).padStart(2, '0');
}

export function isValidDateString(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }

  const [year, month, day] = dateStr.split('-').map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() + 1 === month &&
    parsed.getUTCDate() === day
  );
}

/**
 * Returns today's calendar date as YYYY-MM-DD.
 * When tzOffsetMinutes (matching JS Date.prototype.getTimezoneOffset()) is provided
 * and valid, computes today in the client's local timezone; otherwise uses server local time.
 */
export function getTodayDateString(tzOffsetMinutes) {
  if (
    typeof tzOffsetMinutes === 'number' &&
    Number.isInteger(tzOffsetMinutes) &&
    tzOffsetMinutes >= -840 &&
    tzOffsetMinutes <= 720
  ) {
    const localTimestamp = Date.now() - tzOffsetMinutes * 60_000;
    const local = new Date(localTimestamp);
    return `${local.getUTCFullYear()}-${pad2(local.getUTCMonth() + 1)}-${pad2(local.getUTCDate())}`;
  }

  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

export function parseTimezoneOffsetHeader(headerValue) {
  if (headerValue === undefined || headerValue === null || headerValue === '') {
    return undefined;
  }
  const num = Number(headerValue);
  if (Number.isInteger(num) && num >= -840 && num <= 720) {
    return num;
  }
  return undefined;
}

export function isFutureDate(dateStr, todayStr) {
  return dateStr > todayStr;
}

export function formatDisplayDate(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  return `${day} ${MONTH_NAMES[month - 1]} ${year}`;
}

export function formatDateRange(startStr, endStr) {
  if (startStr === endStr) {
    return formatDisplayDate(startStr);
  }

  const [startYear, startMonth, startDay] = startStr.split('-').map(Number);
  const [endYear, endMonth, endDay] = endStr.split('-').map(Number);

  if (startYear === endYear) {
    return `${startDay} ${MONTH_NAMES[startMonth - 1]} – ${endDay} ${MONTH_NAMES[endMonth - 1]} ${endYear}`;
  }

  return `${startDay} ${MONTH_NAMES[startMonth - 1]} ${startYear} – ${endDay} ${MONTH_NAMES[endMonth - 1]} ${endYear}`;
}

export function getReportDateRanges(selectedDateStr) {
  const [year, month] = selectedDateStr.split('-').map(Number);

  const dailyStart = selectedDateStr;
  const dailyEnd = selectedDateStr;

  const mtdStart = `${year}-${pad2(month)}-01`;
  const mtdEnd = selectedDateStr;

  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const prevMonthDays = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();

  const monthlyStart = `${prevYear}-${pad2(prevMonth)}-01`;
  const monthlyEnd = `${prevYear}-${pad2(prevMonth)}-${pad2(prevMonthDays)}`;

  return {
    daily: {
      start: dailyStart,
      end: dailyEnd,
      label: formatDateRange(dailyStart, dailyEnd),
    },
    monthToDate: {
      start: mtdStart,
      end: mtdEnd,
      label: formatDateRange(mtdStart, mtdEnd),
    },
    monthly: {
      start: monthlyStart,
      end: monthlyEnd,
      label: formatDateRange(monthlyStart, monthlyEnd),
    },
  };
}
