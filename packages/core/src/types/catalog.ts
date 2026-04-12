import type { ContentItem, SubtitleTrack } from './addon.js';

export type { ContentItem, SubtitleTrack };

export interface Movie extends ContentItem {
  type: 'movie';
  tmdbId?: string;
  imdbId?: string;
  director?: string;
  cast?: string[];
  country?: string;
  language?: string;
}

export interface Series extends ContentItem {
  type: 'series';
  tmdbId?: string;
  totalSeasons?: number;
  totalEpisodes?: number;
  status?: 'ongoing' | 'ended' | 'cancelled';
}

export interface Episode extends ContentItem {
  type: 'episode';
  seriesId: string;
  season: number;
  episode: number;
  airDate?: string;
  thumbnailUrl?: string;
}

export interface WatchProgress {
  contentId: string;
  profileId: string;
  position: number; // seconds watched
  duration?: number;
  completed: boolean;
  watchedAt: number; // unix timestamp
}
