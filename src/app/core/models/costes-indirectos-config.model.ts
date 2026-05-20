import {
  ConceptoCI,
  CostesIndirectos,
} from './presupuesto.model';

export interface ConceptoCIEditable {
  id: string;
  concepto: string;
  activo: boolean;
  numero: number;
  costeMensual: number;
  meses: number;
}

export type PersonalCI = ConceptoCIEditable;
export type MaquinariaCI = ConceptoCIEditable;

export interface CostesIndirectosConfig {
  personal: PersonalCI[];
  maquinaria: MaquinariaCI[];
  instalaciones: PersonalCI[];
  gastosVarios: PersonalCI[];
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
}

export function generarCIporDefecto(
  plazoMeses: number,
): CostesIndirectosConfig {
  const m = plazoMeses;
  return {
    personal: [
      { id: 'jefe-obra',         concepto: 'Jefe de Obra',                  activo: true,  numero: 1, costeMensual: 7000, meses: m },
      { id: 'jefe-produccion',   concepto: 'Jefe de Producción',            activo: false, numero: 0, costeMensual: 7000, meses: m },
      { id: 'resp-ot',           concepto: 'Resp. OT',                      activo: false, numero: 0, costeMensual: 7000, meses: m },
      { id: 'topografo',         concepto: 'Topógrafo',                     activo: true,  numero: 1, costeMensual: 3500, meses: 1 },
      { id: 'encargado',         concepto: 'Encargado',                     activo: true,  numero: 1, costeMensual: 6000, meses: m },
      { id: 'resp-sys-calidad',  concepto: 'Responsable SyS y Calidad',     activo: true,  numero: 1, costeMensual: 1000, meses: m },
      { id: 'peon-prev',         concepto: 'Peón Recurso Preventivo',       activo: false, numero: 0, costeMensual: 3500, meses: m },
      { id: 'peon-senalizacion', concepto: 'Peones Señalización',           activo: true,  numero: 1, costeMensual: 3500, meses: m },
      { id: 'administrativo',    concepto: 'Administrativo',                activo: true,  numero: 1, costeMensual: 1500, meses: m },
    ],
    maquinaria: [
      { id: 'vehiculo',          concepto: 'Vehículo propiedad',            activo: true,  numero: 1, costeMensual: 320,   meses: m },
      { id: 'furgoneta',         concepto: 'Furgoneta',                     activo: true,  numero: 1, costeMensual: 250,   meses: m },
      { id: 'mixta',             concepto: 'Mixta',                         activo: false, numero: 0, costeMensual: 4230,  meses: m },
      { id: 'camion-grua',       concepto: 'Camión grúa',                   activo: false, numero: 0, costeMensual: 4200,  meses: m },
      { id: 'dumper',            concepto: 'Dumper',                        activo: false, numero: 0, costeMensual: 390,   meses: m },
      { id: 'ap-topografo',      concepto: 'Ap. Topógrafo',                 activo: false, numero: 0, costeMensual: 180,   meses: m },
      { id: 'ordenador',         concepto: 'Ordenador',                     activo: false, numero: 0, costeMensual: 42,    meses: m },
      { id: 'andamios',          concepto: 'Andamios',                      activo: true,  numero: 1, costeMensual: 1000,  meses: m },
      { id: 'grua-torre',        concepto: 'Grúa torre',                    activo: false, numero: 0, costeMensual: 1300,  meses: m },
      { id: 'grupo-electrogeno', concepto: 'Grupo electrógeno',             activo: true,  numero: 2, costeMensual: 500,   meses: 2 },
      { id: 'grua-80tn',         concepto: 'Grúa 80 tn',                    activo: false, numero: 0, costeMensual: 18000, meses: m },
    ],
    instalaciones: [
      { id: 'caseta',            concepto: 'Caseta',                        activo: true,  numero: 1, costeMensual: 175,  meses: m },
      { id: 'almacenes',         concepto: 'Almacenes/Barracones',          activo: true,  numero: 1, costeMensual: 175,  meses: m },
      { id: 'aseos-obra',        concepto: 'Aseos obra',                    activo: true,  numero: 1, costeMensual: 200,  meses: m },
      { id: 'accesos',           concepto: 'Accesos',                       activo: true,  numero: 1, costeMensual: 300,  meses: m },
      { id: 'vallas',            concepto: 'Vallas',                        activo: true,  numero: 1, costeMensual: 600,  meses: m },
      { id: 'inst-prov',         concepto: 'Instalaciones Prov. Obra',      activo: true,  numero: 1, costeMensual: 1500, meses: m },
      { id: 'implantacion',      concepto: 'Implantación casetas',          activo: true,  numero: 3, costeMensual: 450,  meses: 1 },
      { id: 'protec-colect',     concepto: 'Protecciones colect.',          activo: true,  numero: 1, costeMensual: 400,  meses: m },
    ],
    gastosVarios: [
      { id: 'agua',              concepto: 'Consumos de agua',              activo: true,  numero: 1, costeMensual: 60,   meses: m },
      { id: 'luz',               concepto: 'Consumos de luz',               activo: true,  numero: 1, costeMensual: 600,  meses: m },
      { id: 'telefonos',         concepto: 'Consumos teléfonos',            activo: true,  numero: 1, costeMensual: 140,  meses: m },
      { id: 'combustible',       concepto: 'Combustible/Lubricante',        activo: true,  numero: 4, costeMensual: 100,  meses: m },
      { id: 'atenciones',        concepto: 'Atenciones clientes',           activo: false, numero: 0, costeMensual: 100,  meses: m },
      { id: 'cuadro-obra',       concepto: 'Cuadro de obra',                activo: true,  numero: 1, costeMensual: 3500, meses: 1 },
    ],
    seguros_pct:            0.0006,
    controlCalidad_pct:     0.002,
    avales_pct:             0.0005,
    ingenieria_pct:         0.0005,
    proyecto_pct:           0,
    estructura_pct:         0.06,
    publicidad_pct:         0.0001,
    licenciaObras_pct:      0,
    rematesLimpieza_pct:    0.001,
    exitoAdjudicacion_pct:  0,
  };
}

/**
 * Convierte la config editable al tipo que consume el motor de cálculo.
 * Filtra los conceptos inactivos.
 */
export function configACostesIndirectos(
  config: CostesIndirectosConfig,
): CostesIndirectos {
  const map = (lista: ConceptoCIEditable[]): ConceptoCI[] =>
    lista
      .filter((c) => c.activo)
      .map((c) => ({
        concepto: c.concepto,
        numero: c.numero,
        costeMensual: c.costeMensual,
        meses: c.meses,
        total: 0,
      }));
  return {
    personal:           map(config.personal),
    maquinaria:         map(config.maquinaria),
    instalaciones:      map(config.instalaciones),
    gastosVarios:       map(config.gastosVarios),
    totalCINoProporcional: 0,
    seguros_pct:            config.seguros_pct,
    controlCalidad_pct:     config.controlCalidad_pct,
    avales_pct:             config.avales_pct,
    ingenieria_pct:         config.ingenieria_pct,
    proyecto_pct:           config.proyecto_pct,
    estructura_pct:         config.estructura_pct,
    publicidad_pct:         config.publicidad_pct,
    licenciaObras_pct:      config.licenciaObras_pct,
    rematesLimpieza_pct:    config.rematesLimpieza_pct,
    exitoAdjudicacion_pct:  config.exitoAdjudicacion_pct,
    totalCIProporcional: 0,
  };
}
