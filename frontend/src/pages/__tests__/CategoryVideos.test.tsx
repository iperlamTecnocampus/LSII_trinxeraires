import { render, screen } from '@testing-library/react';
import { useParams } from 'react-router';
import { $api } from '../../lib/api';
import { CategoryVideos } from '../CategoryVideos';

jest.mock('react-router', () => ({
  useParams: jest.fn(),
  Link: ({
    to,
    children,
    'aria-current': ariaCurrent,
  }: {
    to: string;
    children: React.ReactNode;
    'aria-current'?: string;
  }) => (
    <a href={to} aria-current={ariaCurrent}>
      {children}
    </a>
  ),
}));

jest.mock('../../lib/api', () => ({
  $api: {
    useQuery: jest.fn(),
  },
}));

const useQueryMock = $api.useQuery as jest.Mock;
const useParamsMock = useParams as jest.Mock;

describe('CategoryVideos page', () => {
  beforeEach(() => {
    useQueryMock.mockReset();
    useParamsMock.mockReturnValue({ categoryId: 'music' });
  });

  it('shows only videos assigned to the selected category', () => {
    useQueryMock.mockImplementation((_method, path) =>
      path === '/api/categories/'
        ? {
            data: [
              { id: 'music', name: 'Music' },
              { id: 'sports', name: 'Sports' },
            ],
            error: undefined,
            isLoading: false,
          }
        : {
            data: [
              {
                videoId: 'music-video',
                title: 'Music video',
                categories: [{ id: 'music', name: 'Music' }],
              },
              {
                videoId: 'sports-video',
                title: 'Sports video',
                categories: [{ id: 'sports', name: 'Sports' }],
              },
            ],
            error: undefined,
            isLoading: false,
          }
    );

    render(<CategoryVideos />);

    expect(useQueryMock).toHaveBeenCalledWith('get', '/api/categories/');
    expect(useQueryMock).toHaveBeenCalledWith('get', '/api/videos/');
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Music' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Music' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Sports' })).toHaveAttribute('href', '/category/sports');
    expect(screen.getByRole('link', { name: 'Sports' })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('link', { name: /music video/i })).toHaveAttribute('href', '/watch/music-video');
    expect(screen.queryByRole('link', { name: /sports video/i })).not.toBeInTheDocument();
  });

  it('shows an empty state when the category has no videos', () => {
    useQueryMock.mockImplementation((_method, path) => ({
      data: path === '/api/categories/' ? [{ id: 'music', name: 'Music' }] : [],
      error: undefined,
      isLoading: false,
    }));

    render(<CategoryVideos />);

    expect(screen.getByText('No videos in this category yet.')).toBeInTheDocument();
  });

  it('shows a loading state while category data is loading', () => {
    useQueryMock.mockReturnValue({ data: undefined, error: undefined, isLoading: true });

    render(<CategoryVideos />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading category videos…');
  });

  it('shows an error when a request fails', () => {
    useQueryMock.mockImplementation((_method, path) => ({
      data: undefined,
      error: path === '/api/videos/' ? new Error('Request failed') : undefined,
      isLoading: false,
    }));

    render(<CategoryVideos />);

    expect(screen.getByRole('alert')).toHaveTextContent('Could not load category videos: Request failed');
  });

  it('shows a not-found state for an unknown category ID', () => {
    useQueryMock.mockImplementation((_method, path) => ({
      data: path === '/api/categories/' ? [{ id: 'sports', name: 'Sports' }] : [],
      error: undefined,
      isLoading: false,
    }));

    render(<CategoryVideos />);

    expect(screen.getByText('Category not found.')).toBeInTheDocument();
  });
});
