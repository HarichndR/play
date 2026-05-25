export const SPORTS = ['pickleball', 'badminton', 'box_cricket', 'volleyball'] as const;

export const SPORT_LABELS: Record<string, string> = {
  pickleball: 'Pickleball',
  badminton: 'Badminton',
  box_cricket: 'Box Cricket',
  volleyball: 'Volleyball',
};

export const SKILL_LEVELS = ['beginner', 'intermediate', 'advanced', 'pro'] as const;

export const SKILL_LABELS: Record<string, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
  pro: 'Pro',
};

export const SKILL_STYLES: Record<string, { bg: string; color: string }> = {
  beginner: { bg: 'rgba(34, 197, 94, 0.12)', color: '#16a34a' },
  intermediate: { bg: 'rgba(59, 130, 246, 0.12)', color: '#2563eb' },
  advanced: { bg: 'rgba(234, 179, 8, 0.12)', color: '#ca8a04' },
  pro: { bg: 'rgba(168, 85, 247, 0.12)', color: '#9333ea' },
};

export const STAR_LABELS = ['', 'Needs practice', 'Developing', 'Solid player', 'Strong player', 'Elite'];

export const BOOKING_STATUSES = ['pending', 'confirmed', 'cancelled', 'completed'] as const;

export const PAGINATION = {
  DESKTOP_LIMIT: 30,
  MOBILE_LIMIT: 10,
} as const;

export const STAFF_PERMISSIONS = [
  { key: 'manage_venues', label: 'Manage Venues' },
  { key: 'manage_bookings', label: 'Manage Bookings' },
  { key: 'manage_users', label: 'Manage Users' },
  { key: 'manage_events', label: 'Manage Events' },
  { key: 'manage_gallery', label: 'Manage Gallery' },
  { key: 'view_analytics', label: 'View Analytics' },
  { key: 'manage_cities', label: 'Manage Cities' },
  { key: 'manage_sports', label: 'Manage Sports' },
] as const;
