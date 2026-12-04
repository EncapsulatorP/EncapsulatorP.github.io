# Claim: pilot-mirror

- Item: static mirror of the org's public repository READMEs / results.md / plan.md on the site, plus llms.txt and llms-full.txt
- Agent: Claude (mirror lane)
- Branch: agents/pilot-mirror
- Base sha: 333873efae7e78e80755b13b5be8fbfdea1efd55 (origin/main = origin/dev at start)
- Paths (all new unless noted):
  - tools/build_repo_mirror.py
  - repos/index.html, repos/mirror.css, repos/<repo>/index.html
  - llms.txt, llms-full.txt
  - sitemap.xml (append only)
  - docs/handoffs/claims/pilot-mirror-claude.md
- Not touched: index.html and every other existing file
- Started: 2026-12-04
- Status: built and verified locally; PR to dev opened, not merged
