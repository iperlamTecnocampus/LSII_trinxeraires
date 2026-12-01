import React from 'react';
import { useTranslation } from 'react-i18next';

import * as Select from '@/components/ui/select';
import * as PlaybackRate from '@/components/limeplay/playback-rate';

import { Button } from './button';

export function PlaybackRateControl() {
  const { t } = useTranslation();

  return (
    <PlaybackRate.SelectRoot>
      <Button
        className="
                    border-none bg-transparent shadow-none
                    hover:bg-foreground/10
                    dark:bg-transparent dark:shadow-none
                  "
        variant="glass"
        render={<Select.SelectTrigger />}
      >
        <Select.SelectValue />
      </Button>
      <Select.SelectContent
        align="start"
        className={`min-w-28 border border-border backdrop-blur-lg`}
        side="top"
        sideOffset={12}
        {...({
          alignItemWithTrigger: false,
          position: 'popper',
        } as React.ComponentProps<typeof Select.SelectContent>)}
      >
        <PlaybackRate.SelectGroup className={`tracking-wider`}>
          <Select.SelectLabel className="whitespace-nowrap">{t('player.playbackRate')}</Select.SelectLabel>
        </PlaybackRate.SelectGroup>
      </Select.SelectContent>
    </PlaybackRate.SelectRoot>
  );
}
