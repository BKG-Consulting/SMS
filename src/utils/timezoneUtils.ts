import { toZonedTime, format } from 'date-fns-tz';
import { format as formatTz } from 'date-fns-tz';

const EAT_TIMEZONE = 'Africa/Nairobi';

/**
 * Converts a local EAT time string (e.g., '2025-06-30T11:50') to a UTC ISO string.
 * @param {string} localTime - Local time in 'YYYY-MM-DDTHH:mm' format
 * @returns {string} UTC ISO string
 */
export function eatLocalToUtc(localTime: string): string {
  // Parse the local time string as if it is in EAT
  // localTime: '2025-06-30T11:50'
  const [date, time] = localTime.split('T');
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  // Create a Date object as if it is EAT time
  const eatDate = new Date(Date.UTC(year, month - 1, day, hour, minute));
  // Get the UTC time value by shifting from EAT to UTC
  // toZonedTime will treat eatDate as UTC, so we need to adjust manually
  // EAT is UTC+3, so subtract 3 hours
  eatDate.setUTCHours(eatDate.getUTCHours() - 3);
  return eatDate.toISOString();
}

/**
 * Converts a UTC ISO string to a formatted EAT time string for display.
 * @param {string} utcISOString - UTC ISO string
 * @param {string} displayFormat - date-fns format string (default: 'yyyy-MM-dd HH:mm zzz')
 * @returns {string} Formatted EAT time string
 */
export function utcToEatDisplay(utcISOString: string, displayFormat = 'yyyy-MM-dd HH:mm zzz'): string {
  const date = new Date(utcISOString);
  const eatDate = toZonedTime(date, EAT_TIMEZONE);
  return format(eatDate, displayFormat, { timeZone: EAT_TIMEZONE });
}

/**
 * Formats a UTC ISO string as EAT (Africa/Nairobi) in 12-hour AM/PM format.
 * @param {string} utcISOString - UTC ISO string
 * @returns {string} Formatted EAT time string (e.g., '6/30/2025, 1:10 PM')
 */
export function formatToEATAmPm(utcISOString: string): string {
  const date = new Date(utcISOString);
  const eatDate = toZonedTime(date, EAT_TIMEZONE);
  return formatTz(eatDate, 'M/d/yyyy, h:mm a', { timeZone: EAT_TIMEZONE });
} 