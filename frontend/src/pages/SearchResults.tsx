import { useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';

import { VideoGrid } from '../components/VideoGrid';
import { $api } from '../lib/api';

export function SearchResults() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const query = searchParams.get('query')?.trim() ?? '';
  const { data, error, isLoading } = $api.useQuery(
    'get',
    '/api/videos/search/{name}',
    { params: { path: { name: query } } },
    { enabled: Boolean(query) }
  );

  return (
    <section>
      <h1 className="mb-4 text-xl font-semibold">
        {query ? t('search.resultsHeading', { query }) : t('search.heading')}
      </h1>
      {!query ? (
        <p>{t('search.enterTerm')}</p>
      ) : error ? (
        <p role="alert">{t('search.error', { message: error.message })}</p>
      ) : isLoading ? (
        <p role="status">{t('search.loading')}</p>
      ) : data?.length === 0 ? (
        <p>{t('search.noResults', { query })}</p>
      ) : (
        <VideoGrid videos={data ?? []} />
      )}
    </section>
  );
}
