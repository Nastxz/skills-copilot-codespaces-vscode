import { randomUUID } from 'node:crypto';
import type { Database } from '../Database.js';
import type { UserProfile, UserPreferences } from '../../types/user.js';
import { defaultPreferences } from '../../types/user.js';

interface RawProfileRow {
  id: string;
  name: string;
  avatar: string | null;
  is_kids_profile: number;
  language: string;
  preferences_json: string;
  created_at: number;
}

interface RawHistoryRow {
  profile_id: string;
  content_id: string;
  addon_id: string;
  position: number;
  duration: number | null;
  completed: number;
  watched_at: number;
}

export class UserRepository {
  constructor(private readonly db: Database) {}

  // ─── Profiles ────────────────────────────────────────────────────────────

  createProfile(input: { name: string; avatar?: string; isKidsProfile?: boolean; language?: string }): UserProfile {
    const id = randomUUID();
    const language = input.language ?? 'en';
    this.db.handle
      .prepare(
        `INSERT INTO profiles (id, name, avatar, is_kids_profile, language, preferences_json)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(
        id,
        input.name,
        input.avatar ?? null,
        input.isKidsProfile ? 1 : 0,
        language,
        JSON.stringify(defaultPreferences),
      );
    return {
      id,
      name: input.name,
      ...(input.avatar !== undefined ? { avatar: input.avatar } : {}),
      isKidsProfile: input.isKidsProfile ?? false,
      language,
      createdAt: Math.floor(Date.now() / 1000),
    };
  }

  listProfiles(): UserProfile[] {
    const rows = this.db.handle
      .prepare('SELECT * FROM profiles ORDER BY created_at ASC')
      .all() as RawProfileRow[];
    return rows.map((r) => this.hydrateProfile(r));
  }

  findProfile(id: string): UserProfile | null {
    const row = this.db.handle
      .prepare('SELECT * FROM profiles WHERE id = ?')
      .get(id) as RawProfileRow | undefined;
    return row ? this.hydrateProfile(row) : null;
  }

  getPreferences(profileId: string): UserPreferences {
    const row = this.db.handle
      .prepare('SELECT preferences_json FROM profiles WHERE id = ?')
      .get(profileId) as { preferences_json: string } | undefined;
    if (!row) return defaultPreferences;
    return { ...defaultPreferences, ...(JSON.parse(row.preferences_json) as Partial<UserPreferences>) };
  }

  setPreferences(profileId: string, prefs: UserPreferences): void {
    this.db.handle
      .prepare('UPDATE profiles SET preferences_json = ? WHERE id = ?')
      .run(JSON.stringify(prefs), profileId);
  }

  deleteProfile(id: string): void {
    this.db.handle.prepare('DELETE FROM profiles WHERE id = ?').run(id);
  }

  // ─── Watch history ───────────────────────────────────────────────────────

  saveProgress(input: {
    profileId: string;
    contentId: string;
    addonId: string;
    position: number;
    duration?: number;
    completed?: boolean;
  }): void {
    this.db.handle
      .prepare(
        `INSERT INTO watch_history
         (profile_id, content_id, addon_id, position, duration, completed, watched_at)
         VALUES (?, ?, ?, ?, ?, ?, unixepoch())
         ON CONFLICT(profile_id, content_id) DO UPDATE SET
           position = excluded.position,
           duration = excluded.duration,
           completed = excluded.completed,
           watched_at = unixepoch()`,
      )
      .run(
        input.profileId,
        input.contentId,
        input.addonId,
        Math.floor(input.position),
        input.duration ? Math.floor(input.duration) : null,
        input.completed ? 1 : 0,
      );
  }

  getHistory(profileId: string, limit = 50): RawHistoryRow[] {
    return this.db.handle
      .prepare(
        'SELECT * FROM watch_history WHERE profile_id = ? ORDER BY watched_at DESC LIMIT ?',
      )
      .all(profileId, limit) as RawHistoryRow[];
  }

  getProgress(profileId: string, contentId: string): RawHistoryRow | null {
    const row = this.db.handle
      .prepare('SELECT * FROM watch_history WHERE profile_id = ? AND content_id = ?')
      .get(profileId, contentId) as RawHistoryRow | undefined;
    return row ?? null;
  }

  // ─── Watchlist ───────────────────────────────────────────────────────────

  addToWatchlist(profileId: string, contentId: string): void {
    this.db.handle
      .prepare('INSERT OR IGNORE INTO watchlist (profile_id, content_id) VALUES (?, ?)')
      .run(profileId, contentId);
  }

  removeFromWatchlist(profileId: string, contentId: string): void {
    this.db.handle
      .prepare('DELETE FROM watchlist WHERE profile_id = ? AND content_id = ?')
      .run(profileId, contentId);
  }

  getWatchlist(profileId: string): string[] {
    const rows = this.db.handle
      .prepare('SELECT content_id FROM watchlist WHERE profile_id = ? ORDER BY added_at DESC')
      .all(profileId) as { content_id: string }[];
    return rows.map((r) => r.content_id);
  }

  private hydrateProfile(row: RawProfileRow): UserProfile {
    return {
      id: row.id,
      name: row.name,
      ...(row.avatar !== null ? { avatar: row.avatar } : {}),
      isKidsProfile: Boolean(row.is_kids_profile),
      language: row.language,
      createdAt: row.created_at,
    };
  }
}
