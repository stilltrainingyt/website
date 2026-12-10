---
title: SpockChat
kind: Web app
group: Tools and apps
summary: Group chats and one-to-one AI chats that run on your own hardware, with your own local models.
tags: [Peer-to-peer, Local AI]
inProgress: false
order: 2
page:
  lede: Talk to an AI, or bring it into a group chat with your friends. It runs on your own computer, with your own models, and your messages stay there.
  version: 3.0.0
  chips: [Free, AGPL 3.0 licence]
  code: https://github.com/06pratyush/SpockChat
  downloads:
    - system: Windows
      note: One ZIP of the code for every system. Use PowerShell for the steps below.
      files:
        - { label: Download, href: https://github.com/06pratyush/SpockChat/archive/refs/heads/main.zip }
    - system: macOS
      note: One ZIP of the code for every system. Use Terminal for the steps below.
      files:
        - { label: Download, href: https://github.com/06pratyush/SpockChat/archive/refs/heads/main.zip }
    - system: Linux
      note: One ZIP of the code for every system. Use a terminal for the steps below.
      files:
        - { label: Download, href: https://github.com/06pratyush/SpockChat/archive/refs/heads/main.zip }
  why:
    - { label: Private, title: Your chats stay home, text: "Accounts, messages and the AI itself live on the computer that runs it. There is no company in the middle." }
    - { label: Together, title: One AI in the group, text: "Up to five people share a chat. Type @AI and it answers, having read the last 40 messages." }
    - { label: Reach, title: Friends anywhere, text: "Chat over the same Wi-Fi, or press one button for a link that works across the internet. A message sent while you are offline goes when you are back." }
  needs:
    - { label: Node.js, text: "Version 22.5 or later, from nodejs.org" }
    - { label: Ollama, text: "The latest version, from ollama.com" }
    - { label: A model, text: Any that Ollama offers; the steps use Llama 3 }
  steps:
    download:
      - { text: "Save the ZIP from the top of this page and unzip it." }
      - { text: "Open a terminal in the unzipped folder.", run: cd SpockChat-main }
    install:
      - { text: "Install what it needs.", run: npm install }
      - { text: "Make its settings file.", run: cp .env.example .env }
      - { text: "Open .env and set JWT_SECRET to a long random string, so a restart does not log everyone out." }
      - { text: "Get a model to chat with.", run: ollama pull llama3 }
    run:
      - { text: "Start Ollama, if it is not already running.", run: ollama serve }
      - { text: "In a second terminal, in the same folder, start SpockChat.", run: npm start }
      - { text: "Open this in your browser and create an account.", run: "http://localhost:3000" }
---
