// Sample catalog add-on — loaded by AddonSandbox.
// The top-level `export default` syntax is rewritten by AddonSandbox to
// `module.exports.default = ...` so this file must not use any import statements.

const CATALOG = [
  {
    id: 'sample:night-of-the-living-dead',
    type: 'movie',
    title: 'Night of the Living Dead',
    year: 1968,
    posterUrl:
      'https://archive.org/download/night_of_the_living_dead/format=Thumbnail',
    backdropUrl:
      'https://archive.org/download/night_of_the_living_dead/format=Thumbnail',
    description:
      "Barbra and Johnny visit their father's grave in rural Pennsylvania when they are suddenly set upon by zombies. Public domain classic.",
    genres: ['Horror', 'Classic'],
    rating: 7.8,
    duration: 5760,
    addonId: 'com.streamvault.sample',
  },
  {
    id: 'sample:house-on-haunted-hill',
    type: 'movie',
    title: 'House on Haunted Hill',
    year: 1959,
    posterUrl: 'https://archive.org/services/img/HouseOnHauntedHill',
    backdropUrl: 'https://archive.org/services/img/HouseOnHauntedHill',
    description:
      'An eccentric millionaire offers five strangers $10,000 each to spend the night in a haunted house.',
    genres: ['Horror', 'Classic'],
    rating: 6.9,
    duration: 4560,
    addonId: 'com.streamvault.sample',
  },
  {
    id: 'sample:big-buck-bunny',
    type: 'movie',
    title: 'Big Buck Bunny',
    year: 2008,
    posterUrl: 'https://peach.blender.org/wp-content/uploads/bbb-splash.png',
    backdropUrl: 'https://peach.blender.org/wp-content/uploads/bbb-splash.png',
    description:
      'A gentle giant rabbit takes revenge on three bullies. Open-source animated short film from the Blender Foundation.',
    genres: ['Animation', 'Family', 'Short'],
    rating: 7.3,
    duration: 596,
    addonId: 'com.streamvault.sample',
  },
  {
    id: 'sample:sintel',
    type: 'movie',
    title: 'Sintel',
    year: 2010,
    posterUrl: 'https://durian.blender.org/wp-content/uploads/2010/06/sintel_poster.jpg',
    backdropUrl: 'https://durian.blender.org/wp-content/uploads/2010/06/sintel_poster.jpg',
    description:
      "A lonely young woman befriends a baby dragon in this 15-minute Blender Foundation short.",
    genres: ['Animation', 'Fantasy'],
    rating: 7.9,
    duration: 888,
    addonId: 'com.streamvault.sample',
  },
];

// Known public-domain/open stream URLs for each item
const STREAMS = {
  'sample:night-of-the-living-dead': [
    {
      url: 'https://archive.org/download/night_of_the_living_dead/night_of_the_living_dead_512kb.mp4',
      quality: 'SD',
      format: 'mp4',
    },
  ],
  'sample:house-on-haunted-hill': [
    {
      url: 'https://archive.org/download/HouseOnHauntedHill/HouseOnHauntedHill.mp4',
      quality: 'SD',
      format: 'mp4',
    },
  ],
  'sample:big-buck-bunny': [
    {
      url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
      quality: '720p',
      format: 'mp4',
    },
  ],
  'sample:sintel': [
    {
      url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
      quality: '720p',
      format: 'mp4',
    },
  ],
};

export default {
  async initialize() {
    // no-op — no config or external state
  },

  async getCatalog() {
    return {
      items: CATALOG,
      hasNextPage: false,
    };
  },

  async getStreams(id) {
    const streams = STREAMS[id];
    if (!streams) return [];
    return streams;
  },

  async search(query) {
    const q = query.toLowerCase();
    return CATALOG.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        (item.description && item.description.toLowerCase().includes(q)),
    );
  },
};
