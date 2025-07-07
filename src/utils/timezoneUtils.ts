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
export function utcToEatDisplayLegacy(utcISOString: string, displayFormat = 'yyyy-MM-dd HH:mm zzz'): string {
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

/**
 * Utility functions for timezone handling and date formatting
 */

// Convert UTC date to East Africa Time (EAT)
export function utcToEatDisplay(utcDateString: string, format: string = 'yyyy-MM-dd HH:mm'): string {
  try {
    const date = new Date(utcDateString);
    
    // Format the date according to the specified format
    if (format === 'yyyy-MM-dd HH:mm') {
      return date.toLocaleString('en-US', {
        timeZone: 'Africa/Nairobi',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      });
    }
    
    if (format === 'yyyy-MM-dd') {
      return date.toLocaleDateString('en-US', {
        timeZone: 'Africa/Nairobi',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      });
    }
    
    if (format === 'HH:mm') {
      return date.toLocaleTimeString('en-US', {
        timeZone: 'Africa/Nairobi',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      });
    }
    
    if (format === 'relative') {
      const now = new Date();
      const diffInMs = date.getTime() - now.getTime();
      const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));
      const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
      const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
      
      if (diffInDays > 0) {
        return `${diffInDays} day${diffInDays > 1 ? 's' : ''} from now`;
      } else if (diffInHours > 0) {
        return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} from now`;
      } else if (diffInMinutes > 0) {
        return `${diffInMinutes} minute${diffInMinutes > 1 ? 's' : ''} from now`;
      } else if (diffInMinutes < 0) {
        return `${Math.abs(diffInMinutes)} minute${Math.abs(diffInMinutes) > 1 ? 's' : ''} ago`;
      } else {
        return 'Now';
      }
    }
    
    // Default format
    return date.toLocaleString('en-US', {
      timeZone: 'Africa/Nairobi',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  } catch (error) {
    console.error('Error formatting date:', error);
    return utcDateString;
  }
}

// Convert local date to UTC
export function localToUtc(localDateString: string): string {
  try {
    const date = new Date(localDateString);
    return date.toISOString();
  } catch (error) {
    console.error('Error converting to UTC:', error);
    return localDateString;
  }
}

// Get current timezone
export function getCurrentTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

// Check if a date is today
export function isToday(dateString: string): boolean {
  const date = new Date(dateString);
  const today = new Date();
  return date.toDateString() === today.toDateString();
}

// Check if a date is in the future
export function isFuture(dateString: string): boolean {
  const date = new Date(dateString);
  const now = new Date();
  return date > now;
}

// Check if a date is in the past
export function isPast(dateString: string): boolean {
  const date = new Date(dateString);
  const now = new Date();
  return date < now;
}

// Format date for display with timezone
export function formatDateWithTimezone(dateString: string, includeTimezone: boolean = true): string {
  try {
    const date = new Date(dateString);
    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Africa/Nairobi'
    };
    
    if (includeTimezone) {
      options.timeZoneName = 'short';
    }
    
    return date.toLocaleString('en-US', options);
  } catch (error) {
    console.error('Error formatting date with timezone:', error);
    return dateString;
  }
}

// Get meeting status based on date and status
export function getMeetingStatus(meeting: { scheduledAt: string; status: string }): {
  status: string;
  color: string;
  icon: string;
} {
  const { scheduledAt, status } = meeting;
  
  if (status === 'COMPLETED') {
    return {
      status: 'Completed',
      color: 'green',
      icon: 'check-circle'
    };
  }
  
  if (status === 'CANCELLED') {
    return {
      status: 'Cancelled',
      color: 'red',
      icon: 'x-circle'
    };
  }
  
  if (isToday(scheduledAt)) {
    return {
      status: 'Today',
      color: 'blue',
      icon: 'calendar'
    };
  }
  
  if (isFuture(scheduledAt)) {
    return {
      status: 'Upcoming',
      color: 'orange',
      icon: 'clock'
    };
  }
  
  return {
    status: 'Past',
    color: 'gray',
    icon: 'calendar'
  };
} 