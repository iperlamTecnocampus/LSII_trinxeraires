import '@testing-library/jest-dom';

import fetchMock from 'jest-fetch-mock';

const i18n = jest.requireActual<{ default: { changeLanguage: (lng: string) => Promise<unknown> } }>(
  './src/i18n'
).default;
void i18n.changeLanguage('en');

jest.mock('./src/utils/Env', () => ({
  getEnv: () => ({
    API_BASE_URL: 'other',
    MEDIA_BASE_URL: 'development',
  }),
}));

fetchMock.enableMocks();
