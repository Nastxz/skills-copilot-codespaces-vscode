import type { ContentItem, Stream } from '@streamvault/core';
import { api } from './client.js';

export interface CatalogRow {
  addonId: string;
  addonName: string;
  items: ContentItem[];
}

export const catalogApi = {
  getRows: () => api.get<{ rows: CatalogRow[] }>('/api/catalog'),

  getFeatured: () => api.get<{ items: ContentItem[] }>('/api/catalog/featured'),

  getById: (id: string) => api.get<ContentItem>(`/api/catalog/${encodeURIComponent(id)}`),

  search: (query: string) =>
    api.get<{ items: ContentItem[] }>(`/api/search?q=${encodeURIComponent(query)}`),

  getStreams: (addonId: string, contentId: string) =>
    api.get<{ streams: Stream[] }>(
      `/api/streams/${encodeURIComponent(addonId)}/${encodeURIComponent(contentId)}`,
    ),

  getLiveChannels: () => api.get<{ channels: Array<{ id: string; name: string; logoUrl?: string; streamUrl: string; addonId: string }> }>('/api/live'),
};
