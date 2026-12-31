# Still Training

Source code for [stilltraining.in](https://stilltraining.in), the personal brand site of Pratyush P: long-form videos, articles and projects.

- YouTube: [@StillTraining_ai](https://www.youtube.com/@StillTraining_ai)
- LinkedIn: [Pratyush P](https://www.linkedin.com/in/pratyush-p-1226b532b/)
- GitHub: [stilltrainingyt](https://github.com/stilltrainingyt) · [06pratyush](https://github.com/06pratyush)

## Stack

A static [Astro](https://astro.build) site, served by Cloudflare. No server or database of its own.

## Where the site lives

The site is read at **[stilltraining.in](https://stilltraining.in)**. The domain is registered at GoDaddy; its nameservers point at Cloudflare (`jerome.ns.cloudflare.com`, `tegan.ns.cloudflare.com`), so Cloudflare answers every DNS question for it and the zone is a full one, not a partial. GoDaddy is only the registrar now, and the place the domain is renewed.

A push to `main` is a deploy: Cloudflare builds the repository, runs `npm run build` and serves `dist/` as static files from the Worker named `stilltraining`. A pull request gets a preview build of its own, which is what the preview link on each pull request is. Nothing runs on a server: `wrangler.jsonc` carries no Worker script, only the folder to serve and the addresses to serve it at.

Five things are settings of the Cloudflare zone rather than files in this repository, and are written down here because nothing in the repository can hold them:

- **The two addresses** `stilltraining.in` and `www.stilltraining.in` are custom domains on the Worker. They are also named in `wrangler.jsonc`, which is what keeps them: a deploy reconciles the Worker's addresses against that file.
- **`www` must redirect to the plain domain** with a 301, as a redirect rule on the zone (*Rules* → *Redirect Rules*). The plain domain is the one every page's canonical link, the sitemap and the feed name, so `www` is a way in rather than a second address for the same page.
- **Every address must be read over HTTPS**: *Always Use HTTPS* (*SSL/TLS* → *Edge Certificates*) sends a plain `http://` request to `https://` instead of answering it.
- **The server-error page** (not set up yet): the build writes `/500.html`, served at `/500`, the torn-out page telling of trouble on the site's side with a *Try again* button. For Cloudflare to show it in place of its own page when it answers a 5xx, give `https://stilltraining.in/500` as the zone's custom error page for 5xx errors (*Custom Error Pages*, or *Error Pages* under *Rules*, depending on the dashboard), if the zone's plan offers it. Give `/500`, not `/500.html`: Cloudflare drops `.html` from addresses, so `/500.html` answers with a redirect to `/500` rather than the page. A failed page turn inside the site does not need this: the router shows the same page from a copy every page carries.
- **Bot Preference Sync** is on for the zone. It would serve a generated `robots.txt` for a site that has none; this site serves its own, and the live file is byte for byte the one the build writes.

The site's own `/robots.txt`, `/sitemap-index.xml`, `/rss.xml` and every canonical link name `https://stilltraining.in`, whatever address served them, because `site:` in `astro.config.mjs` is read at build time. A preview build therefore points at the live site rather than at itself, which is what keeps previews out of search.

## Content

Every video, transcript, article, project and planned episode is a text file. Blank copies to start from are in `templates/`.

- `src/content/videos/<address>.md`: a video, with its notes below the front matter
- `src/content/transcripts/<address>.vtt`: its transcript, the caption file YouTube Studio gives
- `src/content/articles/<address>.md`: an article
- `src/content/projects/<address>.md`: a project; with a `page:`, it has a page of its own at `/projects/<address>/`
- `src/data/upcoming.yaml`: the production board, one entry per planned episode under its slate number
- `src/data/taxonomy.json`: the tracks, modes and topics, in the order the pages show them
- `src/data/site.json`: the site's name, tagline and links, and what the page-turn loader says
- `src/data/front.yaml`: the home page's words, its Shorts, and which resume it shows
- `src/data/contributions.json`: the home page's GitHub contribution table. `npm run contributions` reads the last year again from GitHub; it does not follow GitHub by itself
- `public/pratyush-resume.pdf`: the resume, and `public/images/pratyush-resume.png`, the picture of its page, 900 px wide. Replace both together
- `src/data/home.yaml`: the home page's words (cover, premise, track cards, playground, cabinet), with a `desktop:` and a `pocket:` version where the two editions word a line differently
- `src/data/episodes.yaml`: the episodes page's and every video page's words (stations, board, picks, archive, player, notes), in the same form
- `src/data/writing.yaml`: the writing page's and every article page's words (the shelf, the article's eyebrow and dates, the licence line)
- `src/data/projects.yaml`: the projects page's words (its lede for several files, one and none, the group heading, the empty line, and every project's own page's headings)
- `src/data/about.yaml`: the about page's intro, reader's card, your record so far, the links to connect and five rules
- `src/data/subscribe.yaml`: the subscribe page's words (the coupon, the slip over the four links, the elsewhere rows)
- `src/data/models.yaml`: the models catalogue at `/models/` and the model finder in the guide (their words, the ranked models by job, and the whole library: each model's family, jobs, abilities, downloads and sizes)
- `src/data/missing.yaml`: the torn-out page's words, and the same page's for no connection, a server error, and an entry taken down
- `src/data/removed.json`: addresses of episodes and articles you have taken down, each answered with the crossed-out page rather than the torn-out one. Remove the content file and add its address here, as `/episodes/its-name/` or `/writing/its-name/`
- `src/data/search.yaml`: the search page's words, and the search box's, which stands on the search page and on both archives
- `src/data/findable.yaml`: how each page is named for search — the words it is looked for by, joined to the site's name

The home page's track cards list each track's latest episodes, newest first, then its planned ones as plain text, four at most. Its cabinet shows the four newest articles and the first six projects by `order`; an article or project may carry `cabinet:` tags and a summary to show there instead of its own.

Search runs inside the visitor's browser: [Pagefind](https://pagefind.app) reads the finished pages as each build ends and writes an index beside them, and `/search/` reads that index. Only an episode's or an article's own page is indexed, each video's transcript with it; nothing a visitor searches for leaves their machine. With nothing published the index is written empty and a search finds nothing. `astro dev` writes no index, so search works against a build.

Three files are written for machines rather than people. `/robots.txt` lets every crawler read the site and says where the sitemap is; `/sitemap-index.xml` lists every address the site stands at; and `/rss.xml` carries every published episode and article, newest first. Each page names itself for search by the words it is looked for by and the site's name, describes itself with its own lede or summary, and links its own address. An episode's page, an article's and the about page also carry one JSON-LD record of what they are — a video with its full transcript, an article with its dates and licence, and the person behind both — built only from what the page itself shows.

The file name is the page address and never changes after publishing. The build checks every file's fields and the links between files (a video and its transcript, a video and its linked article, from both ends); any problem stops the build and says which file and why.

## Tests

Version 2 (`src/data/v2.yaml` turns it on) has its own tests, `test:v2` and `test:v2-speed`. The others compare the first design, built from the samples and from the site's content without version 2, with the two design files in `design-reference/`.

```bash
npx playwright install chromium firefox webkit   # once per machine
npm run baselines                 # render the baselines from the design files (about 17 minutes)
npm run baselines:shell           # only the shell's empty-page baselines
npm run test:visual               # compare the design files against them
npm run test:materials            # the design drawn with the project's tokens, fonts and images
npm run test:selfcheck            # prove small changes are caught
npm run test:speed                # the design files' timing at 1×, 4× and 6× CPU slowdown
npm run test:site                 # build the site and the design-sample sites, and compare their screens and the page turn with the design's
npm run test:behaviour            # build the site and the samples, press through what they do, check the code against the design, and prove the content checks stop a bad build
npm run test:playback             # build the site and press through the episode page's player in Firefox and WebKit
npm run test:site-speed           # build the site and hold it to the speed budgets
npm run test:v2                   # build version 2, the site itself, and check its pages, links, sizes and clicks
npm run test:v2-speed             # hold version 2 to the speed budgets
npm run test:pieces               # draw the step 7 pieces on the review site, into test-results/pieces/
```

The site's own content folders hold two projects but no episodes or articles yet, so its home page has empty card lists and an empty articles folder. To compare a filled page with the design, `tests/fixtures/` holds the design's own sample titles, articles and projects as content files; the `fixture-sites` project builds a site from them into `test-results/fixture-sites/`, and the `fixtures` project compares its screens with the design's baselines. The live site never reads them. Leaves the design does not draw (the episode page's notes, the episodes page's picks and archive, the search page) are compared with screens you approved, committed in `tests/visual/approved/`.

Chrome on Windows sometimes draws a few screens slightly differently for a whole run, so run `npm run baselines` two or three times: each run adds the renderings it sees, and the collection starts over when `design-reference/` changes.

Until step 13, `npm run test:site-speed` fails on up to three budgets, as decided in steps 5 and 8: long tasks while scrolling the home page, the desktop page turn, and, in some runs, the pocket page turn. `ASSUMPTIONS.md` has the numbers, and step 13 settles them on Linux and on real phones.

## Contributions

This is a personal site and isn't open to outside contributions.

## Licence

- Code, design and visual assets: all rights reserved. See [LICENSE](LICENSE).
- Articles, transcripts and video notes: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), credited to Pratyush P, Still Training. See [LICENSE-CONTENT](LICENSE-CONTENT).
