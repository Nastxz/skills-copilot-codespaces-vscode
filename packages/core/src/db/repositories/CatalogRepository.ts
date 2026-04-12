import type { Database } from '../Database.js';
import type { ContentItem } from '../../types/addon.js';

interface RawCatalogRow {
  id: string;
  addon_id: string;
  type: string;
  title: string;
  year: number | null;
  poster_url: string | null;
  backdrop_url: string | null;
  description: string | null;
  genres: string | null;
  rating: number | null;
  duration: number | null;
  tmdb_id: string | null;
  raw_json: string;
  cached_at: number;
}

export class CatalogRepository {
  constructor(private readonly db: Database) {}

  /**
   * Insert or update an item in the catalog cache AND mirror it into the FTS index.
   * Wrapped in a transaction so the cache and FTS index cannot drift.
   */
  upsert(item: ContentItem): void {
    this.db.transaction(() => {
      this.db.handle
        .prepare(
          `INSERT INTO catalog_cache
           (id, addon_id, type, title, year, poster_url, backdrop_url,
            description, genres, rating, duration, raw_json)
           VALUES (@id, @addon_id, @type, @title, @year, @poster_url, @backdrop_url,
                   @description, @genres, @rating, @duration, @raw_json)
           ON CONFLICT(id) DO UPDATE SET
             title = excluded.title,
             year = excluded.year,
             poster_url = excluded.poster_url,
             backdrop_url = excluded.backdrop_url,
             description = excluded.description,
             genres = excluded.genres,
             rating = excluded.rating,
             duration = excluded.duration,
             raw_json = excluded.raw_json,
             cached_at = unixepoch()`,
        )
        .run({
          id: item.id,
          addon_id: item.addonId,
          type: item.type,
          title: item.title,
          year: item.year ?? null,
          poster_url: item.posterUrl ?? null,
          backdrop_url: item.backdropUrl ?? null,
          description: item.description ?? null,
          genres: item.genres ? JSON.stringify(item.genres) : null,
          rating: item.rating ?? null,
          duration: item.duration ?? null,
          raw_json: JSON.stringify(item),
        });

      // Replace FTS row
      this.db.handle.prepare('DELETE FROM catalog_fts WHERE id = ?').run(item.id);
      this.db.handle
        .prepare('INSERT INTO catalog_fts (id, title, description, genres) VALUES (?, ?, ?, ?)')
        .run(
          item.id,
          item.title,
          item.description ?? '',
          item.genres ? item.genres.join(' ') : '',
        );
    });
  }

  findById(id: string): ContentItem | null {
    const row = this.db.handle
      .prepare('SELECT raw_json FROM catalog_cache WHERE id = ?')
      .get(id) as { raw_json: string } | undefined;
    return row ? (JSON.parse(row.raw_json) as ContentItem) : null;
  }

  listByAddon(addonId: string, limit = 50, offset = 0): ContentItem[] {
    const rows = this.db.handle
      .prepare(
        'SELECT raw_json FROM catalog_cache WHERE addon_id = ? ORDER BY cached_at DESC LIMIT ? OFFSET ?',
      )
      .all(addonId, limit, offset) as { raw_json: string }[];
    return rows.map((r) => JSON.parse(r.raw_json) as ContentItem);
  }

  search(query: string, limit = 50): ContentItem[] {
    if (!query.trim()) return [];
    // FTS5 MATCH — sanitize user input by stripping FTS-special characters
    const sanitized = query.replace(/["*():]/g, ' ').trim();
    if (!sanitized) return [];
    const rows = this.db.handle
      .prepare(
        `SELECT cc.raw_json
         FROM catalog_fts f
         JOIN catalog_cache cc ON cc.id = f.id
         WHERE catalog_fts MATCH ?
         ORDER BY bm25(catalog_fts)
         LIMIT ?`,
      )
      .all(`${sanitized}*`, limit) as { raw_json: string }[];
    return rows.map((r) => JSON.parse(r.raw_json) as ContentItem);
  }

  deleteByAddon(addonId: string): void {
    this.db.transaction(() => {
      const ids = this.db.handle
        .prepare('SELECT id FROM catalog_cache WHERE addon_id = ?')
        .all(addonId) as { id: string }[];
      for (const { id } of ids) {
        this.db.handle.prepare('DELETE FROM catalog_fts WHERE id = ?').run(id);
      }
      this.db.handle.prepare('DELETE FROM catalog_cache WHERE addon_id = ?').run(addonId);
    });
  }

  // Exposed for repository tests / debugging
  _raw(id: string): RawCatalogRow | null {
    const row = this.db.handle
      .prepare('SELECT * FROM catalog_cache WHERE id = ?')
      .get(id) as RawCatalogRow | undefined;
    return row ?? null;
  }
}
