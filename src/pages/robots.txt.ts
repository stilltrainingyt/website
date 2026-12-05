// /robots.txt: which crawlers may read the site, and where the sitemap is (step 12; the plan,
// "Crawlers allowed in robots.txt and in Cloudflare's settings").
//
// Every crawler is allowed, which is the plan's default and your decision in this step: the
// search engines it names (Googlebot, Bingbot), the AI search crawlers (OAI-SearchBot,
// Claude-SearchBot, PerplexityBot) and the AI training crawlers (GPTBot, ClaudeBot,
// Google-Extended) alike. They are allowed by one group rather than named one by one on purpose:
// in robots.txt the most exact group wins outright, so a crawler with a group of its own stops
// reading the * group altogether, and a later rule written for every crawler would quietly skip
// each one that had been named. To block one later, give it its own group then
// (ASSUMPTIONS.md).
import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) => new Response(
  `User-agent: *\nAllow: /\n\nSitemap: ${new URL('sitemap-index.xml', site)}\n`,
  { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
);
