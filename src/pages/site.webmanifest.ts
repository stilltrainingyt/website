// The web app manifest (step 16): the site's name from src/data/site.json and Echo as its icon,
// so a phone that adds the site to its home screen shows Echo there. Its colours are the light
// paper's, from tokens.css.
import type { APIRoute } from 'astro';
import { site } from '../components/content';
import { findV2 } from '../components/v2';

// Version 2 (step 47) shows its own mark in Echo's place.
const icons = (await findV2())
  ? [{ src: '/images/v2/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }]
  : [
    { src: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
  ];

export const GET: APIRoute = () => new Response(JSON.stringify({
  name: site.name,
  short_name: site.name,
  description: site.tagline,
  start_url: '/',
  display: 'browser',
  background_color: '#e9ecef', // light --paper
  theme_color: '#e9ecef',
  icons,
}, null, 2), { headers: { 'Content-Type': 'application/manifest+json' } });
