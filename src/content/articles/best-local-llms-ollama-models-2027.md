---
title: "The Best Local LLMs You Can Run in 2027: 143 Ollama Models Ranked by Use Case"
searchTitle: "Best Local LLMs for 2027: 143 Ollama Models Ranked"
published: 2026-12-22
updated:
track: e3
mode: exploration
topic: ai
summary: A ranked guide to 143 locally runnable Ollama models across 11 use cases — coding, agents, vision, embeddings — with sizes, context and verdicts.
pinned: true
hot: false
video:
medium:
finder: true
cabinet:
---
## Why run a model locally in 2027

Ollama is a program that downloads a model's weights onto your machine and serves them through an interface that looks like any other AI API — except nothing leaves the computer. That single property is why this guide exists. No usage bill, no rate limit, no data leaving the building, and no service that can change under you between one Tuesday and the next.

The library it draws from is large and confusing. On 22 December 2026 it held 286 model families: about 260 with a downloadable local build, 24 that run only on Ollama's cloud, and a long tail of fine-tunes, older generations and duplicates. This article ranks 143 of them across eleven capabilities, best to worst, and tells you why each one is where it is.

If you are new to local models, the one thing to understand before you download anything is that memory decides everything. The weights have to fit in your graphics memory — roughly six gigabytes of weights for eight gigabytes of VRAM — or the model spills into system RAM and answers at a few tokens per second instead of tens. Every entry below carries its download size for that reason.

---

## Key takeaways

If you only read one paragraph, read this one. The best local model overall is qwen4:35b-a3b, provided you have 48 GB of video memory or a 64 GB Mac. On a single 24 GB card the best choices are Inkling 2 Mini at 19 GB and Qwen3.8-27B at 18 GB, and Qwen3.8 is the one to take if you want a single model for chat, code and images.

For coding, Ornith-1.5-397B is the strongest and needs a server, while Qwen3.8-27B or Qwen3-Coder-30B are what you would run on a workstation. On 8 GB of video memory, Gemma 4 E4B and Qwen3.5-4B are the models to install, and 90 of the 143 ranked here fit that card. For retrieval, Qwen3-Embedding gives the best quality, with nomic-embed-text as the fast default. For translation, TranslateGemma was trained for the job across 55 languages.

---

## Top pick for every use case

The short version, before the reasoning: one model per capability, with the smallest sensible download and the context window you get for it.

<div class="logwrap mscroll" tabindex="0" role="region" aria-label="The top pick for every use case"><table><thead><tr><th scope="col">Use case</th><th scope="col">Best model</th><th scope="col">Download</th><th scope="col">Context</th><th scope="col">If that is too big</th></tr></thead><tbody><tr><td data-th="Use case">General chat</td><td data-th="Best model">qwen4:35b-a3b</td><td data-th="Download">37 GB</td><td data-th="Context">1M</td><td data-th="If that is too big">Qwen3.8-27B on 24 GB</td></tr><tr><td data-th="Use case">Coding</td><td data-th="Best model">ornith-1.5:397b</td><td data-th="Download">242 GB</td><td data-th="Context">256K</td><td data-th="If that is too big">Qwen3-Coder-30B on 24 GB</td></tr><tr><td data-th="Use case">Agents and tools</td><td data-th="Best model">qwen4:35b-a3b</td><td data-th="Download">37 GB</td><td data-th="Context">1M</td><td data-th="If that is too big">gpt-oss:20b on 16 GB</td></tr><tr><td data-th="Use case">Reasoning</td><td data-th="Best model">ornith-1.5:397b</td><td data-th="Download">242 GB</td><td data-th="Context">256K</td><td data-th="If that is too big">deepseek-r1:8b on 8 GB</td></tr><tr><td data-th="Use case">Vision and OCR</td><td data-th="Best model">qwen3-vl</td><td data-th="Download">1.9–143 GB</td><td data-th="Context">256K</td><td data-th="If that is too big">glm-ocr for scans</td></tr><tr><td data-th="Use case">Audio</td><td data-th="Best model">gemma4</td><td data-th="Download">4.6–20 GB</td><td data-th="Context">256K</td><td data-th="If that is too big">gemma4:e4b on a laptop</td></tr><tr><td data-th="Use case">Embeddings</td><td data-th="Best model">qwen3-embedding</td><td data-th="Download">639 MB–4.7 GB</td><td data-th="Context">32–40K</td><td data-th="If that is too big">nomic-embed-text</td></tr><tr><td data-th="Use case">Small and edge</td><td data-th="Best model">gemma4:e2b / e4b</td><td data-th="Download">4.6–6.6 GB</td><td data-th="Context">128K</td><td data-th="If that is too big">qwen3:4b for speed</td></tr><tr><td data-th="Use case">Safety and decisions</td><td data-th="Best model">gpt-oss-safeguard</td><td data-th="Download">14–65 GB</td><td data-th="Context">128K</td><td data-th="If that is too big">llama-guard3:1b</td></tr><tr><td data-th="Use case">Translation</td><td data-th="Best model">translategemma</td><td data-th="Download">3.3–17 GB</td><td data-th="Context">128K</td><td data-th="If that is too big">translategemma:4b</td></tr><tr><td data-th="Use case">Domain specialists</td><td data-th="Best model">medgemma2</td><td data-th="Download">6.6–19 GB</td><td data-th="Context">128–256K</td><td data-th="If that is too big">sqlcoder:7b for SQL</td></tr></tbody></table></div>

---

## How this list was ranked

Three things decide a ranking here. Published benchmark scores, where a model has one — BenchLM's local leaderboard is the most consistent source, and it scores 37 of the models in the library. Model class and recency, where it does not: a 2026 mixture-of-experts model and a 2024 dense model of the same size are not the same thing, and pretending otherwise would be false precision. And fitness for the job in the section title, which is why a model can rank second in one section and fifth in another.

Hardware is not part of the order. It is in the data: every entry carries its download size and context window, and where a family spans several sizes, the smallest sensible tag is named. Numbers in each section are positions in the full ranking for that group, so a gap tells you a model was ranked but not written up.

---

## The maths behind every placement

Every model written up below carries a short paragraph of arithmetic under its verdict. It uses the same five measures each time, applied to the version you would actually download.

The first is weight. At the Q4\_K\_M setting a model costs about 0.6 GB of download for every billion parameters. That puts a 27B model near 18 GB and a 35B mixture of experts near 37 GB. This is the number that decides whether a model runs at all. Sizes in this guide are what a PC downloads. A Mac gets a different build of some models under the same name, larger for some and smaller for others, and [the models catalogue](/models/) shows both.

The second is working memory. Add about 20% to the download for the cache that holds the conversation, so a 19 GB model wants roughly 23 GB of video memory. This is why a 24 GB card is the real threshold for the 18 to 20 GB tier, rather than 20 GB exactly.

The third is active parameters. In a mixture of experts only part of the model works on each word. When 3 billion of 35 billion parameters fire, that is 8.6%, which is why Qwen4 answers at about the speed of a 3B model while still needing 35B of memory. A dense model pays for every parameter on every word.

The fourth is tokens per gigabyte. Divide the context window by the download size and you get a rough measure of how much room you buy with each gigabyte. Qwen4 gives about 27,000 tokens per gigabyte, while a 4B model with a 256K window gives about 85,000. That is how small models win this measure and still lose on quality.

The fifth is the benchmark gap. Where a model has a BenchLM score, the paragraph says how far it sits from the model ranked above it. Anything under one point is noise. It is not a reason to pick a model, and it is certainly not a reason to re-embed a corpus.

---

<p class="eyebrow">16 models ranked · the group most people actually need</p>

## 1. Best local LLMs for general chat and everyday assistant work

The best local LLM for most people is qwen4:35b-a3b if you have the memory for it, and Qwen3.8-27B if you have 24 GB. The right answer depends on your hardware, which is why every model below carries its download size and context window.

If you are new to running models on your own machine, start here. Everything in this chapter does what a chat assistant does. It drafts an email, explains a contract clause, summarises a long PDF, rewrites a paragraph in a different tone, or answers a question without you opening a browser tab. The other ten chapters cover special jobs. This one covers the everyday job.

Something changed in 2026. Most of the best models in this group are built as a mixture of experts, which means the file holds a large model but only a small part of it works on each word. A 35-billion-parameter model can therefore answer almost as quickly as a 4-billion one, even though it still needs memory for the whole file. Almost every model here also reads images, calls tools and thinks before answering. The old split between a chat model and a do-everything model has mostly gone away.

<details>
<summary class="btn ghost"><span class="lbl">Read the ranking, one by one</span><span class="arrow">&#8595;</span></summary>
<div class="stack art">
<span aria-hidden="true"></span>

### 1. qwen4:35b-a3b — The one to beat

<p class="small">35B MoE · 3B active · 37 GB · 1M context · Apache 2.0</p>

This is Alibaba's newest model, and it arrived in Ollama on 4 December 2026. You can choose how much it thinks before it answers, from not at all to very deeply, and it keeps its memory small even when you give it a very long document. Running it needs a 48 GB graphics card or a 64 GB Mac, so it is not a laptop model. If you have that hardware, nothing else at this size handles a whole book as comfortably.

<b>Why it ranks here.</b> At 37 GB it needs about 44 GB of memory once the context is included, so it wants a 48 GB card. Only 3 billion of its 35 billion parameters work on each word, which is why it answers at roughly the speed of a 3B model while still needing the whole file in memory. Its million-token window works out at about 27,027 tokens for every gigabyte you download. Its BenchLM score of 57.6 for the 35B version puts it at the top of this group.

### 2. inkling-2-mini:26b-a5b — Best on a single 24 GB card

<p class="small">26B MoE · 5.4B active · 19 GB · 1M context</p>

This is a small model from Thinking Machines, and it scores 56.2 on the BenchLM leaderboard. That is the best score of anything that fits on one 24 GB card. It gets there with a design called looped layers, which lets it think harder without growing larger. If you own an RTX 4090 or a 32 GB Mac, install this one first, because you will probably keep it.

<b>Why it ranks here.</b> At 19 GB it needs about 23 GB of memory once the context is included, so it wants a 24 GB card. Only 5.4 billion of its 26 billion parameters work on each word, which is why it answers at roughly the speed of a 5B model while still needing the whole file in memory. Its million-token window works out at about 52,632 tokens for every gigabyte you download. Its BenchLM score of 56.2 for the 26B version sits 1.4 points below the model above.

