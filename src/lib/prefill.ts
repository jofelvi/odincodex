import type { ProjectType } from "@/lib/contact";
import type { PlanCycle } from "@/data/plans";
import type { CheckoutFallback } from "@/lib/checkout";

/** The hero's one-line field and the systems' demo buttons hand their text to the contact form through this event. */
export const PREFILL_EVENT = "odincodex:prefill-message";

/** A plan the visitor chose on a system page that has to go through the contact form. */
export type PrefillPlan = { cycle: PlanCycle; reason: CheckoutFallback };

export type PrefillDetail = { message: string; system?: ProjectType; plan?: PrefillPlan };

/**
 * Asks the contact form to fill in the message (only if the visitor hasn't typed one) and,
 * when given, the system of interest and the plan. Scrolling to the form is the caller's job.
 */
export function prefillContact(message: string, system?: ProjectType, plan?: PrefillPlan): void {
  const detail: PrefillDetail = { message, ...(system ? { system } : {}), ...(plan ? { plan } : {}) };
  window.dispatchEvent(new CustomEvent<PrefillDetail>(PREFILL_EVENT, { detail }));
}
