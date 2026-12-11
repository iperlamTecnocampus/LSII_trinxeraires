import { render, screen } from '@testing-library/react';

import type { ComponentProps, ReactNode } from 'react';

import { VideoGrid } from '../VideoGrid';
import { VideoCard } from '../VideoCard';
import type { components } from '@/api-schema.d.ts';

jest.mock('react-router', () => ({
  Link: ({ children, to, className }: { children: ReactNode; to: string; className?: string }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
}));

jest.mock('@/utils/Env', () => ({
  getEnv: () => ({ FILE_API_BASE_URL: 'https://files.example' }),
}));

jest.mock('@/components/ui/avatar', () => {
  const actual = jest.requireActual('@/components/ui/avatar');

  return {
    ...actual,
    // JSDOM does not load remote images, so render the image directly to test its URL.
    AvatarImage: (props: ComponentProps<'img'>) => <img {...props} />,
  };
});

describe('VideoGrid', () => {
  it('renders placeholder cards when no video list is provided', () => {
    render(<VideoGrid />);

    expect(screen.getAllByRole('link')).toHaveLength(8);
    expect(screen.getAllByRole('link')[0]).toHaveAttribute('href', '/watch/1');
  });

  it('renders no cards for an empty video list', () => {
    const { container } = render(<VideoGrid videos={[]} />);

    expect(container.querySelectorAll('a')).toHaveLength(0);
  });

  it('renders video details and links to the selected video', () => {
    const videos: components['schemas']['VideoInfoDTO'][] = [
      {
        videoId: 'video-123',
        title: 'Testing React',
        uploadedAt: '2026-10-14T00:00:00.000Z',
        views: 1250,
        author: { userName: 'ana', displayName: 'Ana' },
      },
    ];

    render(<VideoGrid videos={videos} />);

    expect(screen.getByRole('link', { name: /testing react/i })).toHaveAttribute('href', '/watch/video-123');
    expect(screen.getByText('Ana')).toBeInTheDocument();
    expect(screen.getByText(/1\.3K views/)).toBeInTheDocument();
  });

  it('uses the file API for a video thumbnail', () => {
    render(<VideoGrid videos={[{ videoId: 'video-123', thumbnailFid: 'thumbnail-123' }]} />);

    expect(screen.getByRole('img', { name: 'Good video title without clickbait' })).toHaveAttribute(
      'src',
      'https://files.example/images/thumbnail-123'
    );
  });
});

describe('VideoCard', () => {
  it('shows the author initials when their profile picture is missing', () => {
    render(
      <VideoCard
        video={{ videoId: 'video-123', author: { userName: 'ana', displayName: 'Ana' } }}
        thumbnail="/thumbnail.jpg"
      />
    );

    expect(screen.getByText('AN')).toBeInTheDocument();
  });

  it('uses the author profile picture when available', () => {
    render(
      <VideoCard
        video={{
          videoId: 'video-123',
          author: { userName: 'ana', displayName: 'Ana', pictureFid: 'profile-123' },
        }}
        thumbnail="/thumbnail.jpg"
      />
    );

    expect(screen.getByRole('img', { name: 'Ana' })).toHaveAttribute('src', 'https://files.example/images/profile-123');
  });

  it('uses a compact layout without an avatar', () => {
    render(
      <VideoCard
        variant="compact"
        title="Recommended video"
        channelName="Creator"
        views="42 views"
        uploadedAt="today"
        thumbnail="/thumbnail.jpg"
        to="/watch/recommended"
      />
    );

    expect(screen.getByRole('link', { name: /recommended video/i })).toHaveAttribute('href', '/watch/recommended');
    expect(screen.getByRole('img', { name: 'Recommended video' })).toHaveAttribute('src', '/thumbnail.jpg');
    expect(screen.queryByText('US')).not.toBeInTheDocument();
    expect(screen.getByText('Creator')).toBeInTheDocument();
    expect(screen.getByText('42 views · today')).toBeInTheDocument();
  });

  it('constrains thumbnails to a fixed 16:9 frame across grid and compact variants', () => {
    const { rerender } = render(
      <VideoCard title="Four by three thumbnail" thumbnail="/4x3-thumbnail.webp" to="/watch/1" />
    );

    const gridThumbnail = screen.getByRole('img', { name: 'Four by three thumbnail' });
    const gridFrame = gridThumbnail.closest('[data-slot="aspect-ratio"]');

    expect(gridFrame).toHaveClass('overflow-hidden', 'w-full', 'shrink-0', '*:absolute', '*:inset-0');
    expect(gridThumbnail).toHaveClass('absolute', 'inset-0', 'h-full', 'w-full', 'object-cover');

    rerender(<VideoCard variant="compact" title="Compact thumbnail" thumbnail="/4x3-thumbnail.webp" to="/watch/1" />);

    const compactLink = screen.getByRole('link', { name: /compact thumbnail/i });
    const compactFrame = screen.getByRole('img', { name: 'Compact thumbnail' }).closest('[data-slot="aspect-ratio"]');

    expect(compactLink).toHaveClass('items-start');
    expect(compactFrame).toHaveClass('overflow-hidden', 'w-40', 'shrink-0');
  });
});