### 3. qwen3.8:27b — Best value in the library

<p class="small">27B dense · 18 GB · 256K context · vision, tools, thinking</p>

Qwen3.8 scores 53.5, which is close to the model above, and it is two gigabytes smaller. It reads images, calls tools and reasons when you ask it to. For most people with 24 GB of memory this is the model to start with, because one download covers writing, coding and questions about a screenshot. If you want a single model rather than a shelf of them, begin here.

<b>Why it ranks here.</b> At 18 GB it needs about 22 GB of memory once the context is included, so it wants a 24 GB card. Its 256K window works out at about 14,222 tokens for every gigabyte you download. Its BenchLM score of 53.5 for the 27B version sits 2.7 points below the model above.

### 4. muse-glimmer:30b — Meta's local agent

<p class="small">30B dense · 18 GB · 128K context · Apache 2.0</p>

Meta released this model under a licence that lets you ship it inside a product. It is tuned for agents that stay running in the background rather than for one-off conversations. Its score of 45.2 is almost the same as Gemma 4 at the same size, but the licence is easier to live with, and that makes it the better choice for anything you intend to build on.

<b>Why it ranks here.</b> At 18 GB it needs about 22 GB of memory once the context is included, so it wants a 24 GB card. Its 128K window works out at about 7,111 tokens for every gigabyte you download. Its BenchLM score of 45.2 for the 30B version sits 8.3 points below the model above.

### 5. gemma4:31b — The all-rounder

<p class="small">31B dense · 20 GB · 256K context · vision, tools, thinking, audio</p>

Google's Gemma 4 is the only family here that understands audio as well as images. The 31B version is the best single download if you want text, pictures and speech in one place. It scores 44.9, a little behind the Qwen models, but the range of jobs it covers is hard to match: dictation, screenshots and ordinary chat all come from the same file.

<b>Why it ranks here.</b> At 20 GB it needs about 24 GB of memory once the context is included, so it wants a 24 GB card. Its 256K window works out at about 12,800 tokens for every gigabyte you download. Its BenchLM score of 44.9 for the 31B version sits 0.3 points below the model above.

### 6. qwen3.5 family — The widest ladder

<p class="small">0.8B to 122B · 1.2–81 GB · 256K context</p>

This is the generation before Qwen3.6 and Qwen3.8, and its real value is the choice of sizes. The same family runs from a 0.8B model on a phone to a 122B model on a server. That matters more than it sounds. When you move from a laptop to a workstation, you change one number in the tag and keep every prompt, tool schema and test you already wrote.

<b>Why it ranks here.</b> At 1.2 GB it needs about 1.4 GB of memory once the context is included, so it wants an 8 GB card. Its 256K window works out at about 213,333 tokens for every gigabyte you download. Its BenchLM score of 43.3 for the 122B-A10B version sits 1.6 points below the model above.

### 7. qwen3.6:27b / 35b-a3b — The step before

<p class="small">27B dense or 35B MoE · 18–23 GB · 256K context</p>

This is one generation behind Qwen3.8 and still a good model. It improved agentic coding, and it learned to keep its reasoning from one turn to the next instead of starting again each time. The 27B version scores 43.2, which is why it sits below its successor. It still gives you a 256K window for 18 GB, so if you already have it installed there is no hurry to change.

<b>Why it ranks here.</b> At 18 GB it needs about 22 GB of memory once the context is included, so it wants a 24 GB card. Its 256K window works out at about 14,222 tokens for every gigabyte you download. Its BenchLM score of 43.2 for the 27B version sits 0.1 points below the model above.

### 8. nemotron-3.5-bolt:74b-a9b — The efficient 74B

<p class="small">74B MoE · 9B active · 25 GB · 256K context</p>

NVIDIA built this model to give you a 74B model's knowledge inside 25 GB. It manages that by using only 9 billion parameters for each word. It scores 43.2 and needs a 32 GB card or a 48 GB Mac. If you want a big model without a big power bill, this is the best answer in the chapter.

<b>Why it ranks here.</b> At 25 GB it needs about 30 GB of memory once the context is included, so it wants a 32 GB card. Only 9 billion of its 74 billion parameters work on each word, which is why it answers at roughly the speed of a 9B model while still needing the whole file in memory. Its 256K window works out at about 10,240 tokens for every gigabyte you download. Its BenchLM score of 43.2 for the 74B-A9B version is level with the model above.

### 9. gpt-oss:20b — The 16 GB pick

<p class="small">20B MoE · 3.6B active · 14 GB · 128K context · Apache 2.0</p>

This is OpenAI's open model, and it is the best thing that fits comfortably in 16 GB of memory. It reasons before it answers and it calls tools reliably. Because only part of it works on each word, it stays quick even when some of it sits in system memory. For a mid-range laptop, this is the sensible ceiling.

<b>Why it ranks here.</b> At 14 GB it needs about 17 GB of memory once the context is included, so a 16 GB card is a tight fit and a 24 GB card a roomy one. Only 3.6 billion of its 20 billion parameters work on each word, which is why it answers at roughly the speed of a 4B model while still needing the whole file in memory. Its 128K window works out at about 9,143 tokens for every gigabyte you download. Its BenchLM score is 29.9.

</div>
</details>

<p class="lab">The verdict</p>

Buy the largest model your memory can hold, and prefer a family that offers several sizes so you can move down without changing your tools. On 24 GB, take Qwen3.8-27B or Inkling 2 Mini. On 16 GB, take gpt-oss:20b. On 48 GB or a 64 GB Mac, take Qwen4. Going into 2027, a model you can swap out without rewriting your prompts is worth more than one that scores two points higher today.

<b>Also on the shelf.</b> The rest of the group includes gemma4:12b, e4b and e2b, granite4.2, mistral-small3.2, lfm2.5, phi4:14b, llama3.3:70b and llama3.1:8b. Llama 3.1 8B is two years old and still worth keeping, because almost every tutorial and tool schema in the wild was tested against it.

---

<p class="eyebrow">14 models ranked · the context window matters more than the score</p>

## 2. Best local LLMs for coding and software engineering

The best local coding model in 2027 is ornith-1.5:397b on a server and Qwen3.8-27B on a single 24 GB GPU; on consumer hardware, Qwen3-Coder-30B remains the local coding agent most people should install first.

A coding model is asked to do something harder than chat. It has to hold a dozen files in view, follow your house style, call a tool to read a file it has not seen, and produce a change that applies cleanly. That is why the tools badge and the context window matter more here than a single benchmark number. An agent sends its prompt again on every turn, and each time it carries more of your repository with it.

The coding models released in 2026 are almost all mixtures of experts, with two and a half to three billion parameters active at a time. That is how a 30B model can answer like something much larger while still fitting a consumer graphics card. If you plan to use one with a coding agent, Ollama now includes a launcher that points Claude Code or OpenCode at a local model, with no API keys involved.

<details>
<summary class="btn ghost"><span class="lbl">Read the ranking, one by one</span><span class="arrow">&#8595;</span></summary>
<div class="stack art">
<span aria-hidden="true"></span>

### 1. ornith-1.5:397b — The best, if you have a server

<p class="small">397B MoE · 242 GB · 256K context</p>

This model holds the highest local coding score in BenchLM's ranking, 66.9. It is trained in repeated rounds that build on its own earlier work rather than in a single long run. It is also 242 GB, which means four 80 GB graphics cards or a 512 GB Mac. Think of it as the ceiling: this is what the top of the local ladder looks like in December 2026.

<b>Why it ranks here.</b> At 242 GB it needs about 290 GB of memory once the context is included, so it wants a server with several cards. Its 256K window works out at about 1,058 tokens for every gigabyte you download. Its BenchLM score of 63.1 for the 397B version puts it at the top of this group.

### 2. qwen3.8:27b — The best you can actually run

<p class="small">27B dense · 18 GB · 256K context</p>

This is the highest coding score you can get on a single 24 GB card, 54.9, from an 18 GB download. It reads images too, so a screenshot of an error message or a design mock is fair input. For one developer on one graphics card, this is the model to beat and the one to install first.

<b>Why it ranks here.</b> At 18 GB it needs about 22 GB of memory once the context is included, so it wants a 24 GB card. Its 256K window works out at about 14,222 tokens for every gigabyte you download. Its BenchLM score of 53.5 for the 27B version sits 9.6 points below the model above.

### 3. qwen3-coder-next:80b-a3b — Long jobs

<p class="small">80B MoE · 3B active · 52 GB · 256K context</p>

Qwen's successor to the 30B coder is built for work that runs for many turns, such as refactoring a package, fixing a failing test suite over several attempts, or migrating a service. It needs two 24 GB cards or a 64 GB Mac. In exchange you get an 80B model that answers at the speed of a 3B one.

<b>Why it ranks here.</b> At 52 GB it needs about 62 GB of memory once the context is included, so it wants an 80 GB card. Only 3 billion of its 80 billion parameters work on each word, which is why it answers at roughly the speed of a 3B model while still needing the whole file in memory. Its 256K window works out at about 4,923 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 4. qwen3-coder:30b — The default local agent

<p class="small">30B MoE · 3.3B active · 19 GB · 256K context</p>

This is the model most people should start with. It is 19 GB, it has a 256K window, and it received more agentic training than the coders before it. It has also been out long enough that editor plugins, prompt templates and community fixes already exist. When you are wiring up an agent late at night, that matters more than a few benchmark points.

<b>Why it ranks here.</b> At 19 GB it needs about 23 GB of memory once the context is included, so it wants a 24 GB card. Only 3.3 billion of its 30 billion parameters work on each word, which is why it answers at roughly the speed of a 3B model while still needing the whole file in memory. Its 256K window works out at about 13,474 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 5. ripple-preview:65b — Whole-repository work

<p class="small">65B dense · 39–46 GB · 2M context</p>

This is a dense 65B model built for agentic coding, and its window reaches two million tokens. Dense models cost more per word than mixtures of experts, but they are also more predictable on long and tangled tasks. Try this one when an agent needs to hold an entire mid-sized repository at once.

<b>Why it ranks here.</b> At 39 GB it needs about 47 GB of memory once the context is included, so it wants a 48 GB card. Its two-million-token window works out at about 51,282 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 6. devstral-small-2:24b — The file-editing specialist

<p class="small">24B dense · 15 GB · 384K context · vision, tools · Apache 2.0</p>

