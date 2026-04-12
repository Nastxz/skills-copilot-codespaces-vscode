// YouTube add-on
// Uses the RSS feed for channel browsing (no API key required) and yt-dlp for
// stream URL resolution (requires yt-dlp installed; the `shell` permission
// unlocks the __ytdlp sandbox bridge).

let _featuredChannels = [];

async function fetchChannelVideos(channelId) {
  // YouTube publishes RSS feeds for every channel — no API key needed.
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`);
  if (!res.ok) throw new Error(`channel ${channelId} feed fetch failed`);
  const xml = await res.text();

  // Minimal XML parse — RSS entries are predictable. A real implementation
  // would use a proper parser, but we avoid adding dependencies to the sandbox.
  const entries = [];
  const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
  let match;
  while ((match = entryRegex.exec(xml)) !== null) {
    const entry = match[1];
    const id = /<yt:videoId>([^<]+)<\/yt:videoId>/.exec(entry)?.[1];
    const title = /<title>([^<]+)<\/title>/.exec(entry)?.[1];
    const thumb = /<media:thumbnail url="([^"]+)"/.exec(entry)?.[1];
    const desc = /<media:description>([^<]*)<\/media:description>/.exec(entry)?.[1];
    const published = /<published>([^<]+)<\/published>/.exec(entry)?.[1];
    if (!id || !title) continue;
    entries.push({
      id: `youtube:${id}`,
      type: 'movie',
      title,
      posterUrl: thumb,
      backdropUrl: thumb,
      description: desc,
      year: published ? new Date(published).getFullYear() : undefined,
      addonId: 'com.streamvault.youtube',
    });
  }
  return entries;
}

export default {
  async initialize(config) {
    const raw = String(config.featuredChannels || '');
    _featuredChannels = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  },

  async getCatalog() {
    if (_featuredChannels.length === 0) {
      return { items: [], hasNextPage: false };
    }
    const results = await Promise.allSettled(_featuredChannels.map(fetchChannelVideos));
    const items = [];
    for (const r of results) {
      if (r.status === 'fulfilled') items.push(...r.value);
    }
    return { items: items.slice(0, 30), hasNextPage: false };
  },

  async getStreams(id) {
    // id = "youtube:VIDEO_ID"
    const videoId = String(id).replace(/^youtube:/, '');
    if (!videoId) return [];
    const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;

    // __ytdlp is injected by AddonSandbox when the `shell` permission is granted.
    // It returns one JSON object per line of yt-dlp stdout.
    const results = await __ytdlp(videoUrl, ['--dump-json', '-f', 'best[ext=mp4]/best']);
    if (!Array.isArray(results) || results.length === 0) return [];

    const info = results[0];
    if (!info || !info.url) return [];

    return [
      {
        url: info.url,
        quality: info.format_note || (info.height ? `${info.height}p` : 'Auto'),
        format: info.protocol && info.protocol.includes('m3u8') ? 'hls' : 'mp4',
        headers: info.http_headers || undefined,
      },
    ];
  },

  async search(query) {
    // ytsearch10:<query> tells yt-dlp to run a search and return 10 results.
    const results = await __ytdlp(`ytsearch10:${query}`, [
      '--dump-json',
      '--flat-playlist',
      '--skip-download',
    ]);
    return (Array.isArray(results) ? results : [])
      .filter((r) => r && r.id)
      .map((r) => ({
        id: `youtube:${r.id}`,
        type: 'movie',
        title: r.title || 'Untitled',
        posterUrl: r.thumbnail || undefined,
        description: r.description || undefined,
        duration: r.duration || undefined,
        addonId: 'com.streamvault.youtube',
      }));
  },
};
