import DxfParser from 'dxf-parser';
import {
  GrupoGeometrico,
  Orientacion,
  TipoEntidad,
} from '../models/dxf.model';

const TOLERANCIA_LONGITUD_MM = 50;
const MIN_ENTIDADES_POR_GRUPO = 2;

/** Palabras clave para identificar capas de contorno/perímetro exterior. */
const KEYWORDS_CONTORNO = [
  'PERÍMETRO',
  'PERIMETRO',
  'CONTORNO',
  'CONTORNOS',
  'CONSTRUCCION',
  'CONSTRUCCIÓN',
  'PERIMETER',
  'OUTLINE',
  'BOUNDARY',
  'EXTERIOR',
  'FACHADA',
  'ENVOLVENTE',
  'PLANTA',
  'EDIFICIO',
  'NAVE',
];

interface Punto2D {
  x: number;
  y: number;
}

interface EntidadDxf {
  type: string;
  layer?: string;
  vertices?: Punto2D[];
  [k: string]: unknown;
}

/**
 * Lectura de archivos DXF (formato ASCII de AutoCAD/ZWCAD). Lógica pura,
 * no depende de Angular: se instancia con `new DxfService()`.
 *
 * El objetivo NO es reconstruir el plano fielmente, sino agrupar entidades
 * por tipo / capa / longitud para que el usuario pueda decir "estas 90
 * líneas verticales son los pilares" en la pantalla de clasificación.
 */
export class DxfService {
  parsearDxf(contenido: string): GrupoGeometrico[] {
    const parser = new DxfParser();
    const dxf = parser.parseSync(contenido);
    if (!dxf || !dxf.entities) {
      return [];
    }
    const entidades = dxf.entities as unknown as EntidadDxf[];

    const lineas = entidades.filter((e) => e.type === 'LINE');
    const polylines = entidades.filter(
      (e) => e.type === 'LWPOLYLINE' || e.type === 'POLYLINE',
    );
    const otras = entidades.filter(
      (e) => !['LINE', 'LWPOLYLINE', 'POLYLINE'].includes(e.type),
    );

    let grupos: GrupoGeometrico[] = [
      ...this.agruparLineas(lineas),
      ...this.agruparPolylines(polylines),
      ...this.agruparOtras(otras),
    ];

    // Unifica grupos de plazas (LWPOLYLINE + INSERT en la misma capa).
    // Excluye tipo OTRO (HATCH y similares son rellenos, no plazas físicas).
    const gruposPlazas = grupos.filter((g) =>
      g.capa.toLowerCase().includes('plaza') && g.tipo !== 'OTRO',
    );
    if (gruposPlazas.length > 1) {
      const totalPlazas = gruposPlazas.reduce((sum, g) => sum + g.cantidad, 0);
      const grupoUnificado: GrupoGeometrico = {
        tipo: gruposPlazas[0].tipo,
        capa: gruposPlazas[0].capa,
        cantidad: totalPlazas,
        descripcion: `${totalPlazas} elementos en capa "${gruposPlazas[0].capa}" (plazas)`,
        entidades: gruposPlazas.flatMap((g) => g.entidades),
      };
      grupos = grupos.filter(
        (g) => !g.capa.toLowerCase().includes('plaza'),
      );
      grupos.unshift(grupoUnificado);
    }

    return grupos
      .filter((g) => {
        if (g.cantidad >= MIN_ENTIDADES_POR_GRUPO) {
          return true;
        }
        // Siempre incluir grupos de contorno aunque tengan solo 1 entidad.
        const capa = (g.capa ?? '').toUpperCase();
        return KEYWORDS_CONTORNO.some((k) => capa.includes(k));
      })
      .sort((a, b) => b.cantidad - a.cantidad);
  }

  // ========================================================================
  // Agrupadores por tipo
  // ========================================================================

