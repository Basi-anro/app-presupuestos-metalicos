import { CostesIndirectosConfig } from './costes-indirectos-config.model';
import { GrupoGeometrico } from './dxf.model';
import { MedicionesProyecto } from './mediciones.model';
import { PresupuestoCompleto } from './presupuesto.model';

export interface ProyectoGuardado {
  id: string;
  mediciones: MedicionesProyecto;
  presupuesto?: PresupuestoCompleto;
  gruposGeometricos?: GrupoGeometrico[];
  costesIndirectosConfig?: CostesIndirectosConfig;
}
