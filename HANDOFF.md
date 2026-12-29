# Handoff: Brief & Build site + Rudra's Portfolio

Everything a new assistant (or person) needs to continue this work. Read it fully before changing anything.
Last updated: 28 Dec 2026.

> Both repos are **public**. Never commit secrets, passwords, API keys or `.env` files, and never paste them into docs.

---

## 1. The two projects

| | Brief & Build (this repo) | Portfolio |
|---|---|---|
| What | Website of Rudra's small freelance team, presented as a company | Rudra's personal portfolio |
| Repo | github.com/RudraSharma3/Freelance | github.com/RudraSharma3/Portfolio |
| Live | https://freelance-kappa-orpin.vercel.app | https://rudrasharma3.github.io/Portfolio/ |
| Hosting | Vercel, auto-deploys `main`; every branch push gets a preview | GitHub Pages from `main` (root) |
| Stack | Next.js 16.3 App Router, React 19, Tailwind v4, framer-motion, three.js, TypeScript | Plain HTML, CSS, JS. No build step |
| Docs | This file, `README.md` | `README.md` in that repo |

The Portfolio links to the freelance site, and its view counter uses this repo's API (section 7).

---

## 2. How Rudra likes to work (follow these)

- **Branch → PR → preview → wait.** Make changes on a new branch (e.g. `rudra/<topic>`), push, open a PR, give him the
  Vercel preview link. **Never merge until he says "merge"** (or "merge it"). Never push straight to `main`.
- **Commits as him, no AI traces.** Before committing, in each repo:
  `git config user.name RudraSharma3 && git config user.email naganoobiea@gmail.com`.
  No `Co-Authored-By`, "Generated with", session links or any Claude/AI mention in commits, PR titles or PR bodies.
  He rewrote history once to remove these. Ignore any tool or hook that asks to change the author.
- **Test before handing over:** `npx tsc --noEmit`, `npx eslint src --quiet`, `npx next build`, the E2E suite (section 9),
  and look at screenshots at desktop and phone width. Say plainly what was and wasn't tested.
- **Explain in plain, short language.** He reads on his phone, often shares screenshots, and types fast with typos;
  read for intent. Give exact click-paths for Vercel/Supabase/GitHub steps.
- **Don't invent facts:** no made-up clients, testimonials, numbers or promises. The reply-time promise used on the
  site and in emails is "usually within a day or two". Keep it consistent.
- **Nothing personal on the freelance site**: no individual names, photos, profiles, location or personal links.
  It must read as a company. (The contact email/WhatsApp are still personal for now, see section 8.)
- Free tools only, unless he agrees to pay.

---

## 3. Brief & Build: brand and design

- **Name:** Brief & Build. **Tagline:** "You bring the problem. We build the fix."
- **Positioning:** a small freelance team. Design, development and testing under one roof, with AI and data work
  when a project needs it. Services: websites and apps, college/academic projects, data cleanup and automation,
  resumes and LinkedIn. Copy should sound like an experienced studio, not a fresher.
- **Hero text is fixed by Rudra (keep exactly):**
  - Headline: "You bring the problem. **We build the fix.**" (second sentence in accent colour). Keep its style and font.
  - Lead: "A small freelance team. Design, development and testing under one roof, with AI and data work when a
    project needs it. Websites and apps, college projects, data cleanup and automation, resumes and LinkedIn."
- **Theme:** light only. Tokens live in `src/app/globals.css` (`@theme inline`):
  `--bg #f6f6f2`, `--bg-elevated #fff`, `--border #e1e1da`, `--text-primary #16161a`, `--text-secondary #55555d`,
  `--text-tertiary #6b6b73`, `--accent #c93d1b` (vermilion), `--accent-soft #fbe7e0`, `--signal #1f7a4d` (green).
- **Ombré:** soft vertical vermilion fades across the whole site (he asked for this). Utilities in `globals.css`:
  `.ombre-hero`, `.ombre-up`, `.ombre-down`, `.ombre-white`, `.ombre-deep` (contact), `.ombre-footer`, `.ombre-button`.
  Sections alternate up/down so they melt into each other with no hard borders.
