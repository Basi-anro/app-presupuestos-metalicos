export type UnidadPartida = 'UD' | 'M2' | 'M3' | 'KG' | 'ML' | '%';

export type GrupoCoeficienteK = 'cimentacion' | 'estructura' | 'resto';

export interface PartidaCoste {
  codigo: string;
  capitulo: string;
  unidad: UnidadPartida;
  descripcion: string;
  costeUnitario: number;
  proveedor?: string;
  coeficienteK: GrupoCoeficienteK;
}

export interface CatalogoCostes {
  coeficienteK_cimentacion: number;
  coeficienteK_estructura: number;
  coeficienteK_resto: number;
  ggbi_porcentaje: number;
  imprevistos_porcentaje: number;
  horasIngenieria_porcentaje: number;
  partidas: PartidaCoste[];
}
