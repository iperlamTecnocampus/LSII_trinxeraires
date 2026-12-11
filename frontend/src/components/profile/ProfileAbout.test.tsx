import { render, screen } from '@testing-library/react';

import { ProfileAbout } from './ProfileAbout';
import { formatCount, formatDate, timeAgo } from './format';
import type { components } from '@/api-schema';

describe('ProfileAbout', () => {
  it('renders description, join date, and aggregated video statistics', () => {
    const profile = {
      userName: 'creator',
      description: 'Building tutorials and demos.',
      joinDate: '2026-01-15',
      suscribers: 1200,
      videos: [
        { videoId: '1', views: 500, likes: 25 },
        { videoId: '2', views: 700, likes: 35 },
      ],
    } as components['schemas']['UserDTO'];

    render(<ProfileAbout profile={profile} />);

    expect(screen.getByText('Building tutorials and demos.')).toBeInTheDocument();
    expect(screen.getByText('@creator')).toBeInTheDocument();
    expect(screen.getByText(/Joined/)).toBeInTheDocument();
    expect(screen.getAllByText('1.2K').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('60')).toBeInTheDocument();
  });

  it('renders fallback text and zero counts when optional fields are missing', () => {
    const profile = {
      userName: 'new_user',
      videos: [{ videoId: '1' }],
    } as components['schemas']['UserDTO'];

    render(<ProfileAbout profile={profile} />);

    expect(screen.getByText("This user hasn't written a description yet.")).toBeInTheDocument();
    expect(screen.getByText('@new_user')).toBeInTheDocument();
    expect(screen.queryByText(/Joined/)).not.toBeInTheDocument();
    expect(screen.getAllByText('0').length).toBeGreaterThanOrEqual(3);
  });

  it('handles undefined videos array gracefully', () => {
    const profile = {
      userName: 'empty_user',
    } as components['schemas']['UserDTO'];

    render(<ProfileAbout profile={profile} />);

    expect(screen.getByText('@empty_user')).toBeInTheDocument();
    expect(screen.getAllByText('0')).toHaveLength(4);
  });
});

describe('profile/format helpers', () => {
  it('formats counts, dates, and relative timestamps', () => {
    expect(formatCount(1500)).toBe('1.5K');
    expect(formatDate('2026-01-15')).toMatch(/2026/);
    expect(timeAgo('2026-10-15')).toBeTruthy();
    expect(timeAgo('2026-10-12')).toBeTruthy();
    expect(timeAgo('2026-10-01')).toBeTruthy();
    expect(timeAgo('2026-06-01')).toBeTruthy();
  });
});
