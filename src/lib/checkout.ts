import type { PlanCycle } from "@/data/plans";
import type { SystemId } from "@/types";
import { SECTION_IDS } from "@/lib/constants";

/**
 * Contract between the plan picker (a plain HTML form), the route that creates the
 * payment link (POST /api/contratar) and the contact form that takes over when the
 * link cannot be created. Shared by server and client: no secrets here.
 */

export const CHECKOUT_PATH = "/api/contratar";

/** Form field names posted by the plan picker. */
export const CHECKOUT_FIELDS = { system: "system", cycle: "cycle" } as const;

/** Query parameters the route adds when it sends the visitor back to the contact form. */
export const CHECKOUT_QUERY = { plan: "plan", status: "contratar" } as const;

/**
 * Why the visitor was sent to the contact form instead of the payment page:
 * - price: the plan has no published price (expected; «Consultar»);
 * - unavailable: online payment is not configured, Heimdall did not answer in time
 *   or answered with an error. Never presented as a payment that happened.
 */
export type CheckoutFallback = "price" | "unavailable";

export function isCheckoutFallback(value: string | null): value is CheckoutFallback {
  return value === "price" || value === "unavailable";
}

/** Contact form on the system's own page, with the plan and the reason in the URL. */
export function checkoutFallbackHref(system: SystemId, cycle: PlanCycle, reason: CheckoutFallback): string {
  const query = new URLSearchParams({ [CHECKOUT_QUERY.plan]: cycle, [CHECKOUT_QUERY.status]: reason });
  return `/sistemas/${system}?${query.toString()}#${SECTION_IDS.contact}`;
}
