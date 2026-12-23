import { formatDate } from '@angular/common';

/** "Tue, Dec 22", with the year added when it isn't the current one. */
export function formatDay(date: Date, now = new Date()): string {
  return formatDate(date, date.getFullYear() === now.getFullYear() ? 'EEE, MMM d' : 'EEE, MMM d, y', 'en-US');
}

/** "Today, Dec 22" for today's readings, otherwise the same as formatDay. */
export function formatHeadlineDay(date: Date, now = new Date()): string {
  return date.toDateString() === now.toDateString()
    ? `Today, ${formatDate(date, 'MMM d', 'en-US')}`
    : formatDay(date, now);
}

/** Local date and time as the values of `<input type="date">` and `<input type="time">`. */
export function toInputValues(date: Date): { date: string; time: string } {
  return { date: formatDate(date, 'yyyy-MM-dd', 'en-US'), time: formatDate(date, 'HH:mm', 'en-US') };
}

/** Local date and time inputs back to a Date. */
export function fromInputValues(date: string, time: string): Date {
  return new Date(`${date}T${time}`);
}