Mistral trained this model to explore a codebase with tools and to edit several files in one pass, and to read screenshots while doing it. It is 15 GB, the licence is Apache 2.0, and the window is 384K. That combination makes it the most licence-friendly serious coding model in the library, and the one to pick when your work involves front-end changes that need a picture.

<b>Why it ranks here.</b> At 15 GB it needs about 18 GB of memory once the context is included, so it wants a 24 GB card. Its 384K window works out at about 25,600 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 14. qwen2.5-coder ladder — For small machines

<p class="small">0.5B to 32B · 0.4–20 GB · 32K context</p>

This family is older and its window is short at 32K, but it is still the only serious coder that scales all the way down. There is a 3B for a laptop, a 7B for autocomplete and a 14B for a 16 GB card. If you have 8 GB of video memory, this is your realistic option, and the 3B tag is fast enough to run on every keystroke.

<b>Why it ranks here.</b> At 1.9 GB it needs about 2.3 GB of memory once the context is included, so it wants an 8 GB card. Its 32K window works out at about 16,842 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

</div>
</details>

<p class="lab">The verdict</p>

Match the model to the agent, not to the leaderboard. A long window and dependable tool calls beat a higher score, because an agent that misreads a file wastes ten turns. Start with Qwen3-Coder-30B on 24 GB, move to Qwen3.8-27B when you want one model for code and everything else, and treat Ornith-1.5 and Ripple Preview as the ceiling you rent rather than own.

<b>Also on the shelf.</b> The rest of the group includes north-mini-code-1.0 with its 488K window, laguna-xs-2.1, flint-1.1, the coding tags of Qwen3.6, glm-4.7-flash, mimo-v2.6:9b and devstral:24b. Devstral 24B deserves a note, because it is the only local coder whose model card carries a hard SWE-bench figure, 46.8%, which makes it a useful yardstick for the newer models that publish no number at all.

---

<p class="eyebrow">15 models ranked · reliability beats raw score</p>

## 3. Best local LLMs for agents and tool calling

The best local model for AI agents is the one that never invents a tool parameter, not the one that tops a leaderboard. Here is what to test before you commit.

An agent is a loop. The model reads a request, decides to call a tool, reads the result and decides again. Three things decide whether that works. The model has to produce a valid tool call every time, in the shape you asked for. It has to remember the original instruction across a long conversation. And it has to be fast enough that ten steps do not take ten minutes.

That is a different job from writing prose. A model that writes beautifully but invents a parameter name will break your agent on the second step. So this ranking puts tool-call discipline and context length above general quality. It also puts the specialists at the bottom rather than the top, because a 270M function-calling model cannot run an agent, even though it can send work to one.

<details>
<summary class="btn ghost"><span class="lbl">Read the ranking, one by one</span><span class="arrow">&#8595;</span></summary>
<div class="stack art">
<span aria-hidden="true"></span>

### 1. qwen4:35b-a3b — Best agent brain

<p class="small">35B MoE · 37 GB · 1M context</p>

A million-token window means a long agent run still fits in memory. The thinking levels also help: you can turn reasoning down for routine tool calls and up for planning. It is the most reliable tool caller in the library today. The cost is 37 GB and a 48 GB card, so this is a workstation choice rather than a laptop one.

<b>Why it ranks here.</b> At 37 GB it needs about 44 GB of memory once the context is included, so it wants a 48 GB card. Its million-token window works out at about 27,027 tokens for every gigabyte you download. Its BenchLM score of 57.6 for the 35B version puts it at the top of this group.

### 2. qwen3.8:27b — The 24 GB standard

<p class="small">27B dense · 18 GB · 256K context</p>

It returns reliable JSON, it has a quarter of a million tokens of window, and you can switch its thinking off for a single request. That last point matters more than it sounds. A thinking model that cannot stop reasoning will spend three seconds deciding whether to check the weather. This is the model to put behind a local agent today.

<b>Why it ranks here.</b> At 18 GB it needs about 22 GB of memory once the context is included, so it wants a 24 GB card. Its 256K window works out at about 14,222 tokens for every gigabyte you download. Its BenchLM score of 53.5 for the 27B version sits 4.1 points below the model above.

### 3. gpt-oss:120b / 20b — OpenAI's open weights

<p class="small">120B or 20B MoE · 65 / 14 GB · 128K context · Apache 2.0</p>

Both sizes are trained for agent work and both call tools well, so the choice comes down to memory. The 20B is the cheapest credible agent brain at 14 GB, and because it is a mixture of experts it stays responsive even when part of it sits in system memory. The 120B gives you the same behaviour with better judgement, at 65 GB.

<b>Why it ranks here.</b> At 14 GB it needs about 17 GB of memory once the context is included, so it wants a 24 GB card. Its 128K window works out at about 9,143 tokens for every gigabyte you download. Its BenchLM score of 37.2 for the 120B version sits 16.3 points below the model above.

### 4. nemotron-3.5-bolt:74b-a9b — Best per gigabyte

<p class="small">74B MoE · 9B active · 25 GB · 256K context</p>

This model uses 9 billion of its 74 billion parameters for each word, so it answers like a mid-size model while holding the knowledge of a large one. It needs a 32 GB card or a 48 GB Mac. In that bracket, nothing else balances quality against speed as well.

<b>Why it ranks here.</b> At 25 GB it needs about 30 GB of memory once the context is included, so it wants a 32 GB card. Only 9 billion of its 74 billion parameters work on each word, which is why it answers at roughly the speed of a 9B model while still needing the whole file in memory. Its 256K window works out at about 10,240 tokens for every gigabyte you download. Its BenchLM score of 43.2 for the 74B-A9B version is 6 points ahead of the model above.

### 5. nemotron-3.5-lightning:30b-a3b — Built for always-on

<p class="small">30B MoE · 3B active · 25 GB · 1M context</p>

The name tells you the purpose. NVIDIA designed this model for agents that run all day, where throughput and cost per turn matter more than the quality of any single answer. With a million-token window and 3 billion active parameters, it can sit in the background of a machine without heating the room.

<b>Why it ranks here.</b> At 25 GB it needs about 30 GB of memory once the context is included, so it wants a 32 GB card. Only 3 billion of its 30 billion parameters work on each word, which is why it answers at roughly the speed of a 3B model while still needing the whole file in memory. Its million-token window works out at about 40,000 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 7. devstral-small-2:24b — The file-editing agent

<p class="small">24B dense · 15 GB · 384K context · Apache 2.0</p>

If the tools your agent calls are read a file, write a file and run the tests, this is the specialist for the job. It is trained to explore a codebase through tools and to make several coordinated edits, and it reads screenshots. The Apache 2.0 licence makes it the safe choice for anything you ship.

<b>Why it ranks here.</b> At 15 GB it needs about 18 GB of memory once the context is included, so it wants a 24 GB card. Its 384K window works out at about 25,600 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 9. llama3.1:70b / 8b — The reference baseline

<p class="small">8B or 70B · 4.9 / 43 GB · 128K context</p>

This model is two years old and it is still the one every tool schema on the internet was tested against. When a new framework's function calling misbehaves, running the same call through Llama 3.1 8B tells you whether the bug is yours or the model's. Keep the 8B installed as a control rather than as your agent.

<b>Why it ranks here.</b> At 43 GB it needs about 52 GB of memory once the context is included, so it wants an 80 GB card. Its 128K window works out at about 2,977 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

</div>
</details>

<p class="lab">The verdict</p>

Test before you commit. Write five tool schemas of your own, including one with nested objects, one with a fixed list of choices and one with an optional field, then run them twenty times through two candidates. The model that never invents a parameter wins, even if it scores lower elsewhere. For 2027, favour models that let you switch thinking off and offer at least a 128K window, because those are the two features an agent actually uses.

<b>Also on the shelf.</b> The rest of the group includes qwen3:30b-a3b, hermes3, mistral-small3.2, mistral-nemo:12b, llama3-groq-tool-use, command-r7b and the command-r family. At the very bottom sits functiongemma:270m, a 300 MB specialist trained only to emit function calls. It is far too small to reason, but it is ideal as a router in front of a bigger model.

---

<p class="eyebrow">14 models ranked · slower answers, better thinking</p>

## 4. Best local LLMs for reasoning, maths and logic

Reasoning models think before they answer, which makes them slower and better at maths, logic and planning. The best local reasoning model you can run on one graphics card is Qwen3.8-27B.

A reasoning model writes out its working before it answers. That is the whole idea. The extra words give it room to try an approach, notice that it is wrong and start again. On arithmetic, logic puzzles, planning and multi-step analysis the gain is large. On a request like summarise this email, it is a waste of time and electricity.

Two practical points follow. First, thinking tokens fill the context window before the answer even begins, so the window matters more here than anywhere else. Two sizes of the same family can differ widely, as Qwen3 does with 40K for the 8B and 256K for the 4B. Second, most thinking models from 2026 let you turn reasoning off for a single request, either with a flag in the Python library or by typing a command in a session. Use it.

<details>
<summary class="btn ghost"><span class="lbl">Read the ranking, one by one</span><span class="arrow">&#8595;</span></summary>
<div class="stack art">
<span aria-hidden="true"></span>

### 1. ornith-1.5:397b — Top of the ladder

<p class="small">397B MoE · 242 GB · 256K context</p>

This is the highest-scoring model you can pull from Ollama and run yourself, at 63.1 on BenchLM's local ranking, and it also leads the coding table. At 242 GB it lives in a data centre rather than on a desk. Its value in this article is as a reference point: it is what best means in December 2026.

<b>Why it ranks here.</b> At 242 GB it needs about 290 GB of memory once the context is included, so it wants a server with several cards. Its 256K window works out at about 1,058 tokens for every gigabyte you download. Its BenchLM score of 63.1 for the 397B version puts it at the top of this group.

### 2. qwen3.8:27b — Best thinking on one GPU

<p class="small">27B dense · 18 GB · 256K context</p>

Here is a thinking mode that fits in 18 GB, with vision and tools attached and a quarter of a million tokens of window. On the maths and logic problems we would actually give a local model, it is the best answer available on one card. Being able to switch reasoning off keeps everyday use quick.

<b>Why it ranks here.</b> At 18 GB it needs about 22 GB of memory once the context is included, so it wants a 24 GB card. Its 256K window works out at about 14,222 tokens for every gigabyte you download. Its BenchLM score of 53.5 for the 27B version sits 9.6 points below the model above.

### 3. deepseek-r1 — The family that started it

<p class="small">1.5B to 671B · 5.2 GB to 404 GB · 128K context (160K at 671B)</p>

