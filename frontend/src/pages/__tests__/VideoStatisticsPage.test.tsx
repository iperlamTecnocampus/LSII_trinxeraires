import type { ReactNode } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useParams } from 'react-router';

import type { components } from '@/api-schema';
import { $api } from '@/lib/api';
import { VideoStatisticsPage } from '../VideoStatisticsPage';

type VideoStatisticsDTO = components['schemas']['VideoStatisticsDTO'];

const mockNavigate = jest.fn();

jest.mock('react-router', () => ({
  Link: ({ to, children, ...props }: { to: string; children: ReactNode }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useNavigate: () => mockNavigate,
  useParams: jest.fn(),
}));

jest.mock('@/lib/api', () => ({
  $api: {
    useQuery: jest.fn(),
    useMutation: jest.fn(),
  },
}));

jest.mock('@/lib/fileApi', () => ({
  getImageUrl: (fid?: string | null) => (fid ? `https://files.example/images/${fid}` : undefined),
}));

const useParamsMock = useParams as jest.Mock;
const useQueryMock = $api.useQuery as jest.Mock;
const useMutationMock = $api.useMutation as jest.Mock;

describe('VideoStatisticsPage', () => {
  let queryClient: QueryClient;
  let deleteMutateAsync: jest.Mock;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });
    deleteMutateAsync = jest.fn().mockResolvedValue(undefined);
    mockNavigate.mockReset();
    useParamsMock.mockReturnValue({ videoId: 'vid-123' });

    useMutationMock.mockReturnValue({
      mutateAsync: deleteMutateAsync,
      isPending: false,
    });
  });

  afterEach(() => {
    queryClient.clear();
    jest.clearAllMocks();
  });

  function renderPage() {
    return render(
      <QueryClientProvider client={queryClient}>
        <VideoStatisticsPage />
      </QueryClientProvider>
    );
  }

  it('renders total views, authenticated vs anonymous views, views over time, and action links', () => {
    const stats: VideoStatisticsDTO = {
      videoId: 'vid-123',
      title: 'Analytics Deep Dive',
      description: 'Detailed stats test',
      thumbnailFid: 'thumb-123',
      uploadedAt: '2026-11-27T14:00:00',
      totalViews: 10,
      authenticatedViews: 7,
      anonymousViews: 3,
      likes: 4,
      comments: 2,
      viewsOverTime: [
        { date: '2026-11-27', totalViews: 4, authenticatedViews: 3, anonymousViews: 1 },
        { date: '2026-11-28', totalViews: 6, authenticatedViews: 4, anonymousViews: 2 },
      ],
    };

    useQueryMock.mockReturnValue({
      data: stats,
      isLoading: false,
      error: undefined,
    });

    renderPage();

    expect(useQueryMock).toHaveBeenCalledWith(
      'get',
      '/api/videos/{id}/stats',
      { params: { path: { id: 'vid-123' } } },
      { enabled: true }
    );
    expect(screen.getByRole('heading', { name: 'Analytics Deep Dive' })).toBeInTheDocument();
    expect(screen.getByText('10')).toBeInTheDocument();
    expect(screen.getByText('70% of total views')).toBeInTheDocument();
    expect(screen.getByText('30% of total views')).toBeInTheDocument();
    expect(screen.getAllByText('2026-11-27').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('2026-11-28').length).toBeGreaterThanOrEqual(1);

    expect(screen.getByRole('link', { name: /edit video/i })).toHaveAttribute('href', '/studio/videos/vid-123/edit');
    expect(screen.getByRole('link', { name: /watch video/i })).toHaveAttribute('href', '/watch/vid-123');
    expect(screen.getByRole('link', { name: /back to studio/i })).toHaveAttribute('href', '/studio');

    fireEvent.click(screen.getByRole('tab', { name: 'Authenticated' }));
    expect(screen.getByRole('tab', { name: 'Authenticated' })).toHaveAttribute('aria-selected', 'true');

    fireEvent.click(screen.getByRole('tab', { name: 'Anonymous' }));
    expect(screen.getByRole('tab', { name: 'Anonymous' })).toHaveAttribute('aria-selected', 'true');
  });

  it('deletes the video and returns to the studio page', async () => {
    useQueryMock.mockReturnValue({
      data: {
        videoId: 'vid-123',
        title: 'Analytics Deep Dive',
        totalViews: 0,
        authenticatedViews: 0,
        anonymousViews: 0,
        likes: 0,
        comments: 0,
        viewsOverTime: [],
      },
      isLoading: false,
      error: undefined,
    });

    renderPage();

    expect(screen.getByText('No views recorded yet.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /delete video/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));

    await waitFor(() => {
      expect(deleteMutateAsync).toHaveBeenCalledWith({
        params: { path: { id: 'vid-123' } },
      });
      expect(mockNavigate).toHaveBeenCalledWith('/studio', { replace: true });
    });
  });

  it('shows an error alert when statistics fail to load', () => {
    useQueryMock.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new Error('Forbidden'),
    });

    renderPage();

    expect(screen.getByText('Could not load video statistics')).toBeInTheDocument();
  });

  it('shows loading skeletons, handles delete errors, and closes delete dialog on cancel', async () => {
    useQueryMock.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: undefined,
    });

    const { rerender } = renderPage();
    expect(screen.getByRole('status', { name: 'Loading statistics' })).toBeInTheDocument();

    deleteMutateAsync.mockRejectedValueOnce(new Error('Server error deleting'));
    useQueryMock.mockReturnValue({
      data: {
        videoId: 'vid-123',
        title: 'Minimal Stats Video',
        totalViews: 0,
        authenticatedViews: 0,
        anonymousViews: 0,
        likes: 0,
        comments: 0,
        viewsOverTime: [],
      },
      isLoading: false,
      error: undefined,
    });

    rerender(
      <QueryClientProvider client={queryClient}>
        <VideoStatisticsPage />
      </QueryClientProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /delete video/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(await screen.findByText('Server error deleting')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('handles sparse statistics fields, non-Error delete failure, missing videoId, and pending delete state', async () => {
    useParamsMock.mockReturnValue({});
    useQueryMock.mockReturnValue({
      data: {
        viewsOverTime: [{ date: '2026-11-29' }],
      } as VideoStatisticsDTO,
      isLoading: false,
      error: undefined,
    });

    const { rerender } = renderPage();
    expect(useQueryMock).toHaveBeenCalledWith(
      'get',
      '/api/videos/{id}/stats',
      { params: { path: { id: '' } } },
      { enabled: false }
    );
    expect(screen.getByRole('heading', { name: 'Untitled video' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Video thumbnail' })).toBeInTheDocument();

    // Switch through all chart tabs with undefined daily counts
    fireEvent.click(screen.getByRole('tab', { name: 'Authenticated' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Anonymous' }));
    fireEvent.click(screen.getByRole('tab', { name: 'All' }));

    // Attempt delete with missing videoId -> guard returns early
    fireEvent.click(screen.getByRole('button', { name: /delete video/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(deleteMutateAsync).not.toHaveBeenCalled();

    // Close dialog via Escape key (exercises Dialog onOpenChange)
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    // Now provide videoId and test non-Error rejection fallback message + pending button label
    useParamsMock.mockReturnValue({ videoId: 'vid-123' });
    deleteMutateAsync.mockRejectedValueOnce('unexpected failure');
    rerender(
      <QueryClientProvider client={queryClient}>
        <VideoStatisticsPage />
      </QueryClientProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /delete video/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(await screen.findByText('Could not delete this video. Please try again.')).toBeInTheDocument();

    useMutationMock.mockReturnValue({
      mutateAsync: deleteMutateAsync,
      isPending: true,
    });
    rerender(
      <QueryClientProvider client={queryClient}>
        <VideoStatisticsPage />
      </QueryClientProvider>
    );
    expect(screen.getByRole('button', { name: 'Deleting...' })).toBeDisabled();
  });
});