  private agruparLineas(lineas: EntidadDxf[]): GrupoGeometrico[] {
    const map = new Map<string, GrupoGeometrico>();
    for (const linea of lineas) {
      const v = linea.vertices ?? [];
      if (v.length < 2) {
        continue;
      }
      const dx = v[1].x - v[0].x;
      const dy = v[1].y - v[0].y;
      const longitud = Math.sqrt(dx * dx + dy * dy);
      const longRedondeada =
        Math.round(longitud / TOLERANCIA_LONGITUD_MM) *
        TOLERANCIA_LONGITUD_MM;
      const orientacion = this.calcularOrientacion(dx, dy);
      const capa = linea.layer ?? '0';
      const key = `LINE|${capa}|${orientacion}|${longRedondeada}`;
      const existente = map.get(key);
      if (existente) {
        existente.cantidad++;
        existente.entidades.push(linea);
      } else {
        map.set(key, {
          tipo: 'LINE',
          capa,
          orientacion,
          longitud: longRedondeada,
          cantidad: 1,
          descripcion: '',
          entidades: [linea],
        });
      }
    }
    for (const g of map.values()) {
      g.descripcion =
        `${g.cantidad} líneas ${g.orientacion} de ~${g.longitud}mm ` +
        `en capa "${g.capa}"`;
    }
    return Array.from(map.values());
  }

  private agruparPolylines(polylines: EntidadDxf[]): GrupoGeometrico[] {
    const map = new Map<string, GrupoGeometrico>();
    for (const p of polylines) {
      const v = p.vertices ?? [];
      let longitud = 0;
      for (let i = 1; i < v.length; i++) {
        const dx = v[i].x - v[i - 1].x;
        const dy = v[i].y - v[i - 1].y;
        longitud += Math.sqrt(dx * dx + dy * dy);
      }
      const capa = p.layer ?? '0';
      const key = `LWPOLYLINE|${capa}`;
      const existente = map.get(key);
      if (existente) {
        existente.cantidad++;
        existente.longitud = (existente.longitud ?? 0) + longitud;
        existente.entidades.push(p);
      } else {
        map.set(key, {
          tipo: 'LWPOLYLINE',
          capa,
          longitud,
          cantidad: 1,
          descripcion: '',
          entidades: [p],
        });
      }
    }
    for (const g of map.values()) {
      g.descripcion =
        `${g.cantidad} polilíneas en capa "${g.capa}" ` +
        `(longitud total ~${Math.round(g.longitud ?? 0)}mm)`;
    }
    return Array.from(map.values());
  }

  private agruparOtras(otras: EntidadDxf[]): GrupoGeometrico[] {
    const map = new Map<string, GrupoGeometrico>();
    for (const e of otras) {
      const tipo = this.normalizarTipo(e.type);
      const capa = e.layer ?? '0';
      const key = `${tipo}|${capa}`;
      const existente = map.get(key);
      if (existente) {
        existente.cantidad++;
        existente.entidades.push(e);
      } else {
        map.set(key, {
          tipo,
          capa,
          cantidad: 1,
          descripcion: '',
          entidades: [e],
        });
      }
    }
    for (const g of map.values()) {
      g.descripcion = `${g.cantidad} entidades ${g.tipo} en capa "${g.capa}"`;
    }
    return Array.from(map.values());
  }

  // ========================================================================
  // Cálculo de superficie desde el contorno (Shoelace)
  // ========================================================================

  /**
   * Intenta calcular la superficie del aparcamiento a partir de la polilínea
   * de contorno del DXF. Devuelve los m² estimados o null si no encuentra
   * un candidato razonable.
   *
   * Estrategia:
   *   1. Busca LWPOLYLINEs en capas cuyo nombre contenga palabras típicas
   *      de contorno ("construcción", "perimetro", "outline"...).
   *   2. Si no hay coincidencia por capa, usa la polilínea de mayor longitud.
   *   3. Aplica Shoelace, normaliza unidades (mm vs. m por heurística sobre
   *      el perímetro) y valida que el resultado caiga en un rango sensato.
   */
  calcularSuperficieDesdeContorno(grupos: GrupoGeometrico[]): number | null {
    const candidatos = this.recogerEntidadesContorno(grupos, KEYWORDS_CONTORNO);
    if (candidatos.length === 0) {
      return null;
    }

    const areasValidas: number[] = [];
    for (const entidad of candidatos) {
      const verts = (entidad.vertices ?? []) as Punto2D[];
      if (verts.length < 3) {
        continue;
      }
      const areaRaw = this.areaShoelace(verts);
      if (areaRaw <= 0) {
        continue;
      }
      const perimetroRaw = this.perimetroPolilinea(verts);
      const areaM2 = this.normalizarUnidadesArea(areaRaw, perimetroRaw);
      if (areaM2 > 0) {
        areasValidas.push(areaM2);
      }
    }

    const areaTotal = areasValidas.reduce((sum, area) => sum + area, 0);
    if (areaTotal > 100 && areaTotal < 200_000) {
      return Math.round(areaTotal);
    }
    return null;
  }

