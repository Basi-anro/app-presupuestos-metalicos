import { Injectable, inject, signal } from '@angular/core';
import { CostesIndirectosConfig } from '../models/costes-indirectos-config.model';
import { GrupoGeometrico } from '../models/dxf.model';
import { MedicionesProyecto } from '../models/mediciones.model';
import { ProyectoGuardado } from '../models/proyecto-guardado.model';
import { StorageService } from './storage.service';

/**
 * Fuente única de verdad para los proyectos. Mantiene una copia en memoria
 * (signal) que las páginas leen de forma síncrona y reactiva, y delega la
 * persistencia en StorageService (IndexedDB con fallback a memoria).
 *
 * Las escrituras (addProyecto, actualizarMediciones) son async porque
 * esperan al fsync de IndexedDB; las páginas que las invocan ya estaban
 * en métodos async.
 */
@Injectable({ providedIn: 'root' })
export class ProyectosService {
  private readonly storage = inject(StorageService);

  private readonly _proyectos = signal<ProyectoGuardado[]>([]);
  readonly proyectos = this._proyectos.asReadonly();

  /** Llamado desde provideAppInitializer en main.ts. */
  async cargar(): Promise<void> {
    await this.storage.init();
    const todos = await this.storage.getAllProyectos();
    this._proyectos.set(todos);
  }

  getProyectos(): ProyectoGuardado[] {
    return this._proyectos();
  }

  getProyectoById(id: string): ProyectoGuardado | undefined {
    return this._proyectos().find((p) => p.id === id);
  }

  async addProyecto(proyecto: ProyectoGuardado): Promise<void> {
    this._proyectos.update((arr) => [...arr, proyecto]);
    await this.storage.saveProyecto(proyecto);
  }

  async actualizarMediciones(
    id: string,
    mediciones: MedicionesProyecto,
  ): Promise<void> {
    const existente = this._proyectos().find((p) => p.id === id);
    if (!existente) {
      return;
    }
    const actualizado: ProyectoGuardado = { ...existente, mediciones };
    this._proyectos.update((arr) =>
      arr.map((p) => (p.id === id ? actualizado : p)),
    );
    await this.storage.saveProyecto(actualizado);
  }

  async guardarGrupos(
    id: string,
    grupos: GrupoGeometrico[],
  ): Promise<void> {
    const existente = this._proyectos().find((p) => p.id === id);
    if (!existente) {
      return;
    }
    const actualizado: ProyectoGuardado = {
      ...existente,
      gruposGeometricos: grupos,
    };
    this._proyectos.update((arr) =>
      arr.map((p) => (p.id === id ? actualizado : p)),
    );
    await this.storage.saveProyecto(actualizado);
  }

  async guardarCostesIndirectos(
    id: string,
    config: CostesIndirectosConfig,
  ): Promise<void> {
    const existente = this._proyectos().find((p) => p.id === id);
    if (!existente) {
      return;
    }
    const actualizado: ProyectoGuardado = {
      ...existente,
      costesIndirectosConfig: config,
    };
    this._proyectos.update((arr) =>
      arr.map((p) => (p.id === id ? actualizado : p)),
    );
    await this.storage.saveProyecto(actualizado);
  }

  async eliminarProyecto(id: string): Promise<void> {
    this._proyectos.update((arr) => arr.filter((p) => p.id !== id));
    await this.storage.deleteProyecto(id);
  }

  async borrarTodos(): Promise<void> {
    await this.storage.clearAllProyectos();
    this._proyectos.set([]);
  }
}
