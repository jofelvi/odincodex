"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { PLAN_CYCLES, isValidPrice, type PlanCycle, type SystemPlans } from "@/data/plans";
import { CHECKOUT_FIELDS, CHECKOUT_PATH, checkoutFallbackHref } from "@/lib/checkout";
import { useI18n } from "@/i18n";
import type { SystemId } from "@/types";
import type { SystemPageCopy } from "./copy";

function formatUsd(value: number, locale: "es" | "en"): string {
  const cents = Math.round(value * 100) % 100 !== 0;
  return new Intl.NumberFormat(locale === "es" ? "es-VE" : "en-US", {
    minimumFractionDigits: cents ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(value);
}

/**
 * The plan block of a system page: a monthly/annual switch, the price (or
 * «Consultar» while the owner has not published one) and the action.
 *
 * «Contratar» is a plain form post to /api/contratar: it works without script, and
 * the server alone decides the amount. With script, the button holds a pending
 * state until the browser leaves for the payment page.
 */
export default function PlanPicker({
  system,
  name,
  plans,
  c,
  headingId,
  onConsult,
  onDemo,
}: {
  system: SystemId;
  name: string;
  plans: SystemPlans;
  c: SystemPageCopy["plans"];
  headingId: string;
  /** Plan without a price: hand the plan to the contact form on this page. */
  onConsult: (cycle: PlanCycle) => void;
  onDemo: () => void;
}) {
  const { locale } = useI18n();
  const [cycle, setCycle] = useState<PlanCycle>("monthly");
  // Only a pointer change animates the price; arrow keys switch in place.
  const [animate, setAnimate] = useState(false);
  const [pending, setPending] = useState(false);
  const radios = useRef<Record<PlanCycle, HTMLButtonElement | null>>({ monthly: null, annual: null });

  // Back from the payment page (bfcache): the form is usable again.
  useEffect(() => {
    const reset = () => setPending(false);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  const plan = plans[cycle];
  const price = isValidPrice(plan.priceUsd) ? plan.priceUsd : null;
  const includes = plan.includes?.[locale] ?? [];

  const choose = (next: PlanCycle, viaPointer: boolean) => {
    setAnimate(viaPointer && next !== cycle);
    setCycle(next);
  };

  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const i = PLAN_CYCLES.indexOf(cycle);
    let next: PlanCycle | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = PLAN_CYCLES[(i + 1) % PLAN_CYCLES.length]!;
    if (e.key === "ArrowLeft" || e.key === "ArrowUp")
      next = PLAN_CYCLES[(i - 1 + PLAN_CYCLES.length) % PLAN_CYCLES.length]!;
    if (e.key === "Home") next = PLAN_CYCLES[0]!;
    if (e.key === "End") next = PLAN_CYCLES[PLAN_CYCLES.length - 1]!;
    if (!next) return;
    e.preventDefault();
    choose(next, false);
    radios.current[next]?.focus();
  };

  const index = PLAN_CYCLES.indexOf(cycle);

  return (
    <section aria-labelledby={headingId} className="rounded-2xl border border-line bg-surface p-6 md:p-7">
      <div className="flex items-center justify-between gap-4">
        <h2 id={headingId} className="text-xl font-semibold tracking-[-0.01em] text-parchment">
          {c.title}
        </h2>

        {/* Segmented switch: a radiogroup whose selected fill slides between the two options. */}
        <div
          role="radiogroup"
          aria-label={c.cycleLabel}
          className="relative grid grid-cols-2 rounded-lg border border-line bg-night/40 p-0.5"
        >
          <span
            aria-hidden="true"
            style={{ transform: `translateX(${index * 100}%)` }}
            className="absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-md bg-surface-raised shadow-[inset_0_0_0_1px_var(--color-bronze)] transition-transform duration-200 ease-[var(--ease-out-strong)] motion-reduce:transition-none"
          />
          {PLAN_CYCLES.map((value) => {
            const checked = value === cycle;
            return (
              <button
                key={value}
                ref={(el) => {
                  radios.current[value] = el;
                }}
                type="button"
                role="radio"
                aria-checked={checked}
                tabIndex={checked ? 0 : -1}
                onClick={() => choose(value, true)}
                onKeyDown={onKey}
                className={`relative min-h-11 min-w-22 rounded-md px-3 text-[0.9375rem] font-semibold transition-colors duration-150 ease-[ease] ${
                  checked ? "text-parchment" : "text-mist hover:text-parchment"
                }`}
              >
                {c.cycles[value]}
              </button>
            );
          })}
        </div>
      </div>

      {/* The figure re-enters on a pointer change; screen readers hear the new price once. */}
      <div aria-live="polite" className="mt-6 min-h-[5.75rem]">
        <div key={cycle} className={animate ? "value-in" : undefined}>
          {price !== null ? (
            <>
              <p className="flex items-baseline gap-2 text-parchment">
                <span className="figures text-[clamp(2.5rem,4vw,3.25rem)] leading-none font-semibold tracking-[-0.03em]">
                  {formatUsd(price, locale)}
                </span>
                <span className="text-[0.9375rem] font-medium text-mist">
                  USD {c.per[cycle]}
                </span>
              </p>
              <p className="mt-3 max-w-[38ch] text-[0.9375rem] leading-snug text-mist">{c.paidInBs}</p>
            </>
          ) : (
            <>
              <p className="text-[1.875rem] leading-tight font-semibold tracking-[-0.02em] text-parchment">
                {c.consult}
              </p>
              <p className="mt-3 max-w-[38ch] text-[0.9375rem] leading-snug text-mist">{c.consultNote(name)}</p>
            </>
          )}
          {includes.length > 0 && (
            <ul className="mt-5 space-y-2 border-t border-line pt-5">
              {includes.map((line) => (
                <li key={line} className="flex gap-2.5 text-[0.9375rem] leading-snug text-parchment">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="mt-[0.15em] size-4 shrink-0 text-verdigris"
                  >
                    <path d="M3 8.5l3 3 7-7" />
                  </svg>
                  {line}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-2">
        {price !== null ? (
          <form
            method="post"
            action={CHECKOUT_PATH}
            onSubmit={(e) => {
              if (pending) {
                e.preventDefault();
                return;
              }
              setPending(true);
            }}
          >
            <input type="hidden" name={CHECKOUT_FIELDS.system} value={system} />
            <input type="hidden" name={CHECKOUT_FIELDS.cycle} value={cycle} />
            <button
              type="submit"
              aria-disabled={pending || undefined}
              aria-busy={pending || undefined}
              className="press inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-lg bg-bronze px-6 text-base font-semibold text-night-deep hover:bg-bronze-bright aria-disabled:cursor-progress aria-disabled:opacity-80"
            >
              {pending && <Spinner />}
              {pending ? c.contracting : c.contract}
            </button>
          </form>
        ) : (
          <a
            href={checkoutFallbackHref(system, cycle, "price")}
            onClick={(e) => {
              e.preventDefault();
              onConsult(cycle);
            }}
            className="press inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-bronze px-6 text-base font-semibold text-night-deep hover:bg-bronze-bright"
          >
            {c.askPrice}
          </a>
        )}
        <button
          type="button"
          onClick={onDemo}
          className="press inline-flex min-h-12 w-full items-center justify-center rounded-lg border border-line-strong px-6 text-base font-semibold text-parchment hover:border-mist hover:bg-surface-raised"
        >
          {c.demo}
        </button>
      </div>
    </section>
  );
}

function Spinner() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 animate-spin motion-reduce:animate-none" fill="none">
      <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.6" />
      <path d="M14.25 8A6.25 6.25 0 0 0 8 1.75" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
