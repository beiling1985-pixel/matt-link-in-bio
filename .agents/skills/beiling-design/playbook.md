# Build playbook

How twelve strong sites are built, measured in a browser on 2026-12-30 (home or linked page, mostly at 390px and 1024px wide, in a browser that asks for reduced motion), and what to do with it here. The numbers are observations of other companies' pages: use them to judge proportion, then build with Beiling's own code, photos and words. Working code for each pattern is in [patterns.html](patterns.html). Only what a browser receives is visible; nobody's server code was seen.

## What the measurements show

| Site | Text sizes in use (phone) | Corners | Page length (phone screens) | Built with |
| --- | --- | --- | --- | --- |
| WatchHouse | 9 | square | 8 | Shopify, Swiper, one named size scale |
| mishmash | 9 | 12px on buttons and cards | 10 | Storyblok content |
| Seneca | 10 | 6px | 4.5 | Shopify, Swiper |
| Chrome Industries | 11 | square | 8 | Shopify |
| Awasi | 12 | 2-5px | 14 | custom site, `clamp()` scale, Swiper |
| Zoe Financial | not counted | 4px buttons, 12px cards | 18 | Framer site, Next.js question flow |
| **Beiling home** | **36** | **pill, 18px and square buttons mixed** | **20** | static HTML, GSAP, Lenis |
| **Beiling `/price/`** | 11 | 4px | 9.5 | static HTML |

The insurance pages use few sizes too: Fidelity Life 8, Reassured 8, Coastal 18 (the busiest-looking). Umault, seen on desktop only, uses 13.

**The lesson: expensive-looking means few decisions, repeated.** One heading font, one text font, 6 to 12 sizes, one or two corners, one main button.

## Type and space

- **Two fonts, one job each.** Display serif at weight 400-500 for headings, clean sans for everything else (Awasi, WatchHouse, Armadillo, Zoe). Size and space make the hierarchy, so heavy weights are rare.
- **Sizes that glide.** Awasi defines every size and gap once with `clamp()`, so there are no jumps between phones and desktops. Its opening headline goes from 50px to 66px and its largest section gaps from 80px to 160px. Use the tokens in `patterns.html`: seven sizes, from 14px to 72px.
- **Headings are tight:** line height 1.0-1.2, letter spacing about -0.02em. Body text 1.5-1.6.
- **Text widths:** Awasi names them (415, 600, 850, 1000, 1280px). Keep reading text under 65 characters.
- **Quiet color.** A warm off-white page, one near-black, one accent. Zoe uses one navy for every main button.

## Layout

- **Photos carry shape.** WatchHouse gives each block a fixed `aspect-ratio`, with a tall crop for phones (382:573) and a wide one for desktop (1440:660). Nothing jumps while loading and faces stay in frame.
- **The first phone screen is one photo, one line, one action** (Seneca, Awasi, Chrome, Armadillo). Text sits at the bottom over a gentle dark shade.
- **Change the rhythm.** Awasi alternates full-width film, two-column text, photo cards, a dark band and a drawn map. Two neighbouring sections never share a shape.
- **Long is fine only when each screen answers a new question.** Zoe runs 18 phone screens: how it works, why trust it, reviews, cost, questions. Merge anything that says the same thing twice.

## Motion

- **Small set, reused.** 0.15s press, 0.3s color and fade, 0.5s drawers and photos. Armadillo uses two curves for the whole page, `cubic-bezier(.16,1,.3,1)` for things arriving.
- **Photo hover is barely there:** WatchHouse scales 1.025 over 0.5s.
- **Signature details beat effects:** Armadillo redraws the underline on hover and shows loading as a thin moving line inside the button. Awasi's menu shows a photo of the place you point at.
- **Reduced motion is respected** by WatchHouse and Armadillo. Ship it every time.

## From visitor to booked call

- **Button names the result and leads to one place.** The main buttons down Zoe's page all open the same question flow.
- **One question per screen, starting with the easiest.** Zoe opens on a Yes/No with 74px-tall answers, a progress bar that already reads 7%, and "Your information is secure" at the foot. There is no menu to wander off to. `/price/` already asks this way: keep it.
- **Banner Life splits its quote into two named steps**, "Basic info" then "Coverage", and neither step asks for a name, phone or email, only a zip code.
- **Same look before and after the click.** The page where people decide should feel like the page they came from: same fonts, header and button.
- **Carry the answers forward.** Whatever the visitor chose should appear in the text draft and the call summary. Never make them repeat it.
- **Say what the call is.** Armadillo states what it costs (nothing), the ways to talk, and what to have ready, in two numbered steps.
- **Phone number stays in reach** in the header (Banner Life, Coastal), and Fidelity Life keeps a "Get my quote" bar at the bottom of the phone screen.
- **Change one thing at a time**, then compare price checks started, price checks finished and calls booked over at least two full weeks. With low traffic, expect weeks before a result means anything.

## Mistakes these sites make

- Cookie or newsletter pop-ups cover much of the first phone screen on six of the twelve. Keep our first screen clear.
- WatchHouse pulled about 48 MB of video on one page load. Load video on tap, with a poster image.
- Banner Life's form fields use 14px text, which makes iPhones zoom in. Fields are 16px or more, with the number keypad for numbers.
- Reassured's current page is one long scrolling form with name, address, phone and email in it, even though its case study credits a step-by-step version. A case study describes one moment: check the live page.

## Beiling gaps, in order

Fix in separate PRs, with Matt's approval on a preview first.

1. **`/price/` looks like a different company.** Home uses Fraunces and DM Sans with brass pill buttons; `/price/` uses Mona, a different header and square buttons, right where people decide. Restyle the shell only: questions, prices, rules and speed stay exactly as they are.
2. **One type scale.** Move home and the family pages to the seven sizes.
3. **One button shape.** Matt picks it. Home mixes pills and square buttons.
4. **Shorten home on phones.** The licence, "talk to a person" and price invitations each appear more than once. Aim for 10 to 12 screens and keep every disclosure.
5. **Mortgage page's main button** is a white "See price ranges" while "Check my price in 30 seconds" is a small text link under it. Test the price check as the main button.
