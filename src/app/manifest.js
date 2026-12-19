export default function manifest() {
  return {
    id: '/',
    name: 'Story: your life, written as you live it',
    short_name: 'Story',
    description: 'A journal that asks you a few good questions every day and slowly writes the story of your whole life.',
    start_url: '/today',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#f7f3ea',
    theme_color: '#f7f3ea',
    categories: ['lifestyle', 'productivity'],
    icons: [
      { src: '/icons/192', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/512', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Today’s questions', url: '/today', icons: [{ src: '/icons/192', sizes: '192x192' }] },
      { name: 'Capture a moment', url: '/capture', icons: [{ src: '/icons/192', sizes: '192x192' }] },
      { name: 'Report my day', url: '/report', icons: [{ src: '/icons/192', sizes: '192x192' }] },
      { name: 'Log a dream', url: '/dreams', icons: [{ src: '/icons/192', sizes: '192x192' }] },
    ],
  };
}
