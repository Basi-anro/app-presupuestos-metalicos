import { Component, inject } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular/standalone';

import { ProyectosService } from './core/services/proyectos.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: true,
  imports: [IonApp, IonRouterOutlet],
})
export class AppComponent {
  private readonly proyectosService = inject(ProyectosService);

  constructor() {
    // Ayuda para pruebas manuales: en consola del navegador,
    //   await window.clearAllProjects()
    // borra TODOS los proyectos de IndexedDB y de la signal en memoria.
    (window as unknown as { clearAllProjects: () => Promise<void> })
      .clearAllProjects = () => this.proyectosService.borrarTodos();
  }
}
