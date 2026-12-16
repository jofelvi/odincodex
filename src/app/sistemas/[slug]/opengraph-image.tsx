import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { systems } from "@/data/systems";
import { systemSeo } from "@/data/seo";
import { isPlanSystem } from "@/data/plans";

/** One share card per system page: the system's name and its search line, in the site's palette. */

export const alt = "Sistema de gestión de OdinCodex";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Design tokens (src/app/globals.css). Satori cannot read CSS variables.
const NIGHT = "#0e1a1c";
const SURFACE = "#13252a";
const PARCHMENT = "#e8e4da";
const MIST = "#a9b8b5";
const BRONZE = "#c08a4e";

export function generateStaticParams() {
  return systems.filter((s) => s.stage === "live").map((s) => ({ slug: s.id }));
}

export default async function SystemOpengraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const system = systems.find((s) => s.id === slug);
  const name = system?.name ?? "OdinCodex";
  const line = isPlanSystem(slug) ? systemSeo[slug].tagline.es : (system?.copy.es.sector ?? "");
  const logo = await readFile(join(process.cwd(), "public/images/logo-mark.png"), "base64");

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          backgroundColor: NIGHT,
          padding: "0 88px",
          borderBottom: `12px solid ${BRONZE}`,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 220,
            height: 220,
            borderRadius: 32,
            backgroundColor: SURFACE,
            flexShrink: 0,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`data:image/png;base64,${logo}`} width={176} height={176} alt="" />
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginLeft: 64, maxWidth: 760 }}>
          <div style={{ fontSize: 92, color: PARCHMENT, letterSpacing: -2, lineHeight: 1 }}>{name}</div>
          <div style={{ fontSize: 40, color: BRONZE, marginTop: 28, lineHeight: 1.2 }}>{line}</div>
          <div style={{ fontSize: 28, color: MIST, marginTop: 36 }}>odincodex.com</div>
        </div>
      </div>
    ),
    size,
  );
}
