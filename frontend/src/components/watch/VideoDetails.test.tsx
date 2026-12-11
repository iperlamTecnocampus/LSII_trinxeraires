import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import type { components } from '@/api-schema';
import { useAuth } from '@/auth/useAuth';
import { $api } from '@/lib/api';
import { LikeButton } from './LikeButton';
import { VideoDetails } from './VideoDetails';

jest.mock('@/auth/useAuth', () => ({
  useAuth: jest.fn(),
}));

jest.mock('@/lib/api', () => ({
  $api: {
    useMutation: jest.fn(),
    useQuery: jest.fn(),
  },
}));

jest.mock('@/components/SubscriptionButton', () => ({
  SubscriptionButton: () => null,
}));

jest.mock('react-router', () => ({
  Link: ({ children, to, ...props }: React.ComponentProps<'a'> & { to: string }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));

jest.mock('@/components/ui/avatar', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  return {
    Avatar: ({ children, ...props }: React.ComponentProps<'div'>) => React.createElement('div', props, children),
    AvatarFallback: ({ children, ...props }: React.ComponentProps<'span'>) =>
      React.createElement('span', props, children),
    AvatarImage: (props: React.ComponentProps<'img'>) => React.createElement('img', props),
  };
});

jest.mock('@/components/ui/button', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  return {
    Button: ({ children, variant: _variant, ...props }: React.ComponentProps<'button'> & { variant?: string }) =>
      React.createElement('button', props, children),
  };
});

const video: components['schemas']['VideoInfoDTO'] = {
  videoId: 'video-123',
  title: 'Test video',
  likes: 12,
  author: {
    userName: 'creator',
    displayName: 'Creator',
  },
};

const mutateAsync = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useAuth).mockReturnValue({ isAuthenticated: true, isLoading: false } as never);
  jest.mocked($api.useQuery).mockReturnValue({ data: undefined } as never);
  jest.mocked($api.useMutation).mockReturnValue({
    mutateAsync,
    isPending: false,
  } as never);
});

describe('VideoDetails author profile link', () => {
  it('links the author picture and name to their profile', () => {
    render(<VideoDetails video={video} />);

    const profileLink = screen.getByRole('link', { name: /creator/i });
    expect(profileLink).toHaveAttribute('href', '/profile/creator');
    expect(profileLink).toContainElement(screen.getByRole('img', { name: 'Creator' }));
  });

  it('shows the author initials instead of a stock image when no profile picture is set', () => {
    render(<VideoDetails video={video} />);

    expect(screen.getByText('CR')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Creator' })).not.toHaveAttribute('src');
  });

  it('does not render a profile link when the author has no username', () => {
    render(<VideoDetails video={{ ...video, author: { displayName: 'Creator' } }} />);

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});

describe('VideoDetails likes', () => {
  it('toggles a video like on and off', async () => {
    mutateAsync.mockResolvedValue(true);
    const onLikeChanged = jest.fn();
    render(<VideoDetails video={video} onLikeChanged={onLikeChanged} />);

    fireEvent.click(screen.getByRole('button', { name: 'Like · 12' }));

    await waitFor(() => {
      expect(mutateAsync).toHaveBeenCalledWith({
        params: { path: { id: 'video-123' } },
      });
      expect(screen.getByRole('button', { name: 'Like · 13' })).toBeEnabled();
      expect(screen.getByRole('button', { name: 'Like · 13' })).toHaveAttribute('aria-pressed', 'true');
      expect(onLikeChanged).toHaveBeenCalledTimes(1);
    });

    fireEvent.click(screen.getByRole('button', { name: 'Like · 13' }));

    await waitFor(() => {
      expect(mutateAsync).toHaveBeenCalledTimes(2);
      expect($api.useMutation).toHaveBeenCalledWith('delete', '/api/videos/{id}/likes');
      expect(screen.getByRole('button', { name: 'Like · 12' })).toHaveAttribute('aria-pressed', 'false');
      expect(onLikeChanged).toHaveBeenCalledTimes(2);
    });
  });

  it('shows an error and allows retrying when the request fails', async () => {
    mutateAsync.mockResolvedValueOnce(false);
    render(<VideoDetails video={video} />);

    fireEvent.click(screen.getByRole('button', { name: 'Like · 12' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not like this video. Please try again.');
    expect(screen.getByRole('button', { name: 'Like · 12' })).toBeEnabled();
  });

  it('allows removing a like already recorded on the video DTO', () => {
    render(<VideoDetails video={{ ...video, likedByCurrentUser: true }} />);

    const likeButton = screen.getByRole('button', { name: 'Like · 12' });
    expect(likeButton).toBeEnabled();
    expect(likeButton).toHaveAttribute('aria-pressed', 'true');
  });

  it('disables the like button for users without an account', () => {
    jest.mocked(useAuth).mockReturnValue({ isAuthenticated: false, isLoading: false } as never);

    render(<LikeButton videoId="video-123" likes={12} likedByCurrentUser={false} />);

    const likeButton = screen.getByRole('button', { name: 'Like · 12' });
    expect(likeButton).toBeDisabled();
    expect(likeButton).toHaveAttribute('title', 'Sign in to like videos');
    fireEvent.click(likeButton);
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it('handles unliking from initial liked state and non-Error/false failures in both states', async () => {
    mutateAsync.mockRejectedValueOnce('plain-like-fail');
    const { rerender } = render(<LikeButton videoId="video-123" likes={12} likedByCurrentUser={false} />);
    fireEvent.click(screen.getByRole('button', { name: 'Like · 12' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not like this video. Please try again.');

    mutateAsync.mockResolvedValueOnce(false);
    rerender(<LikeButton videoId="video-123" likes={12} likedByCurrentUser />);
    fireEvent.click(screen.getByRole('button', { name: 'Like · 12' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not remove the like from this video. Please try again.'
    );

    mutateAsync.mockRejectedValueOnce('plain-unlike-fail');
    fireEvent.click(screen.getByRole('button', { name: 'Like · 12' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not remove the like from this video. Please try again.'
    );

    mutateAsync.mockResolvedValueOnce(true);
    fireEvent.click(screen.getByRole('button', { name: 'Like · 12' }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Like · 11' })).toHaveAttribute('aria-pressed', 'false');
    });
  });
});
