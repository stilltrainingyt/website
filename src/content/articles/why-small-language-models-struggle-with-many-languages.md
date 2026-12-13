---
title: "Why Small Language Models Struggle With Many Languages?"
published: 2026-12-13
updated:
track: e3
mode: exploration
topic: ai
summary: A tiny AI model can spend most of its brain just storing its vocabulary, and Hindi can cost several times more tokens than English. Here is why small language models struggle with many languages, and how builders fight back.
pinned: false
hot: false
video:
medium:
cabinet:
---
An AI model cannot read words the way people do; it only processes numbers. Before an AI can understand a sentence, it puts the text through a nine-step assembly line:

<figure style="margin:0"><a href="/images/articles/why-small-language-models-struggle-with-many-languages/reading-pipeline.webp" target="_blank" rel="noopener"><img src="/images/articles/why-small-language-models-struggle-with-many-languages/reading-pipeline.webp" alt="Diagram of how a transformer language model reads text: raw text input, BPE tokenization into token IDs, embedding matrix lookup, RoPE positional encoding, then the transformer block." width="862" height="295" loading="lazy" decoding="async" style="display:block; width:100%; height:auto"></a><figcaption class="small" style="margin-top:8px">How a transformer turns plain text into something it can process: tokens, IDs, vectors and position.</figcaption></figure>

This image shows the steps through which raw input has to pass before it is given to the transformer:

<ul class="plain">
    <li><b>Raw Text:</b> This is your raw input into the machine, the exact message or text you type in, completely untouched.</li>
    <li><b>Cleaning Up (Normalization):</b> Tidying up messy formatting, like fixing weird spacing, standardizing symbols, or converting fancy fonts into plain, uniform text so the AI isn't confused by superficial differences.</li>
    <li><b>Rough Splitting (Pre-tokenization):</b> Doing a quick first pass to chop the sentence wherever there are spaces or punctuation marks.</li>
    <li><b>Smart Word-Chopping (Sub-word Tokenization):</b> Breaking longer or rare words into smaller, common building blocks using algorithms like <b>BPE</b> (Byte Pair Encoding) or <b>Unigram</b>, often handled by a tool called <b>SentencePiece</b> (for example, splitting "unbelievable" into "un", "believ", and "able"). This lets the AI handle huge vocabularies using a compact list of parts.</li>
    <li><b>Number Tagging (Token IDs):</b> Looking up each word piece in the AI's master dictionary and replacing it with its assigned ID number.</li>
    <li><b>Adding Meaning (Embedding Lookup):</b> Trading each simple ID number for a detailed set of coordinates that captures what that word piece actually means and how it relates to other concepts.</li>
    <li><b>Adding Word Order (Positional Encoding):</b> Attaching a timestamp or "seat number" to each piece so the AI knows which words came first, which came last, and how far apart they are.</li>
    <li><b>Combining Meaning and Order (Input Embeddings):</b> Merging the word's meaning and its position in the sentence into one neat package of numbers.</li>
    <li><b>Connecting the Dots (First Transformer Layer):</b> The AI finally starts "reading" by comparing every word piece to every other word piece in the sentence to figure out context (like realizing <i>"bank"</i> means a riverbank rather than a money bank when <i>"river"</i> is nearby).</li>
  </ul>

SentencePiece is a packaging tool rather than a separate chopping method—under the hood, it runs standard sub-word algorithms like **BPE** or **Unigram** directly on raw text, even for languages that don't use spaces between words.

<figure style="margin:0"><a href="/images/articles/why-small-language-models-struggle-with-many-languages/multilingual-pipeline.webp" target="_blank" rel="noopener"><img src="/images/articles/why-small-language-models-struggle-with-many-languages/multilingual-pipeline.webp" alt="Diagram of the text processing pipeline for multilingual input: English, Hindi, Bengali and Arabic text passes through normalization, pre-tokenization, sub-word tokenization, token IDs, embedding lookup, RoPE positional encoding and the first transformer layer." width="1600" height="1067" loading="lazy" decoding="async" style="display:block; width:100%; height:auto"></a><figcaption class="small" style="margin-top:8px">The same pipeline with English, Hindi, Bengali and Arabic input. Notice how नमस्ते is split into smaller pieces.</figcaption></figure>

