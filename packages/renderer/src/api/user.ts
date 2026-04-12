import type { UserProfile, ContentItem } from '@streamvault/core';
import { api } from './client.js';

export const userApi = {
  listProfiles: () => api.get<{ profiles: UserProfile[] }>('/api/profiles'),
  createProfile: (name: string, avatar?: string) =>
    api.post<{ profile: UserProfile }>('/api/profiles', { name, avatar }),
  deleteProfile: (id: string) => api.delete<{ status: string }>(`/api/profiles/${id}`),

  getHistory: (profileId: string) =>
    api.get<{ history: Array<{ content_id: string; position: number; duration: number | null }> }>(
      `/api/profiles/${profileId}/history`,
    ),
  saveProgress: (
    profileId: string,
    payload: {
      contentId: string;
      addonId: string;
      position: number;
      duration?: number;
      completed?: boolean;
    },
  ) => api.post<{ status: string }>(`/api/profiles/${profileId}/progress`, payload),

  getWatchlist: (profileId: string) =>
    api.get<{ items: ContentItem[] }>(`/api/profiles/${profileId}/watchlist`),
  addToWatchlist: (profileId: string, contentId: string) =>
    api.post<{ status: string }>(`/api/profiles/${profileId}/watchlist`, { contentId }),
  removeFromWatchlist: (profileId: string, contentId: string) =>
    api.delete<{ status: string }>(
      `/api/profiles/${profileId}/watchlist/${encodeURIComponent(contentId)}`,
    ),
};
