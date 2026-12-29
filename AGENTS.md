# Beiling Agency · matt-link-in-bio

## Repo Mission & Live Architecture

Help a homeowner understand coverage, see an estimated monthly range and choose whether to contact Matt. GitHub Pages publishes the root of `main` to **https://beilingagency.com/**. A merge can go live. Preserve `CNAME` and the Jekyll exclusions in `_config.yml` for `seo/`, `test/` and the two agent guides. The site uses static HTML, CSS and browser JavaScript. Edit the served files directly.

- **Home** uses `index.html`, `home.css` and `home-motion.js`. Check other pages before changing shared `site.css` or `site.js`. Keep asset version queries in sync with the markup and `.github/tests/home-motion.test.cjs`.
- **Shared motion** lives in `motion.css` and `motion.js`, loaded last on home, `/price/`, `learn/` and `local/` pages. It covers cross-page View Transitions (old page sinks back, new page wipes up; header and bar hold still via `view-transition-name`; arriving on `/price/` is a 0.16s fade), a 0.24s fade-out fallback for browsers without cross-document transitions (never for links into `/price/` or on `/price/` itself), fire-once reveals of content still below the screen (headings wipe, cards alternate left/right, pictures open from a mask), section seams, parallax, a cursor spotlight for fine pointers only, a brass tap ripple on touch screens and press and focus states. Reduced motion gets opacity-only fades. It never animates the estimator (`.house`, `.hand`, `.windows`, `[data-in]`), header, bar or dialogs, and home leaves reveals to `home-motion.js`. Keep `?v=` in sync with `.github/tests/motion.test.cjs`.
- **Estimates** start at `/price/` (`price/index.html`). Follow the questions and back navigation in `page.js`, blended ranges in `quote.js`, optional follow-up and editable drafts in `handoff.js`, and layout in `journey.css`, all under `price/`. The separate `estimator/` directory does not serve this route.
- **Partner attribution** uses `price/ref.js`. Keep the first valid tag from `ref`, `src` or `partner`. Carry only the cleaned partner identifier as `?ref=` on same-origin links into `/learn/`, `/local/` and `/price/`. Preserve other destination parameters and fragments. Test `/?ref=canton-ask` through a guide to the price result and inspect the draft without sending. Reject email-like tags and tags with more than six digits. Never use visitor details as tags.
- **Discovery** spans `articles/`, `learn/`, `states/`, root state pages and `local/`. Distinguish metro snapshots from dedicated pages like `local/stark-county-oh/index.html` using `local/county-page.css`. Verify dates, counts, median, quartiles and ZIP rows against public transfers. Label sale prices separately from loan balances. Cleveland data covers the city only. Check the canonical URL, metro and state backlinks, price link, both sitemaps and the fixtures in `county-seo.test.cjs` and `dedicated-county-pages.test.cjs`.
- **Publishing** uses GitHub Pages. The only checked-in workflow, `.github/workflows/indexnow.yml`, runs on pushes to `main` touching HTML or `sitemap.txt`. It waits 120 seconds and submits the live text sitemap to IndexNow. Keep `sitemap.xml` current for Google. This workflow does no PR testing.
- **System boundaries** keep Command Center at `app.beilingagency.com` and private task coordination in `agency-ops-board`. Keep board data out of public assets. Under `https://icl-agent-api.onrender.com/v1/public/`, `agency-privacy.js` uses `site-count` and `price-events.js` uses `price-check`. Preserve opt-in, privacy signals and minimal payloads. Never send estimator answers to analytics. The separate `web-quote-intake` path in `quote-submit.js` stays disabled.

## Product, Brand & UX Bar

Keep the calm, executive, trustworthy editorial voice. Lead with a homeowner's decision, a concrete example and one clear next step. Preserve the Fraunces and DM Sans hierarchy, real photography and visible disclosures. Avoid generic AI landing-page copy, urgency gimmicks and decorative trust badges.

- Start with iPhone 16 Pro Max at 430×932 and also test 390×844. Check keyboard focus, readable labels, WCAG AA contrast, tap targets at least 44×44 CSS pixels and enough bottom space for Call, Text and My price.
- Below 960px, keep native vertical scrolling and horizontal swipe inside `.h-cards` (mandatory snap, with the `.h-swipe` gauge reserved in the markup). No Lenis or GSAP pinning; the how-it-works steps stack with CSS `position:sticky` only. At ≥960px and ≥540px tall with motion allowed, preserve the GSAP/ScrollTrigger seven-stop walk and Lenis. Check all four coverage choices and three process steps, counter and final release. Test 959px, 960px and a short desktop window.
- Honor `prefers-reduced-motion: reduce`. Keep the resting page readable without animation, with scripts blocked and in print. Verify keyboard and touch access without requiring a gesture.
- Write **Beiling** in copy, captions and on-screen text. Use **BYE-ling** in spoken voiceover and video scripts.

## Hard Business & Compliance Guardrails

