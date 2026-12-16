"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import { systems } from "@/data/systems";
import { faqs } from "@/data/faq";
import { INVOICE_ON_PAYMENT, isPlanSystem, plans, type PlanCycle } from "@/data/plans";
import { automation, type Migration } from "@/data/automation";
import { SECTION_IDS } from "@/lib/constants";
import { PROJECT_TYPES, type ProjectType } from "@/lib/contact";
import { prefillContact } from "@/lib/prefill";
import { scrollToSection } from "@/lib/scroll";
import { useI18n } from "@/i18n";
import { useCopy } from "@/i18n/useCopy";
import NorseIcon from "@/components/ui/NorseIcon";
import VideoPlayer, { type VideoPlayerSources } from "@/components/ui/VideoPlayer";
import Contact from "@/components/sections/Contact/Contact";
import type { FaqItem, SystemEntry, SystemId } from "@/types";
import PlanPicker from "./PlanPicker";
import { SYSTEM_PAGE_COPY } from "./copy";

const LIVE: SystemEntry[] = systems.filter((s) => s.stage === "live");

/** Public path of a system page; also used by the explorer, the footer and the sitemap. */
export const systemPath = (id: SystemId) => `/sistemas/${id}`;

type SystemType = Exclude<ProjectType, "custom" | "other">;
const toSystemType = (id: SystemId): SystemType | undefined =>
  PROJECT_TYPES.find((t): t is SystemType => t !== "custom" && t !== "other" && t === id);

const H2 = "text-[clamp(1.5rem,2.4vw,2rem)] leading-[1.15] font-semibold tracking-[-0.02em] text-parchment";

/**
 * A system's own page. Desktop: a datasheet with a purchase rail; the rail
 * (name, what it is, the plans and the action) stays in reach while the
 * column beside it runs through the video, the modules, payment and the FAQ.
 * Phones read it as one column in the order identity, video, plans, detail.
 */
export interface RelatedGuide {
  slug: string;
  title: string;
  summary: string;
}

