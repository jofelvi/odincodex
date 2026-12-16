/**
 * Short labels for the guides, for the footer and other link lists rendered in
 * the browser. Kept apart from src/data/guides.ts so the full guide texts never
 * enter the client bundle. Every slug must exist in guides.ts (the sitemap
 * build fails otherwise, see src/app/sitemap.ts).
 */
export const guideLinks: { slug: string; label: string }[] = [
  { slug: "verificar-pago-movil-automaticamente", label: "Verificar pagos móviles" },
  { slug: "facturacion-seniat-normativa-vigente", label: "Facturación SENIAT 2026" },
  { slug: "calculo-prestaciones-sociales-lottt", label: "Prestaciones sociales LOTTT" },
  { slug: "caja-dolares-bolivares-tasa-bcv", label: "Caja en dólares y bolívares" },
  { slug: "inventario-por-receta-restaurantes", label: "Inventario por receta" },
];
