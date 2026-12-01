import { useTranslation } from 'react-i18next';
import { formatCount } from './format';
import { components } from '@/api-schema';

type UserDTO = components['schemas']['UserDTO'];

interface ProfileStatsProps {
  profile: UserDTO;
}

export function ProfileStats({ profile }: ProfileStatsProps) {
  const { t } = useTranslation();
  // Calculem la quantitat de vídeos comptant la llargada de l'array
  const videoCount = profile.videos?.length || 0;

  // Sumem les visites de tots els vídeos per treure el total
  const totalViews = profile.videos?.reduce((acc, vid) => acc + (vid.views || 0), 0) || 0;

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
      <span>
        <strong className="text-foreground">{formatCount(profile.suscribers || 0)}</strong>{' '}
        {t('profile.stats.subscribers')}
      </span>

      <span>
        <strong className="text-foreground">{formatCount(videoCount)}</strong> {t('profile.stats.videos')}
      </span>

      <span>
        <strong className="text-foreground">{formatCount(totalViews)}</strong> {t('profile.stats.views')}
      </span>
    </div>
  );
}
