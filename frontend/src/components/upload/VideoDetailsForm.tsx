import { useTranslation } from 'react-i18next';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { translateCategory } from '@/i18n/categories';

interface VideoDetailsFormProps {
  title: string;
  description: string;
  category: string;
  categories: { id: string; name: string }[];
  categoriesLoading: boolean;
  categoriesError: string | null;
  language: string;
  onTitleChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onLanguageChange: (value: string) => void;
}

const languages = ['English', 'Spanish', 'Catalan', 'French'] as const;
const NO_CATEGORY_VALUE = '__no_category__';

export function VideoDetailsForm({
  title,
  description,
  category,
  categories,
  categoriesLoading,
  categoriesError,
  language,
  onTitleChange,
  onDescriptionChange,
  onCategoryChange,
  onLanguageChange,
}: VideoDetailsFormProps) {
  const { t } = useTranslation();

  return (
    <section>
      <div className="mb-4">
        <h3 className="font-semibold">{t('upload.details.heading')}</h3>

        <p className="text-sm text-muted-foreground">{t('upload.details.subheading')}</p>
      </div>

      <div className="flex flex-col gap-5">
        <div>
          <div className="mb-2 flex items-center justify-between gap-4">
            <label htmlFor="video-title" className="text-sm font-medium">
              {t('upload.details.titleLabel')}
            </label>

            <span className="text-xs text-muted-foreground">{title.length}/100</span>
          </div>

          <Input
            id="video-title"
            value={title}
            maxLength={100}
            placeholder={t('upload.details.titlePlaceholder')}
            onChange={(event) => onTitleChange(event.target.value)}
          />
        </div>

        <div>
          <label htmlFor="video-description" className="mb-2 block text-sm font-medium">
            {t('upload.details.descriptionLabel')}
          </label>

          <Textarea
            id="video-description"
            value={description}
            placeholder={t('upload.details.descriptionPlaceholder')}
            className="min-h-36 resize-y"
            onChange={(event) => onDescriptionChange(event.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium">{t('upload.details.categoryLabel')}</label>

            <Select
              value={category || NO_CATEGORY_VALUE}
              disabled={categoriesLoading || categories.length === 0}
              onValueChange={(value) => {
                if (value) {
                  onCategoryChange(value === NO_CATEGORY_VALUE ? '' : value);
                }
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t('upload.details.none')}>
                  {(value: string | null) => {
                    if (value === NO_CATEGORY_VALUE) {
                      return t('upload.details.none');
                    }

                    const selectedCategory = categories.find((item) => item.id === value);
                    return selectedCategory
                      ? translateCategory(t, selectedCategory.id, selectedCategory.name)
                      : t('upload.details.none');
                  }}
                </SelectValue>
              </SelectTrigger>

              <SelectContent>
                <SelectItem value={NO_CATEGORY_VALUE}>{t('upload.details.none')}</SelectItem>
                {categories.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {translateCategory(t, item.id, item.name)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {categoriesError && <p className="mt-1 text-xs text-destructive">{t('upload.details.categoriesError')}</p>}
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">{t('upload.details.languageLabel')}</label>

            <Select
              value={language}
              onValueChange={(value) => {
                if (value) {
                  onLanguageChange(value);
                }
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t('upload.details.selectLanguage')}>
                  {(value: string | null) => {
                    const lang = languages.find((item) => item === value);
                    return lang ? t(`upload.details.languages.${lang}`) : t('upload.details.selectLanguage');
                  }}
                </SelectValue>
              </SelectTrigger>

              <SelectContent>
                {languages.map((item) => (
                  <SelectItem key={item} value={item}>
                    {t(`upload.details.languages.${item}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
    </section>
  );
}
