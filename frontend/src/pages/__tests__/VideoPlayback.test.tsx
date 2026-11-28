import { StrictMode } from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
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
  VideoDetails: ({ video }: { video: VideoInfoDTO }) => <div data-testid="video-details">{video.title}</div>,
}));

jest.mock('@/components/watch/CommentsSection', () => ({
  CommentsSection: () => <div data-testid="comments-section" />,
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
});
