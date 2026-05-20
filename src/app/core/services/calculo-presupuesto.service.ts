import { MedicionesProyecto } from '../models/mediciones.model';
import {
  CatalogoCostes,
  GrupoCoeficienteK,
  PartidaCoste,
} from '../models/costes.model';
import {
  CapituloPresupuesto,
  ConceptoCI,
  CostesIndirectos,
  LineaPresupuesto,
  PresupuestoCompleto,
} from '../models/presupuesto.model';

/**
 * Motor de cálculo del presupuesto. Lógica pura: no depende de Angular
 * ni de Ionic, se instancia con `new` y es 100 % testeable en aislamiento.
 *
 * Convención de redondeo: todos los importes se redondean a 2 decimales
 * con Math.round(x * 100) / 100 (NUNCA toFixed, que devuelve string).
 *
 * La correspondencia con las columnas del Excel original se anota en los
 * cálculos (D, E, F, G, J, K, L, M) para facilitar trazabilidad.
 */
export class CalculoPresupuestoService {
  // ========================================================================
  // Helper de redondeo
  // ========================================================================

  private r2(n: number): number {
    return Math.round(n * 100) / 100;
  }

  // ========================================================================
  // (a) Mediciones derivadas
  // ========================================================================

  superficieTotal_m2(m: MedicionesProyecto): number {
    return m.superficiePB_m2 + m.superficieP1_m2 + m.superficieP2_m2;
  }

  plazasTotalesCalculadas(m: MedicionesProyecto): number {
    return m.plazasPB + m.plazasP1 + m.plazasP2;
  }

  pilaresTotales(m: MedicionesProyecto): number {
    return m.pilaresPB + m.pilaresP1;
  }

  pilotesLadoCorto(m: MedicionesProyecto): number {
    if (m.pilotesLadoCorto > 0) return m.pilotesLadoCorto;
    // Estimación: módulo de plaza ~5 m (2,5 m × 2 lados por crujía)
    return m.ancho_m > 0 ? Math.round(m.ancho_m / 5) + 1 : 0;
  }

  pilotesLadoLargo(m: MedicionesProyecto): number {
    if (m.pilotesLadoLargo > 0) return m.pilotesLadoLargo;
    const rejilla = this.getRejillaMetros(m.tipoRejilla);
    return m.largo_m > 0 ? Math.round(m.largo_m / rejilla) + 1 : 0;
  }

  /**
   * Asume malla rectangular de pilotes: lado corto × lado largo = total.
   * (Segovia: 9 × 10 = 90, que coincide con los 90 pilares PB.)
   */
  pilotesTotales(m: MedicionesProyecto): number {
    return this.pilotesLadoCorto(m) * this.pilotesLadoLargo(m);
  }

  pilotesPerimetrales(m: MedicionesProyecto): number {
    if (m.pilotesPerimetrales > 0) return m.pilotesPerimetrales;
    const lc = this.pilotesLadoCorto(m);
    const ll = this.pilotesLadoLargo(m);
    return lc > 0 && ll > 0 ? 2 * (lc + ll) - 4 : 0;
  }

  pilotesCentrales(m: MedicionesProyecto): number {
    if (m.pilotesCentrales > 0) return m.pilotesCentrales;
    return Math.max(0, this.pilaresTotales(m) - this.pilotesPerimetrales(m));
  }

  /**
   * C21 del Excel = SUMA(C17:C20) × 1.1. Las rampas contribuyen con su
   * ancho (una longitud), no con su área; el factor 1.1 aplica al total.
   */
  perimetroTotal_m(m: MedicionesProyecto): number {
    return (
      (m.perimetroPB_m +
        m.perimetroP1_m +
        m.perimetroP2_m +
        m.numRampas * m.anchoRampa_m) *
      1.1
    );
  }

  barandilla_ml(m: MedicionesProyecto): number {
    return m.tramosEscalera * 16;
  }

  tramex_m2(m: MedicionesProyecto): number {
    return 5 * m.tramosEscalera;
  }

  cuantiaAcero_kg(m: MedicionesProyecto): number {
    return this.superficieTotal_m2(m) * m.repercusionAceroKgM2;
  }

  /** 1 cargador eléctrico por cada 40 plazas (normativa). */
  cargadoresElec(m: MedicionesProyecto): number {
    return Math.round(this.plazasTotalesCalculadas(m) / 40);
  }

  /** Plazas PMR: redondeo hacia arriba 1 por cada 33 plazas. */
  plazasPMR(m: MedicionesProyecto): number {
    return Math.ceil(this.plazasTotalesCalculadas(m) / 33);
  }

  volumenExcavacion_m3(m: MedicionesProyecto): number {
    return m.superficiePB_m2 * m.profundidadExcavacion_m;
  }

