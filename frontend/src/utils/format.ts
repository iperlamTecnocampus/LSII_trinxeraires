import i18n from '@/i18n';

export function timeAgo(date: string | Date): string {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);

  if (seconds < 60) return i18n.t('time.justNow');

  const intervals = [
    { key: 'time.yearsAgo', seconds: 31536000 },
    { key: 'time.monthsAgo', seconds: 2592000 },
    { key: 'time.weeksAgo', seconds: 604800 },
    { key: 'time.daysAgo', seconds: 86400 },
    { key: 'time.hoursAgo', seconds: 3600 },
    { key: 'time.minutesAgo', seconds: 60 },
  ] as const;

  for (const interval of intervals) {
    const count = Math.floor(seconds / interval.seconds);

    if (count >= 1) {
      return i18n.t(interval.key, { count });
    }
  }

  return i18n.t('time.justNow');
}
