import { useParams } from 'react-router';
import { useTranslation } from 'react-i18next';

import { CategoryList } from '../components/CategoryList';
import { VideoGrid } from '../components/VideoGrid';
import { $api } from '../lib/api';

export function CategoryVideos() {
  const { t } = useTranslation();
  const { categoryId } = useParams<{ categoryId: string }>();
  const {
    data: categories,
    error: categoriesError,
    isLoading: categoriesLoading,
  } = $api.useQuery('get', '/api/categories/');
  const { data: videos, error: videosError, isLoading: videosLoading } = $api.useQuery('get', '/api/videos/');

  const category = categories?.find((item) => item.id === categoryId);
  const categoryVideos = (videos ?? []).filter((video) =>
    video.categories?.some((videoCategory) => videoCategory.id === categoryId)
  );
  const error = categoriesError ?? videosError;

  return (
    <div className="flex flex-col">
      <CategoryList selectedCategoryId={categoryId} />
      <div className="h-5" />
      <section>
        {error ? (
          <p role="alert">{t('category.error', { message: error.message })}</p>
        ) : categoriesLoading || videosLoading ? (
          <p role="status">{t('category.loading')}</p>
        ) : !category ? (
          <p>{t('category.notFound')}</p>
        ) : categoryVideos.length === 0 ? (
          <p>{t('category.noVideos')}</p>
        ) : (
          <VideoGrid videos={categoryVideos} />
        )}
      </section>
    </div>
  );
}
