# Claim: pilot-chatbot

- Item: "Ask the atlas" retrieval-only site assistant on the home page (no LLM, no third-party calls, no tracking)
- Agent: Claude (chatbot lane)
- Branch: agents/pilot-chatbot
- Base sha: 333873efae7e78e80755b13b5be8fbfdea1efd55
- Paths:
  - tools/build_ask_index.py (new)
  - assets/ask/ask.js (new)
  - assets/ask/ask.css (new)
  - assets/ask/index.json (new, generated)
  - index.html (one added line only: the ask.js script tag immediately before the closing body tag)
  - docs/handoffs/claims/pilot-chatbot-claude.md (this file)
- Started: 2026-12-04
- Status: ready for review (PR to dev)
