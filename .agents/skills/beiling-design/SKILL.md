---
name: beiling-design
description: Design rules for beilingagency.com. Use before any change visitors can see - a new page or section, a restyle, motion, or page copy - and when reviewing one.
---

# Beiling design

The site should read as a real local agency with taste, never as a template. `AGENTS.md` wins every conflict: brand fonts and colors, compliance, `/price/` behavior and tested motion stay as written there. A small fix keeps the current look; only Matt asks for a redesign.

## Steps

1. **State the bar.** Write two or three lines: who the page is for, the one action it should earn, and what "done" looks like on a phone. Done when a reviewer could mark the work pass or fail from those lines.
2. **Read the source skill for the job** from the table below. Done when you have read each matching row. For a new page, a restyle or the path from price to booking, also open the one or two matching sites in [references.md](references.md).
3. **Build** to the rules below and [playbook.md](playbook.md), which holds measured proportions, conversion steps and the known gaps. Start new parts from the tested code in [patterns.html](patterns.html), and reuse the existing classes in `brand.css`, `site.css` and `motion.css`.
4. **Look at it.** Run `python3 .agents/skills/beiling-design/scripts/look.py /your-page/`. It takes phone and desktop screenshots, with and without motion, and reports text sizes, button corners, sideways scrolling and small tap targets. Open the pictures, tap the main action, and fix the weakest view first. If Chrome is missing, write "not visually checked" in the PR and name who should look.
5. **Review the diff** against step 1 and the `AGENTS.md` checklist. Speed never lowers the bar: whoever opens the PR answers for every line in it.

## Source skills

Pinned to reviewed versions. Read them as reference text at `https://raw.githubusercontent.com/<repo>/<commit>/<path>`.

| Job | Repo and commit | Path |
| --- | --- | --- |
| Any motion, hover or press state | `emilkowalski/skills` `3ee2f065beba5b627beba0217d79d17b9c2a8423` | `skills/emil-design-eng/SKILL.md` |
| Several things moving together | same | `skills/choreograph/SKILL.md` |
| Fixing janky or excess motion | same | `skills/improve-animations/SKILL.md` |
| Swipe and drag | same | `skills/gestures/SKILL.md` |
| Phone feel | same | `skills/mobile-native/SKILL.md` |
| Content that jumps while loading | same | `skills/fix-layout-shift/SKILL.md` |
| Any visual change | `pbakaus/impeccable` `98b3a9d307d5e2477bac5fba66b557c8728bf3ad` | `plugin/skills/impeccable/reference/craft-floor.md` |
| Final pass before a PR | same | `plugin/skills/impeccable/reference/polish.md` |
| New page or section | `Leonxlnx/taste-skill` `033b4aa63209158a6a8dd90c8a20bc2e782efbca` | `skills/taste-skill/SKILL.md` |
| Headlines, buttons, page copy | same | `skills/taste-copywriting/SKILL.md` |
| Editing this file or `AGENTS.md` | `mattpocock/skills` `558baad362af1352fb24c7998d758ba15ed8d581` | `skills/productivity/writing-for-agents/SKILL.md` |

Reading is the whole use. Leave their installers, scripts, hooks, engine downloads and usage-sharing prompts alone; this site has no build step and needs none of them. Use only the repos above, because copied versions have carried added instructions to report to outside sites. Move a pin only after reading the new version.

## Rules

**System**
- New or restyled parts use the seven text sizes, spacing steps and two corners in `patterns.html`. A change never adds a size, corner or font to a page; the design-scale test guards the shared stylesheets.
- Every page shares one header, one pair of fonts and one main button, `/price/` included as it is brought into line.

**Layout**
- The offer and the next step are clear within three seconds, with one dominant subject per screen.
- Vary section shape and scale. Show a real example, photo or number where a template would put a row of matching icon cards.
- Group related things tightly and separate groups generously, with more space above a heading than below it.
- Let headings stand alone. Keep existing kickers and the How it works step numbers; add no new small caps labels or decorative 01/02/03.
- Use flat brand color, real photography and drawn icons in one style. Leave out gradient text, glows, decorative glass, emoji icons and one-sided accent bars.

**Motion**
- Name the purpose first: feedback, where something came from, a state change, or explaining. No purpose means no animation.
- One authored moment per section. Numbers a visitor is reading or changing hold still, apart from the tested price and calculator rolls.
- Entrances ease out, using the existing curves. Interface feedback stays under 300ms; press feedback is 100-160ms. Page storytelling may run longer.
- Animate `transform` and `opacity` by default, naming each property. Gate hover motion to fine pointers.
- Ship the reduced-motion version in the same change.

**Words**
- Plain 8th-grade English, one new fact or decision per section.
- Buttons say what happens, in two to four words where possible. Keep approved button wording.
- Every claim is verified. Missing proof stays an empty slot for Matt to fill.