**Because small language models (SLMs) have very tight limits on processing power and memory, we need to rethink how they handle text from the very beginning, specifically how they figure out what words mean and remember what order they're in.**

**A small correction to the pipeline above:** the order shown is exactly how older models like GPT-2 work. GPT-2 adds a position vector to each token's vector before the first layer, so meaning and position really are mixed into one matrix at the start. Newer models use **RoPE** (**Rotary Position Embedding**), which tracks word order by spinning each word's number list like the hands of a clock based on where it sits in the sentence. Instead of adding anything at the start, RoPE spins those numbers inside every layer when the model compares words, mixing position in at every step rather than once at the beginning.

<figure style="margin:0"><a href="/images/articles/why-small-language-models-struggle-with-many-languages/rope-vs-absolute.webp" target="_blank" rel="noopener"><img src="/images/articles/why-small-language-models-struggle-with-many-languages/rope-vs-absolute.webp" alt="Infographic comparing traditional GPT-2 style absolute position encoding, added once before the first layer, with RoPE rotary position encoding applied inside every transformer layer, alongside the text processing pipeline and the parameter bottleneck in small language models." width="1600" height="1067" loading="lazy" decoding="async" style="display:block; width:100%; height:auto"></a><figcaption class="small" style="margin-top:8px">Older models add position once at the start; RoPE mixes position in at every layer.</figcaption></figure>

One more small point. In models that write text, each token can only look back at the tokens before it, not at every other token, because the model is not allowed to peek at words it has not written yet.

Of all these steps, the one that hurts a small model the most is the embedding lookup, because of how big its table is. That is where we start.

### The Vocabulary Problem in Small Language Models

<b>The Size Bottleneck.</b> SLMs face a severe parameter bottleneck at the input and output boundaries, a standard vocabulary size of 50,000 tokens coupled with a hidden dimension of 768 requires approximately 38.4 million parameters for the input embedding matrix alone.

The problem is that for a small model, 38 million parameters can be a huge percentage of the entire model. For example, if the model has 100 million parameters total, then almost 40% of its capacity is consumed just by the embedding layer. The model is spending a large chunk of its "brain" on storing token representations rather than learning patterns, facts, reasoning abilities, or language structure.

By contrast, imagine a 70-billion-parameter model. The embedding table still exists, and because a 70B model is much wider (each token is represented by 8,192 numbers instead of 768), the same 50,000-token table is even bigger, about 410 million parameters, but now it represents only a tiny fraction of the total model size, less than 1%. Almost all of the model's capacity can be devoted to the Transformer layers where the actual intelligence emerges. In other words, large models can afford this overhead, while small models cannot.

The phrase "parameter bottleneck at the input and output boundaries" refers to this issue.

<b>The Input and Output Layer Problem.</b> Every token must first pass through the input embedding layer to enter the model, and every prediction must pass through a large output layer to convert hidden representations back into vocabulary probabilities.

These two layers are tied directly to the vocabulary size, so they remain expensive even when the rest of the model is small.

When people say that the **embedding and output layers are tied directly to the vocabulary size**, they mean that their size is determined mainly by how many tokens the model knows, not by how large or intelligent the rest of the model is.

If a model uses a vocabulary of 50,000 tokens and represents each token with a 768-dimensional vector, the embedding matrix alone requires about 38 million parameters. The output layer, which converts the model's final representation back into probabilities over those 50,000 tokens, is similarly large. Together, these layers can consume roughly 76 million parameters.

