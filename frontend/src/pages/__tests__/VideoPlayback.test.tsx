import { StrictMode } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useParams } from 'react-router';

import type { components } from '@/api-schema';
import { $api } from '@/lib/api';
import { VideoPlayback } from '../VideoPlayback';

type VideoInfoDTO = components['schemas']['VideoInfoDTO'];

jest.mock('react-router', () => ({
  useParams: jest.fn(),
}));

jest.mock('@/lib/api', () => ({
  $api: {
    useQuery: jest.fn(),
    useMutation: jest.fn(),
  },
}));

jest.mock('@/components/watch/VideoPlayerCmp', () => ({
  VideoPlayerCmp: ({ title }: { title: string }) => <div data-testid="video-player">{title}</div>,
}));

jest.mock('@/components/watch/VideoDetails', () => ({
  VideoDetails: ({ video, onLikeChanged }: { video: VideoInfoDTO; onLikeChanged?: () => void }) => (
    <div data-testid="video-details">
      {video.title}
      <button type="button" onClick={onLikeChanged}>
        Trigger video like
      </button>
    </div>
  ),
}));

jest.mock('@/components/watch/CommentsSection', () => ({
  CommentsSection: ({
    comments,
    commentCount,
    onCommentAdded,
    onLikeChanged,
  }: {
    comments: Array<{ id: string; username: string; text: string; replies?: unknown[] }>;
    commentCount: number;
    onCommentAdded?: () => void;
    onLikeChanged?: () => void;
  }) => (
    <div data-testid="comments-section">
      <span>count:{commentCount}</span>
      {comments.map((c) => (
        <span key={c.id}>
          {c.username}:{c.text}
        </span>
      ))}
      <button type="button" onClick={onCommentAdded}>
        Trigger comment added
      </button>
      <button type="button" onClick={onLikeChanged}>
        Trigger comment like
      </button>
    </div>
  ),
}));

jest.mock('@/components/watch/RelatedVideos', () => ({
  RelatedVideos: () => <div data-testid="related-videos" />,
}));

const useParamsMock = useParams as jest.Mock;
const useQueryMock = $api.useQuery as jest.Mock;
const useMutationMock = $api.useMutation as jest.Mock;

