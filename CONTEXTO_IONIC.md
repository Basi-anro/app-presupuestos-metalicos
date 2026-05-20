# Contexto del Proyecto — App de Presupuestos Metálicos (Ionic Standalone)

> Documento para pasar a Claude Code / Cursor / extensión Claude en VS Code. Describe el proyecto completo para que la IA pueda empezar a programar sin más contexto.

---

## 1. Resumen ejecutivo

Empresa de construcción de estructuras metálicas (Anrotech). Hoy calculan los presupuestos a mano en un Excel complejo. Queremos una **app Ionic + Angular (solo frontend, sin backend)** que replique ese Excel en formato app moderna.

**Usuarios**: empleados de la empresa, cada uno usa la app en su propio navegador / móvil.

**Alcance V1** (esta fase):
- Introducir mediciones en formulario.
- Calcular presupuesto aplicando las fórmulas del Excel.
- Ver presupuesto por capítulos.
- Exportar a PDF y Excel.
- Guardar proyectos localmente (IndexedDB).

**Fuera del alcance V1** (futuro):
- Lectura automática de planos `.dwg` / `.dxf`.
- Integración con Claude API.
- Proyectos compartidos entre empleados.

---

## 2. Stack tecnológico

- **Ionic 7+ con Angular 17+** (plantilla blank, standalone components).
- **TypeScript** estricto (modo `strict: true`).
- **IndexedDB** (vía `idb` o `Dexie.js`) para persistencia local.
- **jsPDF** o **pdfmake** para exportación PDF.
- **ExcelJS** para exportación Excel.
- **Angular Reactive Forms** para los formularios de mediciones.

No hay servidor. No hay base de datos remota. No hay llamadas a API externas.

---

## 3. Estructura de carpetas propuesta

```
app-presupuestos/
├── src/app/
│   ├── core/
│   │   ├── models/                    ← Interfaces TypeScript
│   │   │   ├── mediciones.model.ts
│   │   │   ├── costes.model.ts
│   │   │   └── presupuesto.model.ts
│   │   ├── services/
│   │   │   ├── calculo-presupuesto.service.ts   ← Motor de cálculo
│   │   │   ├── catalogo-costes.service.ts       ← Carga los costes unitarios
│   │   │   ├── storage.service.ts               ← IndexedDB wrapper
│   │   │   ├── pdf-export.service.ts
│   │   │   └── excel-export.service.ts
│   │   └── data/
│   │       └── catalogo-costes.json             ← Costes unitarios del Excel
│   ├── pages/
│   │   ├── home/                                 ← Lista de proyectos
│   │   ├── proyecto-nuevo/                       ← Datos básicos (cliente, m², plazo)
│   │   ├── mediciones/                           ← Formulario de mediciones
│   │   ├── costes-indirectos/                    ← Personal, maquinaria, etc.
│   │   └── resultado/                            ← Presupuesto calculado + export
│   └── shared/
│       └── components/
├── angular.json
└── package.json
```

---

## 4. Modelo de datos (interfaces TypeScript)

```typescript
// mediciones.model.ts

export interface MedicionesProyecto {
  // Datos generales
  nombre: string;
  cliente: string;
  fecha: Date;
  tipoEstructura: 'C4H+R30' | 'C4H+R45';
  plazoMeses: number;

  // Superficies
  rejilla_m: number;            // 7.5 por defecto
  ancho_m: number;              // ej. 40
  largo_m: number;              // ej. 65
  superficiePB_m2: number;      // ej. 2600
  superficieP1_m2: number;
  superficieP2_m2: number;
  plazasPB: number;
  plazasP1: number;
  plazasP2: number;

  // Perímetro (según planos)
  perimetroPB_m: number;        // 0 para PB+1
  perimetroP1_m: number;        // ej. 210 = 40*2 + 65*2
  perimetroP2_m: number;
  numRampas: number;            // 2
  anchoRampa_m: number;         // 5
  longitudRampa_m: number;      // 22.5

  // Pilotes
  pilotesLadoCorto: number;     // 9
  pilotesLadoLargo: number;     // 10
  // → perimetrales = 2*(corto+largo) - 4
  // → centrales = totales - perimetrales

  // Pilares
  pilaresPB: number;            // 90 (= 9*10)
  pilaresP1: number;

  // Varios
  tramosEscalera: number;       // 2
  // barandilla = tramos * 16
  biondas: number;              // crujías * nº rampas
  tramexEscaleras: number;      // 5 * tramos
  vierteaguasPilares: number;   // pilares perimetrales última planta
  juntaDilatacion_m: number;

  // Drenaje
  pilaresCanalon2Aguas: number;
  pilaresCanalon1Agua: number;
  // canalones = junta_dilatacion * 2 * 1
  // bajantes = vierteaguas * 2 * 2 * 3.2

  // Estructura
  repercusionAceroKgM2: number; // 50 por defecto

  // Cargadores eléctricos (1 por cada 40 plazas por normativa)
  plazasTotales: number;

  // Excavaciones
  profundidadExcavacion_m: number; // 1.5

  // Marquesinas
  marquesinasCentrales_m2: number;
  marquesinasPerimetrales_m2: number;
}
```

