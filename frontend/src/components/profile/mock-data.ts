import avatar from '@/assets/profile-avatar.jpg';
import banner from '@/assets/profile-banner.jpg';

import type { UserProfile } from './types';

export const mockProfile: UserProfile = {
  id: 'u_1',
  name: 'Alex Morgan',
  username: 'alexmorgan',
  avatar,
  banner,
  description: 'Technology, development and productivity videos.',
  longDescription:
    "Hi, I'm Alex — a software engineer turned full-time creator. Every week I publish practical tutorials on web development, honest reviews of the tools I use daily, and deep dives into building a productive workflow. No hype, just things that actually help you ship better software.",
  subscribers: 12400,
  totalViews: 1200000,
  videoCount: 36,
  likesReceived: 84300,
  joinedAt: '2021-03-14',
  location: 'Barcelona, Spain',
  website: 'alexmorgan.dev',
};
