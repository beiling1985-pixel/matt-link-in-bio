# Chloe's weekly SEO plan

Goal: homeowners searching (or asking an AI) about mortgage protection, final expense, family income and living benefits find Beiling Agency’s pages, then check a price or contact the team.

Approved by Matt 2026-10-23. One page per weekly run. Quality over volume.

States, from Matt on 2026-12-22: he works in several states and doesn't want the site limited to Ohio. Name only states where his license is active: Ohio, Georgia, North Carolina, South Carolina, Tennessee, Kentucky, Indiana, Michigan, Wisconsin and Texas. The Ohio and Medina County pages stay, because they help people nearby find him.

## Rules every article follows

- Answers one real question a homeowner would type into Google. Put the plain answer in the "Short answer" box at the top.
- 700–1,200 words, 8th-grade reading level, sentence case headings. Write service copy as “we” and keep Matt’s first person for signed personal notes.
- Address the team in contact buttons, printable resources and drafts. Use “Text our team” or “Ask us” and start messages with “Hi Beiling Agency,”. Keep licensed names, author credits, consent disclosures and the actual appointment host accurate.
- Accurate and general. If unsure of a fact, leave it out. No invented statistics, quotes, testimonials or case stories.
- No prices, rates, earnings or guarantees. No "best", "cheapest" or "#1" claims. Never say coverage is guaranteed or that no exam is guaranteed.
- Always note that coverage, riders, prices and eligibility vary by carrier, product, age, health and state.
- Not legal or tax advice; say so on topics that touch estates, probate or taxes.
- No doorway pages: never publish near-copies that only swap a city name. A local article must contain content that is actually specific to that place.
- Write for homeowners in every state he works in. If a rule comes from one state's law, say which state, and never present it as true everywhere.
- Keep the footer line with his full licensed name on every page. Texas requires it on ads ([28 TAC 21.104](https://www.law.cornell.edu/regulations/texas/28-Tex-Admin-Code-SS-21-104)).
- Never mention the state life insurance guaranty association. Agents aren't allowed to use it in advertising.
- Every article: copy `learn/mortgage-protection-letter.html` and change the words. It carries the site's look (`../site.css`), header, Matt section and footer. Replace the picture inside `<div class="d-fig …">` with one made for the new question, or delete that block. Never leave the sample letter on another page. The first paragraph under the headline is the short answer. Each `<section class="sec">` is one heading with its text.
- Change every one of these in the copy: title, description, canonical, Open Graph tags, share picture (`img/share/<slug>.jpg`, 1200 by 630), Article + FAQPage structured data, breadcrumb, byline date. The FAQ data must match the questions on the page word for word.
- Link to 2–3 related pages in "More answers". Prices live only on `price/`, `mortgage-protection.html`, `final-expense.html` and `family-life-insurance.html`, where a test checks them against the price tool. Link there instead of writing a price.

## Each run

1. Take the first topic below marked `[ ]`. If it would duplicate an existing article, skip it and note why.
2. Write `learn/<slug>.html`.
3. Add it to: `learn/index.html` (inside the group that fits, as one `<div class="d-qa" data-k="extra search words">` with the question as a link and a one-sentence answer), `sitemap.xml` (with today's date as `lastmod`), `sitemap.txt`, and "More answers" on 2–3 related articles.
4. Run `node --test .github/tests/*.cjs`. It checks titles, structured data, links, sitemaps and prices. Fix anything it reports.
5. Mark the topic `[x]` with the date and file name, and add a line to the log.
6. Open a pull request titled `SEO: <article title>`. Matt merges it.

## Topic queue

- [x] Mortgage protection insurance vs. PMI (2026-10-23, now merged into mortgage-protection-vs-pmi.html so the two pages stop competing)
- [x] What are living benefits on life insurance? Critical, chronic and terminal illness explained (2026-10-27, learn/living-benefits-life-insurance.html)
- [x] How much life insurance do I need to cover my mortgage? (2026-12-22, learn/how-much-life-insurance-to-cover-mortgage.html)
- [x] Do I need a medical exam to get life insurance? (2026-12-22, learn/life-insurance-without-medical-exam.html)
- [x] Term life vs. mortgage protection: is there a difference? (2026-12-22, learn/term-life-vs-mortgage-protection.html)
- [x] Is the mortgage life insurance my lender offers worth it? (2026-12-22, learn/lender-mortgage-life-insurance.html)
- [x] What happens to my mortgage if I die? (2026-12-22, learn/what-happens-to-mortgage-when-you-die.html)
- [x] Is the mortgage protection letter I got in the mail real? (2026-12-22, learn/mortgage-protection-letter.html)
- [x] Final expense insurance in Ohio: what it covers and who it's for (2026-12-22, its own page: final-expense.html)
- [x] Return of premium term life insurance, explained (2026-12-22, learn/return-of-premium-term-life-insurance.html)
- [x] Life insurance with high blood pressure or diabetes (2026-12-22, learn/life-insurance-high-blood-pressure-diabetes.html)
- [x] Life insurance for self-employed homeowners (2026-12-22, learn/life-insurance-self-employed-homeowners.html)
- [x] Does life insurance through work cover my mortgage? (2026-12-22, learn/does-work-life-insurance-cover-mortgage.html)
- [x] Mortgage protection for Medina County homeowners (2026-12-22, learn/mortgage-protection-medina-county.html)
- [x] How to compare life insurance quotes without getting flooded with calls (2026-12-22, learn/compare-life-insurance-quotes-without-calls.html)
- [x] State pages for Georgia, North Carolina and Tennessee (2026-12-22)
- [ ] State page: Texas (first, because he already buys leads there; copy `georgia.html`; every fact must be true only there and linked to an official source)
- [ ] State page: South Carolina (copy `georgia.html`; every fact must be true only there and linked to an official source)
- [ ] State page: Kentucky (same rules)
- [ ] State page: Michigan (same rules)
- [ ] State page: Wisconsin (same rules)
- [ ] State page: Indiana (same rules)
- [ ] Can I get life insurance after a heart attack or stroke?
- [ ] How long does a life insurance payout take?
- [ ] What happens if I miss a life insurance payment?
- [ ] How do I find out if my parent had life insurance?
- [ ] Will accidental death insurance pay off my mortgage?
- [ ] Do I need life insurance if my house is paid off?
- [ ] Can my ex get my life insurance after a divorce?
- [ ] What happens to a reverse mortgage when the owner dies?

For a new local page, choose the place and topic by evidence: people search for it, and few pages answer it well. Look at the live results and Search Console first, note what you found in the log, and stay inside the ten licensed states. The no-doorway-pages rule still applies.

When fewer than 4 topics remain, add new ones based on the questions homeowners ask most, and note them in the log.

## Log

- 2026-10-23: Foundation added (canonical, Open Graph, InsuranceAgency data, sitemap, article section). First article published.
- 2026-10-27: Published learn/living-benefits-life-insurance.html. Cross-linked with the PMI article; added to learn index, ohio.html and sitemap.
- 2026-12-22: Whole site moved to one design. Six topics written, final expense given its own page, and the two PMI pages merged. learn/ pages were missing from the sitemaps; added.
- 2026-12-22, later: every page given its own opening and one useful thing to tap. Six more topics written. Price ranges reset. Ohio-only wording lifted, and Georgia, North Carolina and Tennessee given their own pages.
