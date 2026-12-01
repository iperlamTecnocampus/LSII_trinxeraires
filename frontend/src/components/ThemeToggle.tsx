import { useContext, useState } from 'react';
import { Check, Monitor, Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ThemeContext, type Theme } from '@/theme/ThemeContext';

const THEME_OPTIONS: { value: Theme; icon: typeof Sun }[] = [
  { value: 'light', icon: Sun },
  { value: 'dark', icon: Moon },
  { value: 'system', icon: Monitor },
];

export function ThemeToggle() {
  const { t } = useTranslation();
  const context = useContext(ThemeContext);
  const [fallbackTheme, setFallbackTheme] = useState<Theme>('light');

  const theme = context?.theme ?? fallbackTheme;
  const resolvedTheme = context?.resolvedTheme ?? (fallbackTheme === 'dark' ? 'dark' : 'light');

  function handleSelect(nextTheme: Theme) {
    if (context) {
      context.setTheme(nextTheme);
      return;
    }

    setFallbackTheme(nextTheme);
    if (typeof document !== 'undefined') {
      const resolved = nextTheme === 'dark' ? 'dark' : 'light';
      document.documentElement.classList.remove('light', 'dark');
      document.documentElement.classList.add(resolved);
      document.documentElement.style.colorScheme = resolved;
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t('common.theme')}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {resolvedTheme === 'dark' ? (
          <Moon className="size-4" aria-hidden="true" />
        ) : (
          <Sun className="size-4" aria-hidden="true" />
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end">
        {THEME_OPTIONS.map(({ value, icon: Icon }) => (
          <DropdownMenuItem
            key={value}
            aria-current={value === theme ? 'true' : undefined}
            onClick={() => handleSelect(value)}
          >
            <Icon className="size-4" aria-hidden="true" />
            <span className="flex-1">{t(`common.themes.${value}`)}</span>
            {value === theme && <Check className="size-4" aria-hidden="true" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