Now consider a **100-million-parameter SLM**. Those 76 million parameters are a massive portion of the model's total budget, leaving only about 24 million parameters for the Transformer layers that actually perform reasoning, pattern recognition, and language understanding. In other words, most of the model's capacity is spent simply getting words into and out of the network rather than processing them.

Compare this with a **70-billion-parameter LLM**. The same vocabulary requires around 819 million parameters for the embedding and output layers, because a 70B model is much wider (for example, Llama 2 70B uses 8,192 numbers per token instead of 768), but now that cost is tiny relative to the model's total size, only about 1.2%. More than 69 billion parameters remain available for the Transformer layers.

As a result, the overhead of handling the vocabulary is almost negligible, and nearly all of the model's capacity can be devoted to learning complex language patterns and reasoning abilities.

<figure style="margin:0"><a href="/images/articles/why-small-language-models-struggle-with-many-languages/parameter-bottleneck.webp" target="_blank" rel="noopener"><img src="/images/articles/why-small-language-models-struggle-with-many-languages/parameter-bottleneck.webp" alt="Infographic of the parameter bottleneck in small language models: with a 50,000-token vocabulary, the embedding and output layers take about 76M of a 100M model, leaving about 24M for transformer layers, versus about 819M (1.17%) of a 70B model." width="1536" height="1024" loading="lazy" decoding="async" style="display:block; width:100%; height:auto"></a><figcaption class="small" style="margin-top:8px">With a 50,000-token vocabulary, the input and output tables take about 76% of a 100M model but only about 1.2% of a 70B model.</figcaption></figure>

<b>The Overhead Problem.</b> Overhead means resources that the model must spend just to function, even though those resources do not directly increase its reasoning ability.

The embedding layer and output layer are necessary because the model cannot understand text directly. It needs the embedding layer to convert tokens into vectors, and it needs the output layer to convert vectors back into words.

However, these layers are mostly infrastructure. They help information enter and leave the network, but they are not where most of the model's reasoning and intelligence happen.

I mean that although the 70B model spends about 819 million parameters on embeddings and output layers, 819 million is tiny compared to 70 billion. Almost all of the parameter budget remains available for the Transformer layers that learn language, facts, and reasoning.

On the other hand, for a 100M model, the 76 million parameter cost is enormous. The model is forced to dedicate most of its limited capacity just to managing the vocabulary.

In that sense, the embedding and output layers become a **large overhead** because they consume resources without proportionally increasing the model's intelligence.

<b>Sharing One Table for Input and Output (Weight Tying).</b> Since this overhead hurts small models so much, their builders look for any way to shrink it. The easiest trick comes from noticing that the input table and the output table have exactly the same shape: one row for every token in the vocabulary, and every row as long as the hidden dimension. So why keep two? This trick is called **weight tying**: the model keeps one table and uses it for both jobs. When a token comes in, the model reads that token's row. When the model has to pick the next token, it compares its final answer against the same rows and picks the closest match.

With weight tying, the 100M model from our example pays about 38 million parameters for its vocabulary instead of about 76 million. That is still close to 40% of the model, which is a lot, but it leaves about 62 million parameters for the Transformer layers instead of about 24 million. That is why most small models today use it. Big models often don't bother, because for them the saving is tiny; Llama 2 70B, for example, keeps two separate tables.

So even with this trick, the vocabulary still eats more than a third of a 100M model. That raises a fair question: is this a problem in real models, or only in our made-up example?

<b>Real Small Language Models.</b> It is real. SmolLM2-135M, a small model focused on English, has a vocabulary of 49,152 tokens and a hidden dimension of 576. Its one shared table holds about 28 million parameters, roughly 21% of the model. Qwen2.5-0.5B has a much bigger vocabulary of 151,936 tokens and a hidden dimension of 896, so its shared table holds about 136 million parameters, roughly 28% of its 494 million.

