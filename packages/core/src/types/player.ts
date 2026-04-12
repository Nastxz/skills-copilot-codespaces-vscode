export type PlaybackState = 'idle' | 'loading' | 'playing' | 'paused' | 'ended' | 'error';

export interface QualityLevel {
  label: string; // "1080p", "720p", "Auto"
  height?: number;
  bitrate?: number;
  index: number;
}

export interface PlayerState {
  state: PlaybackState;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  fullscreen: boolean;
  selectedQuality: number; // index into available qualities (-1 = auto)
  availableQualities: QualityLevel[];
  selectedSubtitle: string | null; // language code
  error: string | null;
}

export const initialPlayerState: PlayerState = {
  state: 'idle',
  currentTime: 0,
  duration: 0,
  volume: 1,
  muted: false,
  fullscreen: false,
  selectedQuality: -1,
  availableQualities: [],
  selectedSubtitle: null,
  error: null,
};
