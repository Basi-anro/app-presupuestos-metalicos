import { GrupoGeometrico } from '../models/dxf.model';
import { MedicionesProyecto } from '../models/mediciones.model';

export type ElementoAsignado =
  | 'pilares'
  | 'plazas_pb'
  | 'plazas_p1'
  | 'escaleras'
  | 'barandilla'
  | 'rampas'
  | 'perimetro'
  | 'superficie_pb'
  | 'sin_clasificar'
  | 'ignorar';

export type Confianza = 'alta' | 'media' | 'baja' | 'ignorar';

export interface ClasificacionSugerida {
  grupo: GrupoGeometrico;
  elementoSugerido: ElementoAsignado;
  medicionSugerida: number;
  confianza: Confianza;
  editada: boolean;
}

export interface ElementoImportado {
  elemento: ElementoAsignado;
  etiqueta: string;
  valor: number;
  icono: string;
}

/**
 * Regla por nombre de capa (case-insensitive). La medición se deja tal cual
 * viene del DXF; NO dividimos entre 1000 porque hay planos en metros y planos
 * en mm — el usuario lo ajusta si hace falta.
 */
export function clasificarAutomaticamente(
  grupos: GrupoGeometrico[],
): ClasificacionSugerida[] {
  return grupos.map((grupo) => clasificarGrupo(grupo));
}

function clasificarGrupo(grupo: GrupoGeometrico): ClasificacionSugerida {
  const capa = (grupo.capa ?? '').toUpperCase();
  const longitud = grupo.longitud ?? 0;

  // Contorno / perímetro exterior — mismas keywords que el motor DXF.
  if (
    capa.includes('CONTORNO') ||
    capa.includes('CONSTRUCCION') ||
    capa.includes('CONSTRUCCIÓN') ||
    capa.includes('PERIMETRO') ||
    capa.includes('PERÍMETRO') ||
    capa.includes('PERIMETER') ||
    capa.includes('OUTLINE') ||
    capa.includes('BOUNDARY') ||
    capa.includes('EXTERIOR') ||
    capa.includes('FACHADA') ||
    capa.includes('ENVOLVENTE') ||
    capa.includes('EDIFICIO') ||
    capa.includes('NAVE')
  ) {
    return sugerencia(grupo, 'perimetro', longitud, 'alta');
  }

  // Resto de positivas
  if (
    capa.includes('PILAR') ||
    capa.includes('COLUMNA') ||
    capa.includes('COLUMN')
  ) {
    return sugerencia(grupo, 'pilares', grupo.cantidad, 'alta');
  }
  if (capa.includes('PLAZA')) {
    return sugerencia(grupo, 'plazas_pb', grupo.cantidad, 'alta');
  }
  if (capa.includes('ESCALER')) {
    return sugerencia(grupo, 'escaleras', grupo.cantidad, 'alta');
  }
  if (capa.includes('BARANDILLA')) {
    return sugerencia(grupo, 'barandilla', longitud, 'alta');
  }
  if (capa.includes('RAMPA')) {
    return sugerencia(grupo, 'rampas', grupo.cantidad, 'alta');
  }

  // Ignorar
  if (
    capa.includes('COCHE') ||
    capa.includes('CAR') ||
    capa.includes('VEHICULO') ||
    capa.includes('VEHÍCULO')
  ) {
    return sugerencia(grupo, 'ignorar', 0, 'ignorar');
  }
  if (capa.includes('COTA') || capa.includes('ACOTA')) {
    return sugerencia(grupo, 'ignorar', 0, 'ignorar');
  }
  if (capa.includes('VIAL') || capa.includes('MARCA')) {
    return sugerencia(grupo, 'ignorar', 0, 'ignorar');
  }

  return sugerencia(grupo, 'sin_clasificar', grupo.cantidad, 'baja');
}

function sugerencia(
  grupo: GrupoGeometrico,
  elemento: ElementoAsignado,
  medicion: number,
  confianza: Confianza,
): ClasificacionSugerida {
  return {
    grupo,
    elementoSugerido: elemento,
    medicionSugerida: medicion,
    confianza,
    editada: false,
  };
}

/**
 * Vuelca las clasificaciones sobre una copia de las mediciones base.
 * Los campos no cubiertos por la clasificación conservan el valor previo.
 */
export function aplicarClasificacion(
  clasificaciones: ClasificacionSugerida[],
  base: MedicionesProyecto,
): MedicionesProyecto {
  const m: MedicionesProyecto = { ...base };
  for (const c of clasificaciones) {
    const v = c.medicionSugerida;
    switch (c.elementoSugerido) {
      case 'pilares':
        m.pilaresPB = v;
        break;
      case 'plazas_pb':
        m.plazasPB = v;
        break;
      case 'plazas_p1':
        m.plazasP1 = v;
        break;
      case 'escaleras':
        m.tramosEscalera = v;
        break;
      case 'perimetro':
        m.perimetroP1_m = v;
        break;
      case 'rampas':
        m.numRampas = v;
        break;
      case 'superficie_pb':
        m.superficiePB_m2 = v;
        break;
    }
  }
  return m;
}

/**
 * Devuelve los elementos detectados (positivos y editados) con etiqueta
 * humana para la card informativa de /mediciones.
 */
export function resumenImportacion(
  clasificaciones: ClasificacionSugerida[],
): ElementoImportado[] {
  const out: ElementoImportado[] = [];
  for (const c of clasificaciones) {
    if (c.elementoSugerido === 'ignorar' || c.elementoSugerido === 'sin_clasificar') {
      continue;
    }
    out.push({
      elemento: c.elementoSugerido,
      etiqueta: etiquetaDe(c.elementoSugerido, c.medicionSugerida),
      valor: c.medicionSugerida,
      icono: iconoDe(c.elementoSugerido),
    });
  }

  // Si hay múltiples chips de perímetro (varias capas coinciden), mostrar solo el mayor.
  const numPerimetros = out.filter((e) => e.elemento === 'perimetro').length;
  if (numPerimetros > 1) {
    const mayor = out
      .filter((e) => e.elemento === 'perimetro')
      .reduce((max, e) => (e.valor > max.valor ? e : max));
    return out.filter((e) => e.elemento !== 'perimetro').concat(mayor);
  }
  return out;
}

function etiquetaDe(e: ElementoAsignado, v: number): string {
  const num = Number.isInteger(v) ? String(v) : v.toFixed(2);
  switch (e) {
    case 'pilares':
      return `${num} pilares`;
    case 'plazas_pb':
      return `${num} plazas PB`;
    case 'plazas_p1':
      return `${num} plazas P1`;
    case 'escaleras':
      return `${num} escaleras`;
    case 'barandilla':
      return `${num} barandilla`;
    case 'rampas':
      return `${num} rampas`;
    case 'perimetro':
      return `${num} perímetro`;
    case 'superficie_pb':
      return `${num} superficie PB`;
    default:
      return `${num} ${e}`;
  }
}

function iconoDe(e: ElementoAsignado): string {
  switch (e) {
    case 'pilares':
      return 'construct-outline';
    case 'plazas_pb':
    case 'plazas_p1':
      return 'car-outline';
    case 'escaleras':
      return 'footsteps-outline';
    case 'perimetro':
    case 'barandilla':
    case 'superficie_pb':
      return 'square-outline';
    case 'rampas':
      return 'trending-up-outline';
    default:
      return 'help-circle-outline';
  }
}
