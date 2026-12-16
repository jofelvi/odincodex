import { randomUUID } from "node:crypto";
import { systems } from "@/data/systems";
import {
  INVOICE_ON_PAYMENT,
  PAYMENT_LINK_HOURS,
  isPlanCycle,
  isPlanSystem,
  isValidPrice,
  plans,
  type PlanCycle,
  type PlanSystemId,
} from "@/data/plans";
import { CHECKOUT_FIELDS, checkoutFallbackHref, type CheckoutFallback } from "@/lib/checkout";
import { SITE_CONFIG } from "@/lib/constants";

/**
 * «Contratar»: the plan picker posts a plain form here. The server looks the price
 * up in src/data/plans.ts (never from the request), asks OdinCodex's own Heimdall
 * for a payment link and sends the visitor to it with a 303. Heimdall's public page
 * shows the amount in bolívares at the day's BCV rate, the payment details, and
 * takes the reference and the receipt.
 *
 * Whenever the link cannot be created (no price, no configuration, Heimdall slow or
 * failing) the visitor lands on the contact form of the same system page with the
 * plan filled in and a message that says so. Nothing pretends a payment happened.
 *
 * Contract: odincodex-suite packages/connect/src/payments.ts (createPaymentLinkSchema,
 * PaymentLinkDto), POST {HEIMDALL_API_URL}/v1/payment-links with X-Api-Key.
 */

export const dynamic = "force-dynamic";

const HEIMDALL_TIMEOUT_MS = 8_000;

const RATE_LIMIT = { windowMs: 10 * 60 * 1000, max: 8 } as const;
const hits = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE_LIMIT.windowMs);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > RATE_LIMIT.max;
}

/** 303 with a relative Location, so it stays correct behind the reverse proxy. */
function seeOther(location: string): Response {
  return new Response(null, { status: 303, headers: { Location: location, "Cache-Control": "no-store" } });
}

function fallback(system: PlanSystemId, cycle: PlanCycle, reason: CheckoutFallback): Response {
  return seeOther(checkoutFallbackHref(system, cycle, reason));
}

/** Only this site's own pages may start a checkout. */
function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // Same-origin form posts from older browsers omit it.
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    return false;
  }
  const allowed = new Set<string>([new URL(SITE_CONFIG.url).host, `www.${new URL(SITE_CONFIG.url).host}`]);
  for (const header of ["host", "x-forwarded-host"]) {
    const value = request.headers.get(header);
    if (value) allowed.add(value.split(",")[0]!.trim());
  }
  return allowed.has(originHost);
}

async function readFields(request: Request): Promise<Record<string, string>> {
  const type = request.headers.get("content-type") ?? "";
  const out: Record<string, string> = {};
  if (type.includes("application/json")) {
    const body: unknown = await request.json();
    if (typeof body === "object" && body !== null) {
      for (const [k, v] of Object.entries(body)) if (typeof v === "string") out[k] = v;
    }
    return out;
  }
  const form = await request.formData();
  for (const [k, v] of form.entries()) if (typeof v === "string") out[k] = v;
  return out;
}

/** The link Heimdall returns must be a web address we can send a visitor to. */
function safeLinkUrl(value: unknown, apiBase: URL): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    if (url.protocol === "https:") return url.toString();
    // Plain http only when Heimdall itself is reached over http (local testing).
    if (url.protocol === "http:" && apiBase.protocol === "http:") return url.toString();
    return null;
  } catch {
    return null;
  }
}

const CYCLE_LABEL: Record<PlanCycle, string> = { monthly: "mensual", annual: "anual" };

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response("Forbidden", { status: 403 });

  let fields: Record<string, string>;
  try {
    fields = await readFields(request);
  } catch {
    return new Response("Bad request", { status: 400 });
  }

  const systemId = fields[CHECKOUT_FIELDS.system] ?? "";
  const cycle = fields[CHECKOUT_FIELDS.cycle] ?? "";
  if (!isPlanSystem(systemId) || !isPlanCycle(cycle)) {
    return new Response("Bad request", { status: 400 });
  }

  const price = plans[systemId][cycle].priceUsd;
  if (!isValidPrice(price)) return fallback(systemId, cycle, "price");

  const apiUrl = process.env.HEIMDALL_API_URL?.trim();
  const apiKey = process.env.HEIMDALL_API_KEY?.trim();
  if (!apiUrl || !apiKey) {
    console.warn("[contratar] HEIMDALL_API_URL o HEIMDALL_API_KEY sin configurar: se envía al formulario de contacto");
    return fallback(systemId, cycle, "unavailable");
  }

  let apiBase: URL;
  try {
    apiBase = new URL(apiUrl);
  } catch {
    console.error("[contratar] HEIMDALL_API_URL no es una URL válida");
    return fallback(systemId, cycle, "unavailable");
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (isRateLimited(ip)) return fallback(systemId, cycle, "unavailable");

  const system = systems.find((s) => s.id === systemId);
  const name = system?.name ?? systemId;
  const externalRef = `web-${systemId}-${CYCLE_LABEL[cycle]}-${randomUUID().replace(/-/g, "").slice(0, 16)}`;
  const body = {
    amountUsd: price,
    description: `${name}, plan ${CYCLE_LABEL[cycle]} (OdinCodex)`,
    externalRef,
    expiresInHours: PAYMENT_LINK_HOURS,
    requireInvoice: INVOICE_ON_PAYMENT,
  };

  const endpoint = `${apiUrl.replace(/\/+$/, "")}/v1/payment-links`;
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", "X-Api-Key": apiKey },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(HEIMDALL_TIMEOUT_MS),
      cache: "no-store",
    });
    if (!res.ok) {
      console.error("[contratar] Heimdall respondió", res.status, (await res.text()).slice(0, 500));
      return fallback(systemId, cycle, "unavailable");
    }
    const data: unknown = await res.json();
    const link = safeLinkUrl(
      typeof data === "object" && data !== null ? (data as Record<string, unknown>).url : undefined,
      apiBase,
    );
    if (!link) {
      console.error("[contratar] Heimdall no devolvió una URL de pago válida");
      return fallback(systemId, cycle, "unavailable");
    }
    return seeOther(link);
  } catch (error) {
    console.error("[contratar] No se pudo crear el enlace de pago", error instanceof Error ? error.message : error);
    return fallback(systemId, cycle, "unavailable");
  }
}
