// TorBox add-on
// TorBox is a cloud debrid/torrent service — users submit a magnet, TorBox
// downloads it on their servers, and returns a direct HTTPS URL. This means
// no local torrent client is needed, no P2P traffic on the device, and the
// stream is just a normal HTTPS .mp4/.mkv that plays on Fire TV Stick, Android
// TV, mobile, and desktop equally well.
//
// Required permission: `network` only.
// API docs: https://api-docs.torbox.app

const BASE_URL = 'https://api.torbox.app/v1/api';
const POLL_INTERVAL_MS = 2000;
const POLL_TIMEOUT_MS = 60_000;

let _apiKey = '';
let _preferCached = true;
let _minSeeders = 5;

function authHeaders() {
  return {
    Authorization: `Bearer ${_apiKey}`,
    'Content-Type': 'application/json',
  };
}

async function torboxFetch(path, init = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: { ...authHeaders(), ...(init.headers || {}) },
  });
  if (!res.ok) {
    throw new Error(`TorBox ${path} returned HTTP ${res.status}`);
  }
  const body = await res.json();
  if (body && body.success === false) {
    throw new Error(`TorBox error: ${body.detail || body.error || 'unknown'}`);
  }
  return body;
}

/**
 * Submit a magnet link to TorBox and wait for it to be cached + ready.
 * Returns the torrent ID and the best (largest) video file ID.
 */
async function createTorrent(magnet) {
  // TorBox's createtorrent endpoint expects form-encoded data, not JSON.
  const form = new URLSearchParams();
  form.append('magnet', magnet);
  form.append('seed', '1');
  form.append('allow_zip', 'false');
  if (_preferCached) form.append('as_queued', 'false');

  const res = await fetch(`${BASE_URL}/torrents/createtorrent`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${_apiKey}` },
    body: form,
  });
  if (!res.ok) throw new Error(`TorBox createtorrent HTTP ${res.status}`);
  const body = await res.json();
  if (!body.success || !body.data) {
    throw new Error(`TorBox: ${body.detail || 'failed to create torrent'}`);
  }
  return body.data; // { torrent_id, hash, ... }
}

/**
 * Poll /torrents/mylist until the torrent is downloaded and ready.
 * Cached torrents are usually ready on the first poll.
 */
async function waitForReady(torrentId) {
  const deadline = Date.now() + POLL_TIMEOUT_MS;
  while (Date.now() < deadline) {
    const body = await torboxFetch(`/torrents/mylist?bypass_cache=true&id=${torrentId}`);
    const list = body.data || [];
    const torrent = Array.isArray(list) ? list.find((t) => t.id === torrentId) : list;
    if (torrent && torrent.download_finished) {
      return torrent;
    }
    if (torrent && torrent.download_state === 'error') {
      throw new Error(`TorBox download error: ${torrent.error || 'unknown'}`);
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }
  throw new Error('TorBox torrent did not become ready within 60 seconds');
}

/**
 * Pick the largest playable video file from a TorBox torrent and request
 * a direct streaming URL for it.
 */
async function requestDownloadLink(torrent) {
  const videoFiles = (torrent.files || []).filter((f) =>
    /\.(mp4|mkv|avi|mov|webm|m4v)$/i.test(f.name),
  );
  if (videoFiles.length === 0) {
    throw new Error('no video files in torrent');
  }
  videoFiles.sort((a, b) => (b.size || 0) - (a.size || 0));
  const largest = videoFiles[0];

  const url = `${BASE_URL}/torrents/requestdl?token=${encodeURIComponent(_apiKey)}&torrent_id=${torrent.id}&file_id=${largest.id}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`TorBox requestdl HTTP ${res.status}`);
  const body = await res.json();
  if (!body.success || !body.data) {
    throw new Error(`TorBox: ${body.detail || 'failed to get download link'}`);
  }
  return {
    streamUrl: body.data,
    fileName: largest.name,
    fileSize: largest.size,
  };
}

/** Parse quality tag (e.g. "2160p", "1080p") from a filename. */
function parseQuality(name) {
  const match = /\b(2160p|1440p|1080p|720p|480p|360p)\b/i.exec(name || '');
  return match ? match[1].toLowerCase() : 'Unknown';
}

export default {
  async initialize(config) {
    _apiKey = String(config.apiKey || '').trim();
    _preferCached = config.preferCached !== false;
    _minSeeders = Number.parseInt(String(config.minSeeders || '5'), 10) || 5;
    if (!_apiKey) {
      throw new Error('TorBox API key is required. Get one at torbox.app → Settings → API.');
    }
    // Validate the key by fetching the user profile
    try {
      await torboxFetch('/user/me');
    } catch (err) {
      throw new Error(`TorBox API key validation failed: ${err.message}`);
    }
  },

  async getCatalog() {
    // Show the user's recently added TorBox torrents as a catalog row.
    // This lets users re-watch things they've already downloaded.
    try {
      const body = await torboxFetch('/torrents/mylist');
      const list = body.data || [];
      const items = list
        .filter((t) => t.download_finished)
        .slice(0, 30)
        .map((t) => ({
          id: `torbox:${t.hash}`,
          type: 'movie',
          title: t.name || 'Untitled',
          description: `${(t.size / 1_000_000_000).toFixed(1)} GB · ${parseQuality(t.name)}`,
          addonId: 'com.streamvault.torbox',
        }));
      return { items, hasNextPage: false };
    } catch {
      return { items: [], hasNextPage: false };
    }
  },

  async getStreams(id) {
    // id can be either "torbox:<hash>" for existing torrents or
    // "torbox:magnet:?xt=urn:btih:..." for freshly discovered magnets.
    const raw = String(id).replace(/^torbox:/, '');
    let magnet;
    if (raw.startsWith('magnet:')) {
      magnet = raw;
    } else {
      // Hash-only — construct a magnet URI
      magnet = `magnet:?xt=urn:btih:${raw}`;
    }

    const createdTorrent = await createTorrent(magnet);
    const torrent = await waitForReady(createdTorrent.torrent_id);
    const { streamUrl, fileName } = await requestDownloadLink(torrent);

    return [
      {
        url: streamUrl,
        quality: parseQuality(fileName),
        format: 'mp4', // TorBox streams are direct HTTPS, Video.js handles MP4/MKV
      },
    ];
  },

  async search(query) {
    // TorBox exposes a /torrents/search endpoint that aggregates indexers.
    // If the endpoint isn't available on the user's plan, silently return [].
    try {
      const body = await torboxFetch(
        `/torrents/search?query=${encodeURIComponent(query)}&search_user_cached=1`,
      );
      const list = body.data || [];
      return list
        .filter((t) => (t.seeders || 0) >= _minSeeders)
        .slice(0, 20)
        .map((t) => ({
          id: `torbox:${t.hash}`,
          type: 'movie',
          title: t.name || t.title || 'Untitled',
          description: `${t.seeders || 0} seeders · ${((t.size || 0) / 1_000_000_000).toFixed(1)} GB · ${parseQuality(t.name)}${t.cached ? ' · CACHED' : ''}`,
          addonId: 'com.streamvault.torbox',
        }));
    } catch {
      return [];
    }
  },
};
