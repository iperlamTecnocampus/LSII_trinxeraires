import type { TFunction } from 'i18next';

const DEFAULT_CATEGORY_KEYS = {
  comedy: 'categories.comedy',
  education: 'categories.education',
  entertainment: 'categories.entertainment',
  'film-animation': 'categories.filmAnimation',
  'food-cooking': 'categories.foodCooking',
  gaming: 'categories.gaming',
  'how-to-style': 'categories.howToStyle',
  music: 'categories.music',
  'news-politics': 'categories.newsPolitics',
  'science-technology': 'categories.scienceTechnology',
  sports: 'categories.sports',
  'travel-events': 'categories.travelEvents',
} as const;

type DefaultCategoryId = keyof typeof DEFAULT_CATEGORY_KEYS;

export function translateCategory(t: TFunction, id?: string | null, name?: string | null): string {
  if (id && id in DEFAULT_CATEGORY_KEYS) {
    return t(DEFAULT_CATEGORY_KEYS[id as DefaultCategoryId]);
  }

  return name ?? '';
}
