export type TipoRejilla = '7.5' | '4-8-4' | '4-7-4';

export interface MedicionesProyecto {
  // Datos generales
  nombre: string;
  cliente: string;
  fecha: Date;
  plazoMeses: number;
  tipoAmbiente: 'C1' | 'C2' | 'C3' | 'C4H' | 'C5-I' | 'C5-M';
  resistenciaFuego: 'R30' | 'R45' | 'R60' | 'R90';

  // Superficies
  tipoRejilla: TipoRejilla;
  ancho_m: number;
  largo_m: number;
  superficiePB_m2: number;
  superficieP1_m2: number;
  superficieP2_m2: number;
  plazasPB: number;
  plazasP1: number;
  plazasP2: number;

  // Perímetro (según planos)
  perimetroPB_m: number;
  perimetroP1_m: number;
  perimetroP2_m: number;
  numRampas: number;
  anchoRampa_m: number;
  longitudRampa_m: number;

  // Pilotes
  pilotesLadoCorto: number;
  pilotesLadoLargo: number;
  pilotesPerimetrales: number;
  pilotesCentrales: number;

  // Pilares
  pilaresPB: number;
  pilaresP1: number;

  // Varios
  tramosEscalera: number;
  biondas: number;
  tramexEscaleras: number;
  vierteaguasPilares: number;
  juntaDilatacion_m: number;

  // Drenaje (inputs manuales, no derivados)
  tipoAguas: '1agua' | '2aguas';
  canalones_ml: number;
  bajantes_ml: number;

  // Estructura
  repercusionAceroKgM2: number;
  alturaPlanta_m: number;

  // Excavaciones
  tieneExcavacion: boolean;
  profundidadExcavacion_m: number;

  // Marquesinas
  tieneMarquesinas: boolean;
  marquesinas_m2: number;

  // Instalaciones opcionales (activas por defecto)
  tieneInstalacionElectrica: boolean; // 05.01 — €/m²
  tienePCI: boolean;                  // 05.02 — €/m²
  tieneCentroTransformacion: boolean; // 05.05 — 130.000 €
  tieneAnios: boolean;                // 05.04 — 38.373 € (baños/núcleos)
  tienePararrayos: boolean;           // 05.08 — 7.000 €
  tieneAscensor: boolean;             // 09.01 — 22.000 €
  tieneRedaccionProyecto: boolean;    // 11.01 — 50.000 €
  tieneEstudioGeotecnico: boolean;    // 11.02 — 4.500 €

  // Precios editables de cada instalación opcional (sobreescriben el catálogo)
  precioInstalacionElectrica: number; // 05.01 — €/m²
  precioPCI: number;                  // 05.02 — €/m²
  precioCentroTransformacion: number; // 05.05
  precioAnios: number;                // 05.04
  precioPararrayos: number;           // 05.08
  precioAscensor: number;             // 09.01
  precioRedaccionProyecto: number;    // 11.01
  precioEstudioGeotecnico: number;    // 11.02
}
