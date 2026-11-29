import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { CommentsSection } from '@/components/watch/CommentsSection';
import { RelatedVideos } from '@/components/watch/RelatedVideos';
import { VideoDescription } from '@/components/watch/VideoDescription';
import { VideoDetails } from '@/components/watch/VideoDetails';
import { VideoPlayerCmp } from '@/components/watch/VideoPlayerCmp';
import type { Comment } from '@/components/watch/types';
import type { components } from '@/api-schema';

import { $api } from '../lib/api';

type ApiComment = NonNullable<components['schemas']['VideoInfoDTO']['comments']>[number] & {
  replies?: ApiComment[];
};
type VideoInfoDTO = components['schemas']['VideoInfoDTO'];

export function VideoPlayback() {
  const { t } = useTranslation();
  const { videoId } = useParams<{ videoId: string }>();
  const queryClient = useQueryClient();
  const recordedVideoIdRef = useRef<string | null>(null);
  const [latestViews, setLatestViews] = useState<{ videoId: string; views: number } | null>(null);

  const {
    data: video,
    error,
    isLoading,
    isFetching,
    refetch,
  } = $api.useQuery(
    'get',
    '/api/videos/{id}',
    {
      params: {
        path: {
          id: videoId ?? '',
        },
      },
    },
    {
      enabled: Boolean(videoId),
    }
  );

  const { mutate: recordView } = $api.useMutation('post', '/api/videos/{id}/views', {
    onSuccess: (updatedViews, variables) => {
      const targetVideoId = variables.params.path.id;
      setLatestViews({ videoId: targetVideoId, views: updatedViews });
      queryClient.setQueryData<VideoInfoDTO>(
        ['get', '/api/videos/{id}', { params: { path: { id: targetVideoId } } }],
        (currentVideo) => (currentVideo ? { ...currentVideo, views: updatedViews } : currentVideo)
      );
      void queryClient.invalidateQueries({ queryKey: ['get', '/api/videos/'] });
      void queryClient.invalidateQueries({ queryKey: ['get', '/api/videos/search/{name}'] });
      void queryClient.invalidateQueries({ queryKey: ['get', '/api/videos/liked'] });
      void queryClient.invalidateQueries({ queryKey: ['get', '/api/users/{username}'] });
    },
  });

  useEffect(() => {
    if (!videoId || !video || video.videoId !== videoId || isFetching) {
      return;
    }
    if (recordedVideoIdRef.current === videoId) {
      return;
    }

    recordedVideoIdRef.current = videoId;
    recordView({
      params: {
        path: {
          id: videoId,
        },
      },
    });
  }, [videoId, video, isFetching, recordView]);

  const { data: allVideos } = $api.useQuery('get', '/api/videos/');
  const relatedVideos = (allVideos ?? []).filter((v) => v.videoId !== videoId);

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-[1600px] px-4 py-6">
        <div>{t('common.loading')}</div>
      </div>
    );
  }

  if (error || !video) {
    return (
      <div className="mx-auto w-full max-w-[1600px] px-4 py-6">
        <div>{error ? t('common.errorWithMessage', { message: error.message }) : t('watch.videoNotFound')}</div>
      </div>
    );
  }

  const displayedVideo =
    latestViews?.videoId === video.videoId ? { ...video, views: Math.max(video.views ?? 0, latestViews.views) } : video;

  const mapComment: (comment: ApiComment) => Comment = (comment) => ({
    id: String(comment.id ?? ''),
    username: comment.author?.displayName || comment.author?.userName || t('watch.anonymous'),
    avatar: comment.author?.pictureFid || 'https://picsum.photos/256',
    text: comment.comment ?? '',
    createdAt: '',
    likes: comment.likes ?? 0,
    likedByCurrentUser: Boolean(comment.likedByCurrentUser),
    replies: (comment.replies ?? []).map(mapComment),
  });
  const comments = ((video.comments ?? []) as ApiComment[]).map(mapComment);
  const commentCount = comments.reduce((count, comment) => count + 1 + (comment.replies?.length ?? 0), 0);

  return (
    <div className="mx-auto w-full max-w-[1600px] px-4 py-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        <main className="min-w-0">
          <VideoPlayerCmp
            poster={video.thumbnailFid || 'https://picsum.photos/640/360'}
            title={video.title ?? ''}
            fid={video.videoFid}
          />

          <VideoDetails
            video={displayedVideo}
            onLikeChanged={() => {
              void refetch();
            }}
          />

          <VideoDescription video={displayedVideo} />

          <CommentsSection
            comments={comments}
            commentCount={commentCount}
            videoId={videoId}
            onCommentAdded={() => {
              refetch();
            }}
            onLikeChanged={() => {
              refetch();
            }}
          />
        </main>

        <div className="min-w-0">
          <RelatedVideos videos={relatedVideos} />
        </div>
      </div>
    </div>
  );
}
