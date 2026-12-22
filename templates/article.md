---
# An article. Save a copy as src/content/articles/<address>.md. The address is the page's
# address: lowercase words joined by hyphens, never changed after publishing.
# Tracks, modes and topics are the ids in src/data/taxonomy.json. Reading time is counted
# by the build.
title:
published:     # e.g. 2026-11-02
updated:       # optional, e.g. 2026-11-20
track:         # foundations, course or e3
mode:          # e3 only: exploration, expedition or experiment
topic:         # e.g. ai
summary:
pinned: false
hot: false
video:         # optional: episodes/<address> of its video, which links this article back
medium:        # optional: the https address of its copy on Medium, imported from this page
searchTitle:   # optional: a shorter title for search results and the browser tab (about 60 characters)
finder: false  # true draws the article as the guide with the model finder of src/data/models.yaml
cabinet:       # optional: what the home page's cabinet shows in place of the summary and the
               # topic, e.g. { summary: A shorter line, tags: [{ text: Draft, look: open }, Local AI] }
---
The article, in Markdown.
