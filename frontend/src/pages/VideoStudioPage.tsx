import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router';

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

type VideoInfoDTO = components['schemas']['VideoInfoDTO'];
type ApiComment = NonNullable<VideoInfoDTO['comments']>[number] & {
  replies?: ApiComment[];
};

const compactNumber = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

function formatNumber(value: number) {
  return compactNumber.format(value);
}

function formatDate(date?: string) {
  if (!date) {
    return '';
  }

  return new Date(date).toLocaleDateString('en', {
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
      label: 'Videos',
      value: formatNumber(studioData?.totalVideos ?? 0),
      icon: Video01Icon,
    },
    {
      label: 'Views',
      value: formatNumber(studioData?.totalViews ?? 0),
      icon: ViewIcon,
    },
    {
      label: 'Likes',
      value: formatNumber(studioData?.totalLikes ?? 0),
      icon: ThumbsUpIcon,
    },
    {
      label: 'Comments',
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
      setDeleteError(
        mutationError instanceof Error ? mutationError.message : 'Could not delete this video. Please try again.'
      );
    }
  }

  function renderActions(video: VideoInfoDTO) {
    const videoId = video.videoId ?? '';
    const videoTitle = video.title ?? 'Untitled video';

    return (
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Actions for ${videoTitle}`}
              onClick={(event) => event.stopPropagation()}
            />
          }
        >
          <HugeiconsIcon icon={MoreVerticalIcon} size={18} />
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" onClick={(event) => event.stopPropagation()}>
          <DropdownMenuItem onClick={() => navigate(`/studio/videos/${videoId}/stats`)}>
            <HugeiconsIcon icon={Analytics01Icon} size={16} />
            View statistics
          </DropdownMenuItem>

          <DropdownMenuItem onClick={() => navigate(`/studio/videos/${videoId}/edit`)}>
            <HugeiconsIcon icon={PencilEdit01Icon} size={16} />
            Edit details
          </DropdownMenuItem>

          <DropdownMenuItem onClick={() => navigate(`/watch/${videoId}`)}>
            <HugeiconsIcon icon={PlayIcon} size={16} />
            Watch video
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
            Delete video
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-6 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Video Studio</h1>

          <p className="text-sm text-muted-foreground">Manage your videos and track their performance</p>
        </div>

        <Button onClick={() => navigate('/upload')}>
          <HugeiconsIcon icon={Upload04Icon} size={18} />
          Upload video
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>Could not load studio</AlertTitle>
          <AlertDescription>Please refresh the page or try again later.</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label} size="sm">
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
        <h2 className="text-lg font-semibold">Your videos</h2>

        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <HugeiconsIcon
              icon={Search01Icon}
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />

            <Input
              value={query}
              placeholder="Search your videos"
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
              <SelectValue placeholder="All categories" />
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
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

              <p className="font-medium">No videos uploaded yet</p>

              <p className="text-sm text-muted-foreground">Upload your first video to see statistics here.</p>

              <Button variant="outline" onClick={() => navigate('/upload')}>
                Upload video
              </Button>
            </CardContent>
          </Card>
        ) : filteredVideos.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
              <HugeiconsIcon icon={VideoOffIcon} size={32} className="text-muted-foreground" />

              <p className="font-medium">No videos found</p>

              <p className="text-sm text-muted-foreground">Try changing your search or filters.</p>
            </CardContent>
          </Card>
        ) : (
          <Card className="overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Video</TableHead>
                  <TableHead>Categories</TableHead>
                  <TableHead className="text-right">Views</TableHead>
                  <TableHead className="text-right">Likes</TableHead>
                  <TableHead className="text-right">Comments</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>

              <TableBody>
                {filteredVideos.map((video) => {
                  const videoId = video.videoId ?? '';
                  const title = video.title ?? 'Untitled video';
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
                              {video.description || 'No description'}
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
                                {category.name}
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
            <DialogTitle>Delete video</DialogTitle>

            <DialogDescription>
              Are you sure you want to permanently delete{' '}
              <span className="font-medium text-foreground">{videoToDelete?.title ?? 'this video'}</span>? This action
              cannot be undone.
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
              Cancel
            </Button>

            <Button
              variant="destructive"
              disabled={deleteVideoMutation.isPending}
              onClick={() => void handleConfirmDelete()}
            >
              {deleteVideoMutation.isPending ? 'Deleting...' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
