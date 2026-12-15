# Starting a new session

Copy everything inside the box below and paste it as your first message to the new Claude account,
together with access to the repositories.

```
I'm Rudra. You're taking over two of my website projects from another Claude session.

Repos:
- https://github.com/RudraSharma3/Freelance  (Brief & Build, my freelance team's site, Next.js on Vercel)
- https://github.com/RudraSharma3/Portfolio  (my personal portfolio, plain HTML on GitHub Pages)

Before doing anything:
1. Read HANDOFF.md in the Freelance repo completely. It explains both projects, the design decisions,
   what's done, what's in progress and how I like to work.
2. Then check the current state yourself: open pull requests in both repos, and whether `main` matches what
   HANDOFF.md describes.
3. Reply with a short summary (5 to 8 lines) of where things stand and what's pending. Don't change anything yet.

Rules that always apply:
- Work on a new branch, open a PR, give me the preview link. Only merge when I say "merge".
- Commit as RudraSharma3 <naganoobiea@gmail.com>. No Claude/AI mentions or co-author lines in commits or PRs.
- Test before handing over (type check, lint, build, the E2E suite in qa/e2e.js) and tell me honestly what you tested.
- Keep explanations short and simple, with exact steps when I need to click something in Vercel, Supabase or GitHub.
- Don't invent facts, numbers or client work, and never commit secrets (both repos are public).
```

Tip: if you use Claude Code, `CLAUDE.md` in this repo already loads `HANDOFF.md` automatically, so even a short
message like "continue from HANDOFF.md" works.
