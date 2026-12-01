'use client';

import type { ComponentPropsWithoutRef } from 'react';

import * as React from 'react';
import { useTranslation } from 'react-i18next';

import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from '@/components/ui/item';
import i18n from '@/i18n';
import { cn } from '@/lib/utils';

const MEDIA_ERROR_MAP: Partial<
  Record<
    number,
    {
      code: string;
      titleKey:
        | 'player.errors.abortedTitle'
        | 'player.errors.networkTitle'
        | 'player.errors.decodeTitle'
        | 'player.errors.formatTitle';
    }
  >
> = {
  1: { code: 'MEDIA_ERR_ABORTED', titleKey: 'player.errors.abortedTitle' },
  2: { code: 'MEDIA_ERR_NETWORK', titleKey: 'player.errors.networkTitle' },
  3: { code: 'MEDIA_ERR_DECODE', titleKey: 'player.errors.decodeTitle' },
  4: { code: 'MEDIA_ERR_SRC_NOT_SUPPORTED', titleKey: 'player.errors.formatTitle' },
};

const SHAKA_CATEGORY_KEY_MAP = {
  1: 'player.errors.shakaCategory.1',
  2: 'player.errors.shakaCategory.2',
  3: 'player.errors.shakaCategory.3',
  4: 'player.errors.shakaCategory.4',
  5: 'player.errors.shakaCategory.5',
  6: 'player.errors.shakaCategory.6',
  7: 'player.errors.shakaCategory.7',
  8: 'player.errors.shakaCategory.8',
  9: 'player.errors.shakaCategory.9',
} as const;

const SHAKA_DOCS_BASE = 'https://shaka-player-demo.appspot.com/docs/api/shaka.util.Error.html';

export interface ErrorDetails {
  code: string;
  description: string;
  shakaDocsUrl?: string;
  title: string;
}

export type ShakaErrorLike = {
  category: number;
  code: number;
  message: string;
  severity: number;
};

interface ErrorScreenProps extends ComponentPropsWithoutRef<'div'> {
  description?: string;
  error?: unknown;
  message?: string;
}

interface MediaErrorLike {
  code: number;
}

export const ErrorScreen = React.forwardRef<HTMLDivElement, ErrorScreenProps>(
  ({ children, className, description, error, message, ...props }, ref) => {
    const { t } = useTranslation();
    const details = getErrorDetails(error);

    return (
      <div
        aria-live="assertive"
        className={cn(
          'absolute inset-0 z-50 flex items-center justify-center bg-background text-foreground',
          className
        )}
        ref={ref}
        role="alert"
        {...props}
      >
        <Item
          className={`
            max-w-md px-4
            sm:px-8
          `}
        >
          <ItemContent
            className={`
              gap-1.5
              sm:gap-2
            `}
          >
            <ItemTitle
              className={`
                text-sm font-semibold
                sm:text-base
              `}
            >
              {message ?? details.title}
            </ItemTitle>
            <ItemDescription
              className={`
                text-xs font-medium text-muted-foreground
                sm:text-sm
              `}
            >
              {t('player.errors.codeLabel', { code: details.code })}
            </ItemDescription>
            <ItemDescription
              className={`
                text-xs/relaxed text-muted-foreground/60
                sm:text-sm
              `}
            >
              {description ?? details.description}
            </ItemDescription>
          </ItemContent>
          {children && <ItemActions className="basis-full">{children}</ItemActions>}
        </Item>
      </div>
    );
  }
);

export function getErrorDetails(error: unknown): ErrorDetails {
  if (!error) {
    return {
      code: 'ERR_UNKNOWN',
      description: i18n.t('player.errors.unknownDescription'),
      title: i18n.t('player.errors.unknownTitle'),
    };
  }

  if (isMediaError(error)) {
    const mapped = MEDIA_ERROR_MAP[error.code];

    return {
      code: mapped?.code ?? `MEDIA_ERR_${error.code}`,
      description:
        error.code === 2 ? i18n.t('player.errors.networkDescription') : i18n.t('player.errors.playbackDescription'),
      title: mapped ? i18n.t(mapped.titleKey) : i18n.t('player.errors.decodeTitle'),
    };
  }

  if (isShakaError(error)) {
    const categoryKey = SHAKA_CATEGORY_KEY_MAP[error.category as keyof typeof SHAKA_CATEGORY_KEY_MAP];
    const categoryLabel = categoryKey
      ? i18n.t(categoryKey)
      : i18n.t('player.errors.categoryFallback', { category: error.category });
    const isNetwork = error.category === 1;

    return {
      code: `SHAKA-${error.category}_${error.code}`,
      description: isNetwork
        ? i18n.t('player.errors.networkDescription')
        : i18n.t('player.errors.shakaCategoryDescription', { category: categoryLabel.toLowerCase() }),
      shakaDocsUrl: `${SHAKA_DOCS_BASE}#:~:text=${error.code}`,
      title: isNetwork ? i18n.t('player.errors.networkTitle') : categoryLabel,
    };
  }

  return {
    code: 'ERR_PLAYBACK',
    description: i18n.t('player.errors.playbackDescription'),
    title: i18n.t('player.errors.decodeTitle'),
  };
}

export function isMediaError(error: unknown): error is MediaErrorLike {
  if (!error || typeof error !== 'object') {
    return false;
  }

  if (typeof MediaError !== 'undefined' && error instanceof MediaError) {
    return true;
  }

  return !hasNumberProperty(error, 'category') && hasNumberProperty(error, 'code');
}

export function isShakaError(error: unknown): error is ShakaErrorLike {
  if (!error || typeof error !== 'object') {
    return false;
  }

  return (
    hasNumberProperty(error, 'category') &&
    hasNumberProperty(error, 'code') &&
    hasNumberProperty(error, 'severity') &&
    hasStringProperty(error, 'message')
  );
}

function hasNumberProperty<Key extends string>(value: unknown, key: Key): value is Record<Key, number> {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const record = value as Record<string, unknown>;

  return typeof record[key] === 'number';
}

function hasStringProperty<Key extends string>(value: unknown, key: Key): value is Record<Key, string> {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const record = value as Record<string, unknown>;

  return typeof record[key] === 'string';
}

ErrorScreen.displayName = 'ErrorScreen';