The most extreme case is Google's **Gemma 3 270M**. It has a vocabulary of about 256,000 tokens, and Google itself says that 170 million of its 270 million parameters are the vocabulary table, leaving only 100 million for the Transformer layers. In other words, almost two-thirds of the model is just the table that turns tokens into vectors and back.

Notice why Gemma needed such a big vocabulary: it was built to handle many languages. That is the link to the next part. The moment a small model has to speak more than one language, its vocabulary grows, and so does this overhead.

### Multilingual Small Language Models

Let's assume three models:

<ul class="plain">
    <li>Monolingual SLM: 100M parameters, English only, 32K vocabulary.</li>
    <li>Multilingual SLM: 100M parameters, 5 languages across 4 scripts (for example English, Hindi, Marathi, Arabic, and Bengali), requiring a larger vocabulary of roughly 60K-80K tokens to represent multiple writing systems efficiently.</li>
    <li>Large LLM: 70B parameters, 32K vocabulary (similar to Llama 2 70B, which uses a 32K vocabulary; the newer Llama 3 models moved to a 128K vocabulary, partly to support more languages).</li>
  </ul>

The key thing to understand is that vocabulary-related costs scale with **vocabulary size × hidden dimension**, not with overall model size. So even before the model learns reasoning, attention patterns, or world knowledge, it must reserve parameters for embeddings.

For the monolingual 100M model, a 32K vocabulary is usually sufficient because it only needs to represent one language.

A large portion of the model's budget can be allocated to Transformer layers, allowing the model to learn richer grammar, reasoning patterns, and domain knowledge. Most of its parameters are spent becoming better at English rather than managing language diversity.

Now consider the multilingual 100M model. Since it must support five languages and four different scripts, the tokenizer needs many more vocabulary entries. Instead of dedicating its parameter budget almost entirely to intelligence-related layers, it must first reserve a substantial number of parameters to represent characters, sub-words, and script-specific patterns from multiple languages.

In effect, part of the model's limited 100M budget is "consumed" by multilingual support. As a result, fewer parameters remain for the Transformer layers.

The model becomes broader but shallower.

The 70B model operates in a completely different regime. Even if it used the same multilingual vocabulary as the multilingual SLM, the embedding cost would represent only a tiny fraction of the total parameter budget.

The vocabulary overhead that is painful in a 100M model becomes almost irrelevant in a 70B model because the overall parameter budget is so large.

Therefore, the practical trade-off is not that multilingualism is impossible for small models. The problem is that in a **100M multilingual model**, language coverage competes directly with reasoning capacity for the same limited parameter budget.

Let's put numbers on this, using the same hidden dimension of 768. With a 32K vocabulary, one shared table costs about 24.6 million parameters, about 25% of a 100M model. With an 80K vocabulary, the same table costs about 61.4 million parameters, about 61% of the model. And if the model kept separate input and output tables, the 80K version would need about 123 million parameters just for those two tables, which is more than the whole 100M model. So a 100M model with an 80K vocabulary can only exist if it shares one table, and even then most of its budget goes to the vocabulary.

This is not just our own reasoning; researchers have seen it in real experiments and gave it a name: the **curse of multilinguality**. Conneau and colleagues found it in 2020 while building XLM-R, a model trained on 100 languages. When they kept the model the same size and kept adding languages, each language got a smaller slice of the model, and after a point every language started to get worse. In 2024, Chang and colleagues studied this on small models and found that small models suffer from it the most, which is exactly what the numbers above predict. It is also worth knowing that this curse is not only about the vocabulary table; the Transformer layers also have to split their capacity across every language.

So far, though, we have only counted one kind of cost: how much space the vocabulary takes up inside the model. There is a second cost, and it shows up every single time the model reads or writes a sentence.

### Token Length: The Second Cost

This second cost is about how many tokens the same sentence turns into. A tokenizer learns its pieces from the text it was trained on. If most of that text was English, common English words become one token each. But words in Hindi, Marathi, Bengali or Arabic get chopped into many small pieces, sometimes all the way down to single letters.

