export interface UserProfile {
  id: string;
  name: string;
  avatar?: string;
  isKidsProfile: boolean;
  language: string; // BCP-47 tag
  createdAt: number; // unix timestamp
}

export interface UserPreferences {
  autoplayNext: boolean;
  defaultQuality: 'auto' | '1080p' | '720p' | '480p';
  defaultSubtitleLanguage: string | null;
  tvModeOverride: boolean | null; // null = auto-detect
  /** When true, the app never queries the internet for metadata */
  offlineMode: boolean;
}

export const defaultPreferences: UserPreferences = {
  autoplayNext: true,
  defaultQuality: 'auto',
  defaultSubtitleLanguage: null,
  tvModeOverride: null,
  offlineMode: false,
};
