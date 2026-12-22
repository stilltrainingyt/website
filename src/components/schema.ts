// The structured data a page carries (step 12): one JSON-LD record saying in machine words what
// the page already says in its own. The plan asks for three things — a Person record linking
// your YouTube, GitHub and LinkedIn, an episode's words including its transcript ("which
// schema.org allows on videos"), and an article's — and for structured data that matches the
// visible text, which Google requires.
//
// So every field here is read off the page: the title at its top, the summary under it, the
// dates it prints, the transcript it carries in full, and the licence line at its foot. Nothing
// is described that a visitor cannot read. The chapters are the one thing left out: schema.org's
// Clip needs an address that starts the video at the chapter, and the site's chapter buttons
// jump the player rather than go to an address, so there is none to give (ASSUMPTIONS.md).
import type { CollectionEntry } from 'astro:content';
import { isoDuration, site } from './content';
import { thumbnail } from './episode';
import type { FinderContent } from './models';

export type Record_ = Record<string, unknown>;

const at = (href: string, origin: URL): string => new URL(href, origin).href;
// A date as schema.org writes one: the day the page prints.
const day = (date: Date): string => date.toISOString().slice(0, 10);

// You, as the plan's Person record: your name, the page about you, and the addresses you are at.
// It stands on the about page and is the author of every episode and article.
export const person = (origin: URL): Record_ => ({
  '@type': 'Person',
  name: site.author,
  url: at('/about/', origin),
  sameAs: [site.links.youtube, site.links.github, site.links.githubPersonal, site.links.linkedin],
});

export const personRecord = (origin: URL): Record_ => ({ '@context': 'https://schema.org', ...person(origin) });

// An episode: the video on the page, with the transcript the page carries in full below it.
export function videoRecord(video: CollectionEntry<'videos'>['data'], transcript: string, href: string, origin: URL): Record_ {
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    '@id': at(href, origin),
    url: at(href, origin),
    name: video.title,
    description: video.summary,
    thumbnailUrl: thumbnail(video.youtubeId),
    uploadDate: day(video.published),
    duration: isoDuration(video.duration),
    embedUrl: `https://www.youtube-nocookie.com/embed/${video.youtubeId}`,
    transcript,
    author: person(origin),
    inLanguage: 'en',
  };
}

// An article: what the page prints at its top and at its foot, including the licence it is
// published under.
export function articleRecord(article: CollectionEntry<'articles'>['data'], href: string, licence: string, origin: URL): Record_ {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    '@id': at(href, origin),
    url: at(href, origin),
    headline: article.title,
    description: article.summary,
    datePublished: day(article.published),
    ...(article.updated ? { dateModified: day(article.updated) } : {}),
    author: person(origin),
    license: licence,
    inLanguage: 'en',
  };
}

// A guide (step 24): the article's own record, and beside it the questions the page answers and
// its first pick for each job, all read off the page: the questions are the headings under
// "Frequently asked questions" with the paragraph below each, and the picks are the finder's.
const plain = (html: string): string => html.replace(/<[^>]+>/g, '').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&amp;', '&').trim();
export function questionsOf(html: string): { question: string; answer: string }[] {
  const part = /<h2 id="frequently-asked-questions">[\s\S]*?(?=<h2|$)/.exec(html)?.[0] ?? '';
  return [...part.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>\s*<p>([\s\S]*?)<\/p>/g)].map((m) => ({ question: plain(m[1]), answer: plain(m[2]) }));
}
export function guideRecord(article: CollectionEntry<'articles'>['data'], href: string, licence: string, origin: URL, html: string, finder: FinderContent): Record_ {
  const { '@context': context, ...record } = articleRecord(article, href, licence, origin);
  const page = at(href, origin);
  const questions = questionsOf(html);
  return {
    '@context': context,
    '@graph': [
      record,
      ...(questions.length > 0 ? [{
        '@type': 'FAQPage',
        '@id': `${page}#frequently-asked-questions`,
        mainEntity: questions.map(({ question, answer }) => ({ '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer } })),
      }] : []),
      {
        '@type': 'ItemList',
        '@id': `${page}#finder`,
        name: finder.copy.title,
        itemListElement: finder.groups.map((group, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: `${group.label}: ${group.models[0].names.join(', ')}`,
          url: `${page}#${group.chapter}`,
        })),
      },
    ],
  };
}

// A record as it goes into the page. JSON may hold "</script>" in a title or a transcript, which
// would end the script element early, so every < is written as the escape JSON gives it; the
// rest of the record is JSON as a parser expects it.
export const written = (record: Record_): string => JSON.stringify(record).replaceAll('<', '\\u003c');
