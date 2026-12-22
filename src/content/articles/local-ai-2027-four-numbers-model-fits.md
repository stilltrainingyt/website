---
title: "Local AI in 2027: 4 numbers that tell you if a model fits your laptop"
searchTitle: "Local AI in 2027: 4 Numbers That Pick the Right Model"
published: 2026-12-22
updated:
track: e3
mode: exploration
topic: ai
summary: Forget leaderboards. Parameters, memory, active experts and context window decide which local AI model actually runs on your laptop.
pinned: false
hot: false
video:
medium:
finder: false
cabinet:
---
Every week brings a new model and a new leaderboard. Ignore both for five minutes. Four numbers decide whether a model runs on your machine, how fast it types back and how much of a document it can hold, and you can work out all four before you download a single gigabyte.

Local AI has a hype problem. A model tops a chart, everyone installs it, and half of them discover their graphics card cannot hold it. The reviews rarely say so, because the reviews are about the model, not about your laptop. The fix is not a better review. It is arithmetic you can do yourself in about ninety seconds, on any model, today or in 2027.

<figure style="margin:0"><a href="/images/articles/local-ai-2027-four-numbers-model-fits/four-steps.webp" target="_blank" rel="noopener"><img src="/images/articles/local-ai-2027-four-numbers-model-fits/four-steps.webp" alt="The method in four boxes: 27B parameters, the name; times 0.6 GB, about 17 GB, the download; plus 20%, about 20 GB with context; a 24 GB card, what it needs." width="1600" height="410" loading="lazy" decoding="async" style="display:block; width:100%; height:auto"></a><figcaption class="small" style="margin-top:8px">Figure 1 · The whole method in four steps. Every model card answers these four questions in order.</figcaption></figure>

### 1. The model name is already a spec sheet

<figure style="margin:0"><a href="/images/articles/local-ai-2027-four-numbers-model-fits/model-name.webp" target="_blank" rel="noopener"><img src="/images/articles/local-ai-2027-four-numbers-model-fits/model-name.webp" alt="What a model name tells you, using qwen3.5:4b: the family and version, the parameters, the download size and the context window, with five real examples in a table below." width="1536" height="1024" loading="lazy" decoding="async" style="display:block; width:100%; height:auto"></a><figcaption class="small" style="margin-top:8px">Figure 2 · A model name is a spec sheet. Family and version, parameter count, download size and context window, read straight off qwen3.5:4b. The worked examples at the bottom of the diagram reappear later in this piece with the arithmetic added.</figcaption></figure>

Almost every model name carries a number and a B, as in 7B or 27B. That is billions of parameters, the adjustable numbers inside the network. More parameters usually means more knowledge and steadier instruction following, and always means more memory.

The file is smaller than the name suggests, because models ship compressed. The everyday setting, Q4\_K\_M, spends about four bits per parameter, which lands at roughly 0.6 gigabytes for every billion. A 7B model is about 4.5 GB, a 27B about 17 GB, a 70B about 43 GB. If a card claims a size that does not fit that multiplication, read the rest of the page with suspicion.

### 2. The 20% rule nobody tells you

The download is not the memory bill. A running model also holds the conversation in a cache that grows with every token you feed it. Add a fifth to the download and you have a working estimate: a 19 GB model wants about 23 GB of video memory. That is why a 24 GB card is the real threshold for that tier, not 20 GB exactly.

Graphics cards come in familiar steps: 8, 12, 16, 24, 48 and 80 GB, with a Mac's unified memory standing in for all of it. Keep the weights inside about three quarters of that and you have room to talk. Go past it and the model spills into system memory, where it still answers, but at a few tokens per second instead of tens.

### 3. Why a 35B model can feel like a 3B one

Some models are dense, which means every parameter works on every word. Others are a mixture of experts: a big file where a router sends each word to a few specialist sections and skips the rest. When a model says 35B with 3B active, it holds 35 billion parameters and uses about 3 billion per word.

That one design choice explains most of the surprises in this field. You pay memory for all 35 billion, so it still needs 37 GB of storage, but you get the speed of a 3B model. It is why a large mixture of experts can feel usable on hardware that would choke on a dense model of the same size. It is also why you cannot compare two downloads by gigabytes alone.

<figure style="margin:0"><a href="/images/articles/local-ai-2027-four-numbers-model-fits/active-parameters.webp" target="_blank" rel="noopener"><img src="/images/articles/local-ai-2027-four-numbers-model-fits/active-parameters.webp" alt="Bar chart of total and active parameters: qwen4:35b-a3b 35B and 3B, gpt-oss:20b 20B and 3.6B, qwen3-coder:30b 30B and 3.3B, qwen3.8:27b 27B and 27B." width="1600" height="585" loading="lazy" decoding="async" style="display:block; width:100%; height:auto"></a><figcaption class="small" style="margin-top:8px">Figure 3 · A mixture of experts pays memory for every parameter but only computes a few. Dense models compute all of them.</figcaption></figure>

### 4. The window is a second budget

The context window is how much text the model holds at once, measured in tokens. A token is about three quarters of a word, so 8K is roughly 6,000 words, 128K is a short novel, and 1M is a shelf of them. Agents and long documents need a wide window. A chat about your afternoon does not.

