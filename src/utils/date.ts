import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);

export function formatDate(value?: string, template = 'MMM D, YYYY h:mm A'): string {
  if (!value) {
    return '—';
  }
  return dayjs(value).format(template);
}

export function timeFromNow(value?: string): string {
  if (!value) {
    return '';
  }
  return dayjs(value).fromNow();
}

export function isPast(value?: string): boolean {
  if (!value) {
    return false;
  }
  return dayjs().isAfter(dayjs(value));
}