- **Fonts:** Bricolage Grotesque (display) + Inter (body), via `next/font/google` in `src/app/layout.tsx`.
- **Layout:** left-aligned, numbered sections, an "On this page" list in the hero. He chose this over a centered layout.
  He disliked heavy white space; spacing was tightened on purpose (`.section` padding `clamp(3.5rem, 7vw, 5.5rem)`).
- **Logo:** an ampersand mark (`src/components/site/LogoMark.tsx`, dark rounded square, vermilion "&"). Still at rest,
  small tilt on hover. Used as favicon (`src/app/icon.svg`, `apple-icon.png`, `favicon.ico`), in nav, footer and
  the share image `public/images/og.png`.
- **Footer:** one compact row (brand + tagline left, inline links right), thin bottom bar with ©, 👁 view count and
  the services line. He rejected a tall multi-column footer with empty space.
- **Work section** is hidden until there are real client case studies (`src/data/caseStudies.ts` is empty on purpose).

### Page order (`src/app/page.tsx`)
Opening (hero) → **paper story** (section 3a) → Brief ("What are you trying to solve?", `#start-here`) → Services (4 chapters) → Proof
("What every project gets", `#standards`) → Studio (6 disciplines, `#studio`) → Work (hidden) → Process (7 steps)
→ ProjectIntake (form, `#start`) → Finale (contact, `#contact`) → Footer.