export default function SystemPage({
  id,
  video,
  tagline,
  relatedGuides = [],
}: {
  id: SystemId;
  video: VideoPlayerSources;
  /** Search line under the name, inside the H1 (src/data/seo.ts). */
  tagline?: Record<"es" | "en", string>;
  /** Guides passed from the server, so the guide texts stay out of the client bundle. */
  relatedGuides?: RelatedGuide[];
}) {
  const { locale } = useI18n();
  const c = useCopy(SYSTEM_PAGE_COPY);
  const entry = LIVE.find((s) => s.id === id);
  if (!entry) return null;
  const copy = entry.copy[locale];
  const others = LIVE.filter((s) => s.id !== id);
  const faq = faqs[id]?.[locale] ?? [];
  const systemType = toSystemType(entry.id);

  const auto = isPlanSystem(entry.id) ? automation[entry.id][locale] : null;

  const toContact = () => scrollToSection(SECTION_IDS.contact, { record: false });
  const planMigration = () => {
    prefillContact(c.migration.message(entry.name), systemType);
    toContact();
  };
  const requestDemo = () => {
    prefillContact(c.demoMessage(entry.name), systemType);
    toContact();
  };
  const consult = (cycle: PlanCycle) => {
    prefillContact("", systemType, { cycle, reason: "price" });
    toContact();
  };

  return (
    <>
      <article aria-labelledby="system-title" className="pt-16">
        <div className="page grid gap-y-10 pt-8 pb-20 lg:grid-cols-[minmax(0,23.5rem)_minmax(0,1fr)] lg:gap-x-14 lg:pt-12 lg:pb-28 xl:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] xl:gap-x-20">
          {/* Rail: on phones its two parts take their place in the single column. */}
          {/* The aside spans the whole row; only the plan block sticks, so it stays in reach at any viewport height. */}
          <aside className="contents lg:block">
            <header className="rise order-1" style={{ "--i": 0 } as CSSProperties}>
              <Breadcrumb c={c} name={entry.name} />
              <div className="mt-6 flex items-center gap-4">
                <span className="grid size-14 shrink-0 place-items-center rounded-xl border border-line-strong bg-surface text-bronze">
                  <NorseIcon id={entry.id} className="size-8" />
                </span>
                <p className="text-[0.9375rem] leading-snug text-mist">{copy.sector}</p>
              </div>
              <h1 id="system-title" className="mt-5 text-parchment">
                <span className="block text-[clamp(2.6rem,5vw,3.75rem)] leading-[1.02] font-semibold tracking-[-0.03em] [text-wrap:balance]">
                  {entry.name}
                </span>
                {tagline && <span className="sr-only">: </span>}
                {tagline && (
                  <span className="mt-3 block text-[1.25rem] leading-[1.3] font-semibold tracking-[-0.01em] text-mist [text-wrap:balance]">
                    {tagline[locale]}
                  </span>
                )}
              </h1>
              <p className="mt-4 max-w-[46ch] text-[1.0625rem] leading-[1.55] text-parchment md:text-lg">
                {copy.summary}
              </p>
              {copy.proof && (
                <p className="mt-4 flex items-center gap-2.5 text-[0.9375rem] font-medium text-parchment">
                  <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-rune" />
                  {copy.proof}
                </p>
              )}
            </header>

            {isPlanSystem(entry.id) && (
              <div className="rise order-3 lg:sticky lg:top-[5.5rem] lg:mt-8" style={{ "--i": 2 } as CSSProperties}>
                <PlanPicker
                  system={entry.id}
                  name={entry.name}
                  plans={plans[entry.id]}
                  c={c.plans}
                  headingId="planes"
                  onConsult={consult}
                  onDemo={requestDemo}
                />
              </div>
            )}
          </aside>

          <div className="contents lg:block lg:min-w-0">
            <div className="rise order-2" style={{ "--i": 1 } as CSSProperties}>
              <VideoPlayer
                sources={video}
                labels={{
                  label: c.video.label(entry.name),
                  play: c.video.play(entry.name),
                  shortCaption: c.video.shortCaption,
                  longCaption: c.video.longCaption,
                  openLong: c.video.openLong,
                  backToShort: c.video.backToShort,
                  pendingTitle: c.video.pendingTitle,
                  pendingBody: c.video.pendingBody,
                  unsupported: c.video.unsupported,
                }}
                fallbackMark={<NorseIcon id={entry.id} className="size-20" />}
              />
            </div>

            <div className="order-4 min-w-0">
              <ul
                aria-label={c.highlightsLabel}
                className="grid divide-y divide-line border-y border-line sm:grid-cols-3 sm:divide-x sm:divide-y-0 lg:mt-12"
              >
                {copy.highlights.map((h) => (
                  <li
                    key={h}
                    className="flex gap-2.5 py-5 text-base leading-snug text-parchment sm:px-5 sm:first:pl-0 sm:last:pr-0"
                  >
                    <Check />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>

              {auto && (
                <section aria-labelledby="system-auto" className="mt-16 lg:mt-20">
                  <h2 id="system-auto" className={H2}>
                    {c.automationTitle(entry.name)}
                  </h2>
                  <p className="mt-3 max-w-[56ch] text-[1.0625rem] leading-[1.6] text-mist">
                    {c.automationIntro(entry.name)}
                  </p>
                  <ul className="mt-8 grid gap-x-10 sm:grid-cols-2">
                    {auto.automations.map((a) => (
                      <li key={a.title} className="flex gap-3 border-t border-line pt-5 pb-6">
                        <Check />
                        <div>
                          <h3 className="text-[1.0625rem] leading-snug font-semibold text-parchment">{a.title}</h3>
                          <p className="mt-1.5 text-[0.9875rem] leading-relaxed text-mist">{a.detail}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section aria-labelledby="system-modules" className="mt-16 lg:mt-20">
                <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                  <h2 id="system-modules" className={H2}>
                    {c.modulesOf(entry.name)}
                  </h2>
                  <p className="figures text-[0.9375rem] text-mist">{c.modulesCount(copy.modules.length)}</p>
                </div>
                <div className="mt-6 gap-x-10 md:columns-2">
                  {copy.modules.map((m) => (
                    <div key={m.title} className="break-inside-avoid border-t border-line pt-5 pb-8">
                      <h3 className="text-lg leading-snug font-semibold tracking-[-0.01em] text-parchment">
                        {m.title}
                      </h3>
                      <ul className="mt-3 space-y-2">
                        {m.points.map((p) => (
                          <li
                            key={p}
                            className="relative pl-4 text-[0.9875rem] leading-relaxed text-mist before:absolute before:top-[0.8em] before:left-0 before:h-px before:w-2 before:bg-bronze/70"
                          >
                            {p}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>

              <div className="mt-2 grid gap-8 border-t border-line pt-8 sm:grid-cols-2">
                <TagList id="system-platforms" title={c.platforms} items={copy.platforms} />
                <TagList id="system-integrations" title={c.integrations} items={copy.integrations} />
              </div>

              {auto && (
                <MigrationPanel
                  m={auto.migration}
                  c={c.migration}
                  onPlan={planMigration}
                />
              )}

              {isPlanSystem(entry.id) && (
                <section aria-labelledby="system-payment" className="mt-16 border-t border-line pt-10 lg:mt-20">
                  <h2 id="system-payment" className={H2}>
                    {c.payment.title}
                  </h2>
                  <p className="mt-3 max-w-[60ch] text-[1.0625rem] leading-[1.6] text-mist">{c.payment.intro}</p>
                  <ol className="mt-8 grid gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-3">
                    {c.payment.steps.map((step, i) => (
                      <li key={step} className="bg-night p-6">
                        <span aria-hidden="true" className="figures block text-[0.9375rem] font-semibold text-mist">
                          {i + 1}
                        </span>
                        <p className="mt-3 text-[0.9875rem] leading-relaxed text-parchment">{step}</p>
                      </li>
                    ))}
                  </ol>
                  <p className="mt-6 flex max-w-[68ch] gap-3 text-[0.9875rem] leading-relaxed text-mist">
                    <Check />
                    <span>
                      {c.payment.verification}
                      {INVOICE_ON_PAYMENT && <> {c.payment.invoice}</>}
                    </span>
                  </p>
                </section>
              )}

              {faq.length > 0 && <Faq title={c.faqTitle(entry.name)} intro={c.faqIntro(entry.name)} items={faq} />}

              {relatedGuides.length > 0 && (
                <section aria-labelledby="system-guides" className="mt-16 border-t border-line pt-10 lg:mt-20">
                  <h2 id="system-guides" className={H2}>
                    {relatedGuides.length > 1 ? c.guidesTitle : c.guideTitle}
                  </h2>
                  {locale === "en" && <p className="mt-3 text-mist">{c.guidesSpanishNote}</p>}
                  <ul className="mt-6 border-b border-line">
                    {relatedGuides.map((g) => (
                      <li key={g.slug} className="border-t border-line">
                        <Link href={`/guias/${g.slug}`} lang="es" className="group block py-6">
                          <span className="block text-lg leading-snug font-semibold text-parchment transition-colors duration-150 ease-[ease] group-hover:text-bronze-bright">
                            {g.title}
                          </span>
                          <span className="mt-2 block max-w-[60ch] leading-relaxed text-mist">{g.summary}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          </div>
        </div>
      </article>

      <Contact system={systemType} title={c.contactTitle(entry.name)} />

      {others.length > 0 && (
        <section aria-labelledby="other-systems" className="border-t border-line py-20 lg:py-24">
          <div className="page">
            <h2 id="other-systems" className={H2}>
              {c.othersTitle}
            </h2>
            <p className="mt-3 max-w-[56ch] text-mist">{c.othersIntro}</p>
            <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {others.map((s) => (
                <li key={s.id}>
                  <Link
                    href={systemPath(s.id)}
                    className="press group flex min-h-20 items-center gap-4 rounded-xl border border-line px-4 py-3.5 hover:border-line-strong hover:bg-surface"
                  >
                    <span className="grid size-11 shrink-0 place-items-center rounded-lg border border-line text-mist transition-colors duration-150 ease-[ease] group-hover:text-bronze-bright">
                      <NorseIcon id={s.id} className="size-6" />
                    </span>
                    <span className="min-w-0">
                      <span className="block leading-snug font-semibold text-parchment">{s.name}</span>
                      <span className="block text-sm leading-snug text-mist">{s.copy[locale].sector}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}

function MigrationPanel({
  m,
  c,
  onPlan,
}: {
  m: Migration;
  c: { title: string; intro: string; importer: string; service: string; api: string; goLive: string; cta: string };
  onPlan: () => void;
}) {
  const lists = [
    { label: c.importer, items: m.importer },
    { label: c.service, items: m.service },
  ].filter((l) => l.items.length > 0);
  return (
    <section
      aria-labelledby="system-migration"
      className="mt-16 rounded-2xl border border-line bg-surface p-7 md:p-9 lg:mt-20"
    >
      <h2 id="system-migration" className={H2}>
        {c.title}
      </h2>
      <p className="mt-3 max-w-[56ch] text-[1.0625rem] leading-[1.6] text-mist">{c.intro}</p>
      <div className={`mt-8 grid gap-8 ${lists.length > 1 ? "md:grid-cols-2" : ""}`}>
        {lists.map((l) => (
          <div key={l.label}>
            <h3 className="text-[0.9375rem] font-semibold text-parchment">{l.label}</h3>
            <ul className="mt-3 space-y-2">
              {l.items.map((item) => (
                <li
                  key={item}
                  className="relative pl-4 text-[0.9875rem] leading-relaxed text-mist before:absolute before:top-[0.8em] before:left-0 before:h-px before:w-2 before:bg-verdigris"
                >
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {m.api && (
        <div className="mt-8 border-t border-line pt-6">
          <h3 className="text-[0.9375rem] font-semibold text-parchment">{c.api}</h3>
          <p className="mt-2 max-w-[62ch] text-[0.9875rem] leading-relaxed text-mist">{m.api}</p>
        </div>
      )}
      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4 border-t border-line pt-6">
        <p className="text-[1.0625rem] font-semibold text-parchment">{c.goLive}</p>
        <button
          type="button"
          onClick={onPlan}
          className="press inline-flex min-h-11 items-center justify-center rounded-lg border border-line-strong px-5 text-[0.9375rem] font-semibold text-parchment hover:border-mist hover:bg-surface-raised"
        >
          {c.cta}
        </button>
      </div>
    </section>
  );
}

function Breadcrumb({ c, name }: { c: { breadcrumb: string; home: string; systems: string }; name: string }) {
  return (
    <nav aria-label={c.breadcrumb}>
      <ol className="flex flex-wrap items-center gap-x-2 text-sm text-mist">
        <li className="flex items-center gap-2">
          <Link href="/" className="inline-flex min-h-11 items-center transition-colors duration-150 hover:text-parchment">
            {c.home}
          </Link>
          <Slash />
        </li>
        <li className="flex items-center gap-2">
          {/* Plain <a>: a cross-route hash link (see Navbar on next/link and hashes). */}
          <a
            href={`/#${SECTION_IDS.systems}`}
            className="inline-flex min-h-11 items-center transition-colors duration-150 hover:text-parchment"
          >
            {c.systems}
          </a>
          <Slash />
        </li>
        <li>
          <span aria-current="page" className="inline-flex min-h-11 items-center text-parchment">
            {name}
          </span>
        </li>
      </ol>
    </nav>
  );
}

/**
 * Native <details> disclosures: keyboard, screen readers and find-in-page work
 * without script, and the answers stay in the server HTML for crawlers.
 */
function Faq({ title, intro, items }: { title: string; intro: string; items: FaqItem[] }) {
  return (
    <section aria-labelledby="system-faq" className="mt-16 border-t border-line pt-10 lg:mt-20">
      <h2 id="system-faq" className={H2}>
        {title}
      </h2>
      <p className="mt-3 max-w-[56ch] text-mist">{intro}</p>
      <div className="mt-6 border-t border-line">
        {items.map((item) => (
          <details key={item.q} className="faq group border-b border-line">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-4 text-left text-lg leading-snug font-semibold text-parchment transition-colors duration-150 ease-[ease] hover:text-bronze-bright [&::-webkit-details-marker]:hidden">
              <span>{item.q}</span>
              <Chevron />
            </summary>
            <p className="max-w-[64ch] pb-6 leading-relaxed text-mist">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function Chevron() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4 shrink-0 text-mist transition-transform duration-200 ease-[var(--ease-out-strong)] group-open:rotate-180 motion-reduce:transition-none"
    >
      <path d="M4 6l4 4 4-4" />
    </svg>
  );
}

function TagList({ id, title, items }: { id: string; title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h2 id={id} className="text-base font-semibold text-parchment">
        {title}
      </h2>
      <ul aria-labelledby={id} className="mt-3 flex flex-wrap gap-2">
        {items.map((item) => (
          <li
            key={item}
            className="rounded-md border border-line bg-night/40 px-2.5 py-1 text-sm leading-snug text-mist"
          >
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Slash() {
  return (
    <span aria-hidden="true" className="text-mist-dim">
      /
    </span>
  );
}

function Check() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="mt-[0.2em] size-4 shrink-0 text-verdigris"
    >
      <path d="M3 8.5l3 3 7-7" />
    </svg>
  );
}
