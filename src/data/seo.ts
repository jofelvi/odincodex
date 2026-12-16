import type { Locale } from "@/i18n";
import type { PlanSystemId } from "@/data/plans";

/**
 * Search copy per system page, from the keyword map in docs/seo-keywords.md.
 * Titles lead with what people in Venezuela type into a search box; the layout
 * appends " | OdinCodex", so a title here stays at or under 48 characters
 * (60 in total). Descriptions stay at or under 155 characters. Every claim
 * mirrors src/data/systems.ts: Heimdall's bank check is conditional, BioPago is
 * only «próximamente», and the control number comes from the authorized digital
 * printer.
 */

export interface SystemSeo {
  /** <title>, keyword first (Spanish: the indexable language). */
  title: string;
  /** Meta description, benefit plus a call to action. */
  description: string;
  /** Second line of the H1, under the system name: the primary keyword, in each language. */
  tagline: Record<Locale, string>;
  /** Guides that answer the searches around this system, most relevant first. */
  guides: string[];
}

export const SITE_UPDATED = "2026-12-15";

export const systemSeo: Record<PlanSystemId, SystemSeo> = {
  valhalla: {
    title: "Sistema para restaurantes y bares en Venezuela",
    description:
      "Punto de venta para restaurantes y bares: caja en dólares y bolívares con tasa BCV, comandas por estación e inventario por receta. Pide una demo.",
    tagline: {
      es: "Sistema para restaurantes y bares en Venezuela",
      en: "Restaurant and bar system for Venezuela",
    },
    guides: ["caja-dolares-bolivares-tasa-bcv", "inventario-por-receta-restaurantes"],
  },
  bifrost: {
    title: "Sistema para clubes sociales en Venezuela",
    description:
      "Gestión de clubes: socios y acciones, cuotas y morosidad, control de acceso con carnet QR y facturación SENIAT. Solicita una demo de Bifrost ERP.",
    tagline: {
      es: "Sistema para clubes sociales y deportivos",
      en: "Management system for social and sports clubs",
    },
    guides: ["facturacion-seniat-normativa-vigente"],
  },
  heimdall: {
    title: "Verificación de pago móvil para tu negocio",
    description:
      "Verifica cada pago móvil contra el banco cuando el banco lo permite, con monto exacto y alerta de referencias repetidas. Solicita una demo de Heimdall.",
    tagline: {
      es: "Verificación de pago móvil para tu negocio",
      en: "Mobile payment verification for your business",
    },
    guides: ["verificar-pago-movil-automaticamente"],
  },
  thor: {
    title: "Kiosco de autoservicio con pago móvil",
    description:
      "Kiosco de autopago: la persona se identifica, paga con pago móvil y recibe su pase con QR y su factura. BioPago, próximamente. Pide una demo de Thor.",
    tagline: {
      es: "Kiosco de autoservicio con pago móvil",
      en: "Self-service kiosk with mobile payment",
    },
    guides: ["verificar-pago-movil-automaticamente"],
  },
  asgard: {
    title: "Sistema de nómina y RRHH en Venezuela (LOTTT)",
    description:
      "Nómina con comisiones y propinas, prestaciones, vacaciones y liquidaciones según la LOTTT, y marcaje con selfie y geocerca. Solicita una demo de Asgard.",
    tagline: {
      es: "Sistema de nómina y recursos humanos según la LOTTT",
      en: "Payroll and HR system under Venezuelan labor law",
    },
    guides: ["calculo-prestaciones-sociales-lottt"],
  },
  forseti: {
    title: "Software de facturación SENIAT en Venezuela",
    description:
      "Facturación conectada a tu imprenta digital autorizada: IVA e IGTF a la tasa BCV, notas de crédito y libro de ventas automático. Pide una demo de Forseti.",
    tagline: {
      es: "Software de facturación SENIAT con imprenta digital",
      en: "SENIAT invoicing software with a digital printer",
    },
    guides: ["facturacion-seniat-normativa-vigente"],
  },
};
