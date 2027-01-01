// The content collections. Every file is checked against its fields in
// src/components/content.ts as the build starts, and the links between files by
// src/components/checks.ts as the pages are built; a file that fails stops the build.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineCollection } from 'astro:content';
import { file, glob, type Loader, type LoaderContext } from 'astro/loaders';
import { ROOT, SLATE, AboutWords, Article, Episodes, FindableWords, Front, Home, Idea, IdeasWords, MissingWords, Models, Project, ProjectsWords, PudgeWords, SearchWords, StudyWords, SubscribeWords, Transcript, Upcoming, Video, Writing, addressOf, parseVtt } from './components/content';
import { V2 } from './components/v2-words';

// Astro's loaders log some faults and carry on without the file: one they cannot read or
// parse, an entry with no id. While a loader loads, each fault it logs stops the build instead.
function strict(loader: Loader): Loader {
  return {
    ...loader,
    load: async (context) => {
      let loading = true;
      const logger = Object.create(context.logger);
      logger.error = (message: string) => {
        if (loading) throw new Error(message);
        context.logger.error(message);
      };
      try {
        await loader.load({ ...context, logger });
      } finally {
        loading = false;
      }
    },
  };
}

// The files of one content folder, other than hidden ones such as .gitkeep. A file the
// collection would skip, such as notes.txt beside the videos, stops the build.
function filesIn(folder: string, extension: string, root: URL): string[] {
  const dir = new URL(`./${ROOT}/content/${folder}/`, root);
  if (!fs.existsSync(dir)) return [];
  const names = fs.readdirSync(dir).filter((name) => !name.startsWith('.'));
  for (const name of names) addressOf(name, extension, `${ROOT}/content/${folder}/${name}`);
  return names;
}

// Videos, articles and projects: one Markdown file each, named by its page address.
function markdown(folder: string): Loader {
  const loader = strict(glob({
    base: `./${ROOT}/content/${folder}`,
    pattern: '*.md',
    generateId: ({ entry }) => addressOf(entry, '.md', `${ROOT}/content/${folder}/${entry}`),
  }));
  return {
    ...loader,
    load: async (context) => {
      filesIn(folder, '.md', context.config.root);
      await loader.load(context);
    },
  };
}

// Transcripts: one WebVTT caption file per video, named as the video is.
const transcripts: Loader = {
  name: 'transcript-loader',
  load: async ({ config, store, parseData, generateDigest }) => {
    store.clear();
    for (const name of filesIn('transcripts', '.vtt', config.root)) {
      const filePath = `${ROOT}/content/transcripts/${name}`;
      const source = fs.readFileSync(new URL(`./${filePath}`, config.root), 'utf8');
      const id = addressOf(name, '.vtt', filePath);
      const data = await parseData({ id, data: { cues: parseVtt(source, filePath) }, filePath });
      store.set({ id, data, digest: generateDigest(source), filePath });
    }
  },
};

