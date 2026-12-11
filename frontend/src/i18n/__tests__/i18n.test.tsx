import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';

import { AuthContext, type AuthContextValue } from '@/auth/AuthContext';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { formatDate, timeAgo as profileTimeAgo } from '@/components/profile/format';
import i18n from '@/i18n';
import { translateCategory } from '@/i18n/categories';
import ca from '@/i18n/locales/ca.json';
import en from '@/i18n/locales/en.json';
import es from '@/i18n/locales/es.json';
import { $api } from '@/lib/api';
import { LikedVideos } from '@/pages/LikedVideos';
import { LoginPage } from '@/pages/LoginPage';
import { timeAgo } from '@/utils/format';

jest.mock('react-router', () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
  Navigate: ({ to }: { to: string }) => <div data-testid="redirect" data-to={to} />,
  useNavigate: () => jest.fn(),
}));

jest.mock('@/lib/api', () => ({
  $api: {
    useQuery: jest.fn(),
  },
}));

function flattenKeys(obj: Record<string, unknown>, prefix = ''): Record<string, string> {
  const entries: Record<string, string> = {};
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') {
      entries[fullKey] = value;
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(entries, flattenKeys(value as Record<string, unknown>, fullKey));
    }
  }
  return entries;
}

function extractPlaceholders(template: string): string[] {
  return Array.from(template.matchAll(/\{\{(\w+)\}\}/g), (match) => match[1]).sort();
}

const signedOutAuth: AuthContextValue = {
  user: null,
  isLoading: false,
  isAuthenticated: false,
  error: null,
  refresh: jest.fn(),
  logout: jest.fn().mockResolvedValue(undefined),
  updateUser: jest.fn(),
};

describe('i18n locales and translations', () => {
  afterEach(async () => {
    await act(async () => {
      await i18n.changeLanguage('en');
    });
  });

  it('has identical translation keys, non-empty strings, and matching placeholders across ca, en, and es', () => {
    const enFlat = flattenKeys(en);
    const caFlat = flattenKeys(ca);
    const esFlat = flattenKeys(es);

    const enKeys = Object.keys(enFlat).sort();
    expect(Object.keys(caFlat).sort()).toEqual(enKeys);
    expect(Object.keys(esFlat).sort()).toEqual(enKeys);

    for (const key of enKeys) {
      expect(enFlat[key].trim().length).toBeGreaterThan(0);
      expect(caFlat[key].trim().length).toBeGreaterThan(0);
      expect(esFlat[key].trim().length).toBeGreaterThan(0);

      const expectedVars = extractPlaceholders(enFlat[key]);
      expect(extractPlaceholders(caFlat[key])).toEqual(expectedVars);
      expect(extractPlaceholders(esFlat[key])).toEqual(expectedVars);
    }
  });

  it('switches languages with LanguageSwitcher and updates html lang and page text', async () => {
    render(
      <AuthContext.Provider value={signedOutAuth}>
        <LoginPage />
      </AuthContext.Provider>
    );

    expect(screen.getByText('Log in to ProTube')).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('en');

    fireEvent.click(screen.getByRole('button', { name: 'Language' }));
    fireEvent.click(await screen.findByText('Català'));

    await waitFor(() => {
      expect(screen.getByText('Inicia la sessió a ProTube')).toBeInTheDocument();
      expect(document.documentElement.lang).toBe('ca');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Idioma' }));
    fireEvent.click(await screen.findByText('Español'));

    await waitFor(() => {
      expect(screen.getByText('Iniciar sesión en ProTube')).toBeInTheDocument();
      expect(document.documentElement.lang).toBe('es');
    });
  });

  it('translates built-in categories while preserving custom category names', async () => {
    expect(translateCategory(i18n.t, 'film-animation', 'Film & Animation')).toBe('Film & Animation');
    expect(translateCategory(i18n.t, 'custom-category', 'Custom category')).toBe('Custom category');

    await act(async () => {
      await i18n.changeLanguage('ca');
    });
    expect(translateCategory(i18n.t, 'film-animation', 'Film & Animation')).toBe('Cinema i animació');

    await act(async () => {
      await i18n.changeLanguage('es');
    });
    expect(translateCategory(i18n.t, 'film-animation', 'Film & Animation')).toBe('Cine y animación');
  });

  it('translates pages and formatters into Catalan and Spanish', async () => {
    jest.mocked($api.useQuery).mockReturnValue({
      data: [],
      error: undefined,
      isLoading: false,
    } as never);

    render(<LikedVideos />);
    expect(screen.getByText('Liked videos')).toBeInTheDocument();
    expect(screen.getByText('No liked videos yet')).toBeInTheDocument();

    await act(async () => {
      await i18n.changeLanguage('ca');
    });
    expect(screen.getByText("Vídeos que t'agraden")).toBeInTheDocument();
    expect(screen.getByText("Encara no hi ha vídeos que t'agradin")).toBeInTheDocument();
    expect(profileTimeAgo('2026-10-15T00:00:00.000Z', new Date('2026-10-15T00:00:00.000Z'))).toBe('avui');
    expect(timeAgo(new Date())).toBe('ara mateix');
    expect(formatDate('2026-10-15T00:00:00.000Z')).toContain('2026');

    await act(async () => {
      await i18n.changeLanguage('es');
    });
    expect(screen.getByText('Vídeos que te gustan')).toBeInTheDocument();
    expect(screen.getByText('Aún no hay vídeos que te gusten')).toBeInTheDocument();
    expect(profileTimeAgo('2026-10-15T00:00:00.000Z', new Date('2026-10-15T00:00:00.000Z'))).toBe('hoy');
    expect(timeAgo(new Date())).toBe('ahora mismo');
  });

  it('normalizes regional language codes in LanguageSwitcher', async () => {
    await act(async () => {
      await i18n.changeLanguage('ca-ES');
    });

    render(<LanguageSwitcher />);
    expect(screen.getByRole('button', { name: 'Idioma' })).toHaveTextContent('ca');
  });
});
