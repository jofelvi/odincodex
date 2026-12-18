import type { SystemId } from "@/types";
import type { Bilingual } from "@/i18n/useCopy";

/**
 * The home's scroll journey, in order. Each stop owns a stretch of the section's
 * height (`length`, in viewport heights); the scene it shows is either a picture
 * with a depth map (public/viaje/<scene>.webp and <scene>-z.webp, produced by
 * scripts/viaje/escenas.py); in proposal B the second stop is the bust of Odin.
 */
export type TourSystemId = Exclude<SystemId, "sleipnir" | "midgard">;
export type StopId = "hero" | "odin" | TourSystemId | "drakkar";

export interface Stop {
  id: StopId;
  scene: string;
  /** Viewport heights of scroll this stop takes. */
  length: number;
  /** Point the camera travels toward, in picture coordinates (0..1, top-left origin). */
  focus: readonly [number, number];
  /** Horizontal centre of the subject: what a portrait crop must keep. */
  subject: number;
  /** Camera travel along the stop: 0 still, 0.4 deep. */
  dolly: number;
  /** Under a roof: no rain in the futuristic look. */
  indoors?: boolean;
  /** Lightning flashes (Thor only). */
  storm?: boolean;
}

export const STOPS: readonly Stop[] = [
  { id: "hero", scene: "salon", length: 1.7, focus: [0.872, 0.56], subject: 0.86, dolly: 0.5, indoors: true },
  { id: "odin", scene: "puerto", length: 2.1, focus: [0.36, 0.6], subject: 0.8, dolly: 0.3 },
  { id: "valhalla", scene: "valhalla", length: 2, focus: [0.806, 0.63], subject: 0.78, dolly: 0.42 },
  { id: "bifrost", scene: "bifrost", length: 2, focus: [0.86, 0.24], subject: 0.76, dolly: 0.42 },
  { id: "heimdall", scene: "heimdall", length: 2, focus: [0.69, 0.2], subject: 0.74, dolly: 0.34 },
  { id: "thor", scene: "thor", length: 2, focus: [0.62, 0.26], subject: 0.68, dolly: 0.34, storm: true },
  { id: "asgard", scene: "asgard", length: 2, focus: [0.85, 0.16], subject: 0.8, dolly: 0.42 },
  { id: "forseti", scene: "forseti", length: 2, focus: [0.76, 0.14], subject: 0.76, dolly: 0.34, indoors: true },
  { id: "drakkar", scene: "drakkar", length: 1.9, focus: [0.6, 0.62], subject: 0.78, dolly: 0.3 },
];

export const TOTAL_LENGTH = STOPS.reduce((sum, s) => sum + s.length, 0);

/** Scroll position (in viewport heights) where each stop begins. */
export const STARTS: readonly number[] = STOPS.map((_, i) =>
  STOPS.slice(0, i).reduce((sum, s) => sum + s.length, 0),
);

/** Half the width of a scene change, in viewport heights, centred on the boundary. */
export const CUT = 0.36;

/**
 * Sizes of each picture (scripts/viaje/escenas.py). The page's <picture> and the WebGL
 * textures pick with these same queries, so a screen never downloads two versions.
 */
export type SceneSize = "v" | "xl" | "md";
export const PORTRAIT_MEDIA = "(max-aspect-ratio: 4/5)";
export const LARGE_MEDIA = "(min-width: 1500px), (min-width: 900px) and (min-resolution: 1.25dppx)";
/** Width of the portrait crop, as a fraction of the whole picture. */
export const PORTRAIT_WIDTH = 0.8 / (2688 / 1520);

export function sceneSize(portraitCrop: boolean): SceneSize {
  if (portraitCrop && window.matchMedia(PORTRAIT_MEDIA).matches) return "v";
  return window.matchMedia(LARGE_MEDIA).matches ? "xl" : "md";
}

/** Part of the whole picture a file holds: left edge and width, 0..1. */
export function sceneSpan(subject: number, size: SceneSize): readonly [number, number] {
  if (size !== "v") return [0, 1];
  return [Math.min(Math.max(subject - PORTRAIT_WIDTH / 2, 0), 1 - PORTRAIT_WIDTH), PORTRAIT_WIDTH];
}

/** stone: the approved pictures. cyber: the same ones retouched, with live light, rain and scanning on top. */
export type Look = "stone" | "cyber";
/** Folder of a look's pictures, inside public/viaje. */
export const lookDir = (look: Look) => (look === "cyber" ? "/viaje/cyber" : "/viaje");
export const scenePath = (scene: string, size: SceneSize, look: Look) => `${lookDir(look)}/${scene}-${size}.webp`;
export const depthPath = (scene: string) => `/viaje/${scene}-z.webp`;

/** Muted excerpt of the system's own video (scripts/viaje/clips.sh), its poster, and the whole video with sound. */
export const clipPath = (id: TourSystemId) => `/viaje/clips/${id}.mp4`;
export const clipPoster = (id: TourSystemId) => `/viaje/clips/${id}.webp`;
export const filmPath = (id: TourSystemId) => `/videos/${id}-short-landscape.mp4`;

interface StopCopy {
  /** Name in the side menu: the job, not the product. */
  menu: string;
  /** What it does, in one line. */
  title: string;
  /** What it is about, longer than the catalogue's one-line summary. */
  body?: string;
}

