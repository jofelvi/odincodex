import type { Locale } from "@/i18n";
import type { SystemId } from "@/types";

/**
 * PRICES LIVE HERE, AND ONLY HERE.
 *
 * Each system sold from its page has a monthly and an annual plan. To publish a
 * price, replace `null` with the amount in US dollars (two decimals at most):
 *
 *   valhalla: { monthly: { priceUsd: 49 }, annual: { priceUsd: 490 } },
 *
 * What a price means:
 * - It is the total the visitor pays for that period (a month, or a year), in USD.
 *   If the payment link asks for an invoice (INVOICE_ON_PAYMENT below), Heimdall
 *   treats the amount as tax included, so put the final figure here.
 * - The payment itself is in bolívares: Heimdall converts this amount at the BCV
 *   rate of the day when the visitor opens the payment page.
 * - The server reads the amount from this file when it creates the payment link;
 *   nothing the browser sends can change it.
 *
 * While a price is `null` the plan shows «Consultar» and its button opens the
 * contact form with the system and the plan already filled in. Product/Offer
 * structured data is emitted only for plans with a price.
 *
 * `includes` is optional: short lines that appear under the price (one array per
 * language). Leave it out until there is something true and specific to say.
 */

export type PlanCycle = "monthly" | "annual";

export const PLAN_CYCLES: readonly PlanCycle[] = ["monthly", "annual"];

export interface Plan {
  /** USD for the whole period; null = not published yet («Consultar»). */
  priceUsd: number | null;
  includes?: Record<Locale, string[]>;
}

export type SystemPlans = Record<PlanCycle, Plan>;

/** The systems that can be contracted from their page. */
export type PlanSystemId = Extract<SystemId, "valhalla" | "bifrost" | "heimdall" | "thor" | "asgard" | "forseti">;

export const plans: Record<PlanSystemId, SystemPlans> = {
  valhalla: { monthly: { priceUsd: null }, annual: { priceUsd: null } },
  bifrost: { monthly: { priceUsd: null }, annual: { priceUsd: null } },
  heimdall: { monthly: { priceUsd: null }, annual: { priceUsd: null } },
  thor: { monthly: { priceUsd: null }, annual: { priceUsd: null } },
  asgard: { monthly: { priceUsd: null }, annual: { priceUsd: null } },
  forseti: { monthly: { priceUsd: null }, annual: { priceUsd: null } },
};

/**
 * Whether Heimdall asks the payer for their tax details and issues the invoice
 * when the payment is verified (needs invoicing configured in OdinCodex's own
 * Heimdall installation).
 */
export const INVOICE_ON_PAYMENT = true;

/** Hours a payment link stays open before it expires (Heimdall allows 1 to 720). */
export const PAYMENT_LINK_HOURS = 48;

export function isPlanSystem(value: string): value is PlanSystemId {
  return Object.prototype.hasOwnProperty.call(plans, value);
}

export function isPlanCycle(value: string): value is PlanCycle {
  return (PLAN_CYCLES as readonly string[]).includes(value);
}

/** The plan for a system and cycle, or null when the system has no plans. */
export function getPlan(system: SystemId, cycle: PlanCycle): Plan | null {
  return isPlanSystem(system) ? plans[system][cycle] : null;
}

/** True when the price is a positive amount with two decimals at most. */
export function isValidPrice(price: number | null): price is number {
  return (
    price !== null &&
    Number.isFinite(price) &&
    price > 0 &&
    Math.abs(price * 100 - Math.round(price * 100)) < 1e-6
  );
}
