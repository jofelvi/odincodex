"use client";

import { useState } from "react";
import Link from "next/link";
import SegmentedControl, { type SegmentedOption } from "@/components/ui/SegmentedControl";
import { formatDuration, type VideoCut, type VideoFormat, type VideoSet } from "@/data/videos";
import { cn } from "@/lib/cn";

const FORMAT_OPTIONS: SegmentedOption<VideoFormat>[] = [
  { value: "landscape", label: "Horizontal 16:9" },
  { value: "portrait", label: "Vertical 9:16" },
];

const CUT_LABEL: Record<VideoCut, string> = { full: "Completo", short: "Corto" };

/** One video set: a single player with the cut and format chosen by the visitor. */
export default function VideoSetPlayer({ set }: { set: VideoSet }) {
  const [cut, setCut] = useState<VideoCut>("full");
  const [format, setFormat] = useState<VideoFormat>("landscape");

  const file = set.files.find((f) => f.cut === cut && f.format === format);
  if (!file) return null;
  const cutOptions: SegmentedOption<VideoCut>[] = (["full", "short"] as const).map((value) => {
    const seconds = set.files.find((f) => f.cut === value)?.seconds ?? 0;
    return { value, label: `${CUT_LABEL[value]} · ${formatDuration(seconds)}` };
  });
  const portrait = format === "portrait";

  return (
    <section
      aria-labelledby={`video-${set.id}`}
      className="grid gap-8 border-t border-line py-12 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-14 lg:py-16"
    >
      <div className="min-w-0">
        <h2
          id={`video-${set.id}`}
          className="text-[clamp(1.5rem,2.4vw,2rem)] leading-[1.15] font-semibold tracking-[-0.02em] text-parchment"
        >
          {set.title}
        </h2>
        <p className="mt-4 max-w-[52ch] leading-relaxed text-mist">{set.summary}</p>

        <div className="mt-7 space-y-3">
          <SegmentedControl
            label={`Versión del video de ${set.title}`}
            options={cutOptions}
            value={cut}
            onChange={setCut}
            className="w-fit"
            optionClassName="figures px-3"
          />
          <SegmentedControl
            label={`Formato del video de ${set.title}`}
            options={FORMAT_OPTIONS}
            value={format}
            onChange={setFormat}
            className="w-fit"
            optionClassName="figures px-3"
          />
        </div>

        <ul className="mt-6 space-y-1 text-[0.9375rem]">
          <li>
            <a
              href={file.src}
              download
              className="inline-flex min-h-11 items-center text-parchment underline decoration-line-strong underline-offset-4 hover:text-bronze-bright hover:decoration-bronze"
            >
              Descargar MP4 ({CUT_LABEL[cut].toLowerCase()}, {portrait ? "vertical" : "horizontal"})
            </a>
          </li>
          {set.href && (
            <li>
              <Link
                href={set.href}
                className="inline-flex min-h-11 items-center text-mist hover:text-parchment"
              >
                Ver todo lo que incluye {set.title} →
              </Link>
            </li>
          )}
        </ul>
      </div>

      <div className={cn("min-w-0", portrait && "flex justify-center lg:justify-start")}>
        <video
          key={file.src}
          src={file.src}
          poster={file.poster}
          width={file.width}
          height={file.height}
          controls
          playsInline
          preload="none"
          className={cn(
            "h-auto rounded-xl border border-line-strong bg-night-deep",
            portrait ? "max-h-[78vh] w-auto max-w-full" : "w-full",
          )}
          aria-label={`${set.title}: video ${CUT_LABEL[cut].toLowerCase()}, formato ${portrait ? "vertical" : "horizontal"}`}
        />
      </div>
    </section>
  );
}
