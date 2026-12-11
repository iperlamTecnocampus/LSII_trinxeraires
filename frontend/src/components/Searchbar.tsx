import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { ButtonGroup } from '@/components/ui/button-group';
import { Input } from '@/components/ui/input';

import { HugeiconsIcon } from '@hugeicons/react';
import { SearchIcon } from '@hugeicons/core-free-icons';

export function Searchbar() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const currentSearch = searchParams.get('query') ?? '';
  const [query, setQuery] = useState(currentSearch);

  useEffect(() => {
    setQuery(currentSearch);
  }, [currentSearch]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const search = query.trim();
    navigate(search ? `/search?query=${encodeURIComponent(search)}` : '/search');
  }

  return (
    <form role="search" onSubmit={handleSubmit} className="w-full max-w-xl">
      <ButtonGroup className="w-full">
        <Input
          aria-label={t('search.ariaLabel')}
          data-testid="search-input"
          placeholder={t('search.placeholder')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <Button type="submit" variant="outline" aria-label={t('search.submitAriaLabel')} data-testid="search-submit">
          <HugeiconsIcon icon={SearchIcon} strokeWidth={2} />
        </Button>
      </ButtonGroup>
    </form>
  );
}
