import type { MetadataRoute } from 'next';

// Lets people add Thin Ice to their phone's home screen. Once added, it shows up
// in the phone's Share menu, so a suspicious message can go straight to court
// from Telegram, WhatsApp, X or email without copying it first.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Thin Ice: put scam DMs on trial',
    short_name: 'Thin Ice',
    description: 'Check a suspicious crypto message, link or token before you click.',
    start_url: '/',
    display: 'standalone',
    background_color: '#0d3541',
    theme_color: '#0d3541',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    share_target: { action: '/', method: 'GET', params: { title: 'title', text: 'text', url: 'url' } },
  } as MetadataRoute.Manifest;
}
