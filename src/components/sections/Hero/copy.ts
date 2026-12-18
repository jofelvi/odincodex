import type { Bilingual } from "@/i18n/useCopy";
import { SECTION_IDS } from "@/lib/constants";

export const HERO_COPY: Bilingual<{
  /** Fixed start of the headline; the closing words cycle through `verbs`. */
  titleLead: string;
  /** One per system, in suite order. The last one stays and completes the sentence. */
  verbs: readonly string[];
  lede: string;
  primary: string;
}> = {
  es: {
    titleLead: "Sistemas de gestión para negocios que",
    verbs: ["venden.", "administran socios.", "cobran.", "facturan.", "pagan la nómina.", "no pueden detenerse."],
    lede: "Para restaurantes, bodegones, almacenes, tiendas y clubes en Venezuela. Punto de venta, inventario, cobros, facturación y recursos humanos, con tu marca.",
    primary: "Solicitar una demo",
  },
  en: {
    titleLead: "Management systems for businesses that",
    verbs: ["sell.", "manage members.", "get paid.", "invoice.", "run payroll.", "can't stop."],
    lede: "For restaurants, convenience stores, warehouses, retailers and clubs in Venezuela. Point of sale, inventory, payments, invoicing and human resources, under your brand.",
    primary: "Request a demo",
  },
};

export const HERO_TARGETS = { primary: SECTION_IDS.contact } as const;