```typescript
// costes.model.ts

export interface PartidaCoste {
  codigo: string;              // "01.01", "02.03", etc.
  capitulo: string;            // "C01", "C02"...
  unidad: string;              // "ud", "M2", "M3", "KG", "ML", "%"
  descripcion: string;
  costeUnitario: number;       // G en el Excel
  proveedor?: string;
  coeficienteK: 'cimentacion' | 'estructura' | 'resto';
}

export interface CatalogoCostes {
  coeficienteK_cimentacion: number;  // 1.12
  coeficienteK_estructura: number;   // 1.12
  coeficienteK_resto: number;        // 1.12
  ggbi_porcentaje: number;           // 0.19
  imprevistos_porcentaje: number;    // 0.05
  horasIngenieria_porcentaje: number; // 0.05
  partidas: PartidaCoste[];
}
```

```typescript
// presupuesto.model.ts

export interface LineaPresupuesto {
  codigo: string;
  descripcion: string;
  unidades: number;         // D
  medicion: number;         // E
  subtotal: number;         // F = D * E
  costeUnitario: number;    // G
  costeTotal: number;       // J = round(F * G, 2)
  coeficienteK: number;     // K
  ventaUnitaria: number;    // L = round(G * K, 2)
  totalVenta: number;       // M = round(F * L, 2)
}

export interface CapituloPresupuesto {
  codigo: string;              // "C01"
  nombre: string;
  lineas: LineaPresupuesto[];
  totalCoste: number;          // sum(J)
  totalVenta: number;          // sum(M)
}

export interface CostesIndirectos {
  // No Proporcionales
  personal: ConceptoCI[];
  maquinaria: ConceptoCI[];
  instalaciones: ConceptoCI[];
  gastosVarios: ConceptoCI[];
  totalCINoProporcional: number;

  // Proporcionales (% sobre CD + CI_no_prop)
  seguros_pct: number;          // 0.0006
  controlCalidad_pct: number;   // 0.002
  avales_pct: number;           // 0.0005
  ingenieria_pct: number;       // 0.0005
  proyecto_pct: number;         // 0
  estructura_pct: number;       // 0.06
  publicidad_pct: number;       // 0.0001
  licenciaObras_pct: number;    // 0
  rematesLimpieza_pct: number;  // 0.001
  exitoAdjudicacion_pct: number;// 0
  totalCIProporcional: number;
}

export interface ConceptoCI {
  concepto: string;
  numero: number;
  costeMensual: number;
  meses: number;
  total: number;  // n * coste * meses
}

export interface PresupuestoCompleto {
  id: string;
  proyecto: MedicionesProyecto;
  capitulos: CapituloPresupuesto[];
  costesIndirectos: CostesIndirectos;

  totalEjecucionMaterial: number;   // sum(capitulos.totalVenta)
  horasIngenieria: number;          // 5% de Total Ej. Material
  totalPEM: number;                 // Total Ej. Material * 1.05

  ggbi: number;                     // 19% de PEM
  imprevistos: number;              // 5% de PEM
  totalContrata: number;            // PEM + ggbi + imprevistos

  euroPorM2: number;
  euroPorPlaza: number;
}
```

---

## 5. Lógica del motor de cálculo

### Fórmulas derivadas de mediciones

A partir de los inputs, se calculan automáticamente:

```
pilotesTotales       = 2*(ladoCorto + ladoLargo) - 4 + pilotesCentrales
superficieTotal_m2   = superficiePB + superficieP1 + superficieP2
plazasTotales        = plazasPB + plazasP1 + plazasP2
pilaresTotales       = pilaresPB + pilaresP1

perimetroTotal       = perimetroPB + perimetroP1 + perimetroP2 + (numRampas * anchoRampa * longitudRampa) // con factor 1.1

barandilla_ml        = tramosEscalera * 16
tramex_m2            = 5 * tramosEscalera
junta_dilatacion     = rejilla (por defecto)

canalones_ml         = junta_dilatacion * 2 * 1     // *2 si a dos aguas
bajantes_ml          = vierteaguasPilares * 2 * 2 * 3.2

cuantiaAcero_kg      = superficieTotal * repercusionAceroKgM2

cargadoresElec       = round(plazasTotales / 40)
plazasPMR            = redondearArriba(plazasTotales / 33)

volumenExcavacion_m3 = superficiePB * profundidadExcavacion
```