  /**
   * Devuelve el perímetro (en metros) de la polilínea de contorno más larga.
   * Útil para rellenar perimetroP1_m desde el DXF.
   */
  calcularPerimetroDesdeContorno(grupos: GrupoGeometrico[]): number | null {
    const candidatos = this.recogerEntidadesContorno(grupos, KEYWORDS_CONTORNO);
    if (candidatos.length === 0) {
      return null;
    }

    let maxPerimetro = 0;
    for (const entidad of candidatos) {
      const verts = (entidad.vertices ?? []) as Punto2D[];
      if (verts.length < 3) {
        continue;
      }
      const pRaw = this.perimetroPolilinea(verts);
      // Misma heurística mm/m: perímetro raw > 1000 → DXF en milímetros.
      const pM = pRaw > 1000 ? pRaw / 1000 : pRaw;
      if (pM > maxPerimetro) {
        maxPerimetro = pM;
      }
    }
    // Rango razonable para un aparcamiento: 20 m – 5000 m.
    if (maxPerimetro >= 20 && maxPerimetro <= 5000) {
      return Math.round(maxPerimetro);
    }
    return null;
  }

  /**
   * Calcula las dimensiones del aparcamiento (ancho × largo en metros) a partir
   * de la polilínea de contorno con mayor área. Usa bounding box normalizada.
   */
  calcularDimensionesDesdeContorno(
    grupos: GrupoGeometrico[],
  ): { ancho: number; largo: number } | null {
    const candidatos = this.recogerEntidadesContorno(grupos, KEYWORDS_CONTORNO);
    if (candidatos.length === 0) {
      return null;
    }

    let mejorEntidad: EntidadDxf | null = null;
    let maxArea = 0;
    for (const entidad of candidatos) {
      const verts = (entidad.vertices ?? []) as Punto2D[];
      if (verts.length < 3) {
        continue;
      }
      const area = this.areaShoelace(verts);
      if (area > maxArea) {
        maxArea = area;
        mejorEntidad = entidad;
      }
    }
    if (!mejorEntidad) {
      return null;
    }

    const verts = (mejorEntidad.vertices ?? []) as Punto2D[];
    const dims = this.boundingBoxM(verts);
    if (!dims) {
      return null;
    }
    if (dims.ancho >= 10 && dims.ancho <= 500 && dims.largo >= 10 && dims.largo <= 500) {
      return dims;
    }
    return null;
  }

  /**
   * Calcula número de rampas, ancho y longitud medios en metros a partir de
   * los grupos LWPOLYLINE cuya capa contenga "RAMPA" o "RAMP".
   */
  calcularDimensionesRampas(
    grupos: GrupoGeometrico[],
  ): { numRampas: number; anchoRampa: number; longitudRampa: number } | null {
    const gruposRampa = grupos.filter(
      (g) =>
        g.tipo === 'LWPOLYLINE' &&
        ((g.capa ?? '').toUpperCase().includes('RAMPA') ||
          (g.capa ?? '').toUpperCase().includes('RAMP')),
    );
    if (gruposRampa.length === 0) {
      return null;
    }

    const entidades = gruposRampa.flatMap(
      (g) => (g.entidades ?? []) as EntidadDxf[],
    );
    const numRampas = entidades.length;
    if (numRampas === 0) {
      return null;
    }

    const anchos: number[] = [];
    const largos: number[] = [];
    for (const entidad of entidades) {
      const verts = (entidad.vertices ?? []) as Punto2D[];
      if (verts.length < 2) {
        continue;
      }
      const dims = this.boundingBoxM(verts);
      if (!dims) {
        continue;
      }
      anchos.push(dims.ancho);
      largos.push(dims.largo);
    }
    if (anchos.length === 0) {
      return null;
    }

    const anchoRampa = anchos.reduce((s, v) => s + v, 0) / anchos.length;
    const longitudRampa = largos.reduce((s, v) => s + v, 0) / largos.length;
    if (anchoRampa >= 2 && anchoRampa <= 15) {
      return { numRampas, anchoRampa, longitudRampa };
    }
    return null;
  }

