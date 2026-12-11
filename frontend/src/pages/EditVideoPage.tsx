import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';

import type { components } from '@/api-schema';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AspectRatio } from '@/components/ui/aspect-ratio';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { $api } from '@/lib/api';
import { getImageUrl } from '@/lib/fileApi';
import { translateCategory } from '@/i18n/categories';

type VideoInfoDTO = components['schemas']['VideoInfoDTO'];

interface EditVideoFormProps {
  video: VideoInfoDTO;
  videoId: string;
}

function EditVideoForm({ video, videoId }: EditVideoFormProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const editVideoMutation = $api.useMutation('put', '/api/videos/{id}');

  const [title, setTitle] = useState(video.title ?? '');
  const [description, setDescription] = useState(video.description ?? '');
  const [error, setError] = useState<string | null>(null);

  const thumbnailUrl = getImageUrl(video.thumbnailFid) || 'https://picsum.photos/320/180';

  async function handleSave() {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError(t('editVideo.titleRequired'));
      return;
    }

    setError(null);
    try {
      await editVideoMutation.mutateAsync({
        params: {
          path: {
            id: videoId,
          },
        },
        body: {
          title: trimmedTitle,
          description,
        },
      });

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['get', '/api/videos/studio'] }),
        queryClient.invalidateQueries({ queryKey: ['get', '/api/videos/{id}', { params: { path: { id: videoId } } }] }),
        queryClient.invalidateQueries({
          queryKey: ['get', '/api/videos/{id}/stats', { params: { path: { id: videoId } } }],
        }),
        queryClient.invalidateQueries({ queryKey: ['get', '/api/videos/'] }),
        queryClient.invalidateQueries({ queryKey: ['get', '/api/videos/liked'] }),
        queryClient.invalidateQueries({ queryKey: ['get', '/api/videos/search/{name}'] }),
        queryClient.invalidateQueries({ queryKey: ['get', '/api/users/{username}'] }),
      ]);

      navigate('/studio');
    } catch (mutationError) {
      setError(mutationError instanceof Error ? mutationError.message : t('editVideo.updateError'));
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>{t('editVideo.detailsTitle')}</CardTitle>
          <CardDescription>{t('editVideo.detailsDescription')}</CardDescription>
        </CardHeader>

        <CardContent>
          <FieldGroup>
            <Field>
              <div className="flex items-center justify-between gap-4">
                <FieldLabel htmlFor="video-title">{t('editVideo.titleLabel')}</FieldLabel>
                <span className="text-xs text-muted-foreground">{title.length}/100</span>
              </div>

              <Input
                id="video-title"
                value={title}
                maxLength={100}
                placeholder={t('editVideo.titlePlaceholder')}
                disabled={editVideoMutation.isPending}
                onChange={(event) => {
                  setTitle(event.target.value);
                  setError(null);
                }}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="video-description">{t('editVideo.descriptionLabel')}</FieldLabel>

              <Textarea
                id="video-description"
                value={description}
                placeholder={t('editVideo.descriptionPlaceholder')}
                className="min-h-36 resize-y"
                disabled={editVideoMutation.isPending}
                onChange={(event) => setDescription(event.target.value)}
              />

              <FieldDescription>{t('editVideo.descriptionHint')}</FieldDescription>
            </Field>
          </FieldGroup>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('editVideo.previewTitle')}</CardTitle>
          <CardDescription>{t('editVideo.previewDescription')}</CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="w-full max-w-64">
            <AspectRatio ratio={16 / 9}>
              <img
                src={thumbnailUrl}
                alt={video.title ?? t('editVideo.thumbnailAlt')}
                className="h-full w-full rounded-lg bg-muted object-cover"
              />
            </AspectRatio>
          </div>

          {(video.categories ?? []).length > 0 && (
            <div className="flex flex-wrap gap-2">
              {(video.categories ?? []).map((category) => (
                <Badge key={category.id ?? category.name} variant="secondary">
                  {translateCategory(t, category.id, category.name)}
                </Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {error && <FieldError>{error}</FieldError>}

      <Separator />

      <div className="flex justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={editVideoMutation.isPending}
          onClick={() => navigate('/studio')}
        >
          {t('common.cancel')}
        </Button>

        <Button
          type="button"
          disabled={editVideoMutation.isPending}
          data-testid="edit-video-save"
          onClick={() => void handleSave()}
        >
          {editVideoMutation.isPending ? t('common.saving') : t('common.saveChanges')}
        </Button>
      </div>
    </div>
  );
}

export function EditVideoPage() {
  const { t } = useTranslation();
  const { videoId } = useParams<{ videoId: string }>();

  const {
    data: video,
    isLoading,
    error,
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

  if (isLoading) {
    return (
      <div
        className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8"
        role="status"
        aria-label={t('editVideo.loadingAriaLabel')}
      >
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-72 w-full rounded-2xl" />
        <Skeleton className="h-52 w-full rounded-2xl" />
      </div>
    );
  }

  if (error || !video || !videoId) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-4 px-4 py-8">
        <Alert variant="destructive">
          <AlertTitle>{t('editVideo.notFoundTitle')}</AlertTitle>
          <AlertDescription>{t('editVideo.notFoundDescription')}</AlertDescription>
        </Alert>

        <Link to="/studio" className={buttonVariants({ variant: 'outline' })}>
          {t('editVideo.backToStudio')}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold">{t('editVideo.title')}</h1>

        <p className="mt-1 text-sm text-muted-foreground">{t('editVideo.subtitle')}</p>
      </header>

      <EditVideoForm key={video.videoId ?? videoId} video={video} videoId={videoId} />
    </div>
  );
}