### Aplicación de costes por partida

Para cada partida del catálogo, se calcula contra las mediciones correspondientes:

```typescript
subtotal       = uds * medicion
costeTotal     = round(subtotal * costeUnitario, 2)
K              = obtenerCoeficienteK(partida)  // 1.12 por defecto según tipo
ventaUnitaria  = round(costeUnitario * K, 2)
totalVenta     = round(subtotal * ventaUnitaria, 2)
```

### Totales

```
totalCosteCapitulo  = sum(partidas.costeTotal)
totalVentaCapitulo  = sum(partidas.totalVenta)

totalEjecucionMaterial = sum(capitulos.totalVenta)
totalPEM = totalEjecucionMaterial * (1 + horasIngenieria_pct)  // 1.05

ggbi = totalPEM * 0.19
imprevistos = totalPEM * 0.05
totalContrata = totalPEM + ggbi + imprevistos

euroPorM2    = totalContrata / superficieTotal_m2
euroPorPlaza = totalContrata / plazasTotales
```

### Costes Indirectos

```
totalCINoProp = sum(personal.total) + sum(maquinaria.total) +
                sum(instalaciones.total) + sum(gastosVarios.total)

base = totalCosteDirecto + totalCINoProp
totalCIProp = sum(base * pct) para cada % proporcional

totalCI = totalCINoProp + totalCIProp
```

---

## 6. Catálogo de costes — valores iniciales

(Extraídos del Excel real de la empresa. Valores como ejemplo, configurables desde la app)

| Código | Capítulo | Ud | Descripción | Coste unit |
|--------|----------|-----|-------------|-----------|
| 01.01 | C01 | ud | Desmontaje marquesinas | 80 |
| 01.02 | C01 | M2 | Demolición asfalto 10cm | 7 |
| 01.03 | C01 | M3 | Desbroce y limpieza | 6.5 |
| 01.04 | C01 | M3 | Excavación desmonte | 8.5 |
| 01.05 | C01 | M3 | Transporte a vertedero | 9 |
| 01.06 | C01 | M3 | Excavación Zapatas | 27 |
| 01.07 | C01 | M3 | Hormigón limpieza | 88 |
| 01.08 | C01 | M3 | Hormigón armado Zapatas | 525 |
| 01.09 | C01 | M3 | Transporte Gestión Residuos | 16 |
| 01.10 | C01 | M3 | Gestión residuos asfalto | 40.8 |
| 01.11 | C01 | UD | Remate y rellenos base pilar | 45.1 |
| 02.01 | C02 | UD | Plantilla | 89.84 |
| 02.02 | C02 | UD | Mortero | 31.35 |
| 02.04 | C02 | KG | Acero en Pilares y vigas C4H+R45 | 3.231 |
| 02.05 | C02 | UD | Escalera (Galva) | 9664.16 |
| 02.06 | C02 | ML | Barandilla escalera | 212.1 |
| 02.07 | C02 | KG | Incremento por gálibo | 3.47 |
| 03.01 | C03 | M2 | Suministro Losa Forjado | 42 |
| 03.02 | C03 | M2 | Montaje Losa Forjado | 16.23 |
| 03.03 | C03 | M2 | Sellado Losa Forjado | 8.5 |
| 03.04 | C03 | M2 | Suministro Losa fachada | 93.64 |
| 03.05 | C03 | M2 | Montaje Losa fachada | 46.46 |
| 03.06 | C03 | ML | Bionda | 133.38 |
| 03.07 | C03 | ML | Canalón pisable tramex | 286.37 |
| 03.08 | C03 | ML | Vierteaguas canalizador | 22.73 |
| 03.09 | C03 | ML | Junta de dilatación | 137.01 |
| 04.01 | C04 | ML | Canalón Aluminio | 124.94 |
| 04.02 | C04 | ML | Bajante PVC | 85.12 |
| 05.01 | C05 | M2 | Instalación eléctrica + iluminación | (ratio) |
| 05.04 | C05 | UD | Baños, núcleos y aseos | 38373.29 |
| 05.05 | C05 | UD | Centro Transformación 1.280kVA c/caseta | 130000 |
| 05.08 | C05 | UD | Pararayos | 7000 |
| 06.01 | C06 | M2 | Señalización y pintura | 3.5 |
| 07.01 | C07 | M2 | Reposición servicios y canalizaciones | 15 |
| 07.02 | C07 | M2 | Saneamiento y drenaje parcela | 4 |
| 07.03 | C07 | UD | Foso ascensor | 1800 |
| 08.01 | C08 | M2 | Asfaltado Planta Completa (6CM) | (ratio) |
| 08.02 | C08 | M2 | Marquesinas longitudinales | (25 kg/m²) |
| 08.03 | C08 | M2 | Marquesinas tipo estándar | (25 kg/m²) |
| 09.01 | C09 | UD | Ascensor 2 paradas | 22000 |
| 09.02 | C09 | M2 | Panel sandwich/ceramiento | 45 |
| 09.03 | C09 | KG | Estructura | 6 |
| 10.01 | C10 | % | Contingencias (1%) | 0.01 |
| 11.01 | C11 | UD | Redacción Proyecto + CSS + DEO | 50000 |
| 11.02 | C11 | UD | Estudio Geotécnico | 4500 |
| 11.03 | C11 | UD | Levantamiento Topográfico | 1.2 × m² |
| 11.04 | C11 | % | Seguridad y Salud (1.5%) | 0.015 |
| 11.05 | C11 | % | Gestión de Residuos (1%) | 0.01 |
| 11.06 | C11 | % | Faseados y operatividad (2%) | 0.02 |
| 11.07 | C11 | % | Horas Ingeniería (5%) | 0.05 |

