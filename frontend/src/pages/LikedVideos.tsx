import { useTranslation } from 'react-i18next';
import { VideoGrid } from '../components/VideoGrid';
import { $api } from '../lib/api';

export function LikedVideos() {
  const { t } = useTranslation();
  const { data, error, isLoading } = $api.useQuery('get', '/api/videos/liked');

  if (error) return <div>{t('common.errorOccurred')}</div>;

  if (isLoading) return <div>{t('common.loading')}</div>;

  if (!data || data.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-semibold">{t('likedVideos.title')}</h1>
        <p>{t('likedVideos.empty')}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">{t('likedVideos.title')}</h1>
      <VideoGrid videos={data} />
    </div>
  );
}
