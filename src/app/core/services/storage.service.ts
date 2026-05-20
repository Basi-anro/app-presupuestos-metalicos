import { Injectable } from '@angular/core';
import { IDBPDatabase, openDB } from 'idb';
import { ProyectoGuardado } from '../models/proyecto-guardado.model';

const DB_NAME = 'anrotech-presupuestos';
const DB_VERSION = 1;
const STORE_PROYECTOS = 'proyectos';

/**
 * Wrapper sobre IndexedDB (vía idb). Si el navegador no soporta IndexedDB
 * o openDB falla, hace fallback a un Map en memoria — la app sigue
 * funcionando aunque no se persista nada entre sesiones.
 */
@Injectable({ providedIn: 'root' })
export class StorageService {
  private db: IDBPDatabase | undefined;
  private fallbackEnMemoria = false;
  private readonly memoria = new Map<string, ProyectoGuardado>();

  async init(): Promise<void> {
    if (this.db || this.fallbackEnMemoria) {
      return;
    }
    try {
      this.db = await openDB(DB_NAME, DB_VERSION, {
        upgrade(db) {
          if (!db.objectStoreNames.contains(STORE_PROYECTOS)) {
            db.createObjectStore(STORE_PROYECTOS, { keyPath: 'id' });
          }
        },
      });
    } catch (e) {
      console.warn(
        '[StorageService] IndexedDB no disponible; usando almacenamiento en memoria.',
        e,
      );
      this.fallbackEnMemoria = true;
    }
  }

  async getAllProyectos(): Promise<ProyectoGuardado[]> {
    if (this.fallbackEnMemoria || !this.db) {
      return Array.from(this.memoria.values());
    }
    return await this.db.getAll(STORE_PROYECTOS);
  }

  async getProyectoById(id: string): Promise<ProyectoGuardado | undefined> {
    if (this.fallbackEnMemoria || !this.db) {
      return this.memoria.get(id);
    }
    return await this.db.get(STORE_PROYECTOS, id);
  }

  async saveProyecto(proyecto: ProyectoGuardado): Promise<void> {
    if (this.fallbackEnMemoria || !this.db) {
      this.memoria.set(proyecto.id, proyecto);
      return;
    }
    await this.db.put(STORE_PROYECTOS, proyecto);
  }

  async deleteProyecto(id: string): Promise<void> {
    if (this.fallbackEnMemoria || !this.db) {
      this.memoria.delete(id);
      return;
    }
    await this.db.delete(STORE_PROYECTOS, id);
  }

  async clearAllProyectos(): Promise<void> {
    if (this.fallbackEnMemoria || !this.db) {
      this.memoria.clear();
      return;
    }
    await this.db.clear(STORE_PROYECTOS);
  }
}
