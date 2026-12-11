import { render, screen } from '@testing-library/react';

import { ProfileTabs } from './ProfileTabs';
import type { components } from '@/api-schema';

jest.mock('@/components/VideoGrid', () => ({
  VideoGrid: () => null,
}));

describe('ProfileTabs', () => {
  it('shows the videos and about tabs without an activity tab', () => {
    const profile = { userName: 'creator', videos: [] } as components['schemas']['UserDTO'];

    render(<ProfileTabs profile={profile} />);

    expect(screen.getByRole('tab', { name: 'Videos' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'About' })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Activity' })).not.toBeInTheDocument();
  });
});