Se guardará como `catalogo-costes.json` en assets y se podrá editar desde la app.

---

## 7. Caso de validación

**Proyecto "Aparcamiento Segovia 2600m² PB+1 - Febrero 2026"** — inputs reales:

- Superficie PB: 2600 m², P1: 2600 m²
- Plazas: PB 92, P1 91
- Perímetro P1: 210 m
- Pilares PB: 90
- Plazo: 4 meses
- Estructura: C4H+R30

**Resultado esperado**:
- Total Ejecución Material: **~1.330.000 €**
- Total PEM: **~1.396.277 €**
- Total Contrata (PEM × 1.24): **~1.817.953 €**
- €/plaza: **~10.213 €**

Si la app da estos números con tolerancia del 1%, el motor es correcto.

---

## 8. Orden de desarrollo sugerido

**Paso 1 — Scaffolding**
```bash
ionic start app-presupuestos blank --type=angular --standalone
cd app-presupuestos
npm install exceljs jspdf idb
```

**Paso 2 — Motor de cálculo puro (sin UI)**
Crear `calculo-presupuesto.service.ts` con todas las fórmulas del apartado 5. Escribir tests con Jasmine/Karma contra el caso de Segovia. No tocar UI hasta que los tests pasen.

**Paso 3 — Catálogo de costes**
Volcar el Excel a `catalogo-costes.json`. Crear `CatalogoCostesService` que lo cargue y permita modificar valores desde la UI.

**Paso 4 — UI por páginas**
- `home` → lista de proyectos guardados en IndexedDB
- `proyecto-nuevo` → datos básicos
- `mediciones` → wizard con los campos de MedicionesProyecto
- `costes-indirectos` → tablas editables
- `resultado` → presupuesto calculado

**Paso 5 — Persistencia**
`StorageService` con `idb` para guardar/cargar proyectos. Una clave por proyecto, un listado global.

**Paso 6 — Exportación**
`PdfExportService` que genera el PDF de oferta (similar a la hoja OFERTA del Excel).
`ExcelExportService` que genera un `.xlsx` parecido al formato original.

---

## 9. Convenciones de código

- **TypeScript strict mode**.
- Componentes **standalone** (Angular 17+).
- **Reactive Forms** en todos los formularios.
- Todos los cálculos monetarios con dos decimales, usando `Math.round(x * 100) / 100` (no Number.toFixed que convierte a string).
- Separar **lógica pura** (servicios) de **presentación** (components). El motor de cálculo no debe importar nada de Angular/Ionic — debe ser testeable en aislamiento.

---

## 10. Primera tarea para Claude

Crea el proyecto Ionic con la estructura del apartado 3. Define las interfaces del apartado 4 en `core/models/`. Implementa `CalculoPresupuestoService` en `core/services/` con las fórmulas del apartado 5. Escribe tests unitarios que validen el caso del apartado 7 (Aparcamiento Segovia). No toques la UI todavía: quiero que primero el motor calcule correctamente los 1.396.277 € de PEM.
