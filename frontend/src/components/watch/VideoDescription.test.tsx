import { fireEvent, render, screen } from '@testing-library/react';

import { VideoDescription } from './VideoDescription';

describe('VideoDescription', () => {
  it('renders views, upload time, and toggles expanded description state', () => {
    const yesterday = new Date(Date.now() - 86_400_000).toISOString();

    render(
      <VideoDescription
        video={{
          videoId: 'v1',
          views: 1500,
          uploadedAt: yesterday,
          description: 'Line 1\nLine 2\nLine 3\nLine 4',
        }}
      />
    );

    expect(screen.getByText('1.5K views')).toBeInTheDocument();
    expect(screen.getByText(/ago/)).toBeInTheDocument();
    const desc = screen.getByText(/Line 1/);
    expect(desc).toHaveClass('line-clamp-3');

    const toggle = screen.getByRole('button', { name: 'Show more' });
    fireEvent.click(toggle);

    expect(desc).not.toHaveClass('line-clamp-3');
    expect(screen.getByRole('button', { name: 'Show less' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Show less' }));
    expect(desc).toHaveClass('line-clamp-3');
  });

  it('defaults missing views to 0 and handles missing upload date', () => {
    render(
      <VideoDescription
        video={{
          videoId: 'v2',
          description: 'Short description',
        }}
      />
    );

    expect(screen.getByText('0 views')).toBeInTheDocument();
    expect(screen.getByText('Short description')).toBeInTheDocument();
  });
});
