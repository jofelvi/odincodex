# Despliegue de odincodex.com

El sitio corre en el VPS como proceso PM2 `odincodex-3000` (`pnpm start`) en `/var/www/odincodex`,
detrás de nginx y Cloudflare. No hay despliegue automático: se hace por SSH.

## Pasos

1. Respaldar `.next` (p. ej. `/root/odincodex-backup-<fecha>`).
2. **Los videos van en `/var/www/odincodex/public/videos/` ANTES de compilar** (ya están subidos).
   Next.js solo sirve lo que había en `public/` al momento de `pnpm build`, y las páginas deciden al
   compilar qué videos existen. Nombres, según `src/data/videos.ts`:
   `<slug>-<full|short>-<landscape|portrait>.mp4` y un `.jpg` con el mismo nombre como póster
   (slugs: odincodex, valhalla, bifrost, heimdall, thor, asgard, forseti).
   - Cada página de sistema muestra el corte `short-landscape` y, detrás de «Ver recorrido completo»,
     el `full-landscape`; la página `/videos` usa todos los cortes.
   - La franja de video del inicio aparece solo si existe `odincodex-short-landscape.mp4`.
   - Un video que falte no rompe nada: la página muestra «Video en preparación».
   - `public/brand-anim/` (animación del logo: carga y pie) va en git (no está ignorada).
   - `public/propuestas/`, `public/downloads/`, `public/assets/` siguen como hasta ahora.
3. `git pull --ff-only origin master`, `pnpm install --frozen-lockfile`, `pnpm build`.
4. Dueño de los archivos a `www-data` y `pm2 restart odincodex-3000 --update-env`.
5. Comprobar: título de `/`, `/sitemap.xml`, una página `/sistemas/<slug>` y un video.

## Variables de entorno (archivo `.env` del servidor; ver `.env.example`)

| Variable | Para qué | Sin ella |
| --- | --- | --- |
| `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL` | Formulario de contacto | El formulario dice que no está disponible y ofrece el correo |
| `HEIMDALL_API_URL` | Base de la API del Heimdall de OdinCodex, **con** `/api` (p. ej. `https://heimdall.odincodex.com/api`). El sitio llama a `POST {HEIMDALL_API_URL}/v1/payment-links` | «Contratar» lleva al formulario de contacto con el plan escrito |
| `HEIMDALL_API_KEY` | Clave de API creada en el panel de Heimdall con la capacidad `payments.verify` (header `X-Api-Key`) | Igual que arriba |
| `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION`, `NEXT_PUBLIC_GA_ID` | Buscadores y analítica | No se emiten |

Las variables de Heimdall son solo del servidor (nunca `NEXT_PUBLIC_`). Tras cambiarlas basta
`pm2 restart odincodex-3000 --update-env`; no hace falta recompilar.

En la instalación de Heimdall: el módulo de pagos activo, los datos de pago móvil del negocio
configurados (sin ellos la página pública no permite pagar), la tasa BCV del día cargada y, como los
enlaces piden factura (`INVOICE_ON_PAYMENT` en `src/data/plans.ts`), la facturación configurada.

## Precios

Se cargan en un solo lugar: `src/data/plans.ts` (`priceUsd` por sistema, mensual y anual). Mientras
valga `null`, el plan dice «Consultar». Cambiar un precio requiere compilar y reiniciar.

## Dominio canónico: www → odincodex.com (regla en Cloudflare)

**Estado: en producción y verificada (15-12-2026).** `https://www.odincodex.com/...` responde 301 hacia
`https://odincodex.com/...` conservando la ruta y la query. Las páginas además declaran `canonical`
hacia `https://odincodex.com`. No se tocó nginx ni el VPS. Así está configurada, por si hay que
rehacerla:

1. Cloudflare → dominio `odincodex.com` → **Rules → Redirect Rules → Create rule** → plantilla
   **«Redirect from WWW to root»** (nombre: `Redirect from WWW to root [Template]`).
2. Condición (*Wildcard pattern*): Request URL `https://www.*`.
3. Acción: Target URL `https://${1}`, código **301**.
4. Marcado **Preserve query string**.
5. Guardar y desplegar. Comprobar: `curl -sI https://www.odincodex.com/guias?x=1` debe responder
   `301` con `location: https://odincodex.com/guias?x=1`.

El registro DNS `www` debe seguir proxied (nube naranja) para que la regla se aplique.
Después, en Search Console, la propiedad de dominio cubre ambas variantes; no hace falta otra acción.
