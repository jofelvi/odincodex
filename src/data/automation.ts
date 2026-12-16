import type { Locale } from "@/i18n";
import type { PlanSystemId } from "@/data/plans";

/**
 * What each system does on its own, and how a business moves onto it.
 *
 * Every automation restates a capability already in src/data/systems.ts or in
 * the product code (odincodex-suite); nothing here is aspirational. Migration is
 * honest about who does the work: the products ship importers for customers,
 * employees, catalog and suppliers from Excel or CSV; anything else is a
 * migration service done by the OdinCodex team.
 */

export interface Automation {
  /** What happens, stated as the result. */
  title: string;
  /** How or when, in one line. */
  detail: string;
}

export interface Migration {
  /** Loaded with the built-in Excel/CSV importers. */
  importer: string[];
  /** Moved by the OdinCodex team from spreadsheets or the previous system. */
  service: string[];
  /** Systems with an API connect to what the business already uses. */
  api?: string;
}

export interface SystemAutomation {
  automations: Automation[];
  migration: Migration;
}

export const automation: Record<PlanSystemId, Record<Locale, SystemAutomation>> = {
  valhalla: {
    es: {
      automations: [
        { title: "Cada pedido sale por su estación", detail: "La comanda se imprime sola en cocina o barra, o aparece en la pantalla de la estación." },
        { title: "El inventario se descuenta por receta", detail: "Al entregar lo vendido se rebajan sus insumos del almacén, sin conteo manual." },
        { title: "La caja cuadra en dos monedas", detail: "El cierre de turno da los totales en dólares y bolívares por método de pago, con una sola tasa BCV." },
        { title: "El servicio se suma solo", detail: "Cuando atiende un mesonero el servicio entra en la cuenta; el cajero no lo teclea." },
        { title: "La comisión se calcula sola", detail: "Sale solo de órdenes pagadas, entra en la nómina semanal y nunca se paga dos veces." },
        { title: "La lista de compras se arma sola", detail: "Cada semana, según el consumo real, y llega por WhatsApp." },
      ],
      migration: {
        importer: ["Productos y catálogo", "Clientes", "Proveedores", "Personal"],
        service: ["Recetas e insumos", "Cuentas por cobrar con su saldo", "Mesas, zonas y estaciones"],
      },
    },
    en: {
      automations: [
        { title: "Every order goes to its station", detail: "The ticket prints by itself in the kitchen or at the bar, or shows on the station screen." },
        { title: "Inventory is deducted by recipe", detail: "Delivering what was sold takes its ingredients out of stock, with no manual count." },
        { title: "Checkout balances in two currencies", detail: "The shift close gives totals in dollars and bolívares by payment method, with one BCV rate." },
        { title: "The service charge adds itself", detail: "When a waiter serves, the service charge goes on the bill; the cashier never types it." },
        { title: "Commission is calculated for you", detail: "Only from paid orders, into the weekly payroll, never paid twice." },
        { title: "The shopping list builds itself", detail: "Every week, from actual consumption, delivered by WhatsApp." },
      ],
      migration: {
        importer: ["Products and catalog", "Customers", "Suppliers", "Staff"],
        service: ["Recipes and ingredients", "Receivables with their balance", "Tables, zones and stations"],
      },
    },
  },
  bifrost: {
    es: {
      automations: [
        { title: "La cuota de cada socio se calcula sola", detail: "Por tipo de socio, con el IVA incluido, el pronto pago y el pago anual adelantado." },
        { title: "La puerta decide con el carnet QR", detail: "Pasada la tolerancia, la morosidad bloquea entrada, carnets y pases; al pagar, el socio queda reactivado solo." },
        { title: "Los pagos se concilian contra el banco", detail: "Por referencia y monto; una referencia nunca se usa dos veces." },
        { title: "La factura sale al confirmarse el pago", detail: "Con IVA desglosado e IGTF solo sobre lo pagado en divisas, y aviso por correo o SMS." },
        { title: "El libro de ventas se arma solo", detail: "Mensual, exportable a Excel y PDF." },
        { title: "Los pagos recurrentes se generan solos", detail: "Cada mes, trimestre o año, con aprobación sobre el monto que definas." },
      ],
      migration: {
        importer: ["Proveedores", "Personal"],
        service: ["Socios, acciones y carga familiar", "Cuotas pendientes y saldos de morosidad", "Concesionarios y contratos"],
      },
    },
    en: {
      automations: [
        { title: "Each member's dues are calculated for you", detail: "By member type, VAT included, with early-payment and annual prepayment rules." },
        { title: "The door decides with the QR card", detail: "Past the grace period, arrears block entry, cards and passes; once paid, the member is reactivated automatically." },
        { title: "Payments are reconciled against the bank", detail: "By reference and amount; a reference is never used twice." },
        { title: "The invoice is issued once payment is confirmed", detail: "VAT itemized, IGTF only on what was paid in foreign currency, with an email or SMS notice." },
        { title: "The sales ledger builds itself", detail: "Monthly, exportable to Excel and PDF." },
        { title: "Recurring payments generate themselves", detail: "Monthly, quarterly or yearly, with approval above the amount you set." },
      ],
      migration: {
        importer: ["Suppliers", "Staff"],
        service: ["Members, shares and dependants", "Outstanding dues and arrears balances", "Concessionaires and contracts"],
      },
    },
  },
  heimdall: {
    es: {
      automations: [
        { title: "Cada pago móvil se verifica contra el banco", detail: "Cuando el banco lo permite, la consulta es automática; si no, el personal lo confirma desde el panel con un clic." },
        { title: "El monto se exige exacto", detail: "En bolívares, al céntimo, y dice cuánto falta." },
        { title: "Las referencias repetidas se marcan", detail: "Avisa quién la cargó, cuándo y por cuánto; una referencia nunca se cobra dos veces." },
        { title: "La factura sale al verificarse", detail: "Si el pago la pide, se emite sola con los datos fiscales del cliente." },
        { title: "Tu sistema se entera solo", detail: "Un aviso firmado (webhook) llega a tu sistema cuando el pago se verifica o se rechaza." },
        { title: "Si el banco no responde, reintenta", detail: "Retoma lo pendiente sin que nadie tenga que volver a cargarlo." },
      ],
      migration: {
        importer: [],
        service: ["La configuración de tus cuentas y de tu pago móvil, junto con tu equipo"],
        api: "Heimdall se conecta por API al sistema que ya usas (tu punto de venta, tu tienda en línea o tu ERP): registra los pagos por verificar, crea enlaces de pago y te avisa el resultado.",
      },
    },
    en: {
      automations: [
        { title: "Every mobile payment is verified against the bank", detail: "When the bank allows it, the check is automatic; otherwise staff confirm it in the panel with one click." },
        { title: "The exact amount is required", detail: "In bolívares, to the cent, and it says how much is missing." },
        { title: "Repeated references are flagged", detail: "Who entered it, when and for how much; a reference is never charged twice." },
        { title: "The invoice is issued on verification", detail: "When the payment asks for one, it is issued with the customer's tax details." },
        { title: "Your system hears about it", detail: "A signed notice (webhook) reaches your system when a payment is verified or rejected." },
        { title: "If the bank does not answer, it retries", detail: "It picks up what is pending without anyone entering it again." },
      ],
      migration: {
        importer: [],
        service: ["Setting up your accounts and mobile payment, together with your team"],
        api: "Heimdall connects by API to the system you already use (your point of sale, online store or ERP): it registers payments to verify, creates payment links and tells you the result.",
      },
    },
  },
  thor: {
    es: {
      automations: [
        { title: "La persona se atiende sola", detail: "Se identifica con su cédula, elige y paga, sin pasar por la caja." },
        { title: "El pase con QR sale al confirmarse el pago", detail: "En pantalla y por SMS, aunque la persona ya se haya ido." },
        { title: "La factura se emite sola", detail: "Junto con el pase, con el monto en bolívares a la tasa del día." },
        { title: "Tocar dos veces no cobra dos veces", detail: "Y cada equipo admite como máximo cinco pagos esperando al banco." },
        { title: "Vuelve solo al inicio", detail: "Si nadie lo usa durante un rato; salir del modo kiosco exige PIN de supervisor." },
        { title: "BioPago, próximamente", detail: "Hoy el kiosco cobra con pago móvil." },
      ],
      migration: {
        importer: ["Catálogo de accesos y productos", "Clientes"],
        service: ["Precios por socio y no socio", "Datos de socios, si no vienen de Bifrost ERP"],
      },
    },
    en: {
      automations: [
        { title: "People serve themselves", detail: "They identify with their ID, choose and pay, without going through the register." },
        { title: "The QR pass is issued once payment is confirmed", detail: "On screen and by SMS, even if the person has already left." },
        { title: "The invoice is issued automatically", detail: "Together with the pass, in bolívares at the day's rate." },
        { title: "Tapping twice never charges twice", detail: "And each device holds at most five payments waiting for the bank." },
        { title: "It returns to the start on its own", detail: "When nobody uses it for a while; leaving kiosk mode needs a supervisor PIN." },
        { title: "BioPago, coming soon", detail: "Today the kiosk takes mobile payment." },
      ],
      migration: {
        importer: ["Access and product catalog", "Customers"],
        service: ["Member and non-member prices", "Member data, if it does not come from Bifrost ERP"],
      },
    },
  },
  asgard: {
    es: {
      automations: [
        { title: "La nómina se calcula sola", detail: "Días, comisiones, propinas y bonos, menos préstamos, consumos y descuentos." },
        { title: "Prestaciones, vacaciones y liquidaciones según la LOTTT", detail: "Con los feriados precargados, el bono vacacional y la liquidación a la fecha de egreso." },
        { title: "La asistencia se marca con selfie y geocerca", detail: "Solo dentro del perímetro del local, con la hora del servidor y sin marcas duplicadas." },
        { title: "Los préstamos se descuentan solos", detail: "Abonos completos o parciales en cada nómina, con su saldo al día." },
        { title: "Cada liquidación crea su cuenta por pagar", detail: "En tesorería, sin volver a cargarla." },
        { title: "Nadie aprueba lo suyo", detail: "Permisos y vacaciones los aprueba otra persona, y el sistema evita solapes." },
      ],
      migration: {
        importer: ["Personal: fichas, cargos y departamentos"],
        service: ["Saldos de préstamos", "Días de vacaciones pendientes", "Antigüedad y prestaciones acumuladas"],
      },
    },
    en: {
      automations: [
        { title: "Payroll calculates itself", detail: "Days, commissions, tips and bonuses, minus loans, staff purchases and deductions." },
        { title: "Severance, vacations and settlements under the LOTTT", detail: "With public holidays preloaded, the vacation bonus and the settlement as of the leaving date." },
        { title: "Attendance with selfie and geofence", detail: "Only inside the premises, on server time, with no duplicate punches." },
        { title: "Loans are deducted automatically", detail: "Full or partial repayments on each payroll, with an up-to-date balance." },
        { title: "Each settlement creates its payable", detail: "In treasury, without entering it again." },
        { title: "Nobody approves their own requests", detail: "Leave and vacations are approved by someone else, and overlaps are prevented." },
      ],
      migration: {
        importer: ["Staff: records, positions and departments"],
        service: ["Loan balances", "Pending vacation days", "Seniority and accrued severance"],
      },
    },
  },
  forseti: {
    es: {
      automations: [
        { title: "IVA e IGTF calculados con la tasa BCV del día", detail: "El IGTF solo sobre lo pagado en divisas, y los montos en dólares y bolívares." },
        { title: "El libro de ventas mensual se arma solo", detail: "Exentas, base imponible, IVA y estado, exportable a Excel, CSV y PDF." },
        { title: "Se conecta a tu imprenta digital autorizada", detail: "Ella asigna el número de control; Forseti evita saltos y duplicados aunque facturen varias cajas." },
        { title: "La factura sale al cobrar", detail: "En la caja o el portal; si la factura falla, el cobro sigue." },
        { title: "El comprobante llega solo", detail: "Por correo y SMS en cada cobro facturado." },
        { title: "Facturas desde tu propio sistema", detail: "Una API de facturación recibe la venta y devuelve el documento fiscal." },
      ],
      migration: {
        importer: ["Clientes con su RIF o cédula", "Catálogo de productos y servicios"],
        service: ["Datos fiscales del emisor y series", "Configuración de impuestos y formas de pago"],
        api: "Forseti se conecta por API al sistema que ya usas para vender: tu sistema envía la venta y Forseti emite la factura.",
      },
    },
    en: {
      automations: [
        { title: "VAT and IGTF at the day's BCV rate", detail: "IGTF only on what was paid in foreign currency, with amounts in dollars and bolívares." },
        { title: "The monthly sales ledger builds itself", detail: "Exempt sales, taxable base, VAT and status, exportable to Excel, CSV and PDF." },
        { title: "It connects to your authorized digital printer", detail: "The printer assigns the control number; Forseti prevents gaps and duplicates across registers." },
        { title: "The invoice is issued at checkout", detail: "At the register or the portal; if the invoice fails, the payment still goes through." },
        { title: "The receipt arrives by itself", detail: "By email and SMS for every invoiced payment." },
        { title: "Invoices from your own system", detail: "An invoicing API takes the sale and returns the tax document." },
      ],
      migration: {
        importer: ["Customers with their tax ID", "Product and service catalog"],
        service: ["Issuer tax details and series", "Tax and payment-method settings"],
        api: "Forseti connects by API to the system you already sell with: your system sends the sale and Forseti issues the invoice.",
      },
    },
  },
};
