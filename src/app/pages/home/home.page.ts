import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  AlertController,
  IonBadge,
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonTitle,
  IonToolbar,
  ToastController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  add,
  arrowForwardOutline,
  cubeOutline,
  documentTextOutline,
  trashOutline,
} from 'ionicons/icons';

import { ProyectoGuardado } from '../../core/models/proyecto-guardado.model';
import { ProyectosService } from '../../core/services/proyectos.service';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardSubtitle,
    IonCardContent,
    IonBadge,
    IonButton,
    IonFab,
    IonFabButton,
    IonIcon,
  ],
})
export class HomePage {
  private readonly proyectosService = inject(ProyectosService);
  private readonly router = inject(Router);
  private readonly alertController = inject(AlertController);
  private readonly toastController = inject(ToastController);

  readonly proyectos = this.proyectosService.proyectos;

  constructor() {
    addIcons({
      add,
      arrowForwardOutline,
      cubeOutline,
      documentTextOutline,
      trashOutline,
    });
  }

  continuarProyecto(id: string, event: MouseEvent): void {
    event.stopPropagation();
    this.router.navigate(['/subir-plano', id]);
  }

  async eliminarProyecto(
    proyecto: ProyectoGuardado,
    event: MouseEvent,
  ): Promise<void> {
    event.stopPropagation();
    event.preventDefault();

    const alert = await this.alertController.create({
      header: '¿Eliminar proyecto?',
      message:
        `Esta acción no se puede deshacer. Se eliminará "${proyecto.mediciones.nombre}" permanentemente.`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar',
          role: 'destructive',
          cssClass: 'alert-button-danger',
          handler: () => {
            this.confirmarEliminar(proyecto);
          },
        },
      ],
    });

    await alert.present();
  }

  private async confirmarEliminar(proyecto: ProyectoGuardado): Promise<void> {
    await this.proyectosService.eliminarProyecto(proyecto.id);

    const toast = await this.toastController.create({
      message: 'Proyecto eliminado',
      duration: 2000,
      position: 'bottom',
      color: 'medium',
    });
    await toast.present();
  }
}
