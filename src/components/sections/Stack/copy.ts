import type { Bilingual } from "@/i18n/useCopy";

/** One kind of work, told by what the business gets; the tools are only examples. */
export interface StackArea {
  title: string;
  description: string;
  /** A short sentence with a few tools already used in our systems. */
  examples: string;
}

export interface StackCopy {
  title: string;
  intro: string;
  areas: StackArea[];
}

export const STACK_COPY: Bilingual<StackCopy> = {
  es: {
    title: "La tecnología se elige según tu proyecto",
    intro:
      "Primero entendemos qué necesita tu negocio y después elegimos las herramientas. Si ya tienes un sistema, un servidor o un lenguaje definido, trabajamos a partir de ahí.",
    areas: [
      {
        title: "Aplicaciones web",
        description: "Paneles de gestión, portales para tus clientes y sitios públicos que abren en cualquier navegador.",
        examples: "Por ejemplo, con React o Next.js.",
      },
      {
        title: "Apps móviles",
        description: "Apps para Android e iOS con cámara, ubicación, avisos y uso sin conexión.",
        examples: "Por ejemplo, con React Native o Kotlin.",
      },
      {
        title: "Programas de escritorio",
        description: "Programas para Windows, también los que ya usas y necesitan mantenimiento o pasar a la web.",
        examples: "Por ejemplo, con C# o Visual Basic .NET.",
      },
      {
        title: "Servidores y APIs",
        description: "Las reglas de tu negocio en un solo lugar, listas para conectarse con otros programas.",
        examples: "Por ejemplo, con Node.js o ASP.NET Core.",
      },
      {
        title: "Datos y reportes",
        description: "Tu información en la base de datos que mejor encaje, o en la que ya tienes, con reportes en PDF y Excel.",
        examples: "Por ejemplo, con PostgreSQL, SQL Server o MongoDB.",
      },
      {
        title: "Pagos y cobros",
        description: "Cobros en bolívares y en divisas, con la tasa del día y la comprobación de cada pago.",
        examples: "Por ejemplo, con pago móvil y la tasa oficial del BCV.",
      },
      {
        title: "Inteligencia artificial",
        description: "Lectura de documentos, respuestas a consultas y tareas repetitivas que se hacen solas.",
        examples: "Por ejemplo, con Claude, DeepSeek o modelos compatibles con OpenAI.",
      },
      {
        title: "Equipos y mensajería",
        description: "Impresoras, lectores de códigos y avisos por WhatsApp, Telegram, SMS o correo.",
        examples: "Por ejemplo, con impresoras térmicas y códigos QR.",
      },
      {
        title: "Nube o servidor propio",
        description: "Tu sistema publicado en la nube, en un servidor contratado o en un equipo de tu empresa.",
        examples: "Por ejemplo, con Docker, Cloudflare o Windows.",
      },
    ],
  },
  en: {
    title: "We choose the technology to fit your project",
    intro:
      "First we understand what your business needs, then we choose the tools. If you already have a system, a server or a language in place, we work from there.",
    areas: [
      {
        title: "Web applications",
        description: "Management dashboards, customer portals and public sites that open in any browser.",
        examples: "For example, with React or Next.js.",
      },
      {
        title: "Mobile apps",
        description: "Android and iOS apps with camera, location, notifications and offline use.",
        examples: "For example, with React Native or Kotlin.",
      },
      {
        title: "Desktop programs",
        description: "Windows programs, including the ones you already use that need maintenance or a move to the web.",
        examples: "For example, with C# or Visual Basic .NET.",
      },
      {
        title: "Servers and APIs",
        description: "Your business rules in one place, ready to connect with other programs.",
        examples: "For example, with Node.js or ASP.NET Core.",
      },
      {
        title: "Data and reports",
        description: "Your information in the database that fits best, or the one you already have, with PDF and Excel reports.",
        examples: "For example, with PostgreSQL, SQL Server or MongoDB.",
      },
      {
        title: "Payments",
        description: "Payments in bolívares and foreign currency, with the day's rate and a check on every payment.",
        examples: "For example, with Pago Móvil and the official BCV rate.",
      },
      {
        title: "Artificial intelligence",
        description: "Document reading, answers to questions and repetitive tasks that run on their own.",
        examples: "For example, with Claude, DeepSeek or OpenAI-compatible models.",
      },
      {
        title: "Devices and messaging",
        description: "Printers, code scanners and notices by WhatsApp, Telegram, SMS or email.",
        examples: "For example, with thermal printers and QR codes.",
      },
      {
        title: "Cloud or your own server",
        description: "Your system published in the cloud, on a rented server or on a machine at your company.",
        examples: "For example, with Docker, Cloudflare or Windows.",
      },
    ],
  },
};
