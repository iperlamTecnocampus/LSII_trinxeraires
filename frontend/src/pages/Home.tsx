import { useTranslation } from 'react-i18next';
import { VideoGrid } from '../components/VideoGrid';
import { CategoryList } from '../components/CategoryList';
import { $api } from '../lib/api';

export function Home() {
  const { t } = useTranslation();
  const { data, error, isLoading } = $api.useQuery('get', '/api/videos/');

  if (error) return t('home.error', { message: error.message });

  return (
    <div className="flex flex-col">
      <CategoryList />
      <div className="h-5"></div>
      {isLoading ? <div>{t('common.loading')}</div> : <VideoGrid videos={data || []} />}
    </div>
  );
}