DeepSeek-R1 made the idea of a local reasoning model normal, and its smaller versions are still the best value in this chapter. The 8B is a 5.2 GB download that runs on a laptop and reasons better than models three times its size did a year earlier. The full 671B version is 404 GB and needs seven 80 GB cards, which makes it a different kind of purchase altogether.

<b>Why it ranks here.</b> At 5.2 GB it needs about 6.2 GB of memory once the context is included, so it wants an 8 GB card. Its 128K window works out at about 24,615 tokens for every gigabyte you download. Its BenchLM score of 44.3 for the 671B version sits 9.2 points below the model above.

### 4. deepseek-v3.1:671b — Hybrid, at frontier scale

<p class="small">671B MoE · 404 GB · 160K context</p>

This model can switch between thinking and not thinking, so one file covers both a hard maths problem and a quick lookup. It is 404 GB, which means a multi-card server, so realistically it is a shared machine for a team rather than a personal install.

<b>Why it ranks here.</b> At 404 GB it needs about 485 GB of memory once the context is included, so it wants a server with several cards. Its 160K window works out at about 396 tokens for every gigabyte you download. Its BenchLM score of 40.6 for the 671B version sits 3.7 points below the model above.

### 5. gpt-oss:120b — The best under 80 GB

<p class="small">120B MoE · 65 GB · 128K context · Apache 2.0</p>

OpenAI's larger open model is the strongest reasoner most people can physically host: 65 GB, one 80 GB card or a 128 GB Mac, and a licence that allows commercial use. Its answers are more careful than the 20B's, and it stays coherent across a long chain of reasoning, which is exactly where the smaller model struggles.

<b>Why it ranks here.</b> At 65 GB it needs about 78 GB of memory once the context is included, so it wants an 80 GB card. Its 128K window works out at about 1,969 tokens for every gigabyte you download. Its BenchLM score is 37.2.

### 6. qwen3 — Best small reasoner

<p class="small">0.6B to 235B · 523 MB to 142 GB · 40–256K by tag</p>

Qwen3 can think or not think, and the 4B version runs on an 8 GB laptop. That combination, real reasoning on cheap hardware, is why it still earns a place a generation later. Check the window on the tag you pick before you plan a long-document task around it.

<b>Why it ranks here.</b> At 523 MB it needs about 628 MB of memory once the context is included, so it wants an 8 GB card. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 9. phi4-reasoning:14b — Microsoft's maths specialist

<p class="small">14B dense · 11 GB · 32K context</p>

This model was trained hard on competition-style problems, and it shows on anything that looks like a word problem or a sketch of a proof. The 32K window is the limit: fine for a problem set, cramped for a long document. On a 16 GB card it is the best pure maths option in the library.

<b>Why it ranks here.</b> At 11 GB it needs about 13 GB of memory once the context is included, so it wants a 16 GB card. Its 32K window works out at about 2,909 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

</div>
</details>

<p class="lab">The verdict</p>

Choose by budget and by how much thinking you need. The DeepSeek-R1 8B and Qwen3 4B are the value picks for laptops, Phi-4-reasoning 14B is the maths specialist for 16 GB, Qwen3.8-27B is the best all-round reasoner on one card, and anything above that is a server purchase. In every case, keep a non-thinking model installed beside it for the nine requests out of ten that do not need a chain of thought.

<b>Also on the shelf.</b> The rest of the group includes qwq:32b, which is exploratory and verbose but good at hard logic, openthinker, magistral:24b, exaone-deep in 2.4B, 7.8B and 32B sizes, phi4:14b, mathstral, qwen2-math, and the very small deepscaler:1.5b and smallthinker:3b for edge devices.

---

<p class="eyebrow">15 models ranked · generalists first, ocr specialists where they win</p>

## 5. Best local vision models for OCR, documents and images

The best local vision model is Qwen3-VL, but a dedicated OCR model such as GLM-OCR will beat it on scanned text. The choice depends on whether you need understanding or transcription.

Most general models now accept an image, so the useful question is no longer whether a model can see. It is what you want it to see. Four jobs come up again and again: reading the text off a scan or a screenshot, describing a photograph, answering questions about a chart or a diagram, and pointing at something specific in a picture. Different models are good at different ones.

There is also a hardware point worth knowing before you download anything. A vision model carries an image encoder alongside its language weights, so it uses more memory than its parameter count suggests. A 4B vision model is a realistic laptop proposition. A 12B one is not.

<details>
<summary class="btn ghost"><span class="lbl">Read the ranking, one by one</span><span class="arrow">&#8595;</span></summary>
<div class="stack art">
<span aria-hidden="true"></span>

### 1. qwen3-vl — The strongest general family

<p class="small">2B to 235B · 1.9–143 GB · 256K context</p>

This is the best all-round vision family in the library, and it is unusually well spread. There is a 2B that fits almost anywhere, an 8B that handles screenshots and charts on a 16 GB card, and a 235B for server work. It reads dense documents, follows the layout of a user interface and answers questions about diagrams, which is the combination most people actually need.

<b>Why it ranks here.</b> At 1.9 GB it needs about 2.3 GB of memory once the context is included, so it wants an 8 GB card. Its 256K window works out at about 134,737 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 2. nemotron-3.5-super:120b — Vision at scale

<p class="small">120B MoE · 12B active · 90 GB · 1M context</p>

NVIDIA's large vision model pairs a million-token window with image input. That is what you want when the task is to compare forty pages of scans and say what changed between them. It needs two 80 GB cards or a 128 GB Mac. Few individuals will run it, but a team with a shared machine will find it hard to beat.

<b>Why it ranks here.</b> At 90 GB it needs about 108 GB of memory once the context is included, so it wants a server with several cards. Only 12 billion of its 120 billion parameters work on each word, which is why it answers at roughly the speed of a 12B model while still needing the whole file in memory. Its million-token window works out at about 11,111 tokens for every gigabyte you download. Its BenchLM score of 46.6 for the 120B version is the only published figure in this group.

### 3. gemma4 — Best laptop vision

<p class="small">e2b to 31b · 4.6–20 GB · 128–256K context</p>

This is the only family here that takes images and audio in the same download, and the only one with a genuinely good 2B vision model. Gemma 4 E2B is 4.6 GB and reads a screenshot on a laptop with no separate graphics card at all. For anyone who is not buying hardware for this, it is the practical choice.

<b>Why it ranks here.</b> At 4.6 GB it needs about 5.5 GB of memory once the context is included, so it wants an 8 GB card. Its 128K window works out at about 27,826 tokens for every gigabyte you download. Its BenchLM score is 33.9.

### 4. qwen3.5 — The step before

<p class="small">0.8B to 122B · 1.2–81 GB · 256K context</p>

The vision versions of Qwen3.5 are a generation older than Qwen3-VL, but they still handle charts, forms and photographs well. The 4B tag is one of the few vision models that runs happily in 8 GB of video memory. Worth knowing about if the newer family will not fit.

<b>Why it ranks here.</b> At 1.2 GB it needs about 1.4 GB of memory once the context is included, so it wants an 8 GB card. Its 256K window works out at about 213,333 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 5. minicpm-v4.6 / 4.5 — The document specialist

<p class="small">1B and 8B · 1.6 and 6.1 GB · 40–256K context</p>

This family does far better than its size suggests on invoices, receipts, forms and multi-page documents. If your task is to get the fields out of a PDF page, it beats general models several times larger, and both versions fit an 8 GB card.

<b>Why it ranks here.</b> At 6.1 GB it needs about 7.3 GB of memory once the context is included, so it wants an 8 GB card. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 6. glm-ocr — Best text per gigabyte

<p class="small">0.9B · 2.7 GB · 128K context</p>

This is a purpose-built OCR model with under a billion parameters, and it returns clean structured text from complex pages, tables included. At 2.7 GB it runs beside your chat model rather than instead of it. For scanned documents it is simply better than asking a general model to transcribe.

<b>Why it ranks here.</b> At 2.7 GB it needs about 3.2 GB of memory once the context is included, so it wants an 8 GB card. Its 128K window works out at about 47,407 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 7. molmo3 — Pointing and space

<p class="small">4B and 8B · 4.5 and 7.4 GB · 16K context</p>

Ai2's model is trained to point at things. It can tell you where the button is, which object is on the left, or how two images differ. If your task needs coordinates rather than descriptions, this is the family to look at, and both its weights and its data are openly published.

<b>Why it ranks here.</b> At 7.4 GB it needs about 8.9 GB of memory once the context is included, so it wants a 12 GB card. Its 16K window works out at about 2,162 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 8. molmoweb2 — Agents that read screenshots

<p class="small">2B, 4B, 9B and 27B builds · 2.0–18 GB · 256K context</p>

This family is not a chat model. It drives a browser, reads the page as an image and decides where to click next. Four sizes from 2B to 27B mean you can try it on a laptop and then scale the same task up on a workstation. For filling forms, checking prices and repeating web chores, it is the only local option built for the job.

<b>Why it ranks here.</b> At 2.0 GB it needs about 2.4 GB of memory once the context is included, so it wants an 8 GB card. Its 256K window works out at about 128,000 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

</div>
</details>

<p class="lab">The verdict</p>

Choose by job. For dense text from scans, use GLM-OCR, or DeepSeek-OCR, or MiniCPM-V4.6 if you also need to reason about the page. For general image understanding, use Qwen3-VL at whatever size fits, with Gemma 4 as the laptop answer. For coordinates and spatial questions, use Molmo3. And if the images are medical, skip this chapter and read the domain specialists instead.

<b>Also on the shelf.</b> The rest of the group includes qwen2.5vl, ministral-3 in 3B, 8B and 14B edge builds, llama3.2-vision:11b, gemma3, the ternary-weight bonsai-2, moondream:1.8b for thumbnails, and granite3.2-vision:2b.

---

<p class="eyebrow">9 models ranked · the smallest, strangest group in the library</p>

## 6. Best local models for audio and speech

There is no Whisper in the Ollama library any more. Audio is now a feature of multimodal models, and Gemma 4 is the one to install first.

There is no Whisper family in Ollama any more, which surprises people who remember running one. Audio has become a feature of multimodal models rather than a product of its own. You hand over a short clip and get text back, or in the omni models, a spoken reply. Only nine families carry the audio badge, which makes this the easiest chapter to survey and the hardest to shop in.

The honest caveat comes first. These models are tuned for short clips attached to a prompt, not for transcribing a two-hour interview. For long recordings, pair a local model with a dedicated speech-to-text tool and use this chapter for what it is good at: voice notes, spoken questions, sound classification and assistants that can hear.

