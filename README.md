# Pipeline Inmobiliario (versión personal, uso en un solo dispositivo)

> **Esta es la variante local, sin login ni backend** — pensada para usarla
> vos desde un único dispositivo por vez. Incluye las mejoras de uso
> personal (Finanzas, buscador, meta mensual, exportar a Excel, aviso de
> vencimientos próximos) pero sin sincronizar entre dispositivos. Si más
> adelante querés que los mismos datos aparezcan en el celu y la PC a la
> vez, existe una variante hermana con login + Firebase
> (`finanzas-app-personal`) que sí sincroniza. La versión original sin
> estas mejoras, pensada para empaquetar/vender a otros usuarios, vive en
> `finanzas-app`.

App de uso individual para proyectar ingresos futuros de un negocio inmobiliario
(Argentina + Miami). Carga operaciones en curso (venta / alquiler / alquiler
temporario), calcula comisión bruta, comisión neta (después del % del
martillero/inmobiliaria) e ingreso ponderado por probabilidad de cierre, agrupa
por mes, separa por moneda (ARS/USD), y muestra dashboard, tabla editable,
histórico de precisión, contexto de mercado (dólar, clima, fútbol, noticias),
clientes con importación desde Excel/CSV, y una sección de Finanzas personales
(gastos con presupuesto, ingresos, saldo).

Sin backend, sin cuentas — todo vive en el navegador (`localStorage`), por
diseño. Cada dispositivo/navegador donde la abras tiene sus propios datos,
independientes entre sí.

## Stack

- React 19 + TypeScript + Vite
- Sin librería de estado externa: estado en `App.tsx` con hooks, persistido a
  `localStorage` (`src/lib/useLocalStorageState.ts`)
- [SheetJS (`xlsx`)](https://www.npmjs.com/package/xlsx) para leer planillas
  Excel/CSV del lado del cliente (cargado de forma diferida, solo cuando se
  usa "Importar Excel/CSV" — ver nota de seguridad abajo)
- [lucide-react](https://lucide.dev) para íconos

## Desarrollo

```bash
npm install
npm run dev       # servidor de desarrollo
npm run build     # type-check (tsc -b) + build de producción a dist/
npm run lint      # oxlint
npm run preview   # sirve el build de producción localmente
```

## Estructura

```
src/
  lib/
    types.ts            # Operation, Client y demás tipos del dominio
    calculations.ts      # lógica de negocio pura (comisiones, ponderado, atraso, formato)
    sampleData.ts         # 11 operaciones de ejemplo (seed de localStorage)
    useLocalStorageState.ts
    clientImport.ts       # parseo de Excel/CSV + auto-mapeo de columnas
    contextData.ts        # fetchers: dólar / clima / fútbol / noticias
    useContextData.ts     # hook que orquesta esos 4 fetches con loading/error independientes
  components/
    Nav, FilterBar, OverdueBanner
    DashboardView, TableView, HistoricoView, ContextoView, ClientesView
    OperationModal
  App.tsx                  # estado global + wiring
  index.css                # design tokens (Modernist) + clases de componentes
```

## Lógica de negocio (implementada en `src/lib/calculations.ts`)

```
// Para alquileres, el valor es derivado, no se edita directamente:
if (type === 'alquiler') value = monthlyRent * totalMonths

grossCommission = value * (commissionPct / 100)
netCommission   = grossCommission * (1 - agencyPct / 100)   // lo que queda para vos, después del martillero/inmo

// Ingreso ponderado (realista):
if (status === 'caido') weighted = 0
else {
  effectivePct = (status === 'cobrada') ? 100 : probabilityPct
  weighted = netCommission * (effectivePct / 100)
}

isOverdue = (status === 'en_curso') && (expectedDate < hoy)
// Las operaciones atrasadas se marcan visualmente pero SIGUEN CONTANDO en todos los totales.
```

- **Optimista (pipeline)** = suma de `netCommission` de todas las operaciones
  no `caido` en un período/moneda (sin ponderar).
- **Realista (pipeline)** = suma de `weighted` para ese mismo conjunto.
- ARS y USD nunca se mezclan en un total — siempre se agrupan/suman por
  moneda por separado.
- El agrupado mensual es por año-mes de `expectedDate`.

## Persistencia

`operations` y `clients` se guardan en `localStorage` (claves
`pipeline_inmobiliario_ops_v1` y `pipeline_inmobiliario_clientes_v1`) en cada
cambio y se recuperan al cargar. Si `operations` está vacío la primera vez, se
inicializa con 11 operaciones de ejemplo (`src/lib/sampleData.ts`) — borralas
o reemplazá `sampleOperations()` si preferís arrancar en blanco.

## Fuentes externas (Contexto)

Todas gratuitas, sin API key, consumidas directo desde el cliente (igual que
en el prototipo de diseño):

- Dólar: `https://dolarapi.com/v1/dolares`
- Clima: `https://api.open-meteo.com/v1/forecast` (Open-Meteo)
- Fútbol: `https://www.thesportsdb.com/api/v1/json/3/...` (TheSportsDB, tier gratuito)
- Noticias: `https://api.rss2json.com/v1/api.json` envolviendo el feed de The
  Real Deal Miami, con fallback a una lista fija de links si falla o tarda
  más de 6s

Para producción conviene proxyear estas llamadas por un backend propio (evita
problemas de CORS/rate-limit y permite cachear — no hace falta pedir estos
datos en cada carga de página).

## Nota de seguridad: `xlsx`

El paquete `xlsx` (SheetJS) publicado en npm en la versión usada acá (0.18.5)
tiene advisories conocidos (prototype pollution, ReDoS) sin fix en esa rama;
la versión parcheada solo se distribuye desde `cdn.sheetjs.com`, que no era
alcanzable desde este entorno de build. El riesgo real es bajo: el parser
corre 100% en el navegador y solo procesa el archivo que el propio usuario
elige importar (no hay input remoto ni servidor). Si esto te preocupa, se
puede instalar la versión parcheada manualmente desde
`https://cdn.sheetjs.com/xlsx-latest/xlsx-latest.tgz` o migrar a una
alternativa como `read-excel-file` + `papaparse`.

## Qué no está implementado (a propósito)

Todo lo especificado en el handoff de diseño está implementado. Cosas para
decidir a futuro si esto crece más allá de uso personal: cuenta/login,
backend, proxy de las APIs externas, tests automatizados.
