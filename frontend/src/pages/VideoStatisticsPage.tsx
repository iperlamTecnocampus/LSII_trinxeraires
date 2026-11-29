import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router';

import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowLeft01Icon,
  Comment01Icon,
  Delete02Icon,
  PencilEdit01Icon,
  PlayIcon,
  ThumbsUpIcon,
  UserCheck01Icon,
  UserIcon,
  ViewIcon,
} from '@hugeicons/core-free-icons';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AspectRatio } from '@/components/ui/aspect-ratio';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { $api } from '@/lib/api';
import { getImageUrl } from '@/lib/fileApi';

type ChartSeries = 'all' | 'authenticated' | 'anonymous';

const numberFormatter = new Intl.NumberFormat('en');

function formatNumber(value: number) {
  return numberFormatter.format(value);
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

function formatPercent(part: number, total: number) {
  if (total <= 0) {
    return '0%';
  }

  return `${Math.round((part / total) * 100)}%`;
}

export function VideoStatisticsPage() {
  const { videoId } = useParams<{ videoId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const {
    data: stats,
    isLoading,
    error,
  } = $api.useQuery(
    'get',
    '/api/videos/{id}/stats',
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

  const deleteVideoMutation = $api.useMutation('delete', '/api/videos/{id}');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [chartSeries, setChartSeries] = useState<ChartSeries>('all');

  async function handleConfirmDelete() {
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
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['get', '/api/videos/studio'] }),
        queryClient.invalidateQueries({ queryKey: ['get', '/api/videos/'] }),
        queryClient.invalidateQueries({ queryKey: ['get', '/api/videos/liked'] }),
        queryClient.invalidateQueries({ queryKey: ['get', '/api/videos/search/{name}'] }),
        queryClient.invalidateQueries({ queryKey: ['get', '/api/users/{username}'] }),
      ]);
      navigate('/studio', { replace: true });
    } catch (mutationError) {
      setDeleteError(
        mutationError instanceof Error ? mutationError.message : 'Could not delete this video. Please try again.'
      );
    }
  }

  if (isLoading) {
    return (
      <div
        className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6"
        role="status"
        aria-label="Loading statistics"
      >
        <Skeleton className="h-8 w-36" />

        <div className="flex items-start gap-4">
          <Skeleton className="aspect-video w-36 rounded-lg" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-7 w-64" />
            <Skeleton className="h-4 w-40" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 5 }, (_, index) => (
            <Skeleton key={index} className="h-24 rounded-2xl" />
          ))}
        </div>

        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="mx-auto w-full max-w-6xl space-y-4 px-4 py-6 sm:px-6">
        <Link to="/studio" className={buttonVariants({ variant: 'ghost', className: '-ml-2' })}>
          <HugeiconsIcon icon={ArrowLeft01Icon} size={16} />
          Back to Studio
        </Link>

        <Alert variant="destructive">
          <AlertTitle>Could not load video statistics</AlertTitle>
          <AlertDescription>
            The video could not be found or you do not have permission to view its statistics.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const totalViews = stats.totalViews ?? 0;
  const authenticatedViews = stats.authenticatedViews ?? 0;
  const anonymousViews = stats.anonymousViews ?? 0;
  const viewsOverTime = stats.viewsOverTime ?? [];
  const maxSeriesViews = Math.max(
    1,
    ...viewsOverTime.map((entry) =>
      chartSeries === 'authenticated'
        ? (entry.authenticatedViews ?? 0)
        : chartSeries === 'anonymous'
          ? (entry.anonymousViews ?? 0)
          : (entry.totalViews ?? 0)
    )
  );
  const authWidthPercent = totalViews > 0 ? (authenticatedViews / totalViews) * 100 : 0;
  const anonWidthPercent = totalViews > 0 ? (anonymousViews / totalViews) * 100 : 0;
  const thumbnailUrl = getImageUrl(stats.thumbnailFid) || 'https://picsum.photos/320/180';

  const summaryCards = [
    {
      label: 'Total views',
      value: formatNumber(totalViews),
      subtitle: 'All recorded views',
      icon: ViewIcon,
    },
    {
      label: 'Authenticated views',
      value: formatNumber(authenticatedViews),
      subtitle: `${formatPercent(authenticatedViews, totalViews)} of total views`,
      icon: UserCheck01Icon,
    },
    {
      label: 'Anonymous views',
      value: formatNumber(anonymousViews),
      subtitle: `${formatPercent(anonymousViews, totalViews)} of total views`,
      icon: UserIcon,
    },
    {
      label: 'Likes',
      value: formatNumber(stats.likes ?? 0),
      subtitle: 'Total likes',
      icon: ThumbsUpIcon,
    },
    {
      label: 'Comments',
      value: formatNumber(stats.comments ?? 0),
      subtitle: 'Total comments',
      icon: Comment01Icon,
    },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-col gap-4">
        <div>
          <Link to="/studio" className={buttonVariants({ variant: 'ghost', className: '-ml-2' })}>
            <HugeiconsIcon icon={ArrowLeft01Icon} size={16} />
            Back to Studio
          </Link>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="w-36 shrink-0">
              <AspectRatio ratio={16 / 9}>
                <img
                  src={thumbnailUrl}
                  alt={stats.title ?? 'Video thumbnail'}
                  className="h-full w-full rounded-lg bg-muted object-cover"
                />
              </AspectRatio>
            </div>

            <div className="min-w-0 space-y-1.5">
              <h1 className="text-2xl font-semibold tracking-tight">{stats.title ?? 'Untitled video'}</h1>

              {stats.uploadedAt && <Badge variant="secondary">Uploaded {formatDate(stats.uploadedAt)}</Badge>}

              {stats.description && <p className="line-clamp-2 text-sm text-muted-foreground">{stats.description}</p>}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link to={`/watch/${videoId}`} className={buttonVariants({ variant: 'outline' })}>
              <HugeiconsIcon icon={PlayIcon} size={16} />
              Watch video
            </Link>

            <Link to={`/studio/videos/${videoId}/edit`} className={buttonVariants({ variant: 'outline' })}>
              <HugeiconsIcon icon={PencilEdit01Icon} size={16} />
              Edit video
            </Link>

            <Button
              variant="destructive"
              onClick={() => {
                setDeleteError(null);
                setConfirmDeleteOpen(true);
              }}
            >
              <HugeiconsIcon icon={Delete02Icon} size={16} />
              Delete video
            </Button>
          </div>
        </div>
      </div>

      <Separator />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {summaryCards.map((card) => (
          <Card key={card.label} size="sm">
            <CardContent className="flex items-start gap-3">
              <div className="rounded-md bg-muted p-2 text-muted-foreground">
                <HugeiconsIcon icon={card.icon} size={20} />
              </div>

              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">{card.label}</p>
                <p className="text-xl font-semibold">{card.value}</p>
                <p className="text-xs text-muted-foreground">{card.subtitle}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Audience breakdown</CardTitle>
          <CardDescription>Comparison between authenticated accounts and anonymous visitors.</CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div
            className="flex h-4 w-full overflow-hidden rounded-full bg-muted"
            role="img"
            aria-label="Audience breakdown bar"
          >
            {totalViews > 0 && (
              <>
                <div
                  className="bg-primary transition-all"
                  style={{ width: `${authWidthPercent}%` }}
                  title={`Authenticated: ${authenticatedViews}`}
                />
                <div
                  className="bg-muted-foreground/40 transition-all"
                  style={{ width: `${anonWidthPercent}%` }}
                  title={`Anonymous: ${anonymousViews}`}
                />
              </>
            )}
          </div>

          <Separator />

          <div className="flex flex-wrap gap-6 text-sm">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-primary" />
              <span>
                Authenticated users: <strong>{formatNumber(authenticatedViews)}</strong>
              </span>
              <Badge variant="secondary">{formatPercent(authenticatedViews, totalViews)}</Badge>
            </div>

            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-muted-foreground/40" />
              <span>
                Anonymous users: <strong>{formatNumber(anonymousViews)}</strong>
              </span>
              <Badge variant="outline">{formatPercent(anonymousViews, totalViews)}</Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <CardTitle>Views over time</CardTitle>
            <CardDescription>Daily view counts split by authenticated and anonymous viewers.</CardDescription>
          </div>

          <Tabs value={chartSeries} onValueChange={(value) => setChartSeries(value as ChartSeries)}>
            <TabsList>
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="authenticated">Authenticated</TabsTrigger>
              <TabsTrigger value="anonymous">Anonymous</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>

        <CardContent className="space-y-6">
          {viewsOverTime.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No views recorded yet.</p>
          ) : (
            <>
              <TooltipProvider>
                <div className="flex h-48 items-end gap-3 overflow-x-auto border-b pb-3 pt-4">
                  {viewsOverTime.map((entry) => {
                    const dayTotal = entry.totalViews ?? 0;
                    const dayAuth = entry.authenticatedViews ?? 0;
                    const dayAnon = entry.anonymousViews ?? 0;
                    const activeValue =
                      chartSeries === 'authenticated' ? dayAuth : chartSeries === 'anonymous' ? dayAnon : dayTotal;
                    const barHeightPct =
                      activeValue > 0 ? Math.max(8, Math.round((activeValue / maxSeriesViews) * 100)) : 0;
                    const authSharePct = dayTotal > 0 ? Math.round((dayAuth / dayTotal) * 100) : 0;
                    const anonSharePct = dayTotal > 0 ? 100 - authSharePct : 0;

                    return (
                      <Tooltip key={entry.date}>
                        <TooltipTrigger className="flex min-w-14 flex-1 flex-col items-center gap-2 focus:outline-none">
                          <span className="text-xs font-medium text-muted-foreground">{formatNumber(activeValue)}</span>

                          <div className="flex h-32 w-8 flex-col justify-end overflow-hidden rounded-t-md bg-muted/50">
                            {barHeightPct > 0 && (
                              <div className="flex w-full flex-col justify-end" style={{ height: `${barHeightPct}%` }}>
                                {chartSeries === 'all' ? (
                                  <>
                                    {dayAnon > 0 && (
                                      <div
                                        className="w-full bg-muted-foreground/40"
                                        style={{ height: `${anonSharePct}%` }}
                                      />
                                    )}
                                    {dayAuth > 0 && (
                                      <div className="w-full bg-primary" style={{ height: `${authSharePct}%` }} />
                                    )}
                                  </>
                                ) : chartSeries === 'authenticated' ? (
                                  <div className="h-full w-full bg-primary" />
                                ) : (
                                  <div className="h-full w-full bg-muted-foreground/40" />
                                )}
                              </div>
                            )}
                          </div>

                          <span className="text-xs text-muted-foreground">{entry.date}</span>
                        </TooltipTrigger>

                        <TooltipContent>
                          {entry.date}: {formatNumber(dayTotal)} total ({formatNumber(dayAuth)} auth,{' '}
                          {formatNumber(dayAnon)} anon)
                        </TooltipContent>
                      </Tooltip>
                    );
                  })}
                </div>
              </TooltipProvider>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Total views</TableHead>
                    <TableHead className="text-right">Authenticated</TableHead>
                    <TableHead className="text-right">Anonymous</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {viewsOverTime.map((entry) => (
                    <TableRow key={entry.date}>
                      <TableCell>{entry.date}</TableCell>
                      <TableCell className="text-right">{formatNumber(entry.totalViews ?? 0)}</TableCell>
                      <TableCell className="text-right">{formatNumber(entry.authenticatedViews ?? 0)}</TableCell>
                      <TableCell className="text-right">{formatNumber(entry.anonymousViews ?? 0)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={confirmDeleteOpen}
        onOpenChange={(open) => {
          if (!open && !deleteVideoMutation.isPending) {
            setConfirmDeleteOpen(false);
            setDeleteError(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete video</DialogTitle>

            <DialogDescription>
              Are you sure you want to permanently delete{' '}
              <span className="font-medium text-foreground">{stats.title ?? 'this video'}</span>? This action cannot be
              undone.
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
                setConfirmDeleteOpen(false);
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