<details>
<summary class="btn ghost"><span class="lbl">Read the ranking, one by one</span><span class="arrow">&#8595;</span></summary>
<div class="stack art">
<span aria-hidden="true"></span>

### 1. gemma4 — The default choice

<p class="small">e4b to 31b · 6.6–20 GB · 128–256K context</p>

This is the only family that combines audio, images and text in one download, using the same weights. If you want an assistant you can talk to and show things to, this is the answer, and the E4B version brings it to a laptop. It is also the audio model with the most documentation behind it, which counts for a lot in a group this new.

<b>Why it ranks here.</b> At 6.6 GB it needs about 7.9 GB of memory once the context is included, so it wants an 8 GB card. Its 128K window works out at about 19,394 tokens for every gigabyte you download. Its BenchLM score is 33.8.

### 2. nemotron3:33b — The omni model

<p class="small">33B MoE · 28 GB · 128K context · vision, audio, tools, thinking</p>

NVIDIA's Nano Omni brings video, audio, image and text understanding into one model, which is unusual, because most multimodal models stop at still pictures. For anything that involves a recording with pictures, such as a recorded meeting or a screen capture with narration, it is the only local option that sees both.

<b>Why it ranks here.</b> At 28 GB it needs about 34 GB of memory once the context is included, so it wants a 48 GB card. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 3. medgemma2 — Clinical audio

<p class="small">e4b and 26b · 6.6–19 GB · 128–256K context · vision, audio, thinking</p>

Google's health model takes audio and images as well as text, and it is aimed at real clinical work such as a dictated note or a photograph of a report. It is a serious tool for a narrow field, and it comes with an obvious warning. It is not a clinician, and nothing it produces should be treated as a diagnosis.

<b>Why it ranks here.</b> At 6.6 GB it needs about 7.9 GB of memory once the context is included, so it wants an 8 GB card. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 4. nemotron-3.5-bolt — Small and audio-aware

<p class="small">e2b and e4b · 4.1–7.9 GB · 128K context</p>

The compact member of NVIDIA's 3.5 family keeps audio and vision, and its E2B version stays inside 8 GB of video memory. It is the sensible pick for a device that is always on, such as a home assistant, a kiosk or a laptop that listens, where a 20 GB model would never stay loaded.

<b>Why it ranks here.</b> At 4.1 GB it needs about 4.9 GB of memory once the context is included, so it wants an 8 GB card. Its 128K window works out at about 31,220 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 5. lfm3-omni:2b — Speech in, speech out

<p class="small">2B · 2.0 GB · 125K context</p>

Liquid AI's omni model takes text, images, video and audio, and it can answer with speech instead of text, which no other model in the library does at this size. At 2 GB it runs on almost anything, and for a voice interface on a small device it is the interesting option.

<b>Why it ranks here.</b> At 2.0 GB it needs about 2.4 GB of memory once the context is included, so it wants an 8 GB card. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 6. lfm3-audio:2b — The audio-only specialist

<p class="small">2B · 1.7 GB · 125K context</p>

This is the same family with the other abilities stripped out: a compact audio model for on-device voice features, where you want the smallest download that still understands speech. Pair it with a larger text model rather than asking it to do everything.

<b>Why it ranks here.</b> At 1.7 GB it needs about 2.0 GB of memory once the context is included, so it wants an 8 GB card. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 9. embeddinggemma-biomed — Clinical audio search

<p class="small">740M · about 1.3 GB · 8K context</p>

Google's medical embedder puts text, images and audio into the same space, which is what a hospital archive needs. You can search a folder of dictated notes and scanned reports with a single query. It is a retrieval model rather than a generator, so it belongs beside a clinical model rather than instead of one.

<b>Why it ranks here.</b> At 1.3 GB it needs about 1.6 GB of memory once the context is included, so it wants an 8 GB card. Its 8K window works out at about 6,154 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

</div>
</details>

<p class="lab">The verdict</p>

If you want one model that hears, sees and talks, install Gemma 4 and stop reading. If your audio comes with video, Nemotron3 33B is the only local option. If you are building a device, LFM3-Omni and Nemotron-3.5-Bolt are the two sizes to try first. For transcribing long recordings, reach for a dedicated speech tool, because this group is not that.

<b>Also on the shelf.</b> The rest of the group includes d1-omni, a 600M and 2B decision model that accepts audio for routing on spoken input, and embeddinggemma-2, which embeds text, images and audio for search across a mixed archive.

---

<p class="eyebrow">12 models ranked · choose once, then do not change casually</p>

## 7. Best embedding models for RAG and semantic search

The best local embedding model for retrieval quality is Qwen3-Embedding; the best for a first prototype is still nomic-embed-text, and the best for a mixed corpus of text, images and audio is EmbeddingGemma 2.

An embedding model does not chat. It turns a piece of text into a long list of numbers, called a vector, and it places that vector so that passages with similar meaning land close together. This is the machinery behind chat with your documents. You split a corpus into chunks, embed every chunk once, then embed the question at search time and fetch the nearest chunks.

Two rules matter more than the model you pick. First, the model that indexed the corpus must be the one that answers the query, because mixing them returns nonsense. Second, changing models means re-embedding everything, since vectors from different models cannot be compared. So this is a decision to make deliberately. The number of dimensions also fixes the size of your database.

<details>
<summary class="btn ghost"><span class="lbl">Read the ranking, one by one</span><span class="arrow">&#8595;</span></summary>
<div class="stack art">
<span aria-hidden="true"></span>

### 1. qwen3-embedding — Best retrieval quality

<p class="small">0.6B, 4B, 8B · 639 MB to 4.7 GB · 32–40K context</p>

This is the strongest embedder in the library, and the only one that scales from a 639 MB laptop version to an 8B model for a server. It covers more than a hundred languages, which matters if your corpus is not all English. For production search where quality is the constraint, start with the 0.6B and move up only if your own tests say you need to.

<b>Why it ranks here.</b> At 639 MB it needs about 767 MB of memory once the context is included, so it wants an 8 GB card. Its 32K window works out at about 51,280 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 2. embeddinggemma-2 — The multimodal embedder

<p class="small">270M to 740M · 304 MB to 1.3 GB</p>

Google's 2026 family is the one to pick when your corpus is not pure text. The 440M and 740M versions put images and audio into the same space, so one search can return a screenshot, a recording and a paragraph. The readme says 8K tokens of context while the tags page says 256K, so plan around the smaller figure until they agree.

<b>Why it ranks here.</b> At 304 MB it needs about 365 MB of memory once the context is included, so it wants an 8 GB card. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 3. bge-m3 — Three retrieval modes in one

<p class="small">567M · 1.2 GB · 8K context</p>

BGE-M3 produces dense vectors, sparse keyword weights and multi-vector representations from one model. That lets you combine meaning-based search with exact keyword matching without running two systems. Its multilingual coverage is excellent. It is slightly heavier than its parameter count suggests, and worth it for hybrid search.

<b>Why it ranks here.</b> At 1.2 GB it needs about 1.4 GB of memory once the context is included, so it wants an 8 GB card. Its 8K window works out at about 6,667 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 4. snowflake-arctic-embed2:568m — Enterprise search

<p class="small">568M · about 1.2 GB · 8K context</p>

This one is tuned for long documents and enterprise search, with a long context and steady behaviour across domains. It is the embedder to pick for a corpus of reports, contracts or manuals, where chunks are large and the vocabulary is specialised.

<b>Why it ranks here.</b> At 1.2 GB it needs about 1.4 GB of memory once the context is included, so it wants an 8 GB card. Its 8K window works out at about 6,667 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 5. nomic-embed-text-v2-moe — The multilingual upgrade

<p class="small">mixture-of-experts · 958 MB · 512 context</p>

This is Nomic's successor to the model everyone already uses, with the same convenient design and real multilingual coverage. The catch is a 512-token window, shorter than the original's 2K, so keep chunks small. If your corpus mixes languages and you already use Nomic, this is the cheapest upgrade path. Remember that switching means re-embedding everything, so make the move on purpose.

<b>Why it ranks here.</b> At 958 MB it needs about 1.1 GB of memory once the context is included, so it wants an 8 GB card. Its 512-token window works out at about 534 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 6. mxbai-embed-large:335m — High quality, short window

<p class="small">335M · 670 MB · 512 context</p>

This is a well-regarded English embedder with 1024 dimensions and a quality edge over Nomic at a similar size. The catch is a 512-token window, which is small enough to cut paragraphs in half. Use it for sentence and paragraph search rather than whole documents.

<b>Why it ranks here.</b> At 670 MB it needs about 804 MB of memory once the context is included, so it wants an 8 GB card. Its 512-token window works out at about 764 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 8. nomic-embed-text:v1.5 — The default

<p class="small">137M · 274 MB · 2K context</p>

This model is two years old and only 274 MB, and it is still the sensible first choice for a prototype. Every vector database and RAG framework has an example that uses it, so you will not lose an afternoon to setup. Its 2K window means small chunks. Move to a bigger model once your own tests show that quality, rather than convenience, is your problem.

<b>Why it ranks here.</b> At 274 MB it needs about 329 MB of memory once the context is included, so it wants an 8 GB card. Its 2K window works out at about 7,474 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 12. all-minilm — The fastest thing that works

<p class="small">22M and 33M · 46 and 67 MB · 512 context</p>

This is 46 megabytes and fast enough to embed in the background on a processor without a graphics card. Quality is well below the leaders, but for semantic hints in a search box, de-duplication and clustering at scale it is often enough. It is also the only option here that costs almost nothing to run.

<b>Why it ranks here.</b> At 67 MB it needs about 80 MB of memory once the context is included, so it wants an 8 GB card. Its 512-token window works out at about 7,642 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

</div>
</details>

<p class="lab">The verdict</p>

For a prototype, use nomic-embed-text. For production text search, use qwen3-embedding:0.6b, and go bigger only when your own tests justify it. For a mixed corpus of text, images and audio, use embeddinggemma-2. Whichever you choose, write the model name into your database schema on the first day, because the cost of switching is re-embedding the corpus, and that is the cost people forget.

<b>Also on the shelf.</b> The rest of the group includes bge-large, snowflake-arctic-embed, paraphrase-multilingual:278m for fifty-plus languages, granite-embedding in 30M and 278M sizes, embeddinggemma:300m, and laya, a 421M model from Convai that returns both embeddings and decisions.

