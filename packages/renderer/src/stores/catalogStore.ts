import { create } from 'zustand';
import type { ContentItem } from '@streamvault/core';
import { catalogApi, type CatalogRow } from '../api/catalog.js';

interface CatalogState {
  rows: CatalogRow[];
  featured: ContentItem[];
  loading: boolean;
  error: string | null;
  fetchHome: () => Promise<void>;
  search: (query: string) => Promise<ContentItem[]>;
}

export const useCatalogStore = create<CatalogState>((set) => ({
  rows: [],
  featured: [],
  loading: false,
  error: null,

  async fetchHome() {
    set({ loading: true, error: null });
    try {
      const [{ rows }, { items: featured }] = await Promise.all([
        catalogApi.getRows(),
        catalogApi.getFeatured(),
      ]);
      set({ rows, featured, loading: false });
    } catch (err) {
      set({ error: (err as Error).message, loading: false });
    }
  },

  async search(query) {
    try {
      const { items } = await catalogApi.search(query);
      return items;
    } catch (err) {
      set({ error: (err as Error).message });
      return [];
    }
  },
}));
