import { CalculoPresupuestoService } from '../../core/services/calculo-presupuesto.service';
import {
  CapituloPresupuesto,
  LineaPresupuesto,
} from '../../core/models/presupuesto.model';
import { CatalogoCostes } from '../../core/models/costes.model';
import { MedicionesProyecto } from '../../core/models/mediciones.model';

const NOMBRES_CAPITULO: Record<string, string> = {
  C01: 'Cimentación',
  C02: 'Estructura metálica',
  C03: 'Forjados',
  C04: 'Drenaje',
  C05: 'Instalaciones',
  C06: 'Señalización',
  C07: 'Urbanización',
  C08: 'Pavimentación y marquesinas',
  C09: 'Equipos especiales',
  C10: 'Imprevistos',
  C11: 'Servicios profesionales',
};

/**
 * Mapping codigoPartida → medición a aplicar.
 *
 * TODO: las partidas de unidad "%" (10.01, 11.04-11.07) NO se mapean.
 * Las informativas (11.07) las cubre el motor vía horasIngenieria_porcentaje.
 * Las restantes (contingencias, S+S, residuos, faseados) habrá que aplicarlas
 * sobre el Total Ejecución Material en un paso posterior — la diferencia con
 * el Excel queda en torno al 4-5 % mientras tanto.
 */
export function construirMapping(
  m: MedicionesProyecto,
  motor: CalculoPresupuestoService,
): Record<string, number> {
  const sup = motor.superficieTotal_m2(m);
  const supSuperiores = m.superficieP1_m2 + m.superficieP2_m2;
  const pilares = motor.pilaresTotales(m);
  const desbroce = m.tieneExcavacion
    ? Math.max(0, m.superficiePB_m2 * (m.profundidadExcavacion_m - 1.3))
    : 0;
  const excavDesmonte = m.tieneExcavacion
    ? Math.max(0, m.superficiePB_m2 * (m.profundidadExcavacion_m - 0.2))
    : 0;
  const volExcav = m.tieneExcavacion ? motor.volumenExcavacion_m3(m) : 0;
  const cuantia = motor.cuantiaAcero_kg(m);
  const baranda = motor.barandilla_ml(m);
  const tramexEsc = motor.tramex_m2(m);
  const perimT = motor.perimetroTotal_m(m);

  return {
    '01.01': m.tieneMarquesinas ? m.marquesinas_m2 : 0,
    '01.02': m.superficiePB_m2,
    '01.03': desbroce,
    '01.04': excavDesmonte,
    '01.05': volExcav,
    '01.06': m.tieneExcavacion ? pilares * 2 * 2 * 0.7 : 0,
    '01.07': m.tieneExcavacion ? pilares * 2 * 2 * 0.1 : 0,
    '01.08': m.tieneExcavacion ? pilares * 2 * 2 * 0.6 : 0,
    '01.11': pilares,

    '02.01': pilares,
    '02.02': pilares,
    '02.03': m.resistenciaFuego === 'R30' ? cuantia : 0,
    '02.04': m.resistenciaFuego !== 'R30' ? cuantia : 0,
    '02.05': m.tramosEscalera,
    '02.06': baranda,

    '03.01': supSuperiores,
    '03.02': supSuperiores,
    '03.03': supSuperiores,
    '03.04': perimT * 1,
    '03.05': perimT * 1,
    '03.06': m.biondas,
    '03.07': tramexEsc,
    '03.08': m.vierteaguasPilares,
    '03.09': m.juntaDilatacion_m,

    '04.01': m.canalones_ml,
    '04.02': m.bajantes_ml,

    '05.01': m.tieneInstalacionElectrica ? sup : 0,
    '05.02': m.tienePCI ? sup : 0,
    '05.03': sup,
    '05.04': m.tieneAnios ? 1 : 0,
    '05.05': m.tieneCentroTransformacion ? 1 : 0,
    '05.06': 0,
    '05.07': sup,
    '05.08': m.tienePararrayos ? 1 : 0,

    '06.01': sup,

    '07.01': sup,
    '07.02': sup,
    '07.03': 1,

    '08.01': m.superficiePB_m2,
    '08.02': m.tieneMarquesinas ? m.marquesinas_m2 * 0.5 : 0,
    '08.03': m.tieneMarquesinas ? m.marquesinas_m2 * 0.5 : 0,

    '09.01': m.tieneAscensor ? 1 : 0,
    '09.02': perimT * 1,
    '09.03': 2500,

    '11.01': m.tieneRedaccionProyecto ? 1 : 0,
    '11.02': m.tieneEstudioGeotecnico ? 1 : 0,
    '11.03': 1,
  };
}

const PRECIOS_INSTALACIONES_OVERRIDE: Record<
  string,
  keyof MedicionesProyecto
> = {
  '05.01': 'precioInstalacionElectrica',
  '05.02': 'precioPCI',
  '05.05': 'precioCentroTransformacion',
  '05.04': 'precioAnios',
  '05.08': 'precioPararrayos',
  '09.01': 'precioAscensor',
  '11.01': 'precioRedaccionProyecto',
  '11.02': 'precioEstudioGeotecnico',
};

export function construirCapitulos(
  mediciones: MedicionesProyecto,
  catalogo: CatalogoCostes,
  motor: CalculoPresupuestoService,
): CapituloPresupuesto[] {
  const mapping = construirMapping(mediciones, motor);
  const lineasPorCapitulo = new Map<string, LineaPresupuesto[]>();

  for (const partida of catalogo.partidas) {
    if (partida.unidad === '%') {
      // Las % las maneja el motor (5 % horasIngenieria) o quedan pendientes.
      continue;
    }
    const medicion = mapping[partida.codigo];
    if (medicion === undefined) {
      console.warn(
        `[mapping-mediciones] partida ${partida.codigo} sin mapping, se omite.`,
      );
      continue;
    }

    const overrideKey = PRECIOS_INSTALACIONES_OVERRIDE[partida.codigo];
    const partidaEfectiva =
      overrideKey && typeof mediciones[overrideKey] === 'number'
        ? { ...partida, costeUnitario: mediciones[overrideKey] as number }
        : partida;

    const linea = motor.calcularLinea(partidaEfectiva, 1, medicion, catalogo);
    if (!lineasPorCapitulo.has(partida.capitulo)) {
      lineasPorCapitulo.set(partida.capitulo, []);
    }
    lineasPorCapitulo.get(partida.capitulo)!.push(linea);
  }

  return Array.from(lineasPorCapitulo.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([codigo, lineas]) => ({
      codigo,
      nombre: NOMBRES_CAPITULO[codigo] ?? codigo,
      lineas,
      totalCoste: 0,
      totalVenta: 0,
    }));
}
