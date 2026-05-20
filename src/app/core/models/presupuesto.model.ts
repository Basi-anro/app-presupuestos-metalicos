import { MedicionesProyecto } from './mediciones.model';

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
  codigo: string;              // "C01", "C02"...
  nombre: string;
  lineas: LineaPresupuesto[];
  totalCoste: number;          // sum(lineas.costeTotal)
  totalVenta: number;          // sum(lineas.totalVenta)
}

export interface ConceptoCI {
  concepto: string;
  numero: number;
  costeMensual: number;
  meses: number;
  total: number;               // numero * costeMensual * meses
}

export interface CostesIndirectos {
  // No proporcionales
  personal: ConceptoCI[];
  maquinaria: ConceptoCI[];
  instalaciones: ConceptoCI[];
  gastosVarios: ConceptoCI[];
  totalCINoProporcional: number;

  // Proporcionales (% sobre CD + CI_no_prop)
  seguros_pct: number;
  controlCalidad_pct: number;
  avales_pct: number;
  ingenieria_pct: number;
  proyecto_pct: number;
  estructura_pct: number;
  publicidad_pct: number;
  licenciaObras_pct: number;
  rematesLimpieza_pct: number;
  exitoAdjudicacion_pct: number;
  totalCIProporcional: number;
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
