// /rss.xml: every episode and article, newest first, for feed readers (step 12; the plan,
// "/rss.xml carries new videos and articles to feed readers"). The subscribe slip's RSS link has
// pointed here since step 7.
//
// An entry says what the page says: its title, its one-sentence summary and the day it was
// published. The feed's own name and line are the site's, from src/data/site.json, so nothing
// here holds words of its own. Only published files are listed, as the archives are: a planned
// episode lives in src/data/upcoming.yaml and has no page yet.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import rss from '@astrojs/rss';
import { site } from '../components/content';

export const GET: APIRoute = async (context) => {
  const videos = (await getCollection('videos')).map((video) => ({
    title: video.data.title,
    description: video.data.summary,
    pubDate: video.data.published,
    link: `/episodes/${video.id}/`,
  }));
  const articles = (await getCollection('articles')).map((article) => ({
    title: article.data.title,
    description: article.data.summary,
    pubDate: article.data.published,
    link: `/writing/${article.id}/`,
  }));
  return rss({
    title: site.name,
    description: site.tagline,
    site: context.site!,
    // Newest first; two published on the same day read in the order their titles sort, as the
    // archives order them.
    items: [...videos, ...articles].sort((a, b) => b.pubDate.getTime() - a.pubDate.getTime() || a.title.localeCompare(b.title)),
    customData: '<language>en</language>',
  });
};
