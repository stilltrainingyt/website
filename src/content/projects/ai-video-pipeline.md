---
title: AI Video Studio
kind: Desktop app
group: Tools and apps
summary: Turns a written script into a narrated, captioned video, entirely on your own graphics card.
tags: [Video generation, Local AI]
inProgress: false
order: 1
page:
  lede: Paste a script, pick a style, and get back a finished video with a voice, captions and music. It all happens on your own computer, for free.
  version: 2.1.0
  chips: [Free, MIT licence]
  code: https://github.com/06pratyush/ai-video-pipeline
  downloads:
    - system: Windows
      note: Windows 10 or 11. This is the one it is built and tested on.
      files:
        - { label: Download, href: https://github.com/06pratyush/ai-video-pipeline/releases/download/v2.1.0/AI-Video-Studio-2.1.0-x64.exe }
        - { label: Portable, href: https://github.com/06pratyush/ai-video-pipeline/releases/download/v2.1.0/AI-Video-Studio-2.1.0-x64-portable.exe }
    - system: Linux
      note: Ubuntu 22.04 or later. Not tested yet.
      files:
        - { label: Download, href: https://github.com/06pratyush/ai-video-pipeline/releases/download/v2.1.0/AI-Video-Studio-2.1.0-x86_64.AppImage }
        - { label: .deb, href: https://github.com/06pratyush/ai-video-pipeline/releases/download/v2.1.0/AI-Video-Studio-2.1.0-amd64.deb }
    - system: macOS
      note: macOS 12 or later. Not tested yet, and current Macs lack the NVIDIA card it needs to render at a usable speed.
      files:
        - { label: Download, href: https://github.com/06pratyush/ai-video-pipeline/releases/download/v2.1.0/AI-Video-Studio-2.1.0-arm64.dmg }
        - { label: Intel Mac, href: https://github.com/06pratyush/ai-video-pipeline/releases/download/v2.1.0/AI-Video-Studio-2.1.0-x64.dmg }
  demo:
    text: A finished video made by AI Video Studio, from the script to the final cut.
    youtubeId:     # add the 11 characters after watch?v= or shorts/ in the video's link
    tall: false    # true for an upright video, such as a Short
  why:
    - { label: Private, title: Nothing leaves your machine, text: "No cloud, no account, no API keys. Once its models are downloaded, it works offline. It is free, with no price per video." }
    - { label: Complete, title: "A film, not just a clip", text: "It writes the scenes, draws them, moves them, reads your script aloud, times the captions and adds the music." }
    - { label: Proven, title: Runs on a laptop, text: "Made on an 8 GB laptop graphics card, where a 77-second film took about 2 hours 35 minutes." }
  needs:
    - { label: Graphics card, text: "NVIDIA, with 8 GB of memory or more" }
    - { label: Memory, text: 16 GB or more }
    - { label: Free space, text: "45 GB or more, mostly for the models" }
    - { label: Also, text: Python 3.10 or later and Node.js 18 or later }
  steps:
    download:
      - { text: Pick your system at the top of this page and save the file. }
    install:
      - { text: "Windows: open the file and follow the installer." }
      - { text: "Linux: allow the file to run, then open it.", run: chmod +x AI-Video-Studio-*.AppImage }
      - { text: "macOS: open the file and drag the app to Applications." }
    run:
      - { text: "Open the app. The first time, it sets itself up and downloads its models, which takes about 17 minutes or more on a slow connection." }
      - { text: "Press + New Project and paste your script." }
      - { text: "Pick a Skill, such as Documentary or Explainer." }
      - { text: "On the Render tab, press Generate Video, then Download MP4 when it is done." }
---
