import { Badge } from '@/components/ui/badge';
import { ReactNode } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { $api } from '../lib/api';
import { translateCategory } from '@/i18n/categories';

function CategoryBadge({ children, url, selected }: { children: ReactNode; url: string; selected: boolean }) {
  return (
    <Link to={url} aria-current={selected ? 'page' : undefined}>
      <Badge variant={selected ? 'default' : 'secondary'} className="p-4">
        {children}
      </Badge>
    </Link>
  );
}

export function CategoryList({ selectedCategoryId }: { selectedCategoryId?: string } = {}) {
  const { t } = useTranslation();
  const { data, error, isLoading } = $api.useQuery('get', '/api/categories/');

  if (error) return t('home.error', { message: error.message });

  if (isLoading) {
    return;
  }

  return (
    <div className="flex flex-row gap-2 w-full scroll-fade-e overflow-x-auto scrollbar-none">
      {(data ?? []).map((category) => {
        if (!category.id) return null;

        const selected = category.id === selectedCategoryId;

        return (
          <CategoryBadge key={category.id} url={selected ? '/' : `/category/${category.id}`} selected={selected}>
            {translateCategory(t, category.id, category.name)}
          </CategoryBadge>
        );
      })}
    </div>
  );
}
