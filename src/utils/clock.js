import { CUTOFF_HOUR_IST, CUTOFF_MINUTE_IST } from '../domain/constants.js';

export const IST_TIMEZONE = 'Asia/Kolkata';

/**
 * Production clock backed by the current system time.
 */
export function createSystemClock() {
  return {
    now: () => new Date(),
  };
}

/**
 * Deterministic clock for automated tests and sprint demo time simulation.
 * @param {string | number | Date} dateInput
 */
export function createFixedClock(dateInput) {
  const fixedDate = new Date(dateInput);
  if (Number.isNaN(fixedDate.getTime())) {
    throw new Error(`Invalid date passed to createFixedClock: ${String(dateInput)}`);
  }
  return {
    now: () => new Date(fixedDate.getTime()),
  };
}

/**
 * Returns YYYY-MM-DD in Asia/Kolkata regardless of the host machine timezone.
 * @param {string | number | Date} dateInput
 */
export function getISTDateKey(dateInput) {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Invalid date passed to getISTDateKey: ${String(dateInput)}`);
  }

  return new Intl.DateTimeFormat('en-CA', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

/**
 * Extracts 24-hour IST hour, minute, second, and totalMinutes since midnight.
 * @param {string | number | Date} dateInput
 */
export function getISTTimeParts(dateInput) {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Invalid date passed to getISTTimeParts: ${String(dateInput)}`);
  }

  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: IST_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);

  const map = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const hour = Number(map.hour) % 24;
  const minute = Number(map.minute);
  const second = Number(map.second);

  return {
    hour,
    minute,
    second,
    totalMinutes: hour * 60 + minute,
  };
}

/**
 * Business rule: Orders strictly before 10:00 AM IST are accepted.
 * Orders at 10:00:00 AM IST or later are rejected.
 * @param {string | number | Date} dateInput
 */
export function isBeforeCutoff(
  dateInput,
  cutoffHour = CUTOFF_HOUR_IST,
  cutoffMinute = CUTOFF_MINUTE_IST
) {
  const { totalMinutes } = getISTTimeParts(dateInput);
  return totalMinutes < cutoffHour * 60 + cutoffMinute;
}

/**
 * Formats a timestamp as "09:12 AM" in Asia/Kolkata.
 * @param {string | number | Date} dateInput
 */
export function formatISTTime(dateInput) {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return 'Invalid time';

  return new Intl.DateTimeFormat('en-US', {
    timeZone: IST_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

/**
 * Formats a YYYY-MM-DD key as a readable Indian date, e.g. "10 Dec 2026".
 * @param {string} dateKey
 */
export function formatDateKeyLabel(dateKey) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey || '')) return dateKey || '';
  const date = new Date(`${dateKey}T12:00:00+05:30`);
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

/**
 * Builds an explicit IST ISO timestamp string for a YYYY-MM-DD date and hour/minute.
 * @param {string} dateKey
 * @param {number} hour
 * @param {number} minute
 */
export function buildISTTimestamp(dateKey, hour, minute) {
  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  return `${dateKey}T${hh}:${mm}:00+05:30`;
}
