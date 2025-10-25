export function formatDate(value?: string | null, options?: Intl.DateTimeFormatOptions): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...options,
  }).format(date);
}

export function isExpiringSoon(value?: string | null, days = 30): boolean {
  if (!value) return false;
  const now = new Date();
  const target = new Date(value);
  if (Number.isNaN(target.getTime())) return false;
  const diff = target.getTime() - now.getTime();
  return diff >= 0 && diff <= days * 24 * 60 * 60 * 1000;
}

export function isExpired(value?: string | null): boolean {
  if (!value) return false;
  const now = new Date();
  const target = new Date(value);
  if (Number.isNaN(target.getTime())) return false;
  return target.getTime() < now.getTime();
}
