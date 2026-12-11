import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { AspectRatio } from '@/components/ui/aspect-ratio';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { timeAgo } from '../utils/format';
import { formatCount } from './watch/format';
import { getEnv } from '@/utils/Env';
import { getImageUrl } from '@/lib/fileApi';

import type { components } from '@/api-schema.d.ts';
type VideoInfoDTO = components['schemas']['VideoInfoDTO'];

export interface VideoCardProps {
  video?: VideoInfoDTO;
  title?: string;
  channelName?: string;
  views?: string;
  uploadedAt?: string;
  thumbnail?: string;
  avatar?: string;
  to?: string;
  variant?: 'grid' | 'compact';
}

export function VideoCard({
  video,
  title,
  channelName,
  views,
  uploadedAt,
  thumbnail = video?.thumbnailFid
    ? `${getEnv().FILE_API_BASE_URL}/images/${video.thumbnailFid}`
    : 'https://picsum.photos/640/360',
  avatar = getImageUrl(video?.author?.pictureFid) || null,
  to = video?.videoId ? `/watch/${video.videoId}` : '/',
  variant = 'grid',
}: VideoCardProps) {
  const { t } = useTranslation();
  const resolvedTitle = title ?? video?.title ?? t('videoCard.defaultTitle');
  const resolvedChannelName =
    channelName ?? (video?.author?.displayName || video?.author?.userName || t('videoCard.defaultChannel'));
  const avatarFallback = (video?.author?.displayName || video?.author?.userName || resolvedChannelName)
    .slice(0, 2)
    .toUpperCase();
  const resolvedViews =
    views ??
    (video?.views !== undefined
      ? t('videoCard.viewsCount', { count: video.views, formattedCount: formatCount(video.views) })
      : t('videoCard.defaultViews'));
  const resolvedUploadedAt =
    uploadedAt ?? (video?.uploadedAt ? timeAgo(video.uploadedAt) : t('videoCard.defaultUploadedAt'));

  return (
    <Link
      data-testid="video-card"
      className={
        variant === 'compact'
          ? 'flex w-full min-w-0 items-start gap-2 rounded-md p-2 transition-colors hover:bg-accent'
          : 'flex w-full min-w-0 flex-col gap-2 rounded-md p-2 transition-colors hover:bg-accent sm:w-[40%] lg:w-[30%] xl:w-[24%]'
      }
      to={to}
    >
      <AspectRatio
        ratio={16 / 9}
        className={variant === 'compact' ? 'w-40 shrink-0 rounded-md' : 'w-full shrink-0 rounded-md'}
      >
        <img
          className="absolute inset-0 h-full w-full rounded-md object-cover"
          src={thumbnail}
          alt={resolvedTitle}
          loading="lazy"
        />
      </AspectRatio>

      <div className="flex min-w-0 flex-row gap-2">
        {variant === 'grid' && (
          <Avatar>
            <AvatarImage src={avatar} alt={resolvedChannelName} />
            <AvatarFallback>{avatarFallback}</AvatarFallback>
          </Avatar>
        )}

        <div className="min-w-0">
          <h3 className="line-clamp-2 font-medium">{resolvedTitle}</h3>

          <div className="mt-1 flex flex-col text-sm text-muted-foreground">
            <span>{resolvedChannelName}</span>

            <span>
              {resolvedViews} · {resolvedUploadedAt}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
