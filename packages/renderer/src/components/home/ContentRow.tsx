import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ContentItem } from '@streamvault/core';
import { ContentCard } from './ContentCard.js';

interface Props {
  title: string;
  items: ContentItem[];
}

export function ContentRow({ title, items }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollBy = (delta: number) => {
    scrollRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  if (items.length === 0) return null;

  return (
    <section className="mb-8 group/row">
      <h2 className="text-xl font-semibold mb-3 px-8">{title}</h2>
      <div className="relative">
        <button
          onClick={() => scrollBy(-800)}
          className="absolute left-0 top-0 bottom-0 z-10 px-4 bg-gradient-to-r from-black/80 to-transparent opacity-0 group-hover/row:opacity-100 transition-opacity"
          aria-label="Scroll left"
        >
          <ChevronLeft size={32} />
        </button>

        <div ref={scrollRef} className="flex gap-3 overflow-x-auto scrollbar-hide px-8 pb-2">
          {items.map((item) => (
            <ContentCard key={item.id} item={item} />
          ))}
        </div>

        <button
          onClick={() => scrollBy(800)}
          className="absolute right-0 top-0 bottom-0 z-10 px-4 bg-gradient-to-l from-black/80 to-transparent opacity-0 group-hover/row:opacity-100 transition-opacity"
          aria-label="Scroll right"
        >
          <ChevronRight size={32} />
        </button>
      </div>
    </section>
  );
}