The gap can be huge. In 2023, Petrov and colleagues showed that the same text, translated into different languages, can turn into up to 15 times as many tokens depending on the language. For Indian languages, common multilingual models often need 4 to 8 tokens for one word, while English needs only about 1.4. Sarvam AI reports that Llama 3.1's tokenizer needs about 8 tokens per Bengali word, while their own tokenizer, built for Indian scripts, needs about 2.

Why does this matter? Think of the model's context window as a page of fixed size: it can only hold a certain number of tokens at once. If a Hindi word takes five times as many tokens as an English word, five times less Hindi fits on that page. Every token also costs work, so the same sentence costs more to process in Hindi than in English. And since the model writes one token at a time, it also writes Hindi more slowly. On a small device, all three of these hurt.

Now put the two costs side by side, and you get a tug-of-war. A small vocabulary keeps the table cheap but chops Hindi into many tokens, so the cost simply moves from the table to the sentence length. A big vocabulary keeps sentences short but makes the table huge. Neither extreme works; a multilingual small model has to find a balance point in between. So how have real builders found that balance?

### Real Tiny Multilingual Models

Each of these models made a different choice in that tug-of-war.

**Gemma 3 270M** (Google) went for a very large vocabulary of about 256,000 tokens to keep sentences short in many languages, and paid for it with about 170 million of its 270 million parameters.

**BLOOM-560M** (BigScience) made a similar choice: a vocabulary of 250,880 tokens with a hidden dimension of 1,024, so its vocabulary table holds about 257 million parameters, close to half of the model.

**Qwen2.5-0.5B** (Alibaba) sits in the middle, with about 152,000 tokens and a shared table of about 136 million parameters, roughly 28% of the model.

**MobileLLM-Pro** (Meta) is a 1-billion-parameter model built for phones, and it still uses the full 202,048-token vocabulary of the much larger Llama 4 models.

**Sarvam-1** (Sarvam AI) chose differently. Instead of covering every language in the world, it is a 2-billion-parameter model built for just 10 Indian languages plus English. Its tokenizer was designed for Indian scripts, so it needs only about 1.4 to 2.1 tokens per word across those languages. By focusing on fewer languages, it spends its vocabulary where it matters.

Sarvam's approach shows that choosing the vocabulary carefully is one way to win the tug-of-war. Builders also have a few other tools.

### How Builders Reduce the Cost

**Sharing one table.** This is the weight tying trick from earlier: one table for both input and output cuts the vocabulary cost in half. Almost every small model uses it.

**Splitting the table into two smaller ones.** ALBERT (Lan and colleagues, 2020) used this idea, called factorized embeddings. Instead of storing 768 numbers for every token, the model stores just 128 numbers for every token, plus one small conversion table that stretches those 128 numbers into 768. For 50,000 tokens, that costs 50,000 × 128 + 128 × 768, which is about 6.5 million parameters instead of 38.4 million. There is one catch for multilingual models: Chung and colleagues (2021) found that shrinking the token vectors like this cost an English model about 0.8% accuracy but a multilingual model about 2.6%. So for multilingual models, this trick has to be used gently and tested.

**Trimming the vocabulary.** If a model only needs five languages, it does not need tokens for Chinese or Russian, which are often present in a vocabulary copied from a big model. Removing them shrinks the table without hurting the languages that matter. Abdaoui and colleagues (2020) did exactly this with multilingual BERT, keeping only the languages they needed, and cut up to 45% of its parameters while keeping comparable results.

**Deep and thin models.** MobileLLM (Liu and colleagues, 2024) found that for models under a billion parameters, many narrow layers work better than a few wide ones. A narrower model also has a cheaper vocabulary table, because the table's cost is vocabulary size × hidden dimension.

One last point: storage and speed are not the same thing. Reading a token in is cheap, because the model just looks up one row of the table. Writing a token out is expensive, because for every token it writes, the model has to compare its answer against every single row in the vocabulary. So a big vocabulary costs memory when reading, and both memory and speed when writing.

