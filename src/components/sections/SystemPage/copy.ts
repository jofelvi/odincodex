import type { Bilingual } from "@/i18n/useCopy";
import type { PlanCycle } from "@/data/plans";

export interface SystemPageCopy {
  breadcrumb: string;
  home: string;
  systems: string;
  highlightsLabel: string;
  modules: string;
  modulesCount: (n: number) => string;
  platforms: string;
  integrations: string;
  faqTitle: (name: string) => string;
  modulesOf: (name: string) => string;
  guideTitle: string;
  guidesTitle: string;
  guidesSpanishNote: string;
  faqIntro: (name: string) => string;
  othersTitle: string;
  othersIntro: string;

  video: {
    /** Accessible name of the player region. */
    label: (name: string) => string;
    play: (name: string) => string;
    shortCaption: string;
    longCaption: string;
    openLong: string;
    backToShort: string;
    pendingTitle: string;
    pendingBody: string;
    unsupported: string;
  };

  plans: {
    title: string;
    cycleLabel: string;
    cycles: Record<PlanCycle, string>;
    per: Record<PlanCycle, string>;
    consult: string;
    consultNote: (name: string) => string;
    paidInBs: string;
    contract: string;
    contracting: string;
    askPrice: string;
    demo: string;
  };

  payment: {
    title: string;
    intro: string;
    steps: string[];
    verification: string;
    invoice: string;
  };

  demoMessage: (name: string) => string;
  automationTitle: (name: string) => string;
  automationIntro: (name: string) => string;
  migration: {
    title: string;
    intro: string;
    importer: string;
    service: string;
    api: string;
    goLive: string;
    cta: string;
    message: (name: string) => string;
  };
  /** Heading of the contact form on this page. */
  contactTitle: (name: string) => string;
}