// The production board: planned episodes listed under their slate numbers. Until the first one
// is planned, the file holds only comments.
const upcoming: Loader = {
  name: 'upcoming-loader',
  load: async (context) => {
    const filePath = `${ROOT}/data/upcoming.yaml`;
    const source = fs.readFileSync(fileURLToPath(new URL(`./${filePath}`, context.config.root)), 'utf8');
    if (source.split(/\r?\n/).every((line) => /^\s*(?:#.*)?$/.test(line))) {
      context.store.clear();
      return;
    }
    try {
      await strict(file(`./${filePath}`)).load(context);
    } catch (error) {
      const message = (error as Error).message;
      throw new Error(/missing an id or slug/.test(message)
        ? `${filePath} lists each planned episode under its slate number (ST-003:), not as a list`
        : `${filePath}: ${message}`);
    }
    for (const slate of context.store.keys()) {
      if (!SLATE.test(slate)) throw new Error(`${filePath}: "${slate}" is not a slate number like ST-003`);
    }
  },
};

// A page's words: one entry, under the file's one key, named as the file is (home: in
// home.yaml). Any other key is refused before its contents are checked, so the message names
// the key rather than the fields it lacks.
function words(key: string, what: string): Loader {
  return {
    name: `${key}-loader`,
    load: async (context) => {
      const filePath = `${ROOT}/data/${key}.yaml`;
      const oneKey = `${filePath} holds ${what} under one key, ${key}:, and nothing else`;
      const parseData: LoaderContext['parseData'] = async (entry) => {
        if (entry.id !== key) throw new Error(`${oneKey} (found ${entry.id})`);
        return context.parseData(entry);
      };
      try {
        await strict(file(`./${filePath}`)).load({ ...context, parseData });
      } catch (error) {
        const message = (error as Error).message;
        throw new Error(message.startsWith(oneKey) ? message : `${filePath}: ${message}`);
      }
      const keys = [...context.store.keys()];
      if (keys.length !== 1 || keys[0] !== key) throw new Error(`${oneKey} (found ${keys.join(', ') || 'nothing'})`);
    },
  };
}

// The model finder's file (step 24), which only a site with an article showing it needs.
const models: Loader = {
  name: 'models-loader',
  load: async (context) => {
    if (fs.existsSync(new URL(`./${ROOT}/data/models.yaml`, context.config.root))) await words('models', 'the model finder').load(context);
    else context.store.clear();
  },
};

// The size study's words (step 31), which only a site with the study needs.
const study: Loader = {
  name: 'study-loader',
  load: async (context) => {
    if (fs.existsSync(new URL(`./${ROOT}/data/study.yaml`, context.config.root))) await words('study', "the size study's words").load(context);
    else context.store.clear();
  },
};

// The home page's words (step 33): without them a site draws the design's own home page.
const front: Loader = {
  name: 'front-loader',
  load: async (context) => {
    if (fs.existsSync(new URL(`./${ROOT}/data/front.yaml`, context.config.root))) await words('front', "the home page's words").load(context);
    else context.store.clear();
  },
};
// Version 2's words (step 47): only a site with src/data/v2.yaml is built as version 2.
const v2: Loader = {
  name: 'v2-loader',
  load: async (context) => {
    if (fs.existsSync(new URL(`./${ROOT}/data/v2.yaml`, context.config.root))) await words('v2', "version 2's words").load(context);
    else context.store.clear();
  },
};

// Pudge's words (step 40): a site without them, as the design samples are, has no Pudge.
const pudge: Loader = {
  name: 'pudge-loader',
  load: async (context) => {
    if (fs.existsSync(new URL(`./${ROOT}/data/pudge.yaml`, context.config.root))) await words('pudge', "Pudge's words").load(context);
    else context.store.clear();
  },
};

// The ideas board (step 33): its words and its ideas, which a site may be without.
const ideasWords: Loader = {
  name: 'ideas-words-loader',
  load: async (context) => {
    if (fs.existsSync(new URL(`./${ROOT}/data/ideas.yaml`, context.config.root))) await words('ideas', "the ideas board's words").load(context);
    else context.store.clear();
  },
};
const ideas: Loader = {
  name: 'ideas-loader',
  load: async (context) => {
    if (filesIn('ideas', '.md', context.config.root).length > 0) await markdown('ideas').load(context);
    else context.store.clear();
  },
};

export const collections = {
  videos: defineCollection({ loader: markdown('videos'), schema: Video }),
  transcripts: defineCollection({ loader: transcripts, schema: Transcript }),
  articles: defineCollection({ loader: markdown('articles'), schema: Article }),
  projects: defineCollection({ loader: markdown('projects'), schema: Project }),
  upcoming: defineCollection({ loader: upcoming, schema: Upcoming }),
  home: defineCollection({ loader: words('home', "the home page's words"), schema: Home }),
  episodes: defineCollection({ loader: words('episodes', "the episodes pages' words"), schema: Episodes }),
  writing: defineCollection({ loader: words('writing', "the writing pages' words"), schema: Writing }),
  // The projects collection holds the project files, so the projects page's words go by
  // projectsWords; their file is still projects.yaml, under projects:.
  projectsWords: defineCollection({ loader: words('projects', "the projects page's words"), schema: ProjectsWords }),
  about: defineCollection({ loader: words('about', "the about page's words"), schema: AboutWords }),
  subscribe: defineCollection({ loader: words('subscribe', "the subscribe page's words"), schema: SubscribeWords }),
  missing: defineCollection({ loader: words('missing', "the torn-out page's words"), schema: MissingWords }),
  search: defineCollection({ loader: words('search', "the search page's words"), schema: SearchWords }),
  models: defineCollection({ loader: models, schema: Models }),
  front: defineCollection({ loader: front, schema: Front }),
  v2: defineCollection({ loader: v2, schema: V2 }),
  pudge: defineCollection({ loader: pudge, schema: PudgeWords }),
  ideas: defineCollection({ loader: ideas, schema: Idea }),
  ideasWords: defineCollection({ loader: ideasWords, schema: IdeasWords }),
  study: defineCollection({ loader: study, schema: StudyWords }),
  findable: defineCollection({ loader: words('findable', 'how the site is named for search'), schema: FindableWords }),
};
