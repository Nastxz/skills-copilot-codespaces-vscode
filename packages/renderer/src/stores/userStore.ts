import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserProfile } from '@streamvault/core';

interface UserState {
  activeProfile: UserProfile | null;
  profiles: UserProfile[];
  tvMode: boolean;
  setActiveProfile: (profile: UserProfile | null) => void;
  setProfiles: (profiles: UserProfile[]) => void;
  setTvMode: (tv: boolean) => void;
}

function detectTvMode(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.streamvault?.isTV) return true;
  const ua = navigator.userAgent;
  // Android TV, Fire TV (AFTxxxx), WebOS, Tizen TV
  if (/Android TV|AFT[A-Z]{2,4}|WebOS|Tizen|SMART-TV/i.test(ua)) return true;
  // Coarse pointer with no mouse is a strong TV signal
  if (window.matchMedia('(pointer: none)').matches) return true;
  return false;
}

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      activeProfile: null,
      profiles: [],
      tvMode: detectTvMode(),
      setActiveProfile: (profile) => set({ activeProfile: profile }),
      setProfiles: (profiles) => set({ profiles }),
      setTvMode: (tvMode) => set({ tvMode }),
    }),
    {
      name: 'streamvault-user',
      partialize: (state) => ({ activeProfile: state.activeProfile }),
    },
  ),
);