With all these pieces in place, we can now close the loop.

### Conclusion

This article started with one simple fact: an AI model cannot read words; it only processes numbers, so every sentence must first pass through an assembly line that turns text into numbers. Everything after that has been about what the first steps of that assembly line cost a small model.

The first cost is space. The table that turns tokens into vectors and back has a size of vocabulary size × hidden dimension, and that size does not shrink when the rest of the model shrinks. In a 70B model, this table takes around 1% of the model; in a 100M model, it takes close to 40% even with weight tying. Real models confirm it: in Gemma 3 270M, the table is almost two-thirds of the model.

The second cost comes from languages. Supporting more languages and scripts needs a bigger vocabulary, and a bigger vocabulary means a bigger table, so in a small model, language coverage competes directly with thinking capacity. Researchers saw this before us: Conneau and colleagues (2020) named it the curse of multilinguality, and Chang and colleagues (2024) showed that it hits small models the hardest.

The third cost is length. A vocabulary that doesn't fit a language chops its words into many tokens, which fills the context window faster and makes every sentence slower and more expensive. Petrov and colleagues (2023) measured differences of up to 15 times between languages, and for Indian languages the gap is often 4 to 8 tokens per word against about 1.4 for English.

Put together, the vocabulary is a tug-of-war: make it small, and sentences get long; make it big, and the table eats the model. The way out is not one magic number but a set of careful choices: share one table (weight tying), split the table into two small ones (ALBERT), keep only the languages you need, build deep and thin models (MobileLLM), and design the tokenizer for the scripts you care about (Sarvam-1). Multilingual tiny models are possible; they just have to be designed around the vocabulary instead of treating it as an afterthought.

To see all of this working together, let's follow one model from start to finish.

### Putting It All Together: One Worked Example

Say we want to build a 100M-parameter model that runs on a cheap phone and speaks five languages: English, Hindi, Marathi, Arabic and Bengali. We will use a hidden dimension of 768, which means every token is stored as a list of 768 numbers.

**Step 1: start with English only.** With a 32,000-token vocabulary and one shared table, the table costs 32,000 × 768, which is about 24.6 million parameters. That leaves about 75.4 million parameters for the Transformer layers, the part that actually learns grammar, facts and reasoning. A quarter of the model goes to the vocabulary, which is a lot, but manageable.

**Step 2: add the other four languages.** Hindi and Marathi share the Devanagari script, while Bengali and Arabic each have their own. To give these scripts enough good tokens, we grow the vocabulary to 80,000. Now the shared table costs 80,000 × 768, which is about 61.4 million parameters, leaving only about 38.6 million for the Transformer layers. The thinking part of the model has been cut nearly in half, just to make room for more languages. If we had kept separate input and output tables, the two tables alone would need about 122.9 million parameters, more than the entire model, so sharing one table is not optional here. This is the curse of multilinguality in action: the same budget is now split across five languages, and each one gets less.

**Step 3: what if we keep the small vocabulary instead?** Suppose we stay at 32,000 tokens to save space. Most of those tokens were learned from English, so a Hindi word might break into around 6 tokens (inside the 4 to 8 range reported for such tokenizers), while an English word takes about 1.4. Say our phone model can hold 2,048 tokens at once. That is room for about 1,460 English words, but only about 340 Hindi words. The same model now handles Hindi more than four times slower than English, and remembers far less of a Hindi conversation. The cost has not gone away; it has moved from the table into the sentence length.

**Step 4: look for the balance.** This is the tug-of-war from earlier. With the bigger 80,000-token vocabulary designed for these scripts, a Hindi word might take about 2 tokens, close to what Sarvam's tokenizer achieves. Now 2,048 tokens hold about 1,024 Hindi words, three times more than in Step 3. But we paid for it with a table that eats 61% of the model. Neither option is good on its own.

