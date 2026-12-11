import type { ReactNode } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import type { components } from '@/api-schema';
import { $api } from '@/lib/api';
import { VideoStudioPage } from '../VideoStudioPage';

type StudioStatsDTO = components['schemas']['StudioStatsDTO'];

const mockNavigate = jest.fn();

jest.mock('react-router', () => ({
  Link: ({ to, children, ...props }: { to: string; children: ReactNode }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useNavigate: () => mockNavigate,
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

const useQueryMock = $api.useQuery as jest.Mock;
const useMutationMock = $api.useMutation as jest.Mock;

describe('VideoStudioPage', () => {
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
        <VideoStudioPage />
      </QueryClientProvider>
    );
  }

  it('displays account totals, uploaded videos, and navigates to video statistics on click', () => {
    const studioData: StudioStatsDTO = {
      totalVideos: 2,
      totalViews: 150,
      totalLikes: 24,
      totalComments: 9,
      videos: [
        {
          videoId: 'vid-1',
          title: 'React Hooks Guide',
          description: 'Learn hooks',
          thumbnailFid: 'thumb-1',
          uploadedAt: '2026-11-28T10:00:00',
          categories: [{ id: 'tech', name: 'Tech' }],
          views: 100,
          likes: 20,
          comments: [
            { id: 1, comment: 'Nice!', likes: 0 },
            { id: 2, comment: 'Helpful', likes: 1 },
            { id: 3, comment: 'Awesome', likes: 0 },
          ],
        },
        {
          videoId: 'vid-2',
          title: 'Spring Boot Tips',
          description: 'Backend patterns',
          thumbnailFid: 'thumb-2',
          uploadedAt: '2026-11-27T10:00:00',
          categories: [],
          views: 50,
          likes: 4,
          comments: [{ id: 4, comment: 'Great', likes: 0 }],
        },
      ],
    };

    useQueryMock.mockReturnValue({
      data: studioData,
      isLoading: false,
      error: undefined,
    });

    renderPage();

    expect(useQueryMock).toHaveBeenCalledWith('get', '/api/videos/studio');
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('150')).toBeInTheDocument();
    expect(screen.getByText('24')).toBeInTheDocument();
    expect(screen.getByText('9')).toBeInTheDocument();

    const firstVideoLink = screen.getByRole('link', { name: /react hooks guide/i });
    expect(firstVideoLink).toHaveAttribute('href', '/studio/videos/vid-1/stats');

    fireEvent.click(screen.getByText('Spring Boot Tips').closest('tr')!);
    expect(mockNavigate).toHaveBeenCalledWith('/studio/videos/vid-2/stats');
  });

  it('deletes a video after confirmation and invalidates studio queries', async () => {
    const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries');
    useQueryMock.mockReturnValue({
      data: {
        totalVideos: 1,
        totalViews: 10,
        totalLikes: 2,
        totalComments: 0,
        videos: [
          {
            videoId: 'vid-1',
            title: 'Video To Delete',
            description: 'Desc',
            uploadedAt: '2026-11-28T10:00:00',
            categories: [],
            views: 10,
            likes: 2,
            comments: [],
          },
        ],
      },
      isLoading: false,
      error: undefined,
    });

    renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Actions for Video To Delete' }));
    fireEvent.click(await screen.findByText('Delete video'));
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));

    await waitFor(() => {
      expect(deleteMutateAsync).toHaveBeenCalledWith({
        params: { path: { id: 'vid-1' } },
      });
    });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['get', '/api/videos/studio'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['get', '/api/videos/'] });
  });

  it('shows an empty state when the user has not uploaded videos', () => {
    useQueryMock.mockReturnValue({
      data: {
        totalVideos: 0,
        totalViews: 0,
        totalLikes: 0,
        totalComments: 0,
        videos: [],
      },
      isLoading: false,
      error: undefined,
    });

    renderPage();

    expect(screen.getByText('No videos uploaded yet')).toBeInTheDocument();
  });

  it('shows an error alert when loading studio fails', () => {
    useQueryMock.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new Error('Request failed'),
    });

    renderPage();

    expect(screen.getByText('Could not load studio')).toBeInTheDocument();
  });

  it('shows loading skeletons and lets the user navigate to upload from header or empty state', () => {
    useQueryMock.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: undefined,
    });

    const { rerender } = renderPage();
    expect(document.querySelectorAll('[data-slot="skeleton"]').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: /upload video/i }));
    expect(mockNavigate).toHaveBeenCalledWith('/upload');

    useQueryMock.mockReturnValue({
      data: { totalVideos: 0, totalViews: 0, totalLikes: 0, totalComments: 0, videos: [] },
      isLoading: false,
      error: undefined,
    });
    rerender(
      <QueryClientProvider client={queryClient}>
        <VideoStudioPage />
      </QueryClientProvider>
    );

    const uploadButtons = screen.getAllByRole('button', { name: /upload video/i });
    fireEvent.click(uploadButtons[1]);
    expect(mockNavigate).toHaveBeenCalledTimes(2);
  });

  it('filters videos by search query and category and shows empty filter state', async () => {
    useQueryMock.mockReturnValue({
      data: {
        totalVideos: 2,
        totalViews: 150,
        totalLikes: 24,
        totalComments: 3,
        videos: [
          {
            videoId: 'vid-1',
            title: 'React Hooks Guide',
            description: 'Learn hooks',
            categories: [{ id: 'tech', name: 'Tech' }],
            views: 100,
            likes: 20,
            comments: [{ id: 1, comment: 'Nice', replies: [{ id: 2, comment: 'Reply' }] }],
          },
          {
            videoId: 'vid-2',
            title: 'Cooking Pasta',
            description: 'Kitchen basics',
            categories: [{ id: 'food', name: 'Food' }],
            views: 50,
            likes: 4,
            comments: [],
          },
        ],
      },
      isLoading: false,
      error: undefined,
    });

    renderPage();

    const searchInput = screen.getByPlaceholderText('Search your videos');
    fireEvent.change(searchInput, { target: { value: 'pasta' } });
    expect(screen.queryByText('React Hooks Guide')).not.toBeInTheDocument();
    expect(screen.getByText('Cooking Pasta')).toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: 'nonexistent' } });
    expect(screen.getByText('No videos found')).toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: '' } });
    fireEvent.click(screen.getByRole('combobox'));
    const techOption = await screen.findByRole('option', { name: 'Tech' });
    fireEvent.pointerDown(techOption);
    fireEvent.click(techOption);
    await waitFor(() => {
      expect(screen.queryByText('Cooking Pasta')).not.toBeInTheDocument();
    });
    expect(screen.getByText('React Hooks Guide')).toBeInTheDocument();
  });

  it('navigates via row action menu items and handles delete cancel and error', async () => {
    deleteMutateAsync.mockRejectedValueOnce(new Error('Delete failed'));
    useQueryMock.mockReturnValue({
      data: {
        totalVideos: 1,
        totalViews: 10,
        totalLikes: 2,
        totalComments: 0,
        videos: [
          {
            videoId: 'vid-9',
            title: 'Action Video',
            views: 10,
            likes: 2,
            comments: [],
          },
        ],
      },
      isLoading: false,
      error: undefined,
    });

    renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Actions for Action Video' }));
    fireEvent.click(await screen.findByText('View statistics'));
    expect(mockNavigate).toHaveBeenCalledWith('/studio/videos/vid-9/stats');

    fireEvent.click(screen.getByRole('button', { name: 'Actions for Action Video' }));
    fireEvent.click(await screen.findByText('Edit details'));
    expect(mockNavigate).toHaveBeenCalledWith('/studio/videos/vid-9/edit');

    fireEvent.click(screen.getByRole('button', { name: 'Actions for Action Video' }));
    fireEvent.click(await screen.findByText('Watch video'));
    expect(mockNavigate).toHaveBeenCalledWith('/watch/vid-9');

    fireEvent.click(screen.getByRole('button', { name: 'Actions for Action Video' }));
    fireEvent.click(await screen.findByText('Delete video'));
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));

    expect(await screen.findByText('Delete failed')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('handles sparse video metadata, non-Error delete failure, Escape close, and pending delete state', async () => {
    deleteMutateAsync.mockRejectedValueOnce('plain failure');
    useQueryMock.mockReturnValue({
      data: {
        totalVideos: 2,
        totalViews: 0,
        totalLikes: 0,
        totalComments: 0,
        videos: [
          {
            categories: [{ name: 'UncategorizedTag' }],
          },
          {
            videoId: 'vid-20',
            title: 'Named Video',
            categories: [{ id: 'music', name: 'Music' }],
          },
        ],
      },
      isLoading: false,
      error: undefined,
    });

    const { rerender } = renderPage();

    expect(screen.getByText('Untitled video')).toBeInTheDocument();
    expect(screen.getByText('UncategorizedTag')).toBeInTheDocument();

    // Clicking the link stops propagation (does not trigger row navigate)
    const link = screen.getByRole('link', { name: /named video/i });
    link.addEventListener('click', (event) => event.preventDefault());
    fireEvent.click(link);
    expect(mockNavigate).not.toHaveBeenCalled();

    // Filter by category when another video has categories without matching id
    fireEvent.click(screen.getByRole('combobox'));
    const musicOption = await screen.findByRole('option', { name: 'Music' });
    fireEvent.pointerDown(musicOption);
    fireEvent.click(musicOption);
    await waitFor(() => {
      expect(screen.queryByText('Untitled video')).not.toBeInTheDocument();
    });

    // Reset category filter to All
    fireEvent.click(screen.getByRole('combobox'));
    const allOption = await screen.findByRole('option', { name: 'All categories' });
    fireEvent.pointerDown(allOption);
    fireEvent.click(allOption);

    // Try deleting the untitled video without videoId -> guard prevents mutation
    const actionsBtn = await screen.findByRole('button', { name: 'Actions for Untitled video' });
    fireEvent.click(actionsBtn.closest('td')!);
    fireEvent.click(actionsBtn);
    fireEvent.click(await screen.findByText('Delete video'));
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(deleteMutateAsync).not.toHaveBeenCalled();

    // Close dialog via Escape
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    // Open delete dialog for video with id and trigger non-Error failure
    fireEvent.click(screen.getByRole('button', { name: 'Actions for Named Video' }));
    fireEvent.click(await screen.findByText('Delete video'));
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(await screen.findByText('Could not delete this video. Please try again.')).toBeInTheDocument();

    // Pending state renders "Deleting..."
    useMutationMock.mockReturnValue({
      mutateAsync: deleteMutateAsync,
      isPending: true,
    });
    rerender(
      <QueryClientProvider client={queryClient}>
        <VideoStudioPage />
      </QueryClientProvider>
    );
    expect(screen.getByRole('button', { name: 'Deleting...' })).toBeDisabled();
  });
});