export const SYSTEM_PAGE_COPY: Bilingual<SystemPageCopy> = {
  es: {
    breadcrumb: "Ruta de navegación",
    home: "Inicio",
    systems: "Sistemas",
    highlightsLabel: "Lo esencial",
    modules: "Módulos",
    modulesCount: (n) => (n === 1 ? "1 módulo" : `${n} módulos`),
    platforms: "Plataformas",
    integrations: "Integraciones",
    faqTitle: (name) => `Preguntas frecuentes sobre ${name}`,
    modulesOf: (name) => `Módulos de ${name}`,
    guideTitle: "Guía relacionada",
    guidesTitle: "Guías relacionadas",
    guidesSpanishNote: "",
    faqIntro: (name) => `Lo que más nos preguntan sobre ${name}.`,
    othersTitle: "Otros sistemas",
    othersIntro: "Todos comparten un mismo núcleo y se entregan con tu marca.",

    video: {
      label: (name) => `Video de ${name}`,
      play: (name) => `Reproducir el video de ${name}`,
      shortCaption: "Resumen del sistema",
      longCaption: "Recorrido completo",
      openLong: "Ver recorrido completo",
      backToShort: "Volver al resumen",
      pendingTitle: "Video en preparación",
      pendingBody: "Mientras tanto, te lo mostramos en vivo en una demo.",
      unsupported: "Tu navegador no puede reproducir este video.",
    },

    plans: {
      title: "Planes",
      cycleLabel: "Forma de pago",
      cycles: { monthly: "Mensual", annual: "Anual" },
      per: { monthly: "al mes", annual: "al año" },
      consult: "Precio a consultar",
      consultNote: (name) => `Escríbenos y te enviamos el precio de ${name} para este plan.`,
      paidInBs: "Pagas en bolívares a la tasa BCV del día, por pago móvil o transferencia.",
      contract: "Contratar",
      contracting: "Abriendo la página de pago…",
      askPrice: "Consultar precio",
      demo: "Solicitar una demo",
    },

    payment: {
      title: "Cómo se paga",
      intro: "Cobramos con Heimdall, nuestro propio sistema de verificación de pagos.",
      steps: [
        "Eliges el plan. Si tiene precio publicado, pulsas Contratar; si dice «Precio a consultar», te escribimos con el precio y el enlace de pago.",
        "La página de pago de Heimdall te muestra el monto en bolívares a la tasa BCV del día y los datos para pagar por pago móvil o transferencia.",
        "Pagas desde tu banco y reportas la referencia junto con el comprobante.",
      ],
      verification:
        "Heimdall verifica el pago contra el banco cuando la conexión bancaria está activa; si no lo está, nuestro equipo lo confirma desde el panel. Con el pago confirmado coordinamos contigo la puesta en marcha.",
      invoice: "Al confirmarse el pago se emite la factura con los datos fiscales que indiques.",
    },

    demoMessage: (name) => `Hola, quiero ver una demo de ${name} para mi negocio.`,
    contactTitle: (name) => `Solicita una demo de ${name}`,
    automationTitle: (name) => `Qué hace solo ${name}`,
    automationIntro: (name) => `Lo que ${name} resuelve sin que nadie tenga que hacerlo a mano.`,
    migration: {
      title: "¿Vienes de otro sistema?",
      intro: "Pasamos tus datos desde Excel, CSV o el sistema que usas hoy. Tú no empiezas de cero.",
      importer: "Con el importador del sistema, desde Excel o CSV",
      service: "Lo migra nuestro equipo",
      api: "Si ya tienes un sistema",
      goLive: "Te acompañamos en la puesta en marcha.",
      cta: "Planificar la migración",
      message: (name) => `Hola, hoy trabajo con otro sistema (o con Excel) y quiero pasar a ${name}. ¿Cómo sería la migración?`,
    },
  },
  en: {
    breadcrumb: "Breadcrumb",
    home: "Home",
    systems: "Systems",
    highlightsLabel: "Key capabilities",
    modules: "Modules",
    modulesCount: (n) => (n === 1 ? "1 module" : `${n} modules`),
    platforms: "Platforms",
    integrations: "Integrations",
    faqTitle: (name) => `${name} FAQ`,
    modulesOf: (name) => `${name} modules`,
    guideTitle: "Related guide",
    guidesTitle: "Related guides",
    guidesSpanishNote: "Our guides are written in Spanish.",
    faqIntro: (name) => `What people ask us most about ${name}.`,
    othersTitle: "Other systems",
    othersIntro: "They all share one core and ship under your brand.",

    video: {
      label: (name) => `${name} video`,
      play: (name) => `Play the ${name} video`,
      shortCaption: "System overview",
      longCaption: "Full walkthrough",
      openLong: "Watch the full walkthrough",
      backToShort: "Back to the overview",
      pendingTitle: "Video in production",
      pendingBody: "Meanwhile, we can show it to you live in a demo.",
      unsupported: "Your browser cannot play this video.",
    },

    plans: {
      title: "Plans",
      cycleLabel: "Billing",
      cycles: { monthly: "Monthly", annual: "Annual" },
      per: { monthly: "per month", annual: "per year" },
      consult: "Price on request",
      consultNote: (name) => `Write to us and we will send you the price of ${name} for this plan.`,
      paidInBs: "You pay in bolívares at the day's BCV rate, by mobile payment or bank transfer.",
      contract: "Subscribe",
      contracting: "Opening the payment page…",
      askPrice: "Ask for the price",
      demo: "Request a demo",
    },

    payment: {
      title: "How payment works",
      intro: "We take payments with Heimdall, our own payment verification system.",
      steps: [
        "Choose the plan. If it shows a price, press Subscribe; if it says «Price on request», we write back with the price and the payment link.",
        "Heimdall's payment page shows the amount in bolívares at the day's BCV rate and the details to pay by mobile payment or bank transfer.",
        "Pay from your bank and report the reference along with the receipt.",
      ],
      verification:
        "Heimdall verifies the payment against the bank when the bank connection is enabled; when it is not, our team confirms it from the panel. Once the payment is confirmed, we schedule the rollout with you.",
      invoice: "Once the payment is confirmed, the invoice is issued with the tax details you provide.",
    },

    demoMessage: (name) => `Hi, I'd like to see a demo of ${name} for my business.`,
    contactTitle: (name) => `Request a ${name} demo`,
    automationTitle: (name) => `What ${name} does on its own`,
    automationIntro: (name) => `What ${name} takes care of without anyone doing it by hand.`,
    migration: {
      title: "Coming from another system?",
      intro: "We bring your data over from Excel, CSV or the system you use today. You do not start from zero.",
      importer: "With the system's importer, from Excel or CSV",
      service: "Moved by our team",
      api: "If you already have a system",
      goLive: "We stay with you through the go-live.",
      cta: "Plan the migration",
      message: (name) => `Hi, today I work with another system (or with Excel) and I want to move to ${name}. How would the migration work?`,
    },
  },
};