  /** Valor numérico de la rejilla según el tipo seleccionado. */
  getRejillaMetros(tipo: MedicionesProyecto['tipoRejilla']): number {
    if (tipo === '4-8-4') return 8;
    if (tipo === '4-7-4') return 7;
    return 7.5;
  }

  factorAguas(m: MedicionesProyecto): number {
    return m.tipoAguas === '1agua' ? 1 : 2;
  }

  vierteaguasPilares(m: MedicionesProyecto): number {
    return this.pilotesLadoCorto(m) * 2;
  }

  biondas(m: MedicionesProyecto): number {
    return m.numRampas * m.longitudRampa_m;
  }

  canalones_ml(m: MedicionesProyecto): number {
    const nAlturas = (m.superficieP1_m2 > 0 ? 1 : 0) + (m.superficieP2_m2 > 0 ? 1 : 0);
    return m.ancho_m * this.factorAguas(m) * Math.max(1, nAlturas);
  }

  bajantes_ml(m: MedicionesProyecto): number {
    // Excel C42 = ladoCorto × 2 × factorAguas × alturaPlanta
    return this.pilotesLadoCorto(m) * 2 * this.factorAguas(m) * (m.alturaPlanta_m ?? 3.2);
  }

  // ========================================================================
  // (b) Línea de partida
  // ========================================================================

  obtenerCoeficienteK(
    grupo: GrupoCoeficienteK,
    catalogo: CatalogoCostes,
  ): number {
    switch (grupo) {
      case 'cimentacion':
        return catalogo.coeficienteK_cimentacion;
      case 'estructura':
        return catalogo.coeficienteK_estructura;
      case 'resto':
        return catalogo.coeficienteK_resto;
    }
  }

  /**
   * Columnas Excel:
   *   D = unidades, E = medicion, F = D*E (subtotal),
   *   G = costeUnitario, J = round(F*G, 2),
   *   K = coeficiente, L = round(G*K, 2), M = round(F*L, 2).
   */
  calcularLinea(
    partida: PartidaCoste,
    unidades: number,
    medicion: number,
    catalogo: CatalogoCostes,
  ): LineaPresupuesto {
    const subtotal = unidades * medicion;                             // F
    const costeTotal = this.r2(subtotal * partida.costeUnitario);     // J
    const k = this.obtenerCoeficienteK(partida.coeficienteK, catalogo);
    const ventaUnitaria = this.r2(partida.costeUnitario * k);         // L
    const totalVenta = this.r2(subtotal * ventaUnitaria);             // M
    return {
      codigo: partida.codigo,
      descripcion: partida.descripcion,
      unidades,
      medicion,
      subtotal,
      costeUnitario: partida.costeUnitario,
      costeTotal,
      coeficienteK: k,
      ventaUnitaria,
      totalVenta,
    };
  }

  // ========================================================================
  // (c) Totales de capítulo
  // ========================================================================

  /** Devuelve una copia del capítulo con totalCoste y totalVenta rellenos. */
  calcularTotalesCapitulo(
    capitulo: CapituloPresupuesto,
  ): CapituloPresupuesto {
    const totalCoste = this.r2(
      capitulo.lineas.reduce((acc, l) => acc + l.costeTotal, 0),
    );
    const totalVenta = this.r2(
      capitulo.lineas.reduce((acc, l) => acc + l.totalVenta, 0),
    );
    return { ...capitulo, totalCoste, totalVenta };
  }

  // ========================================================================
  // (d) PEM, GG+BI, imprevistos
  // ========================================================================

  calcularHorasIngenieria(
    totalEjecucionMaterial: number,
    horasIngenieria_pct: number,
  ): number {
    return this.r2(totalEjecucionMaterial * horasIngenieria_pct);
  }

  /** PEM = Ej.Material * (1 + %horasIngenieria) — típicamente * 1.05. */
  calcularPEM(
    totalEjecucionMaterial: number,
    horasIngenieria_pct: number,
  ): number {
    return this.r2(totalEjecucionMaterial * (1 + horasIngenieria_pct));
  }

  calcularGGBI(totalPEM: number, ggbi_pct: number): number {
    return this.r2(totalPEM * ggbi_pct);
  }

  calcularImprevistos(totalPEM: number, imprevistos_pct: number): number {
    return this.r2(totalPEM * imprevistos_pct);
  }

  calcularTotalContrata(
    totalPEM: number,
    ggbi: number,
    imprevistos: number,
  ): number {
    return this.r2(totalPEM + ggbi + imprevistos);
  }

  // ========================================================================
  // (e) Costes indirectos
  // ========================================================================

  /** total = numero * costeMensual * meses. */
  calcularConceptoCI(c: ConceptoCI): ConceptoCI {
    return { ...c, total: this.r2(c.numero * c.costeMensual * c.meses) };
  }