---

<p class="eyebrow">14 models ranked · the tier that fits a laptop</p>

## 8. Best small local LLMs for laptops, phones and edge devices

Four billion parameters is the new seven: the best small local LLM, Gemma 4 E4B, reads screenshots and calls tools on a laptop with 8 GB of VRAM.

Everything in this chapter is four billion parameters or fewer, which in practice means it runs on a laptop with no separate graphics card, on a phone, or in the background of a machine that is already busy. Two years ago that meant a model that could just about answer questions. It now means a model that can read a screenshot, call a tool and follow instructions.

Small models earn their place for reasons other than convenience. They stay loaded, so there is no ten-second wait while weights move into memory. They are cheap enough to run on every request, which makes them the right choice for sorting and routing work in front of a bigger model. And they are the only tier where you can keep three installed and switch between them without thinking.

<details>
<summary class="btn ghost"><span class="lbl">Read the ranking, one by one</span><span class="arrow">&#8595;</span></summary>
<div class="stack art">
<span aria-hidden="true"></span>

### 1. gemma4:e4b / e2b — The best small models

<p class="small">4B and 2B · 6.6 and 4.6 GB · 128K context</p>

Google's efficient versions are the high point of this tier. The 4B model has vision, tools and audio, and the 2B still reads images. Install the E4B on a laptop with 8 GB of video memory and no plans to buy more. Choose the E2B when even that is too much.

<b>Why it ranks here.</b> At 4.6 GB it needs about 5.5 GB of memory once the context is included, so it wants an 8 GB card. Its 128K window works out at about 27,826 tokens for every gigabyte you download. Its BenchLM score is 33.9.

### 2. qwen3.5:4b / 2b / 0.8b — The newest small ladder

<p class="small">0.8B to 4B · 1.3–3.3 GB · 256K context</p>

The 4B version of Qwen3.5 is close to what a 30B model could do in 2024, and it carries a 256K window. That is a strange amount of room for the size, and it is genuinely useful for reading a long file on a small machine. The 0.8B at 1.3 GB is the one to try on a phone or a single-board computer.

<b>Why it ranks here.</b> At 1.3 GB it needs about 1.6 GB of memory once the context is included, so it wants an 8 GB card. Its 256K window works out at about 196,923 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 3. qwen3:4b / 1.7b / 0.6b — Thinking on a laptop

<p class="small">0.6B to 4B · 523 MB to 2.5 GB · 40–256K by tag</p>

This was the first small model that could reason. The 4B version thinks before it answers, and you can switch that off when you only want a quick reply. It is still the best 8 GB laptop choice of its generation, and the safest small model to build on, because its behaviour is well documented.

<b>Why it ranks here.</b> At 523 MB it needs about 628 MB of memory once the context is included, so it wants an 8 GB card. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 4. gemma3:4b / 1b / 270m — Vision at 270M

<p class="small">270M to 4B · 292 MB to 3.4 GB</p>

The 4B version reads images, and the 270M version is small enough to sit inside a browser tab or a phone app. Quality trails the 2026 models, but the range from a quarter of a gigabyte upward makes this the easiest family to prototype a product with and shrink later.

<b>Why it ranks here.</b> At 292 MB it needs about 350 MB of memory once the context is included, so it wants an 8 GB card. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 5. phi4-mini:3.8b — Maths in your pocket

<p class="small">3.8B · 2.5 GB · 128K context</p>

Microsoft's small model was trained on textbook-quality material, and it shows on arithmetic and word problems, where it beats models twice its size. Its window is 128K, but maths is what it is for. Keep it as a calculator rather than a librarian.

<b>Why it ranks here.</b> At 2.5 GB it needs about 3.0 GB of memory once the context is included, so it wants an 8 GB card. Its 128K window works out at about 51,200 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 6. qwen2.5:3b / 1.5b / 0.5b — The proven workhorse

<p class="small">0.5B to 3B · 398 MB to 1.9 GB · 32K context</p>

This family covers twenty-nine languages, calls tools, and its 0.5B version runs on a small single-board computer. It is a generation behind, but it is also the small model with the most community tooling and the fewest surprises. Reach for it when you need something that works on odd hardware.

<b>Why it ranks here.</b> At 398 MB it needs about 478 MB of memory once the context is included, so it wants an 8 GB card. Its 32K window works out at about 82,332 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 7. llama3.2:3b / 1b — The mobile default

<p class="small">1B and 3B · 1.3 and 2.0 GB · 128K context</p>

Meta's tiny models remain the standard choice for on-device demos, and the 1B is small enough to ship inside an app. They call tools, they follow short instructions, and they are the models most tutorials assume when they say run this on your phone.

<b>Why it ranks here.</b> At 2.0 GB it needs about 2.4 GB of memory once the context is included, so it wants an 8 GB card. Its 128K window works out at about 64,000 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 8. granite4.2:3b — Enterprise formatting

<p class="small">3B · 2.2 GB · 128K context · Apache 2.0</p>

IBM's small model is the least exciting and most predictable entry in this chapter. It follows output formats, it cites what it was given, and it does not improvise. At 2.2 GB with a 128K window it is the one to use when a program downstream has to receive exactly the JSON you asked for.

<b>Why it ranks here.</b> At 2.2 GB it needs about 2.6 GB of memory once the context is included, so it wants an 8 GB card. Its 128K window works out at about 58,182 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

</div>
</details>

<p class="lab">The verdict</p>

Four billion parameters is the new seven. If you have a laptop with 8 GB of video memory, Gemma 4 E4B or Qwen3.5-4B will do most of what you want, including reading screenshots. If you are building something that ships to other people, prototype on Qwen2.5 or Llama 3.2 for predictability, and move up to the 2026 families once your prompts are stable.

<b>Also on the shelf.</b> The rest of the group includes lfm3:1.7b and lfm2 for local agents, the ternary-weight bonsai-2 at 2B and 4B, smollm2 down to 135M, moondream:1.8b for image questions, tinyllama, and the specialists functiongemma:270m and tev1:0.8b for routing.

---

<p class="eyebrow">14 models ranked · two jobs that get confused</p>

## 9. Best local guardrail and decision models for AI safety

Two different jobs get filed together here: guard models score text for harm, and decision models turn text into a label, a probability or a rating in a single forward pass.

This chapter covers two different tools that are usually filed together. Guard models read a piece of text, such as a user's question or a model's answer, and score it for harm, abuse or a policy breach. Decision models answer a narrower question. Given this text, this state or this image, and this list of options, which one applies? They return a choice, a yes or no probability, or a rating.

The second kind is the more useful one for builders. Asking a chat model to reply with JSON containing one of five labels works about ninety-five times out of a hundred, and the other five are what break your pipeline. A decision model does the same job in one pass, costs a fraction of the compute, and returns a probability you can set a threshold on. If you have ever written a script to clean up a model's JSON, this group is for you.

<details>
<summary class="btn ghost"><span class="lbl">Read the ranking, one by one</span><span class="arrow">&#8595;</span></summary>
<div class="stack art">
<span aria-hidden="true"></span>

### 1. gpt-oss-safeguard:120b / 20b — Safety with reasons

<p class="small">20B or 120B MoE · 14 / 65 GB · 128K context</p>

OpenAI's safety models do more than flag content. They explain which policy it breaks, which is what you need when a moderation decision has to be reviewed by a person. The 20B version runs on a 16 GB card. Both are built on gpt-oss, so they inherit the same reliable tool calling.

<b>Why it ranks here.</b> At 65 GB it needs about 78 GB of memory once the context is included, so it wants an 80 GB card. Its 128K window works out at about 1,969 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 2. granite4.1-guardian:8b — IBM's judge

<p class="small">8B · 6.9 GB · 128K context</p>

This model is trained to judge whether prompts and responses meet named harm categories, and it is one of the few that works in both directions: on what goes in and on what comes out. It is Apache 2.0, it is small enough to sit beside your main model, and it is the most practical default for a self-hosted application.

<b>Why it ranks here.</b> At 6.9 GB it needs about 8.3 GB of memory once the context is included, so it wants a 12 GB card. Its 128K window works out at about 18,551 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 3. llama-guard3:8b / 1b — The standard classifier

<p class="small">1B and 8B · 1.6 and 4.9 GB · 128K context</p>

Meta's content-safety classifier returns a safe or unsafe verdict along with a category. The 1B version is fast enough to run on every single request without anyone noticing. It is also the model most frameworks connect by default, which makes it the easiest first guardrail to add.

<b>Why it ranks here.</b> At 4.9 GB it needs about 5.9 GB of memory once the context is included, so it wants an 8 GB card. Its 128K window works out at about 26,122 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 4. shieldgemma — Policy by policy

<p class="small">2B, 9B, 27B · 1.7–17 GB · 8K context</p>

Google's safety models score inputs and outputs against policies you define. Their small sizes make it practical to run several at once, one per policy. The 8K window limits them to single messages rather than long conversations.

<b>Why it ranks here.</b> At 1.7 GB it needs about 2.0 GB of memory once the context is included, so it wants an 8 GB card. Its 8K window works out at about 4,706 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 5. clef:27b / clef-flash:9b — Typed decisions

<p class="small">9B and 27B · 11 and 20 GB · 256K context</p>

Cloudflare's model turns a state plus a list of typed questions into decisions, and the larger version accepts images. It fits the shape of problem where a support ticket or a form has to be routed on several attributes at once. It replaces a stack of brittle prompts with a single call.

<b>Why it ranks here.</b> At 20 GB it needs about 24 GB of memory once the context is included, so it wants a 24 GB card. Its 256K window works out at about 12,800 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 6. pplx-decider:27b / pplx-decider-flash:4b — Search-grade routing

<p class="small">4B and 27B · 5.6 and 17 GB · 256K context</p>

These are Perplexity's decision models, built on Qwen3.8-27B, and they return choices, yes or no probabilities and scores. The 4B flash version is the interesting one, because it is small enough to run on a laptop for query routing and relevance scoring.

<b>Why it ranks here.</b> At 17 GB it needs about 20 GB of memory once the context is included, so it wants a 24 GB card. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 12. bespoke-minicheck:7b — The fact-checker

<p class="small">7B · 4.7 GB · 32K context</p>

Give it a document and a claim, and it answers yes or no on whether the document supports the claim. That is exactly the check a retrieval system needs before it shows a citation, and nothing else in the library does it as directly. At under five gigabytes it catches the failure that damages trust fastest: a confident answer with a source that does not say it.

