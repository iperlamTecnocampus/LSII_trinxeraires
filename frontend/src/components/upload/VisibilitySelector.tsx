import { useTranslation } from 'react-i18next';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

type Visibility = 'public' | 'unlisted' | 'private';

interface VisibilitySelectorProps {
  value: Visibility;
  onChange: (value: Visibility) => void;
}

const visibilityValues: Visibility[] = ['public', 'unlisted', 'private'];

export function VisibilitySelector({ value, onChange }: VisibilitySelectorProps) {
  const { t } = useTranslation();

  return (
    <section>
      <div className="mb-3">
        <h3 className="font-semibold">{t('upload.visibility.heading')}</h3>

        <p className="text-sm text-muted-foreground">{t('upload.visibility.subheading')}</p>
      </div>

      <RadioGroup
        value={value}
        onValueChange={(newValue) => onChange(newValue as Visibility)}
        className="flex flex-col gap-3"
      >
        {visibilityValues.map((optionValue) => {
          const id = `visibility-${optionValue}`;

          return (
            <div
              key={optionValue}
              className="flex items-start gap-3 rounded-lg border p-4 transition-colors hover:bg-muted/50"
            >
              <RadioGroupItem id={id} value={optionValue} className="mt-1" />

              <Label htmlFor={id} className="flex cursor-pointer flex-col items-start gap-1">
                <span className="font-medium">{t(`upload.visibility.${optionValue}.title`)}</span>

                <span className="text-sm font-normal text-muted-foreground">
                  {t(`upload.visibility.${optionValue}.description`)}
                </span>
              </Label>
            </div>
          );
        })}
      </RadioGroup>
    </section>
  );
}