  /** Suma de todos los CI no proporcionales (personal + maquinaria + ...). */
  calcularTotalCINoProporcional(ci: CostesIndirectos): number {
    const sumar = (conceptos: ConceptoCI[]): number =>
      conceptos.reduce((acc, c) => acc + c.total, 0);
    return this.r2(
      sumar(ci.personal) +
        sumar(ci.maquinaria) +
        sumar(ci.instalaciones) +
        sumar(ci.gastosVarios),
    );
  }

  /**
   * CI proporcionales: base × suma de los % proporcionales.
   * La base es (coste directo total) + (CI no proporcional total).
   */
  calcularTotalCIProporcional(
    base: number,
    ci: CostesIndirectos,
  ): number {
    const sumaPorcentajes =
      ci.seguros_pct +
      ci.controlCalidad_pct +
      ci.avales_pct +
      ci.ingenieria_pct +
      ci.proyecto_pct +
      ci.estructura_pct +
      ci.publicidad_pct +
      ci.licenciaObras_pct +
      ci.rematesLimpieza_pct +
      ci.exitoAdjudicacion_pct;
    return this.r2(base * sumaPorcentajes);
  }

  // ========================================================================
  // (f) Composición final del PresupuestoCompleto
  // ========================================================================

  /**
   * Combina todo el cálculo. Los capítulos deben llegar ya con sus líneas
   * (cada línea ya calculada con `calcularLinea`); este método totaliza
   * capítulos, PEM, GGBI, imprevistos, contrata, ratios y CI.
   */
  calcularPresupuesto(
    id: string,
    proyecto: MedicionesProyecto,
    capitulos: CapituloPresupuesto[],
    costesIndirectos: CostesIndirectos,
    catalogo: CatalogoCostes,
  ): PresupuestoCompleto {
    // 1) Totales por capítulo
    const capitulosCalculados = capitulos.map((c) =>
      this.calcularTotalesCapitulo(c),
    );

    // 2) Total Ejecución Material = suma de M por capítulo
    const totalEjecucionMaterial = this.r2(
      capitulosCalculados.reduce((acc, c) => acc + c.totalVenta, 0),
    );

    // 3) Horas ingeniería + PEM
    const horasIngenieria = this.calcularHorasIngenieria(
      totalEjecucionMaterial,
      catalogo.horasIngenieria_porcentaje,
    );
    const totalPEM = this.calcularPEM(
      totalEjecucionMaterial,
      catalogo.horasIngenieria_porcentaje,
    );

    // 4) GGBI + imprevistos + contrata
    const ggbi = this.calcularGGBI(totalPEM, catalogo.ggbi_porcentaje);
    const imprevistos = this.calcularImprevistos(
      totalPEM,
      catalogo.imprevistos_porcentaje,
    );
    const totalContrata = this.calcularTotalContrata(
      totalPEM,
      ggbi,
      imprevistos,
    );

    // 5) Ratios €/m² y €/plaza
    const superficie = this.superficieTotal_m2(proyecto);
    const plazas = this.plazasTotalesCalculadas(proyecto);
    const euroPorM2 = superficie > 0 ? this.r2(totalContrata / superficie) : 0;
    const euroPorPlaza = plazas > 0 ? this.r2(totalContrata / plazas) : 0;

    // 6) Costes indirectos (re-calculados para incluir totales)
    const personal = costesIndirectos.personal.map((c) =>
      this.calcularConceptoCI(c),
    );
    const maquinaria = costesIndirectos.maquinaria.map((c) =>
      this.calcularConceptoCI(c),
    );
    const instalaciones = costesIndirectos.instalaciones.map((c) =>
      this.calcularConceptoCI(c),
    );
    const gastosVarios = costesIndirectos.gastosVarios.map((c) =>
      this.calcularConceptoCI(c),
    );

    const ciConTotales: CostesIndirectos = {
      ...costesIndirectos,
      personal,
      maquinaria,
      instalaciones,
      gastosVarios,
      totalCINoProporcional: 0,
      totalCIProporcional: 0,
    };
    const totalCINoProporcional =
      this.calcularTotalCINoProporcional(ciConTotales);

    const totalCosteDirecto = this.r2(
      capitulosCalculados.reduce((acc, c) => acc + c.totalCoste, 0),
    );
    const baseCIProp = totalCosteDirecto + totalCINoProporcional;
    const totalCIProporcional = this.calcularTotalCIProporcional(
      baseCIProp,
      ciConTotales,
    );

    const costesIndirectosFinal: CostesIndirectos = {
      ...ciConTotales,
      totalCINoProporcional,
      totalCIProporcional,
    };

    return {
      id,
      proyecto,
      capitulos: capitulosCalculados,
      costesIndirectos: costesIndirectosFinal,
      totalEjecucionMaterial,
      horasIngenieria,
      totalPEM,
      ggbi,
      imprevistos,
      totalContrata,
      euroPorM2,
      euroPorPlaza,
    };
  }
}
