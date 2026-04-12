import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import type { Stream } from '@streamvault/core';
import { catalogApi } from '../api/catalog.js';
import { userApi } from '../api/user.js';
import { VideoPlayer } from '../components/player/VideoPlayer.js';
import { useUserStore } from '../stores/userStore.js';

export function WatchPage() {
  const { addonId, contentId } = useParams<{ addonId: string; contentId: string }>();
  const navigate = useNavigate();
  const { activeProfile } = useUserStore();
  const [stream, setStream] = useState<Stream | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!addonId || !contentId) return;
    catalogApi
      .getStreams(addonId, contentId)
      .then(({ streams }) => {
        if (streams.length === 0) {
          setError('No playable streams returned');
          return;
        }
        // Pick the first stream — a real implementation would pick by quality
        setStream(streams[0]!);
      })
      .catch((err) => setError((err as Error).message));
  }, [addonId, contentId]);

  function handleTimeUpdate(position: number, duration: number) {
    if (!activeProfile || !addonId || !contentId) return;
    // Save progress every ~10s by checking modulo
    if (Math.floor(position) % 10 !== 0) return;
    void userApi
      .saveProgress(activeProfile.id, {
        contentId,
        addonId,
        position,
        duration,
        completed: duration > 0 && position >= duration * 0.9,
      })
      .catch(() => {
        // Progress saves are best-effort
      });
  }

  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col">
      <button
        onClick={() => navigate(-1)}
        className="absolute top-4 right-4 z-10 p-3 rounded-full bg-black/60 hover:bg-black/80"
        aria-label="Close player"
      >
        <X size={24} />
      </button>

      <div className="flex-1 flex items-center justify-center">
        {error && (
          <div className="text-center">
            <p className="text-xl mb-2">Playback failed</p>
            <p className="text-sv-muted">{error}</p>
          </div>
        )}
        {!error && !stream && <p className="text-sv-muted">Resolving stream…</p>}
        {stream && <VideoPlayer stream={stream} onTimeUpdate={handleTimeUpdate} />}
      </div>
    </div>
  );
}
