"use client";

import { SECTION_IDS } from "@/lib/constants";
import { useCopy } from "@/i18n/useCopy";
import { STACK_COPY } from "./copy";

export default function Stack() {
  const c = useCopy(STACK_COPY);

  return (
    <section
      id={SECTION_IDS.stack}
      aria-labelledby="stack-title"
      className="border-t border-line py-24 lg:py-32"
    >
      <div className="page">
        <header className="max-w-[46rem]">
          <h2
            id="stack-title"
            className="text-[clamp(2rem,3.6vw,3rem)] leading-[1.08] font-semibold tracking-[-0.025em] text-parchment [text-wrap:balance]"
          >
            {c.title}
          </h2>
          <p className="mt-5 max-w-[60ch] text-lg leading-relaxed text-mist">{c.intro}</p>
        </header>

        <ul role="list" className="mt-14 grid gap-x-12 md:grid-cols-2 lg:mt-16 lg:grid-cols-3 xl:gap-x-16">
          {c.areas.map((area) => (
            <li key={area.title} className="scroll-rise border-t border-line pt-6 pb-10">
              <h3 className="text-xl leading-snug font-semibold tracking-[-0.02em] text-parchment">
                {area.title}
              </h3>
              <p className="mt-3 max-w-[46ch] text-[1.0625rem] leading-[1.6] text-mist">{area.description}</p>
              <p className="mt-3 max-w-[46ch] text-base leading-relaxed text-mist-dim">{area.examples}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
