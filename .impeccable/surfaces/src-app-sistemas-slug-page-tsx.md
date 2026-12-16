---
version: 1
slug: "src-app-sistemas-slug-page-tsx"
primary_target: "src/app/sistemas/[slug]/page.tsx"
related_targets: ["src/components/sections/SystemPage/SystemPage.tsx"]
---

# Surface brief: system page (src/app/sistemas/[slug]/page.tsx)

Scope: one page per live system (Valhalla ERP, Bifrost ERP, Heimdall, Thor, Asgard, Forseti), rendered by `src/components/sections/SystemPage/SystemPage.tsx`. Visitor mode: **Persuade**.
Audience: an owner or manager who already knows which kind of system they need and is deciding whether this one fits, what it costs and how to pay.
Action: choose a plan (monthly/annual) and Contratar (payment link through OdinCodex's own Heimdall), or Consultar/Solicitar demo into the contact form on the same page.
Proof: the real modules in `src/data/systems.ts`, the short and long product videos, the FAQ; Arena Restobar is the only nameable client.
Constraints: prices only from `src/data/plans.ts` (null = «Consultar»); payment copy never promises instant or automatic verification unconditionally and never names a bank; BioPago only as «próximamente».

## Direction contract

THESIS: A datasheet with a purchase rail. The plan and its action travel beside the reader through every module, instead of a split hero over equal feature cards with pricing parked at the bottom.

OWN-WORLD: The established night-iron world unchanged: night ground, surface panels one tone up, hairline rows, forged bronze only on the act-here button and the selected-segment border, verdigris checks, rune dot for the live proof line, Familjen Grotesk semibold with negative tracking.

STORY: The visitor learns what the system is and for whom, watches it work in one minute, sees what it does on its own (automation, the sales angle the owner set), learns how their data comes over from Excel, CSV or their previous system (migration, honest about importer versus team service), sees every module, sees the price or that it is to be quoted, understands that payment is in bolívares at the BCV rate through Heimdall and how it is confirmed, and acts without leaving the page. The page closes with «Otros sistemas», cross-links to the sibling systems (kept on the instruction of the coordinating agent that relays the owner's decisions, not yet confirmed by the owner in his own words; reason given: they help visitors compare and help search engines crawl the product line).

FIRST VIEWPORT: Desktop: left 25rem rail with breadcrumb, mark and sector, the system name at display size, the one-line summary, the proof line, then the plan panel (segmented Mensual/Anual with a bronze inset edge on the selection, the price or «Precio a consultar», bronze primary, outlined demo), which alone sticks at 5.5rem while the column scrolls. Right column: the 16:9 short landscape cut from src/data/videos.ts with «Ver recorrido completo» (full landscape cut). Phone: identity, video, plans, then detail.

FORM: Spec sheet with a sticky purchase rail, position 2 on the ordered list of seven (dealt 6, 3, 2; chosen in place of the user, who was not attended), seed:7f210613dc07c659. Signature interaction: the monthly/annual switch whose selected fill slides and whose figure re-settles with a 3px blur; the rail stays in reach while modules scroll. Motion grammar: one entrance rise, everything else feedback under 300ms on cubic-bezier(0.23,1,0.32,1).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved
- Prices (owner to send) and plan inclusions, both in `src/data/plans.ts`.
- Video files: `public/videos/<slug>-<full|short>-<landscape|portrait>.mp4` + `.jpg` (src/data/videos.ts), on the server only; they must be there before the build.
- HEIMDALL_API_URL and HEIMDALL_API_KEY in the server environment.