describe('VideoPlayback view tracking', () => {
  let queryClient: QueryClient;
  let mutateMock: jest.Mock;
  let mutationCallbacks: {
    onSuccess?: (updatedViews: number, variables: { params: { path: { id: string } } }) => void;
  };

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });
    mutateMock = jest.fn();
    mutationCallbacks = {};

    useParamsMock.mockReturnValue({ videoId: 'video-1' });
    useMutationMock.mockImplementation((_method, _path, options) => {
      mutationCallbacks = options ?? {};
      return {
        mutate: (variables: { params: { path: { id: string } } }) => {
          mutateMock(variables);
        },
        isPending: false,
      };
    });
  });

  afterEach(() => {
    queryClient.clear();
    jest.clearAllMocks();
  });

  function renderPlayback(withStrictMode = false) {
    const content = (
      <QueryClientProvider client={queryClient}>
        <VideoPlayback />
      </QueryClientProvider>
    );

    return render(withStrictMode ? <StrictMode>{content}</StrictMode> : content);
  }

  it('records one view when a video loads, updates the view count, and invalidates list queries', async () => {
    const video: VideoInfoDTO = {
      videoId: 'video-1',
      videoFid: 'vid-fid-1',
      title: 'First Video',
      description: 'Video description',
      views: 4,
      comments: [],
    };
    const videoQueryKey = ['get', '/api/videos/{id}', { params: { path: { id: 'video-1' } } }];
    queryClient.setQueryData(videoQueryKey, video);
    const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries');

    useQueryMock.mockImplementation((_method, path) => {
      if (path === '/api/videos/{id}') {
        return { data: video, error: undefined, isLoading: false, isFetching: false, refetch: jest.fn() };
      }
      return { data: [], error: undefined, isLoading: false };
    });

    renderPlayback(true);

    await waitFor(() => {
      expect(mutateMock).toHaveBeenCalledTimes(1);
    });
    expect(mutateMock).toHaveBeenCalledWith({
      params: { path: { id: 'video-1' } },
    });
    expect(screen.getByText('4 views')).toBeInTheDocument();

    act(() => {
      mutationCallbacks.onSuccess?.(5, { params: { path: { id: 'video-1' } } });
    });

    expect(screen.getByText('5 views')).toBeInTheDocument();
    expect(queryClient.getQueryData<VideoInfoDTO>(videoQueryKey)?.views).toBe(5);
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['get', '/api/videos/'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['get', '/api/videos/search/{name}'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['get', '/api/videos/liked'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['get', '/api/users/{username}'] });
  });

  it('does not record duplicate views on refetch and records a new view when switching videos', async () => {
    const firstVideo: VideoInfoDTO = {
      videoId: 'video-1',
      videoFid: 'vid-fid-1',
      title: 'First Video',
      views: 1,
      comments: [],
    };
    const secondVideo: VideoInfoDTO = {
      videoId: 'video-2',
      videoFid: 'vid-fid-2',
      title: 'Second Video',
      views: 9,
      comments: [],
    };

    let currentVideo = firstVideo;
    useQueryMock.mockImplementation((_method, path) => {
      if (path === '/api/videos/{id}') {
        return { data: currentVideo, error: undefined, isLoading: false, isFetching: false, refetch: jest.fn() };
      }
      return { data: [], error: undefined, isLoading: false };
    });

    const { rerender } = renderPlayback();

    await waitFor(() => {
      expect(mutateMock).toHaveBeenCalledTimes(1);
    });

    rerender(
      <QueryClientProvider client={queryClient}>
        <VideoPlayback />
      </QueryClientProvider>
    );
    expect(mutateMock).toHaveBeenCalledTimes(1);

    useParamsMock.mockReturnValue({ videoId: 'video-2' });
    currentVideo = secondVideo;

    rerender(
      <QueryClientProvider client={queryClient}>
        <VideoPlayback />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(mutateMock).toHaveBeenCalledTimes(2);
    });
    expect(mutateMock).toHaveBeenLastCalledWith({
      params: { path: { id: 'video-2' } },
    });
  });

  it('does not record a view while fetching or when the video fails to load', () => {
    useQueryMock.mockImplementation((_method, path) => {
      if (path === '/api/videos/{id}') {
        return {
          data: undefined,
          error: new Error('Not found'),
          isLoading: false,
          isFetching: false,
          refetch: jest.fn(),
        };
      }
      return { data: [], error: undefined, isLoading: false };
    });

    const { rerender } = renderPlayback();
    expect(mutateMock).not.toHaveBeenCalled();

    useQueryMock.mockImplementation((_method, path) => {
      if (path === '/api/videos/{id}') {
        return {
          data: { videoId: 'video-1', videoFid: 'vid-fid-1', title: 'Stale', views: 1, comments: [] },
          error: undefined,
          isLoading: false,
          isFetching: true,
          refetch: jest.fn(),
        };
      }
      return { data: [], error: undefined, isLoading: false };
    });

    rerender(
      <QueryClientProvider client={queryClient}>
        <VideoPlayback />
      </QueryClientProvider>
    );
    expect(mutateMock).not.toHaveBeenCalled();
  });

  it('shows loading and not-found states, maps nested comments, and triggers refetch callbacks', () => {
    useQueryMock.mockReturnValue({
      data: undefined,
      error: undefined,
      isLoading: true,
      isFetching: true,
      refetch: jest.fn(),
    });

    const { rerender } = renderPlayback();
    expect(screen.getByText('Loading...')).toBeInTheDocument();

    useQueryMock.mockReturnValue({
      data: undefined,
      error: undefined,
      isLoading: false,
      isFetching: false,
      refetch: jest.fn(),
    });
    rerender(
      <QueryClientProvider client={queryClient}>
        <VideoPlayback />
      </QueryClientProvider>
    );
    expect(screen.getByText('Video not found')).toBeInTheDocument();

    const refetchMock = jest.fn();
    useQueryMock.mockImplementation((_method, path) => {
      if (path === '/api/videos/{id}') {
        return {
          data: {
            videoId: 'video-1',
            videoFid: 'vid-fid-1',
            title: 'Commented Video',
            comments: [
              {
                id: 10,
                comment: 'Top level',
                likes: 2,
                likedByCurrentUser: true,
                author: { displayName: 'Alice' },
                replies: [{ id: 11, comment: 'Reply text', author: { userName: 'bob' } }],
              },
              {
                comment: 'Anon comment',
              },
            ],
          },
          error: undefined,
          isLoading: false,
          isFetching: false,
          refetch: refetchMock,
        };
      }
      return { data: undefined, error: undefined, isLoading: false };
    });

    rerender(
      <QueryClientProvider client={queryClient}>
        <VideoPlayback />
      </QueryClientProvider>
    );

    expect(screen.getByText('count:3')).toBeInTheDocument();
    expect(screen.getByText('Alice:Top level')).toBeInTheDocument();
    expect(screen.getByText('Anonymous:Anon comment')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Trigger video like' }));
    fireEvent.click(screen.getByRole('button', { name: 'Trigger comment added' }));
    fireEvent.click(screen.getByRole('button', { name: 'Trigger comment like' }));
    expect(refetchMock).toHaveBeenCalledTimes(3);
  });
});