  private recogerEntidadesContorno(
    grupos: GrupoGeometrico[],
    keywords: string[],
  ): EntidadDxf[] {
    const polilineas = grupos.filter((g) => g.tipo === 'LWPOLYLINE');
    if (polilineas.length === 0) {
      return [];
    }
    const conCapaContorno = polilineas.filter((g) =>
      keywords.some((k) => (g.capa ?? '').toUpperCase().includes(k)),
    );
    if (conCapaContorno.length > 0) {
      return conCapaContorno.flatMap(
        (g) => (g.entidades ?? []) as EntidadDxf[],
      );
    }
    // Fallback: la polilínea más larga (en perímetro acumulado del grupo).
    const masLarga = polilineas.reduce((best, g) =>
      (g.longitud ?? 0) > (best.longitud ?? 0) ? g : best,
    );
    return (masLarga.entidades ?? []) as EntidadDxf[];
  }

  private areaShoelace(verts: Punto2D[]): number {
    let suma = 0;
    const n = verts.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      suma += verts[i].x * verts[j].y - verts[j].x * verts[i].y;
    }
    return Math.abs(suma) / 2;
  }

  private perimetroPolilinea(verts: Punto2D[]): number {
    let p = 0;
    const n = verts.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const dx = verts[j].x - verts[i].x;
      const dy = verts[j].y - verts[i].y;
      p += Math.sqrt(dx * dx + dy * dy);
    }
    return p;
  }

  /**
   * Heurística mm/m: si el perímetro raw supera 1000, asumimos que el DXF
   * está en milímetros (un aparcamiento de 40×65 m son 210 m → 210.000 mm).
   * En metros, perímetros típicos quedan en el rango 50-500.
   */
  private normalizarUnidadesArea(areaRaw: number, perimetroRaw: number): number {
    if (perimetroRaw > 1000) {
      return areaRaw / 1_000_000;
    }
    return areaRaw;
  }

  // ========================================================================
  // Helpers
  // ========================================================================

  /**
   * Reglas literales del spec:
   *   vertical   si |dy| > |dx|
   *   horizontal si |dx| > |dy|
   *   inclinada  si |dx| == |dy|
   */
  private calcularOrientacion(dx: number, dy: number): Orientacion {
    const adx = Math.abs(dx);
    const ady = Math.abs(dy);
    if (ady > adx) return 'vertical';
    if (adx > ady) return 'horizontal';
    return 'inclinada';
  }

  private boundingBoxM(verts: Punto2D[]): { ancho: number; largo: number } | null {
    if (verts.length < 2) {
      return null;
    }
    const xs = verts.map((v) => v.x);
    const ys = verts.map((v) => v.y);
    const dimX = Math.max(...xs) - Math.min(...xs);
    const dimY = Math.max(...ys) - Math.min(...ys);
    if (dimX <= 0 || dimY <= 0) {
      return null;
    }
    const factor = dimX > 1000 || dimY > 1000 ? 1000 : 1;
    return {
      ancho: Math.min(dimX, dimY) / factor,
      largo: Math.max(dimX, dimY) / factor,
    };
  }

  private normalizarTipo(tipo: string): TipoEntidad {
    const validos: TipoEntidad[] = [
      'CIRCLE',
      'ARC',
      'INSERT',
      'TEXT',
    ];
    return validos.includes(tipo as TipoEntidad)
      ? (tipo as TipoEntidad)
      : 'OTRO';
  }
}
