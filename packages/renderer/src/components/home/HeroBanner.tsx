import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Info } from 'lucide-react';
import type { ContentItem } from '@streamvault/core';

interface Props {
  items: ContentItem[];
}

/**
 * Auto-rotating hero banner inspired by the Netflix home page. Cycles through
 * featured items every 8 seconds with a crossfade. Two CTAs: Play and More Info.
 */
export function HeroBanner({ items }: Props) {
  const [index, setIndex] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    if (items.length <= 1) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % items.length), 8000);
    return () => clearInterval(timer);
  }, [items.length]);

  if (items.length === 0) {
    return (
      <div className="h-[56vw] max-h-[720px] min-h-[360px] bg-gradient-to-b from-sv-elevated to-sv-bg flex items-center px-16">
        <div>
          <h1 className="text-5xl font-black mb-4">Welcome to StreamVault</h1>
          <p className="text-sv-muted max-w-xl">
            Install an add-on from Settings to start browsing movies, TV shows, and live channels.
          </p>
        </div>
      </div>
    );
  }

  const current = items[index]!;

  return (
    <div className="relative h-[56vw] max-h-[720px] min-h-[360px] overflow-hidden">
      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8 }}
          className="absolute inset-0"
        >
          {current.backdropUrl && (
            <img
              src={current.backdropUrl}
              alt=""
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-black via-black/60 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-sv-bg via-transparent to-transparent" />
        </motion.div>
      </AnimatePresence>

      <div className="relative z-10 h-full flex flex-col justify-end pb-24 px-16 max-w-3xl">
        <motion.div
          key={`text-${current.id}`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <h1 className="text-5xl md:text-6xl font-black mb-4 drop-shadow-lg">{current.title}</h1>
          {current.description && (
            <p className="text-lg text-white/90 mb-6 line-clamp-3 max-w-xl">{current.description}</p>
          )}
          <div className="flex gap-3">
            <button
              onClick={() =>
                navigate(
                  `/watch/${encodeURIComponent(current.addonId)}/${encodeURIComponent(current.id)}`,
                )
              }
              className="flex items-center gap-2 bg-white text-black font-semibold px-6 py-2.5 rounded hover:bg-white/90"
            >
              <Play size={20} fill="currentColor" /> Play
            </button>
            <button
              onClick={() =>
                navigate(
                  `/title/${encodeURIComponent(current.addonId)}/${encodeURIComponent(current.id)}`,
                )
              }
              className="flex items-center gap-2 bg-white/20 backdrop-blur text-white font-semibold px-6 py-2.5 rounded hover:bg-white/30"
            >
              <Info size={20} /> More Info
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