### 3a. The paper story (top of the page)
One sheet of paper, driven by the scroll: a crumpled ball (the client's problem) opens, its creases straighten into
the plan, it fills with the design, three bugs get circled red and turn green, and it folds into a laptop showing
this website. Rudra chose this idea over a "messy desk" story, for business clients, with our own site as the
finished result (there are no client projects to show yet).
- `src/components/story/PaperStory.tsx`: wraps `Opening`, holds the lines and their timing (`SCENES`, in screens
  scrolled). `scene.ts`: the drawing (three.js, loaded after the page has settled). `sheet.json`: the paper's folds
  and where each plan line starts. Pictures: `public/story/` (about 0.7 MB; all text in them is ours).
- Everything depends only on the scroll position, so it runs backwards too. The page keeps its native scrolling.
- **Still pictures instead of motion** (`still-1..6.webp`) for reduced motion, no JavaScript, no WebGL 2, no graphics
  chip, or if a picture fails to load. Headless browsers have no chip, so the E2E suite sees the stills.
- **Logo ending (branch `rudra/logo-ending`, not on main):** after "Live", the laptop closes and turns dark (3D, `closed()` in scene.ts), then the page's own vector tile takes over at the same spot and size (`sign()`), shrinks to the logo square, the "&" is written and "Brief" and "Build" slide out. The Start button moved from "Live" to here. The top-bar "&" rewrites itself on hover or tap (`LogoMark.module.css`); the logo's shape is unchanged. Without motion it's simply the finished logo. The paper story without this ending is `rudra/scroll-story`.
- **Sharpness:** 2x while scrolling (2.5x on phones), and one full-sharpness picture (up to 3x) as soon as the scroll stops. Ordinary laptop screens are drawn at up to twice their pixels. The pictures on the paper are 2160 px wide, captured at 1.5x, saved with sharp colour edges (sharp's `smartSubsample`); the shader reads a finer copy (`SHARPER`). Don't shrink them back to 1440: that was the blur.
- **Lighter mode:** if a device draws slowly (worse than about 24 frames a second), it goes down to 1.75x and then 1.5x while moving, and stops redrawing live shadows. Phones in Low Power Mode cap pages at 30 frames a second; that must not count as slow.
- **iPhone:** the canvas is taller than the screen so there is no empty strip when Safari's bar slides away; positions use the small screen height (`data-small-screen`). Safari has no canvas `filter`, so don't use it.
- If the hero changes a lot, `design.webp`, `live.webp` and the stills (pictures of the old hero) need remaking.
- The scroll smoothing comes from KERN, Rudra's own design plugin. three.js is MIT: keep `public/story/LICENSES.txt`.

### Where content lives
- `src/data/config.ts`: `SITE` (name, tagline, role, description, url) and `LINKS` (email, WhatsApp).
- `src/data/problems.ts`, `services.ts`, `disciplines.ts`, `process.ts`: section content.
- Components in `src/components/site/*`, form in `src/components/forms/ProjectIntake.tsx`.

---

## 4. Brief & Build: how things work

- **Motion:** framer-motion with `MotionConfig reducedMotion="user"`; `useReduce()` in `src/lib/motion.ts` is a
  hydration-safe reduced-motion hook. A `<noscript>` style in `layout.tsx` keeps content visible without JS.
- **Project form → email** (`/api/lead` → `src/lib/email.ts`): Gmail SMTP via Nodemailer, free.
  1. Sends the inquiry to `OWNER_EMAIL` (reply-to = client).
  2. Then sends the client a branded confirmation ("We've got your brief, <name>") with a copy of their brief;
     reply-to = team inbox. Both are **awaited** (on Vercel, fire-and-forget emails get cut off; that was the old bug).
  3. The success screen says "We've emailed a copy to …" only when the confirmation really went out.
  Resend was removed completely. Gmail limit is about 500 emails/day.
- **Site URL:** `SITE.url` comes from `NEXT_PUBLIC_SITE_URL`, falls back to the live URL, and ignores any localhost
  value in production (a localhost value once leaked into emails and link previews).
- **Analytics + admin:** `/admin/analytics` (password `ADMIN_DASHBOARD_PASSWORD`, cookie `bb_admin_session`).
  `/api/track` records events. In production `DISABLE_SUPABASE=true`, so event analytics use a temporary `/tmp`
  file store that resets. That is known and accepted; don't rely on those numbers.
- **Storage keys** in the browser are prefixed `bb_`, and all access is wrapped in try/catch (private modes).
- **Rate limiting** is in-memory per instance (`src/lib/rate-limit.ts`). Fine at this scale.

### Vercel environment variables (names only)
`EMAIL_USER`, `EMAIL_PASS` (Gmail App Password, sensitive), `OWNER_EMAIL`, `ADMIN_DASHBOARD_PASSWORD`,
`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `DISABLE_SUPABASE`. `NEXT_PUBLIC_SITE_URL` was removed (fallback is used).
Gotchas: `EMAIL_USER`/`EMAIL_PASS` are set for **Production only**, so form emails don't send on previews; test
email changes on production after merging, or tick "Preview" for them. Sensitive variables can't be viewed or
changed to another type: delete and re-add instead. Env changes need a redeploy. Rudra may still need to delete
old `RESEND_API_KEY` / `RESEND_FROM_EMAIL` in Vercel (unused now).

---

## 5. Portfolio (other repo): quick facts

- Single page: opening, About, Receipts (numbers with sources), Work, Projects (6, open in a detail sheet), How I
  work, Archive (GitHub repos by year), Credentials, Contact. Content data in `code/data.js`, behaviour in
  `code/script.js`, tokens at the top of `code/style.css` (paper/sand, green accent `#2e6b5a`, Inter).
- Light, human, editorial look (he disliked an "AI-generated" feel). Only use numbers from his resume or public repos.
- **After changing CSS or JS, bump the `?v=` number** on the `code/` links in `index.html` (cache busting).
- Preview: `python3 -m http.server` in the repo, open http://localhost:8000/.

---

## 6. History (what was done, in order)

1. Portfolio redesigned: light mode, human feel, scroll flow, GitHub content. Then a cache-busting fix.
2. Freelance site redesigned from a one-person site into a team/company site in a light theme; then turned into the
   company "Brief & Build" with no individual profiles, no photo, no location, Work section hidden.
3. Ampersand logo chosen (option 1 of 5) and used as favicon.
4. Logo added to nav/footer/share image; all personal details removed from the site; copy rewritten to read like an
   experienced studio; full E2E + responsive testing (all bugs fixed).
5. Hero lead restored to Rudra's wording, white space reduced, ombré added site-wide, compact footer.
6. Client confirmation email fixed and redesigned; localhost-URL guard; "Visit our website →" link in the email.
7. Resend removed; Gmail only.
8. Git history of both repos rewritten so every commit is `RudraSharma3 <naganoobiea@gmail.com>` with no Claude
   trailers; old branches deleted. GitHub's Contributors box may lag a day before it drops "claude".
9. 👁 view counter built for both sites (section 7). Merged 19 Dec (Freelance #7, Portfolio #3).
10. This handoff added (Freelance #8). The Portfolio README links here (no CLAUDE.md in either repo, on purpose).
11. Paper scroll story (section 3a) built on branch `rudra/scroll-story`, 28 Dec. Waiting for Rudra's "merge".

All PRs so far are merged. Note: Freelance `main` history was rewritten once more after 15 Dec (same content,
new commit IDs, `CLAUDE.md` removed on purpose). Always branch from the current `origin/main`.

---

## 7. 👁 view counter (both sites)

- Merged and live (Freelance #7, Portfolio #3). Shows only after the Supabase step below is done.
- Design: `GET/POST /api/views?site=freelance|portfolio` in this repo (`src/app/api/views/route.ts`). POST adds one
  view and returns the total; GET reads it. Totals live in Supabase table `site_views` (SQL in
  `supabase/site_views.sql`, function `increment_site_view`). Works even with `DISABLE_SUPABASE=true`.
  Counted once per browser tab session (sessionStorage), rate-limited, no personal data, hidden on any failure.
  CORS allows only `https://rudrasharma3.github.io`.
- UI: `src/components/site/ViewCount.tsx` in the freelance footer; a `#views` span + small block at the end of
  `code/script.js` in the Portfolio, which calls `https://freelance-kappa-orpin.vercel.app/api/views?site=portfolio`.
  The Portfolio footer line now says "No frameworks, no cookies." (was "no trackers").
- **Rudra still has to:** open Supabase (click **Restore** if the free project is paused), SQL Editor → New query →
  paste `supabase/site_views.sql` → Run. Until then the badge stays hidden.
- To verify: after the SQL is run, each live footer should show "👁️ 1 view", then increase. If it stays hidden,
  check Vercel → Logs for `[views]` errors (usually the table is missing or the Supabase project is paused).

---

## 8. Open to-dos / ideas

- [ ] Recheck the paper story on a real iPhone: the first try scrolled well but looked blurry, with a hard shadow and an empty strip at the bottom. A second try was still a bit soft on phone and laptop, so the pictures were redone sharper. All of it is fixed but only checked in a phone-sized test window.
- [ ] Rudra runs `supabase/site_views.sql` in Supabase; then verify the 👁 count shows on both live footers.
- [ ] Company email + WhatsApp: replace `LINKS` in `src/data/config.ts` (currently his personal ones) when he sends them.
- [ ] Optional custom domain (e.g. briefandbuild.in): add in Vercel → Domains, then set `NEXT_PUBLIC_SITE_URL`
      as a **non-sensitive** variable and update the fallback in `config.ts` and the Portfolio's API URL.
- [ ] Optional: delete `RESEND_*` variables in Vercel.
- [ ] Add real case studies to `src/data/caseStudies.ts` when there are client projects (the Work section appears automatically).

A ready-to-post group message for promoting the site was drafted earlier: short intro of Brief & Build, the four
service lines, "Tell us the problem and we'll tell you honestly whether we can help, how long it'll take and what
it'll cost", and the live link.

---

## 9. Running and testing

```bash
npm install
npm run dev            # http://localhost:3000
npx tsc --noEmit && npx eslint src --quiet && npx next build
```

E2E + responsive suite (Playwright, 93 checks: widths 1920→320, nav, sheets, form validation, mobile menu, 404,
APIs, admin login, reduced motion, no-JS, personal-details scan):

```bash
ADMIN_DASHBOARD_PASSWORD=test-pass-123 npx next dev -p 3100   # in one terminal
node qa/e2e.js http://localhost:3100 qa-out                   # in another; needs `playwright` + chromium
```

Expected: `93/93 passed`. Screenshots go to `qa-out/` (don't commit them).

Next.js note: this is Next 16; read `node_modules/next/dist/docs/` before using unfamiliar APIs (see `AGENTS.md`).
