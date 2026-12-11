import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';

import { HugeiconsIcon } from '@hugeicons/react';
import {
  Analytics01Icon,
  Comment01Icon,
  Delete02Icon,
  MoreVerticalIcon,
  PencilEdit01Icon,
  PlayIcon,
  Search01Icon,
  ThumbsUpIcon,
  Upload04Icon,
  Video01Icon,
  VideoOffIcon,
  ViewIcon,
} from '@hugeicons/core-free-icons';

import type { components } from '@/api-schema';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AspectRatio } from '@/components/ui/aspect-ratio';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { $api } from '@/lib/api';
import { getImageUrl } from '@/lib/fileApi';
import i18n from '@/i18n';
import { translateCategory } from '@/i18n/categories';

type VideoInfoDTO = components['schemas']['VideoInfoDTO'];
type ApiComment = NonNullable<VideoInfoDTO['comments']>[number] & {
  replies?: ApiComment[];
};

function getLocale() {
  return i18n.resolvedLanguage ?? i18n.language ?? 'en';
}

function formatNumber(value: number) {
  return new Intl.NumberFormat(getLocale(), {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
}

function formatDate(date?: string) {
  if (!date) {
    return '';
  }

  return new Date(date).toLocaleDateString(getLocale(), {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function countComments(comments?: ApiComment[]): number {
  if (!comments || comments.length === 0) {
    return 0;
  }

  return comments.reduce((total, comment) => total + 1 + countComments(comment.replies), 0);
}

export function VideoStudioPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: studioData, isLoading, error } = $api.useQuery('get', '/api/videos/studio');
  const deleteVideoMutation = $api.useMutation('delete', '/api/videos/{id}');

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [videoToDelete, setVideoToDelete] = useState<VideoInfoDTO | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const videos = useMemo(() => studioData?.videos ?? [], [studioData]);

  const categories = useMemo(() => {
    const unique = new Map<string, string>();
    for (const video of videos) {
      for (const category of video.categories ?? []) {
        if (category.id && category.name) {
          unique.set(category.id, category.name);
        }
      }
    }
    return Array.from(unique.entries()).map(([id, name]) => ({ id, name }));
  }, [videos]);

  const filteredVideos = useMemo(() => {
    const search = query.trim().toLowerCase();

    return videos.filter((video) => {
      const title = (video.title ?? '').toLowerCase();
      const description = (video.description ?? '').toLowerCase();
      const matchesSearch = !search || title.includes(search) || description.includes(search);
      const matchesCategory =
        selectedCategory === 'all' || (video.categories ?? []).some((category) => category.id === selectedCategory);

      return matchesSearch && matchesCategory;
    });
  }, [videos, query, selectedCategory]);

  const stats = [
    {
      id: 'videos',
      label: t('studio.stats.videos'),
      value: formatNumber(studioData?.totalVideos ?? 0),
      icon: Video01Icon,
    },
    {
      id: 'views',
      label: t('studio.stats.views'),
      value: formatNumber(studioData?.totalViews ?? 0),
      icon: ViewIcon,
    },
    {
      id: 'likes',
      label: t('studio.stats.likes'),
      value: formatNumber(studioData?.totalLikes ?? 0),
      icon: ThumbsUpIcon,
    },
    {
      id: 'comments',
      label: t('studio.stats.comments'),
      value: formatNumber(studioData?.totalComments ?? 0),
      icon: Comment01Icon,
    },
  ];

  async function handleConfirmDelete() {
    const videoId = videoToDelete?.videoId;
    if (!videoId || deleteVideoMutation.isPending) {
      return;
    }

    setDeleteError(null);
    try {
      await deleteVideoMutation.mutateAsync({
        params: {
          path: {
            id: videoId,
          },
        },
      });
      setVideoToDelete(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['get', '/api/videos/studio'] }),
        queryClient.invalidateQueries({ queryKey: ['get', '/api/videos/'] }),
        queryClient.invalidateQueries({ queryKey: ['get', '/api/videos/liked'] }),
        queryClient.invalidateQueries({ queryKey: ['get', '/api/videos/search/{name}'] }),
        queryClient.invalidateQueries({ queryKey: ['get', '/api/users/{username}'] }),
      ]);
    } catch (mutationError) {
      setDeleteError(mutationError instanceof Error ? mutationError.message : t('studio.deleteDialog.deleteError'));
    }
  }

  function renderActions(video: VideoInfoDTO) {
    const videoId = video.videoId ?? '';
    const videoTitle = video.title ?? t('studio.untitledVideo');

    return (
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              aria-label={t('studio.actionsAriaLabel', { title: videoTitle })}
              onClick={(event) => event.stopPropagation()}
            />
          }
        >
          <HugeiconsIcon icon={MoreVerticalIcon} size={18} />
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" onClick={(event) => event.stopPropagation()}>
          <DropdownMenuItem onClick={() => navigate(`/studio/videos/${videoId}/stats`)}>
            <HugeiconsIcon icon={Analytics01Icon} size={16} />
            {t('studio.viewStatistics')}
          </DropdownMenuItem>

          <DropdownMenuItem onClick={() => navigate(`/studio/videos/${videoId}/edit`)}>
            <HugeiconsIcon icon={PencilEdit01Icon} size={16} />
            {t('studio.editDetails')}
          </DropdownMenuItem>

          <DropdownMenuItem onClick={() => navigate(`/watch/${videoId}`)}>
            <HugeiconsIcon icon={PlayIcon} size={16} />
            {t('studio.watchVideo')}
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem
            variant="destructive"
            onClick={() => {
              setDeleteError(null);
              setVideoToDelete(video);
            }}
          >
            <HugeiconsIcon icon={Delete02Icon} size={16} />
            {t('studio.deleteVideo')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-6 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t('studio.title')}</h1>

          <p className="text-sm text-muted-foreground">{t('studio.subtitle')}</p>
        </div>

        <Button onClick={() => navigate('/upload')}>
          <HugeiconsIcon icon={Upload04Icon} size={18} />
          {t('studio.uploadVideo')}
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>{t('studio.loadErrorTitle')}</AlertTitle>
          <AlertDescription>{t('studio.loadErrorDescription')}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.id} size="sm">
            <CardContent className="flex items-center gap-3">
              <div className="rounded-md bg-muted p-2 text-muted-foreground">
                <HugeiconsIcon icon={stat.icon} size={20} />
              </div>

              <div>
                <p className="text-xs text-muted-foreground">{stat.label}</p>

                {isLoading ? (
                  <Skeleton className="mt-1 h-6 w-12" />
                ) : (
                  <p className="text-xl font-semibold">{stat.value}</p>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">{t('studio.yourVideos')}</h2>

        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <HugeiconsIcon
              icon={Search01Icon}
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />

            <Input
              value={query}
              placeholder={t('studio.searchPlaceholder')}
              className="pl-9"
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>

          <Select
            value={selectedCategory}
            onValueChange={(value) => {
              if (value) {
                setSelectedCategory(value);
              }
            }}
          >
            <SelectTrigger className="sm:w-48">
              <SelectValue placeholder={t('studio.allCategories')}>
                {(value: string | null) => {
                  if (!value || value === 'all') {
                    return t('studio.allCategories');
                  }

                  const selectedCategory = categories.find((category) => category.id === value);
                  return selectedCategory
                    ? translateCategory(t, selectedCategory.id, selectedCategory.name)
                    : t('studio.allCategories');
                }}
              </SelectValue>
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="all">{t('studio.allCategories')}</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {translateCategory(t, category.id, category.name)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <Card>
            <CardContent className="space-y-3">
              {Array.from({ length: 3 }, (_, index) => (
                <Skeleton key={index} className="h-16 w-full rounded-lg" />
              ))}
            </CardContent>
          </Card>
        ) : videos.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
              <HugeiconsIcon icon={VideoOffIcon} size={32} className="text-muted-foreground" />

              <p className="font-medium">{t('studio.emptyTitle')}</p>

              <p className="text-sm text-muted-foreground">{t('studio.emptyDescription')}</p>

              <Button variant="outline" onClick={() => navigate('/upload')}>
                {t('studio.uploadVideo')}
              </Button>
            </CardContent>
          </Card>
        ) : filteredVideos.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
              <HugeiconsIcon icon={VideoOffIcon} size={32} className="text-muted-foreground" />

              <p className="font-medium">{t('studio.noMatchTitle')}</p>

              <p className="text-sm text-muted-foreground">{t('studio.noMatchDescription')}</p>
            </CardContent>
          </Card>
        ) : (
          <Card className="overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('studio.table.video')}</TableHead>
                  <TableHead>{t('studio.table.categories')}</TableHead>
                  <TableHead className="text-right">{t('studio.table.views')}</TableHead>
                  <TableHead className="text-right">{t('studio.table.likes')}</TableHead>
                  <TableHead className="text-right">{t('studio.table.comments')}</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>

              <TableBody>
                {filteredVideos.map((video) => {
                  const videoId = video.videoId ?? '';
                  const title = video.title ?? t('studio.untitledVideo');
                  const thumbnailUrl = getImageUrl(video.thumbnailFid) || 'https://picsum.photos/320/180';
                  const commentCount = countComments((video.comments ?? []) as ApiComment[]);

                  return (
                    <TableRow
                      key={videoId}
                      className="cursor-pointer"
                      onClick={() => navigate(`/studio/videos/${videoId}/stats`)}
                    >
                      <TableCell>
                        <Link
                          to={`/studio/videos/${videoId}/stats`}
                          className="flex items-center gap-3"
                          onClick={(event) => event.stopPropagation()}
                        >
                          <div className="w-28 shrink-0">
                            <AspectRatio ratio={16 / 9}>
                              <img
                                src={thumbnailUrl}
                                alt={title}
                                className="h-full w-full rounded-md bg-muted object-cover"
                              />
                            </AspectRatio>
                          </div>

                          <div className="min-w-0">
                            <p className="truncate font-medium hover:underline">{title}</p>

                            <p className="truncate text-xs text-muted-foreground">
                              {video.description || t('studio.noDescription')}
                            </p>

                            <p className="text-xs text-muted-foreground">{formatDate(video.uploadedAt)}</p>
                          </div>
                        </Link>
                      </TableCell>

                      <TableCell>
                        {(video.categories ?? []).length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {(video.categories ?? []).map((category) => (
                              <Badge key={category.id ?? category.name} variant="secondary">
                                {translateCategory(t, category.id, category.name)}
                              </Badge>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>

                      <TableCell className="text-right">{formatNumber(video.views ?? 0)}</TableCell>

                      <TableCell className="text-right">{formatNumber(video.likes ?? 0)}</TableCell>

                      <TableCell className="text-right">{formatNumber(commentCount)}</TableCell>

                      <TableCell onClick={(event) => event.stopPropagation()}>{renderActions(video)}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
        )}
      </section>

      <Dialog
        open={videoToDelete !== null}
        onOpenChange={(open) => {
          if (!open && !deleteVideoMutation.isPending) {
            setVideoToDelete(null);
            setDeleteError(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('studio.deleteDialog.title')}</DialogTitle>

            <DialogDescription>
              {t('studio.deleteDialog.confirmPrefix')}{' '}
              <span className="font-medium text-foreground">
                {videoToDelete?.title ?? t('studio.deleteDialog.thisVideo')}
              </span>
              ? {t('studio.deleteDialog.confirmSuffix')}
            </DialogDescription>
          </DialogHeader>

          {deleteError && (
            <Alert variant="destructive">
              <AlertDescription>{deleteError}</AlertDescription>
            </Alert>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              disabled={deleteVideoMutation.isPending}
              onClick={() => {
                setVideoToDelete(null);
                setDeleteError(null);
              }}
            >
              {t('common.cancel')}
            </Button>

            <Button
              variant="destructive"
              disabled={deleteVideoMutation.isPending}
              onClick={() => void handleConfirmDelete()}
            >
              {deleteVideoMutation.isPending ? t('common.deleting') : t('common.delete')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
