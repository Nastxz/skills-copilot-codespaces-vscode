/**
 * Core add-on type system. Every other module in StreamVault is typed against these interfaces.
 * An add-on ships a manifest.json + index.js and implements AddonAPI as its default export.
 */

export type AddonCapability =
  | 'catalog' // provides browsable content rows
  | 'stream' // resolves a playback URL for a content item
  | 'search' // implements full-text search across its catalog
  | 'metadata' // enriches ContentItem metadata
  | 'live' // provides live TV channel list
  | 'subtitle'; // provides subtitle tracks for a playing item

export type AddonPermission =
  | 'network' // can make outbound HTTP requests via fetch
  | 'torrent' // can use the __webtorrent bridge
  | 'shell'; // can spawn child processes via __ytdlp bridge

export interface AddonConfigSchema {
  key: string;
  label: string;
  type: 'text' | 'password' | 'boolean' | 'select';
  defaultValue?: string | boolean;
  /** Only for type 'select' */
  options?: string[];
  required?: boolean;
}

export interface AddonManifest {
  /** Unique reverse-DNS identifier, e.g. "com.streamvault.youtube" */
  id: string;
  name: string;
  /** Semver string */
  version: string;
  description: string;
  author: string;
  homepage?: string;
  /** Path relative to the add-on directory */
  logo?: string;
  capabilities: AddonCapability[];
  permissions: AddonPermission[];
  config?: AddonConfigSchema[];
  /** Minimum StreamVault version required */
  minAppVersion: string;
}

// ─── Content types passed between addon and app ──────────────────────────────

export type ContentType = 'movie' | 'series' | 'episode' | 'live';

export interface ContentItem {
  /** Add-on-namespaced ID, e.g. "youtube:dQw4w9WgXcQ" */
  id: string;
  type: ContentType;
  title: string;
  year?: number;
  posterUrl?: string;
  backdropUrl?: string;
  description?: string;
  genres?: string[];
  /** 0–10 rating scale */
  rating?: number;
  /** Duration in seconds */
  duration?: number;
  /** Which add-on owns this item */
  addonId: string;
}

export interface Stream {
  url: string;
  quality?: string; // e.g. "1080p", "720p", "Auto"
  format: 'hls' | 'dash' | 'mp4' | 'torrent' | 'magnet';
  headers?: Record<string, string>;
  subtitles?: SubtitleTrack[];
}

export interface SubtitleTrack {
  /** BCP-47 language tag, e.g. "en", "fr-CA" */
  language: string;
  label: string;
  url: string;
  format: 'vtt' | 'srt' | 'ass';
}

export interface LiveChannel {
  id: string;
  name: string;
  logoUrl?: string;
  /** Direct HLS URL */
  streamUrl: string;
  /** XMLTV EPG URL */
  epg?: string;
}

export interface CatalogOptions {
  genre?: string;
  sort?: 'popular' | 'new' | 'alphabetical';
  page?: number;
  pageSize?: number;
}

export interface CatalogResult {
  items: ContentItem[];
  totalCount?: number;
  hasNextPage: boolean;
}

export interface SearchOptions {
  type?: ContentType;
  page?: number;
}

// ─── The interface every add-on's index.js must implement ────────────────────

export interface AddonAPI {
  manifest: AddonManifest;
  /** Called once after load; receives persisted user config values */
  initialize(config: Record<string, string | boolean>): Promise<void>;
  /** Returns catalog rows (home screen carousels) */
  getCatalog?(options: CatalogOptions): Promise<CatalogResult>;
  /** Resolves one or more stream URLs for a content item */
  getStreams?(id: string, type: ContentType): Promise<Stream[]>;
  /** Full-text search across the add-on's catalog */
  search?(query: string, options: SearchOptions): Promise<ContentItem[]>;
  /** Returns the live channel list */
  getLiveChannels?(): Promise<LiveChannel[]>;
  /** Returns subtitle tracks for a playing item */
  getSubtitles?(id: string): Promise<SubtitleTrack[]>;
}
