import { useEffect, useRef } from 'react';
import videojs from 'video.js';
import type Player from 'video.js/dist/types/player';
import Hls from 'hls.js';
import type { Stream } from '@streamvault/core';
import 'video.js/dist/video-js.css';

interface Props {
  stream: Stream;
  onTimeUpdate?: (currentTime: number, duration: number) => void;
  onEnded?: () => void;
}

/**
 * Video.js wrapper that dispatches to the right playback engine based on
 * the Stream.format. HLS gets HLS.js (if the browser doesn't support HLS
 * natively, which is most non-Safari browsers). DASH, direct MP4, and
 * torrent-resolved HTTP URLs all go through the native <video> element.
 */
export function VideoPlayer({ stream, onTimeUpdate, onEnded }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const playerRef = useRef<Player | null>(null);
  const hlsRef = useRef<Hls | null>(null);

  useEffect(() => {
    if (!videoRef.current) return;

    const player = videojs(videoRef.current, {
      controls: true,
      autoplay: true,
      preload: 'auto',
      fluid: true,
      responsive: true,
    });
    playerRef.current = player;

    // Pick the playback strategy based on stream format
    const videoEl = videoRef.current;
    if (stream.format === 'hls') {
      if (videoEl.canPlayType('application/vnd.apple.mpegurl')) {
        player.src({ src: stream.url, type: 'application/vnd.apple.mpegurl' });
      } else if (Hls.isSupported()) {
        const hls = new Hls({ maxBufferLength: 30 });
        hls.loadSource(stream.url);
        hls.attachMedia(videoEl);
        hlsRef.current = hls;
      } else {
        player.error({ code: 4, message: 'HLS not supported in this browser' });
      }
    } else {
      // mp4, mkv (via mp4 MIME hint), dash — let the browser handle it
      player.src({ src: stream.url, type: stream.format === 'dash' ? 'application/dash+xml' : 'video/mp4' });
    }

    const handleTimeUpdate = () => {
      if (onTimeUpdate) onTimeUpdate(player.currentTime() ?? 0, player.duration() ?? 0);
    };
    const handleEnded = () => onEnded?.();

    player.on('timeupdate', handleTimeUpdate);
    player.on('ended', handleEnded);

    return () => {
      player.off('timeupdate', handleTimeUpdate);
      player.off('ended', handleEnded);
      hlsRef.current?.destroy();
      hlsRef.current = null;
      player.dispose();
      playerRef.current = null;
    };
  }, [stream, onTimeUpdate, onEnded]);

  return (
    <div className="w-full h-full bg-black">
      <div data-vjs-player>
        <video ref={videoRef} className="video-js vjs-big-play-centered" />
      </div>
    </div>
  );
}