- Matt Beiling, NPN **20440165**, is licensed in ten states — OH, GA, NC, SC, TN, KY, IN, MI, WI, TX. Keep state options, license links and disclosures consistent.
- Agency cold-dial rules require manual hand-dialing only, a Federal DNC SAN and a scrub within 31 days. No ATDS, AI voice or cold SMS. Skip TN and SC. Start no earlier than 10 AM local in KY and 9 AM local in TX. A price check grants no outreach permission.
- Covering **1–3 years of mortgage payments = whole life** (`pay`). Paying off **the full mortgage loan = term life** (`loan`, also used for 50% and 75%). Check both result and draft. Preserve age and tobacco limits, the stale-rate fallback and the estimate disclaimer. Refresh verified rates and `checked` and `until` together.
- Never fabricate reviews, star ratings, client names or testimonials. Keep `reviews-data.js` limited to verified feedback. Never make unverified carrier rate promises.
- Keep `quote-submit.js` at `ENABLED = false`. Preserve manual delivery and separate service and marketing consent across `mortgage-quote/`, `final-expense-quote/`, `text-us/` and `price/`. Coordinate consent copy with the API contract checked by `test/quote-submit.test.mjs`. Never exercise live intake during QA.
- Only explicit instructions from Matt may change that flag or ecosystem controls `HOT_LEAD_ENABLED=false`, `LIVE_POSTING=false`, `texts: off`, `DRY_RUN=true`. Command Center goals stay locked at `300 dials / 10 booked` daily with silent tracking and no notification spam.
- Never print `GH_TOKEN`, `OPENAI_API_KEY` or other secrets. Never embed tokens in `.git/config` or force-push.

## Model Routing & Handoff Standards

Claude Opus owns Command Center UI and design. Codex (`gpt-6.3-astra` / `gpt-6.2-sol`) owns heavy backend work, data pipelines, QA and audits. In every PR, leave Grok Bot, Chloe (ChatGPT) or Claude a short plain-English handoff. Name the affected route, what changed for visitors, checks and results, any untested behavior, flags left disabled and the next action or owner.

**Latest handoff (2026-12-29, Claude Opus, quote conversion flow):** Home (`/`) now steers phone visitors to the 30-second price check. The hero has one solid button, "Get my price in 30 seconds" (`data-cta="hero-price"`), above the fold at 390×844, plus a trust line naming Matt in Medina, Ohio. Sections now run: problem (`.h-why`, three short points that lead into "See what it costs") → prices and the two ways to cover a mortgage → four kinds of coverage and three steps → licensed-agent ledger and Matt's letter → FAQ → closing price block (`.h-close`) → states → "Still deciding?". New price buttons are tagged `cost-price`, `steps-price`, `matt-price` and `final-price` (`final-text` for the text option) for the existing `agency-privacy.js` Clarity event pattern. Price links are still counted as before. Shared `motion.css`/`motion.js?v=3` add a one-time attention cue: when each `main a.go` price button is well on screen, after its own entrance, one brass sheen crosses it and it lifts slightly. It never repeats, is off with reduced motion and never runs on `/price/` (detected by `#tool`). The 25 metro `local/` pages now lead with the price check as their main button (`data-cta="local-price"`), and "Text for a quote" is the first option chip. The sticky Call/Text/My price bar is unchanged. Covered by `.github/tests/quote-conversion.test.cjs`. Untested: real-device feel and screenshots, because no headless browser is available in the sandbox. Next: Matt or Grok Bot checks on an iPhone at 390 and 430 wide (normal and Reduce Motion), then compares Clarity `cta_*-price` events and price-check counts over the next two weeks. No pricing, intake, consent or flags changed; `quote-submit.js` stays `ENABLED = false`.

**Previous handoff (2026-12-29, Claude Opus, phone-first motion pass):** Home (`/`) now has a much stronger, phone-tuned motion layer in `home-motion.js?v=8`, `home.css?v=9` and `motion.css`/`motion.js?v=2`: hero headline rises out of a mask and the family photo opens like a blind; section headings rise word by word; rows slide in from alternating sides; the coverage cards fly in tilted and swipe with a live "1 / 4" gauge; the three steps stack as sticky cards with windows lighting up; the two dark chapters open out from a rounded card and fold back as you leave; the letter floats up and Matt's photo drops onto it; tap ripples on touch. Untested: real-device iPhone feel and frame rate. The sandbox blocked the headless browser download, so no screenshots were taken. Next: Matt or Grok Bot checks on an iPhone at 390 and 430 wide (normal and Reduce Motion), and checks `/price/` still opens instantly. No pricing, intake, consent or flags changed; `quote-submit.js` stays `ENABLED = false`.

## Exact Verification Commands

Run from the repository root with Node 22. There is no `package.json`, configured linter, typecheck or local build command. Pages builds on GitHub. Use Node's syntax check for tracked scripts and explicitly include the hidden test directory. `home-guard.cjs` is a helper.

```sh
git ls-files -z '*.js' '*.cjs' '*.mjs' | xargs -0 -n1 node --check
node --test .github/tests/*.test.cjs test/*.test.mjs
git diff --check
git diff --cached --check
git diff --check origin/main...HEAD
```

For visual checks, run `python3 -m http.server 8000 --bind 127.0.0.1` and open `http://127.0.0.1:8000/`. This serves raw files without Pages exclusions. Use synthetic inputs and leave call and message actions unsent.

## Pre-PR Self-Review Checklist

- [ ] Check changed journeys on both phones and desktop, including contrast, focus, sticky controls, swipe and reduced motion.
- [ ] Verify product labels, referrals, county sources, disclosures and consent wherever touched. Confirm flags and privacy protections remain intact.
- [ ] Require 100% green tests, clean syntax and diff checks, and passing applicable CI. Check Pages deployment after merge.
- [ ] Review `git diff --stat origin/main...HEAD` for unintended scope, generated files and sensitive data.
- [ ] Summarize the visitor impact, verification and remaining work in plain English.
