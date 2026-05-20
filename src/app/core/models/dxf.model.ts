export type TipoEntidad =
  | 'LINE'
  | 'LWPOLYLINE'
  | 'CIRCLE'
  | 'ARC'
  | 'INSERT'
  | 'TEXT'
  | 'OTRO';

export type Orientacion = 'vertical' | 'horizontal' | 'inclinada';

export interface GrupoGeometrico {
  tipo: TipoEntidad;
  capa: string;
  longitud?: number;
  orientacion?: Orientacion;
  cantidad: number;
  descripcion: string;
  entidades: unknown[];
}
