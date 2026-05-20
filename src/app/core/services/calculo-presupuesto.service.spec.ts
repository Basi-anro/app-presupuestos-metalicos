import { MedicionesProyecto } from '../models/mediciones.model';
import { CalculoPresupuestoService } from './calculo-presupuesto.service';

/**
 * Caso de validación oficial: Aparcamiento Segovia (apartado 7 del spec).
 * PB+1, 2600 m² por planta, plazo 4 meses, estructura C4H+R30.
 */
function medicionesSegovia(): MedicionesProyecto {
  return {
    nombre: 'Aparcamiento Segovia',
    cliente: '',
    fecha: new Date('2026-02-23'),
    plazoMeses: 4,
    tipoAmbiente: 'C4H',
    resistenciaFuego: 'R30',

    tipoRejilla: '7.5',
    ancho_m: 40,
    largo_m: 65,
    superficiePB_m2: 2600,
    superficieP1_m2: 2600,
    superficieP2_m2: 0,
    plazasPB: 92,
    plazasP1: 91,
    plazasP2: 0,

    perimetroPB_m: 0,
    perimetroP1_m: 210,
    perimetroP2_m: 0,
    numRampas: 2,
    anchoRampa_m: 5,
    longitudRampa_m: 22.5,

    pilotesLadoCorto: 9,
    pilotesLadoLargo: 10,
    pilotesPerimetrales: 34,
    pilotesCentrales: 56,

    pilaresPB: 90,
    pilaresP1: 0,

    tramosEscalera: 2,
    biondas: 45,
    tramexEscaleras: 10,
    vierteaguasPilares: 18,
    juntaDilatacion_m: 40,

    tipoAguas: '2aguas',
    canalones_ml: 80,
    bajantes_ml: 115.2,

    repercusionAceroKgM2: 50,
    alturaPlanta_m: 3.2,

    tieneExcavacion: true,
    profundidadExcavacion_m: 1.5,

    tieneMarquesinas: false,
    marquesinas_m2: 0,

    tieneInstalacionElectrica: true,
    tienePCI: true,
    tieneCentroTransformacion: true,
    tieneAnios: true,
    tienePararrayos: true,
    tieneAscensor: true,
    tieneRedaccionProyecto: true,
    tieneEstudioGeotecnico: true,

    precioInstalacionElectrica: 24,
    precioPCI: 12,
    precioCentroTransformacion: 130000,
    precioAnios: 38373.29,
    precioPararrayos: 7000,
    precioAscensor: 22000,
    precioRedaccionProyecto: 50000,
    precioEstudioGeotecnico: 4500,
  };
}

describe('CalculoPresupuestoService — Nivel 1: mediciones derivadas (caso Segovia)', () => {
  let svc: CalculoPresupuestoService;
  let m: MedicionesProyecto;

  beforeEach(() => {
    svc = new CalculoPresupuestoService();
    m = medicionesSegovia();
  });

  it('superficieTotal_m2 = 5200 (2600 + 2600 + 0)', () => {
    expect(svc.superficieTotal_m2(m)).toBe(5200);
  });

  it('plazasTotalesCalculadas = 183 (92 + 91 + 0)', () => {
    expect(svc.plazasTotalesCalculadas(m)).toBe(183);
  });

  it('pilaresTotales = 90 (90 + 0)', () => {
    expect(svc.pilaresTotales(m)).toBe(90);
  });

  it('pilotesTotales = 90 (malla 9 × 10)', () => {
    expect(svc.pilotesTotales(m)).toBe(90);
  });

  it('pilotesPerimetrales = 34 (2*(9+10) - 4)', () => {
    expect(svc.pilotesPerimetrales(m)).toBe(34);
  });

  it('pilotesCentrales = 56 (90 - 34)', () => {
    expect(svc.pilotesCentrales(m)).toBe(56);
  });

  it('perimetroTotal_m = 242 ((0 + 210 + 0 + 2*5) * 1.1)', () => {
    expect(svc.perimetroTotal_m(m)).toBeCloseTo(242, 2);
  });

  it('barandilla_ml = 32 (2 tramos * 16)', () => {
    expect(svc.barandilla_ml(m)).toBe(32);
  });

  it('tramex_m2 = 10 (5 * 2 tramos)', () => {
    expect(svc.tramex_m2(m)).toBe(10);
  });

  it('cuantiaAcero_kg = 260000 (5200 * 50)', () => {
    expect(svc.cuantiaAcero_kg(m)).toBe(260000);
  });

  it('cargadoresElec = 5 (round(183 / 40))', () => {
    expect(svc.cargadoresElec(m)).toBe(5);
  });

  it('plazasPMR = 6 (ceil(183 / 33))', () => {
    expect(svc.plazasPMR(m)).toBe(6);
  });

  it('volumenExcavacion_m3 = 3900 (2600 * 1.5)', () => {
    expect(svc.volumenExcavacion_m3(m)).toBe(3900);
  });
});
