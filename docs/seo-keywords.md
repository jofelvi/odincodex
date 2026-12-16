# Mapa de palabras clave (Venezuela, español)

Revisión del 15-12-2026. Las palabras se eligieron por **intención de búsqueda** (qué escribe un dueño
o gerente venezolano cuando tiene el problema) y por lo que hoy aparece en los resultados: noticias y
análisis de firmas sobre la normativa SENIAT, calculadoras y blogs de prestaciones, plataformas
extranjeras (Odoo, Platomico, Oracle) para restaurantes, y casi nada local para clubes o kioscos. No hay
datos de volumen: Search Console todavía tiene pocas impresiones. Revisar este mapa con los datos de
Search Console a los 60–90 días.

Reglas que se aplican en todas las páginas:

- Título ≤ 60 caracteres con la marca al final (` | OdinCodex` lo agrega el layout), palabra principal primero.
- Meta descripción ≤ 155 caracteres: beneficio y llamada a la acción.
- Un solo H1 con la palabra principal; H2 con las secundarias, sin relleno.
- Verdad del producto: Heimdall verifica contra el banco **cuando el banco lo permite**; BioPago solo
  «próximamente»; el número de control lo asigna la **imprenta digital autorizada**; nunca citar la
  Providencia SNAT/2024/000121 como vigente (fue derogada por la SNAT/2026/00084).

| URL | Principal | Secundarias |
| --- | --- | --- |
| `/` | sistemas de gestión para negocios en Venezuela | sistema POS Venezuela; software de facturación SENIAT; sistema de nómina; software a medida |
| `/sistemas/valhalla` | sistema para restaurantes (Venezuela) | punto de venta para restaurantes y bares; caja en dólares y bolívares; inventario por receta; comandas a cocina |
| `/sistemas/bifrost` | sistema para clubes sociales | control de acceso con carnet QR; cobro de cuotas y morosidad de socios; facturación SENIAT para clubes |
| `/sistemas/heimdall` | verificación de pago móvil | verificar pago móvil contra el banco; referencias repetidas; conciliación de pago móvil |
| `/sistemas/thor` | kiosco de autoservicio | autopago con pago móvil; pase con QR; taquilla de autoservicio para clubes |
| `/sistemas/asgard` | sistema de nómina Venezuela | software de RRHH; prestaciones sociales LOTTT; control de asistencia con selfie y geocerca |
| `/sistemas/forseti` | software de facturación SENIAT | imprenta digital autorizada; IGTF; libro de ventas; facturación digital Venezuela |
| `/guias` | guías para negocios en Venezuela | pago móvil; facturación SENIAT; nómina; caja en dos monedas |
| `/guias/verificar-pago-movil-automaticamente` | verificar pago móvil | comprobante de pago móvil falso; referencia repetida; verificación automática |
| `/guias/facturacion-seniat-normativa-vigente` | facturación SENIAT 2026 | imprenta digital autorizada; máquinas fiscales (Providencia 00093); software homologado (derogado) |
| `/guias/calculo-prestaciones-sociales-lottt` | cálculo de prestaciones sociales | artículo 142 LOTTT; garantía trimestral; salario integral; liquidación |
| `/guias/caja-dolares-bolivares-tasa-bcv` | caja en dólares y bolívares | tasa BCV; IGTF; cierre de caja por turno; pagos mixtos |
| `/guias/inventario-por-receta-restaurantes` | inventario por receta | escandallo; costo de un plato; control de inventario de restaurante |
| `/videos` | videos de sistemas POS, nómina y facturación | demo de punto de venta; recorrido del sistema |

## Enlazado interno

- Cada sistema enlaza su guía («Guía relacionada»): Valhalla → caja en dólares y bolívares + inventario
  por receta; Asgard → prestaciones; Heimdall y Thor → verificar pago móvil; Forseti y Bifrost →
  facturación SENIAT. Fuente: `systemSeo[*].guides` en `src/data/seo.ts`.
- Cada guía enlaza su sistema principal con texto descriptivo («Valhalla ERP, sistema para restaurantes y
  bares en Venezuela»), los sistemas relacionados y las otras guías.
- El pie de página de todo el sitio enlaza las cinco guías (`src/data/guide-links.ts`).

## Dónde vive cada texto

- Sistemas: `src/data/seo.ts` (título, descripción, línea del H1, guías relacionadas).
- Guías: `seoTitle`, `description`, `faq` y `updated` en `src/data/guides.ts`.
- Inicio: `src/app/layout.tsx` (título y descripción) y `src/i18n/es.ts` (`site.title`, debe coincidir).
- `/guias` y `/videos`: constantes `TITLE` y `DESCRIPTION` de cada página.

## Fuentes consultadas

- [Finanzas Digital: SENIAT levanta el uso obligatorio de máquinas fiscales (Providencia SNAT/2026/00093, G.O. 43.484)](https://finanzasdigital.com/seniat-levanta-uso-obligatorio-maquinas-fiscales-gaceta-oficial/)
- [El Diario: eliminación de máquinas fiscales](https://eldiario.com/2026/10/22/eliminacion-maquinas-fiscales-venezuela/)
- [Forvis Mazars: derogatoria de sistemas homologados](https://www.forvismazars.com/ve/en/content/download/1310884/file/FMI%200726%20-%20Derogatoria%20de%20sistemas%20homologados.pdf)
- [Edicom: factura digital en Venezuela](https://edicomgroup.com/es/factura-electronica/venezuela)
- [Mercado (Platomico llega a Venezuela)](https://mercado.com.ar/negocios/platomico-llega-a-venezuela-y-proyecta-sumar-400-locales-en-el-primer-ano)
- [Mercado Libre Venezuela: software para restaurantes](https://listado.mercadolibre.com.ve/computacion/software/software-para-restaurantes)
- [g-talent: prestaciones sociales en Venezuela 2026](https://www.g-talent.net/blogs/finanzas-administracion/prestaciones-sociales-en-venezuela-2026-como-se-calculan)
- [Finiquito Justo: prestación de antigüedad](https://finiquitojusto.com/derechos-laborales/prestacion-antiguedad-venezuela/)
- [Capterra: software de gestión de clubes](https://www.capterra.es/directory/30215/club-management/software)