<b>Why it ranks here.</b> At 4.7 GB it needs about 5.6 GB of memory once the context is included, so it wants an 8 GB card. Its 32K window works out at about 6,809 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

</div>
</details>

<p class="lab">The verdict</p>

Guard both ends of the pipe. Llama Guard 3 1B on the input costs almost nothing, and Granite Guardian 8B or gpt-oss-safeguard 20B on the output gives you reasons you can audit. If you are fighting JSON parsing in a classification step, replace the chat model with a decision model such as d3, clef, nimble-v3 or nemotron-3.5-decision, and you will delete more code than you add.

<b>Also on the shelf.</b> The rest of the group includes d3 in sizes from 2B to 27B, d1 and d1-omni from Liquid AI, nimble and nimble-v3 from Bespoke Labs, autotrust-jev, nemotron-3.5-decision:8b, tev1:4b, strands-decider:2b, laya, and granite3-guardian for older deployments.

---

<p class="eyebrow">11 models ranked · dedicated translators first</p>

## 10. Best local LLMs for translation and Indian languages

The best local model for document translation is TranslateGemma, trained for the task across 55 languages; for conversational translation and Indic scripts, Gemma 4 and Qwen3.5 are the stronger generalists.

Every good general model can translate, and for a single sentence that is fine. Translation as a task has different demands. It needs the same terminology across a whole document, it needs faithfulness more than fluency, and it needs coverage of language pairs that were thinly represented in training. A few families are built for exactly that, and they are worth knowing about before you settle for asking a chat model nicely.

If you work with Indian languages, two practical points. Coverage is not the same as quality, because a model advertising a hundred languages may be excellent in six and mediocre in the rest, so test your own pair rather than trusting the list. And script handling matters. Devanagari, Bengali, Tamil and Telugu output should be checked for transliteration errors, not just for meaning.

<details>
<summary class="btn ghost"><span class="lbl">Read the ranking, one by one</span><span class="arrow">&#8595;</span></summary>
<div class="stack art">
<span aria-hidden="true"></span>

### 1. translategemma — Built to translate

<p class="small">4B, 12B, 27B · 3.3–17 GB · 128K context</p>

This family is built on Gemma 3 and trained specifically for translation across 55 languages, rather than picking it up as a side effect of chat. The output is more literal and more consistent than a general model's, which is what you want for subtitles, manuals and anything with a glossary. The 4B version runs on a modest laptop, which makes serious translation a local job rather than an API bill.

<b>Why it ranks here.</b> At 3.3 GB it needs about 4.0 GB of memory once the context is included, so it wants an 8 GB card. Its 128K window works out at about 38,788 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 2. gemma4 — Widest everyday coverage

<p class="small">e2b to 31b · 4.6–20 GB · 128–256K context</p>

Google's family has the broadest language coverage of anything here, and it handles mixed input such as a screenshot of a menu or a voice note in another language, which the dedicated translators do not. For conversation and for anything where tone matters more than literal accuracy, it is the better tool.

<b>Why it ranks here.</b> At 4.6 GB it needs about 5.5 GB of memory once the context is included, so it wants an 8 GB card. Its 128K window works out at about 27,826 tokens for every gigabyte you download. Its BenchLM score is 33.9.

### 3. qwen3.5 / qwen3 — Strong on Indian and East Asian scripts

<p class="small">4B to 122B · 3.3–81 GB · 256K context</p>

The Qwen families cover more than a hundred languages, and they are unusually good with Indian and East Asian scripts for their size. The 9B version of Qwen3.5 is the sweet spot on a 24 GB machine for bilingual work: fast, accurate enough for business correspondence, and able to reason about idiom when you ask it to.

<b>Why it ranks here.</b> At 3.3 GB it needs about 4.0 GB of memory once the context is included, so it wants an 8 GB card. Its 256K window works out at about 77,576 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 4. aya-expanse — Cross-lingual specialist

<p class="small">8B and 32B · 5.1 and 20 GB · 8K context</p>

Cohere's family is trained for multilingual tasks rather than English-first work, across 23 languages. Its tags on Ollama have an 8K window, so translate a long document in sections. It follows instructions about register and terminology unusually well, so a request like formal, technical, keep the product names actually works.

<b>Why it ranks here.</b> At 20 GB it needs about 24 GB of memory once the context is included, so it wants a 24 GB card. Its 8K window works out at about 400 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 5. aya — Low-resource pairs

<p class="small">8B and 35B · 4.8 and 20 GB · 8K context</p>

The original Aya covers 101 languages and remains the best open option for pairs that other models barely acknowledge. Quality is uneven, which is the nature of thin training data, but for languages with very little material, having something at all is the difference between a workflow and no workflow.

<b>Why it ranks here.</b> At 20 GB it needs about 24 GB of memory once the context is included, so it wants a 24 GB card. Its 8K window works out at about 400 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 6. exaone3.5 — Korean and English

<p class="small">2.4B, 7.8B, 32B · 1.6–19 GB · 32K context</p>

LG's family is trained for Korean and English specifically rather than as part of a hundred-language list, and it shows in register and in honorifics. The 2.4B version is small enough to run on a phone, which is unusual for a language pair that most models treat as an afterthought.

<b>Why it ranks here.</b> At 1.6 GB it needs about 1.9 GB of memory once the context is included, so it wants an 8 GB card. Its 32K window works out at about 20,000 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 7. granite4.2 — Enterprise multilingual

<p class="small">3B, 8B, 30B · 2.2–18 GB · 128K context</p>

IBM's family covers a dozen languages with an emphasis on business documents, consistent formatting and answers that suit retrieval. It is Apache 2.0, its output is predictable, and the 3B version runs anywhere. This is the choice for translating internal documentation at scale rather than prose.

<b>Why it ranks here.</b> At 2.2 GB it needs about 2.6 GB of memory once the context is included, so it wants an 8 GB card. Its 128K window works out at about 58,182 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 8. yi / glm4 / llama2-chinese — Chinese-first

<p class="small">6B to 34B · 3.5–19 GB · 4–128K context</p>

Models trained Chinese-first rather than English-first handle idiom, measure words and formal register that translated-from-English models flatten. Yi-34B is the strongest open bilingual at its size, GLM-4 9B is the practical laptop version, and Llama 2 Chinese is the older one you will still find in tutorials.

<b>Why it ranks here.</b> At 3.8 GB it needs about 4.6 GB of memory once the context is included, so it wants an 8 GB card. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

</div>
</details>

<p class="lab">The verdict</p>

For documents, subtitles and anything with a glossary, use TranslateGemma. For conversation, or when the input is a photograph or a voice note, use Gemma 4 or Qwen3.5. For a pair that the mainstream models barely cover, try Aya before you decide that nothing local will work. Whatever you choose, test it on a hundred sentences of your own text in your own field, because translation is where general benchmarks mislead the most.

<b>Also on the shelf.</b> The rest of the group includes command-r7b-arabic:7b for Modern Standard Arabic, sailor2 for Southeast Asian languages, paraphrase-multilingual:278m for cross-language search, and mistral-nemo and mistral-small for European pairs.

---

<p class="eyebrow">9 models ranked · narrow, predictable, and worth knowing</p>

## 11. Best specialised local models: medical, SQL and data extraction

Domain specialists beat general models several times their size at one narrow job, and fail badly outside it. That is why they belong at the edges of a pipeline.

A domain specialist is trained for one job, and it does that job better than a general model several times its size. The trade is stark. Outside its field it falls apart quickly, sometimes embarrassingly so. That is fine as long as you know which side of the line you are on, and it is why these models belong at the edges of a pipeline rather than in the middle of one.

SQL is the clearest example. A general model will happily write a plausible query against a schema it half remembers. A model trained for text-to-SQL gets the joins right. The same is true of pulling fields out of an invoice, which has a fixed output shape, and a model trained on that shape beats a larger one that has to be talked into it.

<details>
<summary class="btn ghost"><span class="lbl">Read the ranking, one by one</span><span class="arrow">&#8595;</span></summary>
<div class="stack art">
<span aria-hidden="true"></span>

### 1. medgemma2 — Clinical, and clearly labelled

<p class="small">e4b and 26b · 6.6–19 GB · 128–256K context · vision, audio, thinking</p>

This is Google's most advanced open model for health work. It reads radiology images and clinical text, it takes dictation, and it is aimed at real workflows rather than exam questions. Treat it as a documentation and triage assistant. It is not a clinician, its output must be reviewed, and no part of a diagnosis should rest on it.

<b>Why it ranks here.</b> At 6.6 GB it needs about 7.9 GB of memory once the context is included, so it wants an 8 GB card. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 2. medgemma / medgemma1.5 — The established medical model

<p class="small">4B and 27B · 3.3–17 GB · 128K context</p>

This is the previous generation, and it is still the most widely used open medical vision model, with the most community tooling around it. If you are building a research pipeline or teaching with local models, its documentation and examples are worth more than the newer model's extra points.

<b>Why it ranks here.</b> At 3.3 GB it needs about 4.0 GB of memory once the context is included, so it wants an 8 GB card. Its 128K window works out at about 38,788 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 3. meditron / medllama2 — Guideline-style answers

<p class="small">7B to 70B · 3.8 and 39 GB · 2–4K context</p>

These are Llama 2 based models trained on medical literature and guidelines. They are good at the shape of a medical answer, which means a differential, the evidence behind it and a caveat. They are limited by a 4K window that rules out long records. They are historically important and still useful for exam-style and guideline questions.

<b>Why it ranks here.</b> At 39 GB it needs about 47 GB of memory once the context is included, so it wants a 48 GB card. Its 4K window works out at about 103 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 4. sqlcoder / duckdb-nsql — Text to SQL

<p class="small">7B and 15B · 3.8–9.0 GB · 8–32K context</p>

These models are trained on the text-to-SQL task itself, with the schema placed in the prompt. They get joins, aggregations and column names right far more often than a general model of the same size, and they run on a 12 GB card. If your application turns questions into queries, this is the most valuable specialist in the chapter.

<b>Why it ranks here.</b> At 9.0 GB it needs about 11 GB of memory once the context is included, so it wants a 12 GB card. Its 8K window works out at about 889 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 5. rnj-1:8b — Code and science, from scratch

<p class="small">8B · 5.1 GB · 32K context</p>

Essential AI trained this 8B model from scratch rather than fine-tuning someone else's, with an emphasis on code and science, and released it under the MIT licence. That is the cleanest licence in this group, and it makes the model a good technical generalist when you want something you can audit.

