---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: []
---

# Surface brief: home (src/app/page.tsx)

Scope: the landing page, the entry to the systems. Visitor mode: **Persuade**.
Audience: small and local businesses, founders and mid-size companies evaluating OdinCodex's systems.
Action: open a system's own page (video, modules, plans) from the hero suite list or the systems explorer; request a demo through the contact form.
Proof: the systems line in `src/data/systems.ts`; the OdinCodex presentation film when its file is on the server; Arena Restobar as the only nameable client.
Constraints: the presentation film reads the "odincodex" set of src/data/videos.ts; rune particle field (`HeroCanvas`, `ParticleField`, `useDevicePerformance`) and the PNG logo untouched; guides and FAQ stay; the first-visit logo intro and the footer loop are brand fixtures (`public/brand-anim/`).

## Direction contract

THESIS: A house that owns its systems presents them as products: a rune-field hero beside the suite list, each row a door to that system's page, then the explorer module by module. It refuses the glowing agency hero over equal service cards.

OWN-WORLD: Night iron, forged bronze for action, verdigris for confirmation, rune cyan only for live; Familjen Grotesk alone; hairline rows over cards; hand-drawn Norse marks per system.

STORY: The visitor sees the full suite in the first viewport, opens the one that matches their business, and reaches its plans and demo in one step.

FIRST VIEWPORT: The untouched rune field; left, the display headline, lede and two actions; right, the 27rem translucent suite list whose rows link to each system page.

FORM: Product house with a suite index, position 1 on the ordered list (incumbent composition, kept because the owner pinned "keep the home as the entry to the systems", which beats the roll; dealt 4, 3, 2), seed:3099b008620b7c06. Signature interaction: the first-visit intro where the logo assembles over the real page, then hands off to the hero's rise.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved
- `public/videos/odincodex-short-landscape.mp4` and its poster (the film band renders only when present at build).
