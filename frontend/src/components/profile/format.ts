import i18n from '@/i18n';

function getLocale(): string {
  return i18n.resolvedLanguage ?? i18n.language ?? 'en';
}

export function formatCount(n: number): string {
  return new Intl.NumberFormat(getLocale(), {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(n);
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(getLocale(), {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function timeAgo(iso: string, now = new Date('2026-10-15')): string {
  const days = Math.floor((now.getTime() - new Date(iso).getTime()) / 86400000);

  if (days < 1) return i18n.t('time.today');

  if (days < 7) {
    return i18n.t('time.daysAgo', { count: days });
  }

  if (days < 30) {
    return i18n.t('time.weeksAgo', { count: Math.floor(days / 7) });
  }

  const months = Math.floor(days / 30);

  return i18n.t('time.monthsAgo', { count: months });
}