Divide the window by the download and you get tokens per gigabyte, a rough measure of what each gigabyte buys. Small models win this and still lose on quality, which is the point: no single number decides anything. Check the tag as well as the family, because one model can differ wildly between sizes. Qwen3 lists 40K at 8B and 256K at 4B.

### Where the benchmark score fits

Scores are useful and overrated in the same breath. A large gap between two models usually means something real. A gap under about one point is noise. And no score tells you whether the model calls tools reliably, what its licence allows, how wide its window is, or whether the family offers a bigger size when you upgrade your machine. Treat the score as one column in a table, not as the verdict.

### Put the four numbers to work

Now the guessing stops. On an 8 GB card, keep weights under about 6 GB: that is a 4B model comfortably, a 7B or 8B at Q4 with a modest window, or a small mixture of experts that spills a little into system memory. On 24 GB the ceiling is about 19 GB of download, which is where the serious 27B and 30B models live. On 48 GB or a 64 GB Mac, a 35B mixture of experts with a million-token window is in reach.

<div class="logwrap mscroll" tabindex="0" role="region" aria-label="What the maths says about six models"><table><thead><tr><th scope="col">Model</th><th scope="col">Params (active)</th><th scope="col">Download</th><th scope="col">Window</th><th scope="col">What the maths says</th></tr></thead><tbody><tr><td data-th="Model"><b>qwen3.5:4b</b></td><td data-th="Params (active)">4B dense</td><td data-th="Download">~3 GB</td><td data-th="Window">256K</td><td data-th="What the maths says">Fits an 8 GB card with room spare, and buys about 85,000 tokens per gigabyte</td></tr><tr><td data-th="Model"><b>gemma4:e4b</b></td><td data-th="Params (active)">4B dense</td><td data-th="Download">6.6 GB</td><td data-th="Window">128K</td><td data-th="What the maths says">Fits 8 GB, though a long conversation nudges it into system memory</td></tr><tr><td data-th="Model"><b>gpt-oss:20b</b></td><td data-th="Params (active)">20B (3.6B)</td><td data-th="Download">14 GB</td><td data-th="Window">128K</td><td data-th="What the maths says">Wants a 24 GB card, and the 3.6B active count is why it still feels quick</td></tr><tr><td data-th="Model"><b>qwen3.8:27b</b></td><td data-th="Params (active)">27B dense</td><td data-th="Download">18 GB</td><td data-th="Window">256K</td><td data-th="What the maths says">A 24 GB card with a little headroom: the value point of the year</td></tr><tr><td data-th="Model"><b>qwen3-coder:30b</b></td><td data-th="Params (active)">30B (3.3B)</td><td data-th="Download">19 GB</td><td data-th="Window">256K</td><td data-th="What the maths says">A 24 GB card, and 3.3B of active work makes it fast enough to drive an agent</td></tr><tr><td data-th="Model"><b>qwen4:35b-a3b</b></td><td data-th="Params (active)">35B (3B)</td><td data-th="Download">37 GB</td><td data-th="Window">1M</td><td data-th="What the maths says">48 GB or a 64 GB Mac, with the widest window in the library</td></tr></tbody></table></div>

<figure style="margin:0"><a href="/images/articles/local-ai-2027-four-numbers-model-fits/memory-needed.webp" target="_blank" rel="noopener"><img src="/images/articles/local-ai-2027-four-numbers-model-fits/memory-needed.webp" alt="Bar chart of memory needed, the download plus 20%, against 8, 16, 24 and 48 GB cards: qwen3.5:4b 4 GB, gemma4:e4b 8 GB, gpt-oss:20b 17 GB, qwen3.8:27b 22 GB, qwen3-coder:30b 23 GB, qwen4:35b-a3b 44 GB." width="1600" height="622" loading="lazy" decoding="async" style="display:block; width:100%; height:auto"></a><figcaption class="small" style="margin-top:8px">Figure 4 · Memory needed against the four card sizes people actually own. The same six models appear in the table above.</figcaption></figure>

Read the table backwards and you can place a model you have never seen. A 13B model at Q4 is about 8 GB, so it wants a 12 GB card and a short window. A 70B is 43 GB, so it is a workstation. A model advertising a million tokens on a 20 GB download is telling you it is efficient, not that it is good.

That is the whole trick, and it is why this guide will still work next year. Names change every few weeks. The arithmetic has held for two years and will hold through 2027: about 0.6 GB per billion parameters, a fifth more for the conversation, count the active parameters to guess the speed, and match the window to the job. Everything else is marketing.

### About this piece

This is the five-minute version of <a href="/writing/best-local-llms-ollama-models-2027/">a detailed report</a> that ranks 143 locally runnable models across eleven capabilities, with the arithmetic behind every placement, a hardware guide and an appendix listing every model with its numbers. Read that one once you have chosen your hardware and want a specific recommendation rather than a method.

Both pieces are free to republish. Syndicated content means republishing the exact same article on a different website or platform, such as Medium or LinkedIn, to reach an audience that does not read the original site. If you syndicate this one, keep the text and the table unchanged, credit the author, and point the canonical link back to the first publication so search engines know which version is the source. That single line of HTML is the difference between reaching a new audience and competing with yourself in search results.