**Step 5: apply the tricks.** First, split the table the ALBERT way: store 128 numbers per token, plus one small conversion table from 128 to 768. The cost becomes 80,000 × 128 + 128 × 768, which is about 10.3 million parameters instead of 61.4 million. Second, trim tokens for languages we don't need, which shrinks it a little more. Now the vocabulary takes about 10% of the model instead of 61%, and about 89.7 million parameters go back to the Transformer layers. Following MobileLLM, we can spend those saved parameters on more layers rather than wider ones. One warning: as Chung and colleagues found, shrinking token vectors hurts multilingual models more than English-only ones, so a real build should test this, or use a milder split of 256 numbers per token, which costs about 20.7 million parameters, about 21% of the model.

**Step 6: the result.** We began with two bad options: a model where the vocabulary ate more than 60% of the budget, or a model where Hindi ran more than four times slower than English. We end with a model that keeps Hindi, Marathi, Bengali and Arabic sentences short, spends roughly 10% to 21% of its budget on the vocabulary, depending on how far we shrink it, and gives the rest back to the part that actually thinks. The model's size never changed. Only the decisions about how text is turned into numbers changed, which is exactly the assembly line this article started with.

### References

<ul class="plain">
    <li>Conneau, A. et al. (2020). Unsupervised Cross-lingual Representation Learning at Scale (XLM-R). <a href="https://arxiv.org/abs/1911.02116">arXiv:1911.02116</a>.</li>
    <li>Chang, T. et al. (2024). When Is Multilinguality a Curse? Language Modeling for 250 High- and Low-Resource Languages. EMNLP 2024. <a href="https://arxiv.org/abs/2311.09205">arXiv:2311.09205</a>.</li>
    <li>Petrov, A. et al. (2023). Language Model Tokenizers Introduce Unfairness Between Languages. NeurIPS 2023. <a href="https://arxiv.org/abs/2305.15425">arXiv:2305.15425</a>.</li>
    <li>Lan, Z. et al. (2020). ALBERT: A Lite BERT for Self-supervised Learning of Language Representations. <a href="https://arxiv.org/abs/1909.11942">arXiv:1909.11942</a>.</li>
    <li>Chung, H. W. et al. (2021). Rethinking Embedding Coupling in Pre-trained Language Models. ICLR 2021. <a href="https://arxiv.org/abs/2010.12821">arXiv:2010.12821</a>.</li>
    <li>Abdaoui, A. et al. (2020). Load What You Need: Smaller Versions of Multilingual BERT. <a href="https://arxiv.org/abs/2010.05609">arXiv:2010.05609</a>.</li>
    <li>Liu, Z. et al. (2024). MobileLLM: Optimizing Sub-billion Parameter Language Models for On-Device Use Cases. <a href="https://arxiv.org/abs/2402.14905">arXiv:2402.14905</a>.</li>
    <li>Meta (2025). MobileLLM-Pro Technical Report. <a href="https://arxiv.org/abs/2511.06719">arXiv:2511.06719</a>.</li>
    <li>Grattafiori, A. et al. (2024). The Llama 3 Herd of Models. <a href="https://arxiv.org/abs/2407.21783">arXiv:2407.21783</a>.</li>
    <li>Google (2025). Introducing Gemma 3 270M. <a href="https://developers.googleblog.com/en/introducing-gemma-3-270m/">developers.googleblog.com/en/introducing-gemma-3-270m/</a></li>
    <li>Sarvam AI (2024). Sarvam-1 and sarvam-2b-v0.5 model cards. <a href="https://huggingface.co/sarvamai">huggingface.co/sarvamai</a></li>
    <li>Model configuration files on Hugging Face: HuggingFaceTB/SmolLM2-135M, Qwen/Qwen2.5-0.5B, bigscience/bloom-560m, meta-llama/Llama-2-70b-hf.</li>
  </ul>