<b>Why it ranks here.</b> At 5.1 GB it needs about 6.1 GB of memory once the context is included, so it wants an 8 GB card. Its 32K window works out at about 6,275 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 6. nuextract:3.8b — Schema in, JSON out

<p class="small">3.8B · 2.2 GB · 4K context</p>

Give it a schema and a document and it returns structured data, without the negotiation a chat model needs. At 2.2 GB it is the cheapest reliable way to turn a folder of short PDFs into rows, and its size means it can run in parallel with the model that writes the summaries.

<b>Why it ranks here.</b> At 2.2 GB it needs about 2.6 GB of memory once the context is included, so it wants an 8 GB card. Its 4K window works out at about 1,818 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 7. reader-lm:1.5b / 0.5b — HTML to Markdown

<p class="small">0.5B and 1.5B · 352 and 935 MB · 250K context</p>

Jina's model converts raw HTML into clean Markdown, stripping navigation, scripts and boilerplate. It is a preparation step rather than a chatbot, and it improves every retrieval pipeline that reads web pages. It is the least glamorous and most useful model in this article.

<b>Why it ranks here.</b> At 935 MB it needs about 1.1 GB of memory once the context is included, so it wants an 8 GB card. Its 250K window works out at about 267,380 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

### 8. granite4.2 — Enterprise documents

<p class="small">3B, 8B, 30B · 2.2–18 GB · 128K context · Apache 2.0</p>

This is not a specialist in the medical or SQL sense, but it is the family to reach for when the domain is simply your own internal documentation. It answers with citations, it holds formatting, it covers a dozen languages and it ships under a licence you can put in a product. The 8B version is the balance point.

<b>Why it ranks here.</b> At 2.2 GB it needs about 2.6 GB of memory once the context is included, so it wants an 8 GB card. Its 128K window works out at about 58,182 tokens for every gigabyte you download. No published score covers this one, so the placement rests on its class, licence and recency rather than a number.

</div>
</details>

<p class="lab">The verdict</p>

Use specialists at the edges of a pipeline, not in the middle. Nuextract and Reader-LM prepare data, SQLCoder answers questions about it, and embeddinggemma-biomed indexes the medical part. And keep the warning attached to the clinical models: they are research and documentation tools, they need review by a qualified professional, and they are not a substitute for one.

<b>Also on the shelf.</b> The rest of the group includes embeddinggemma-biomed:740m for clinical retrieval, and codegeex4 and qwen2-math for narrower technical tasks. Each is a one-job tool: install it for that job and keep a general model for everything else.

---

<p class="eyebrow">A five-minute plan, by machine</p>

## 12. What to install first, by hardware

A FIVE-MINUTE PLAN, BY MACHINE

If you have read this far and want a shopping list rather than a survey, this is it. One model per tier, one command to install it, and a way to check in five minutes whether the ranking holds for your work.

<div class="logwrap mscroll" tabindex="0" role="region" aria-label="Memory and what to install"><table><thead><tr><th scope="col">Memory</th><th scope="col">Install first</th><th scope="col">Why</th></tr></thead><tbody><tr><td data-th="Memory">8 GB VRAM, 16 GB RAM</td><td data-th="Install first">qwen3.5:4b, gemma4:e4b, qwen3:4b</td><td data-th="Why">The 4B tier is where a modern laptop lives. Gemma 4 E4B reads images and takes audio; Qwen3.5-4B is the newest and has a 256K window; Qwen3-4B is the safest if you want thinking you can switch off.</td></tr><tr><td data-th="Memory">12–16 GB</td><td data-th="Install first">gpt-oss:20b, phi4:14b, gemma3:12b</td><td data-th="Why">A 20B mixture-of-experts model is the sweet spot here: fast, competent at tools, and small enough to stay loaded.</td></tr><tr><td data-th="Memory">24 GB</td><td data-th="Install first">qwen3.8:27b, inkling-2-mini, qwen3-coder:30b</td><td data-th="Why">The best value in the library sits in this tier. One model for chat, code and screenshots, plus a coder if you want a specialist.</td></tr><tr><td data-th="Memory">32–48 GB</td><td data-th="Install first">qwen4:35b-a3b, nemotron-3.5-bolt:74b, ripple-preview:65b</td><td data-th="Why">Where mixture-of-experts starts to pay: 35B to 74B of knowledge at 3B to 9B of speed.</td></tr><tr><td data-th="Memory">64 GB+ or a Mac Studio</td><td data-th="Install first">qwen3-coder-next:80b, qwen3.5:122b-a10b, gpt-oss:120b</td><td data-th="Why">Long-horizon coding agents and the largest reasoning models that still run on one machine.</td></tr><tr><td data-th="Memory">128 GB+ or 4–8 cards</td><td data-th="Install first">deepseek-r1:671b, qwen3:235b, ornith-1.5:397b</td><td data-th="Why">Server territory: 235B to 671B mixtures of experts, shared by a team.</td></tr><tr><td data-th="Memory">No graphics card</td><td data-th="Install first">lfm2.5:8b, qwen3:4b, smollm2:1.7b</td><td data-th="Why">Four billion parameters or fewer, or a small mixture of experts with 1–2B active.</td></tr></tbody></table></div>

### On an RTX 4060 specifically

Eight gigabytes of video memory and sixteen of system memory is the most common gaming-laptop configuration, and it sets a hard ceiling: about six and a half gigabytes of weights is the practical maximum before the model starts paging. Of the 143 models ranked here, 90 fit in VRAM, 17 more run with partial offload at a few tokens per second, and 36 will not run at all. The picks that matter: gemma4:e4b or qwen3.5:4b for chat, qwen2.5-coder:7b for code, qwen3-vl:4b for screenshots, glm-ocr for scans, deepseek-r1:8b for reasoning, and nomic-embed-text for retrieval. Everything bigger is a different machine.

### The five-minute test

Install two candidates, then run the same ten prompts through both: one long document, one maths problem, one tool call with a nested schema, one screenshot, one instruction with a constraint, and six examples of the work you actually do. Time each one. The model that wins is the one that did your work, not the one that topped a leaderboard. Then run ollama show &lt;model&gt; and check the context window you actually got, because two tags of one family can differ by a factor of six.

---

## Frequently asked questions

### What is the best local LLM in 2027?

qwen4:35b-a3b is the strongest locally runnable model in the Ollama library as of December 2026: 35 billion parameters with 3 billion active per token, a 1M-token context and four thinking levels. It needs 37 GB of download and a 48 GB GPU or a 64 GB Mac. On a single 24 GB card, Inkling 2 Mini (19 GB) and Qwen3.8-27B (18 GB) are the two best choices.

### Can I run an LLM on 8 GB of VRAM?

Yes — 90 of the 143 models ranked in this guide fit in 8 GB. The practical ceiling is about 6.6 GB of weights, which means a 4B model comfortably and a 7B or 8B model at Q4 with a modest context window. Gemma 4 E4B, Qwen3.5-4B and Qwen3-4B are the best general picks; Qwen2.5-Coder-7B for code; GLM-OCR for scanned documents.

### How much RAM do I need to run a 7B model locally?

At Q4\_K\_M a 7B model is roughly 4.5 GB of weights, so it fits in 8 GB of VRAM with room for an 8K context. If it spills to system RAM you want at least 16 GB, which keeps it usable but slow. The rule of thumb is about 0.6 GB per billion parameters for the download, plus roughly 20% for the context cache.

### Which Ollama model is best for coding?

Ornith-1.5-397B scores highest on local coding benchmarks but needs a server. For a single 24 GB GPU, Qwen3.8-27B is the best scoring option at 54.9, and Qwen3-Coder-30B is the most widely used local coding agent at 19 GB with a 256K window. On 8 GB of VRAM, use Qwen2.5-Coder-7B.

### Which local model is best for RAG and document search?

Qwen3-Embedding gives the best retrieval quality and scales from 639 MB to 4.7 GB. Nomic Embed Text is the fastest way to start and is supported by every vector database. If your corpus mixes text, images and audio, EmbeddingGemma 2 embeds all three into the same space. Whichever you choose, index and query with the same model — changing it means re-embedding everything.

### Are Ollama models free for commercial use?

Most of the models recommended here are Apache 2.0 or MIT, including the Qwen, Mistral, Granite, gpt-oss and Nemotron families, which allows commercial use. Llama 3.x and Llama 4 use Meta's community licence, and Gemma 2 and 3 use Google's Gemma Terms, which add use restrictions. Check the licence on each model card before shipping.

### Do I need a GPU to run a local LLM?

No. A CPU can run a 4B model at a few tokens per second, and small mixture-of-experts models such as LFM2.5-8B-A1B are usable on a modern laptop without a discrete GPU. A GPU makes the difference between a demo and a tool: an 8 GB card turns a 4B model into something that answers faster than you can read.

### What is the difference between a 4B and a 27B model?

Roughly six times the memory and a large jump in reliability on multi-step work: a 4B model follows one instruction well and loses track of the third, while a 27B model holds a long prompt, calls tools correctly and reasons before answering. For chat, a 4B model is often enough. For agents, coding and analysis, the 27B tier is where the work becomes dependable.

---

## Conclusion: what to bet on for 2027

The library will look different in six months — it has changed every week for two years. What will not change are the properties that make a model worth building on: an Apache 2.0 or MIT licence, a context window of at least 128K, mixture-of-experts efficiency, dependable tool calling, and a family with a size ladder so you can move up or down without rewriting your pipeline.

Install one model today — Qwen3.8-27B on 24 GB, Gemma 4 E4B on a laptop — and spend the next week testing it against your own work rather than someone else's benchmark. Then, when the next generation lands, you will know exactly which number to change.

---

## Method and sources

The 143 places are held by 126 model families: a model that is good at two jobs is ranked in both. Model list, sizes and context windows: each tag's own page at [ollama.com/library](https://ollama.com/library), read on 22 December 2026. Benchmark scores: [BenchLM's Ollama ranking](https://benchlm.ai/best/ollama-models), data as of 21 December 2026. Licences from each model's card. Twenty-four cloud-only families are excluded throughout, including deepseek-v4-pro, glm-5.2 through 5.4, kimi-k2.6 through k3.1-pro, minimax-m3, hy4, ergo, beam, muse-spark-open and nemotron-3-ultra.

The library changes weekly, and a tag can be renamed or pointed at a new build. Before you build on one, run `ollama show` with its name and confirm the window on your own machine.