/** Plain business language throughout: the Norse world stays in the pictures. */
export const JOURNEY_COPY: Bilingual<{
  hint: string;
  nav: string;
  heroMenu: string;
  stops: Record<Exclude<StopId, "hero">, StopCopy>;
  suiteBody: string;
  brandBody: string;
  brandCta: string;
  see: (name: string) => string;
  watch: string;
  watchLabel: (name: string) => string;
  close: string;
}> = {
  es: {
    hint: "Recorrer los sistemas",
    nav: "Recorrido por los sistemas",
    heroMenu: "Inicio",
    stops: {
      odin: { menu: "Tu negocio", title: "Todo tu negocio en un solo lugar." },
      valhalla: {
        menu: "Punto de venta",
        title: "Controla las ventas, la caja y el inventario.",
        body: "Cobra en dólares y bolívares a la tasa del día, lleva existencias y compras por almacén, y cierra cada turno con las cuentas claras. Si tienes restaurante, suma mesas, cocina y recetas con su costo.",
      },
      bifrost: {
        menu: "Clubes",
        title: "Administra socios, cuotas y accesos.",
        body: "Lleva la ficha de cada socio con su acción, su familia y sus cuotas. Quien está al día entra con su carnet QR, reserva instalaciones y reporta sus pagos desde la app; la administración ve lo cobrado y lo pendiente.",
      },
      heimdall: {
        menu: "Pago móvil",
        title: "Confirma cada pago móvil en el banco.",
        body: "El cliente paga y el sistema busca ese pago en la banca en línea de tu negocio. Compara la referencia y el monto, y te dice si llegó, si falta dinero o si esa referencia ya se usó. Nadie tiene que entrar al banco a revisar.",
      },
      thor: {
        menu: "Autopago",
        title: "Tus clientes pagan solos, sin hacer cola.",
        body: "Una pantalla táctil donde la persona se identifica con su cédula, elige lo que quiere y paga con pago móvil. Recibe ahí mismo su pase con QR y su factura, y tu caja queda libre para lo demás.",
      },
      asgard: {
        menu: "Recursos humanos",
        title: "Lleva la asistencia, la nómina y las vacaciones.",
        body: "Tu personal marca entrada y salida desde el teléfono y el sistema arma la nómina con comisiones, propinas y préstamos. También calcula vacaciones, prestaciones y liquidaciones según la ley laboral venezolana.",
      },
      forseti: {
        menu: "Facturación",
        title: "Emite tus facturas y arma el libro de ventas.",
        body: "Cada cobro sale con su factura, en bolívares y dólares, con el IVA y el IGTF calculados. Los errores se corrigen con nota de crédito, y al cerrar el mes tienes el libro de ventas listo para exportar.",
      },
      drakkar: { menu: "Tu marca", title: "Con tu logo y tus colores." },
    },
    suiteBody:
      "Ventas, inventario, cobros, facturación y personal, sea cual sea tu rubro. Empiezas con lo que necesitas hoy y, si tu operación pide algo distinto, lo construimos a tu medida.",
    brandBody:
      "Cada sistema se entrega con tu marca. Cuéntanos cómo trabaja tu negocio y te mostramos el que le toca.",
    brandCta: "Solicitar una demo",
    see: (name) => `Ver ${name}`,
    watch: "Ver video con sonido",
    watchLabel: (name) => `Ver el video de ${name} con sonido`,
    close: "Cerrar",
  },
  en: {
    hint: "Tour the systems",
    nav: "Tour of the systems",
    heroMenu: "Start",
    stops: {
      odin: { menu: "Your business", title: "Your whole business in one place." },
      valhalla: {
        menu: "Point of sale",
        title: "Control sales, the register and inventory.",
        body: "Take payment in dollars and bolívares at the day's rate, track stock and purchases by warehouse, and close every shift with clear accounts. If you run a restaurant, add tables, kitchen and costed recipes.",
      },
      bifrost: {
        menu: "Clubs",
        title: "Manage members, dues and access.",
        body: "Keep each member's record with their share, family and dues. Members in good standing enter with a QR card, book facilities and report payments from the app, while management sees what is collected and what is pending.",
      },
      heimdall: {
        menu: "Mobile payments",
        title: "Confirm every mobile payment at the bank.",
        body: "The customer pays and the system looks for that payment in your business's online banking. It compares reference and amount, and tells you whether it arrived, whether money is missing or whether the reference was already used. Nobody has to log in to the bank.",
      },
      thor: {
        menu: "Self-checkout",
        title: "Customers pay on their own, without queuing.",
        body: "A touchscreen where people identify themselves with their ID number, choose what they want and pay by mobile payment. They get their QR pass and invoice on the spot, and your register stays free for everything else.",
      },
      asgard: {
        menu: "Human resources",
        title: "Run attendance, payroll and vacations.",
        body: "Your staff clock in and out from their phones and the system builds payroll with commissions, tips and loans. It also works out vacations, severance and settlements under Venezuelan labor law.",
      },
      forseti: {
        menu: "Invoicing",
        title: "Issue your invoices and build the sales ledger.",
        body: "Every payment comes with its invoice, in bolívares and dollars, with VAT and IGTF worked out. Mistakes are corrected with a credit note, and at month end the sales ledger is ready to export.",
      },
      drakkar: { menu: "Your brand", title: "With your logo and your colors." },
    },
    suiteBody:
      "Sales, inventory, payments, invoicing and staff, whatever your line of business. Start with what you need today and, if your operation calls for something different, we build it for you.",
    brandBody:
      "Every system ships under your brand. Tell us how your business works and we'll show you the one that fits.",
    brandCta: "Request a demo",
    see: (name) => `See ${name}`,
    watch: "Watch with sound",
    watchLabel: (name) => `Watch the ${name} video with sound`,
    close: "Close",
  },
};
