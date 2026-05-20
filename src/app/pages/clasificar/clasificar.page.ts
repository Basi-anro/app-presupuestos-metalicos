import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonBadge,
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToolbar,
  ToastController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  alertCircleOutline,
  carOutline,
  closeOutline,
  constructOutline,
  footstepsOutline,
  gitBranchOutline,
  helpCircleOutline,
  checkmarkDoneOutline,
  squareOutline,
  trendingUpOutline,
  removeCircleOutline,
} from 'ionicons/icons';

import { ProyectosService } from '../../core/services/proyectos.service';
import { ProyectoGuardado } from '../../core/models/proyecto-guardado.model';
import { MedicionesProyecto } from '../../core/models/mediciones.model';
import {
  ClasificacionSugerida,
  ElementoAsignado,
  clasificarAutomaticamente,
} from '../../core/services/clasificador.service';

@Component({
  selector: 'app-clasificar',
  templateUrl: 'clasificar.page.html',
  styleUrls: ['clasificar.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButtons,
    IonButton,
    IonIcon,
    IonCard,
    IonCardContent,
    IonBadge,
    IonList,
    IonItem,
    IonLabel,
    IonSelect,
    IonSelectOption,
    IonInput,
  ],
})
export class ClasificarPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly proyectosService = inject(ProyectosService);
  private readonly toastController = inject(ToastController);

  proyecto: ProyectoGuardado | undefined;
  clasificaciones: ClasificacionSugerida[] = [];
  errorMensaje = '';

  readonly opcionesElemento: { valor: ElementoAsignado; label: string }[] = [
    { valor: 'pilares', label: 'Pilares' },
    { valor: 'plazas_pb', label: 'Plazas planta baja' },
    { valor: 'plazas_p1', label: 'Plazas planta 1' },
    { valor: 'escaleras', label: 'Escaleras (tramos)' },
    { valor: 'barandilla', label: 'Barandilla' },
    { valor: 'rampas', label: 'Rampas' },
    { valor: 'perimetro', label: 'Perímetro' },
    { valor: 'superficie_pb', label: 'Superficie planta baja' },
    { valor: 'sin_clasificar', label: 'Sin clasificar' },
    { valor: 'ignorar', label: 'Ignorar' },
  ];

  constructor() {
    addIcons({
      gitBranchOutline,
      closeOutline,
      alertCircleOutline,
      constructOutline,
      carOutline,
      footstepsOutline,
      squareOutline,
      trendingUpOutline,
      helpCircleOutline,
      checkmarkDoneOutline,
      removeCircleOutline,
    });
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.errorMensaje = 'No se ha indicado un proyecto.';
      return;
    }
    this.proyecto = this.proyectosService.getProyectoById(id);
    if (!this.proyecto) {
      this.errorMensaje = 'No se ha encontrado el proyecto solicitado.';
      return;
    }
    const grupos = this.proyecto.gruposGeometricos ?? [];
    if (grupos.length === 0) {
      this.errorMensaje =
        'Este proyecto no tiene un plano DXF procesado. Vuelve a subir el plano.';
      return;
    }
    this.clasificaciones = clasificarAutomaticamente(grupos);
  }

  get clasificacionesVisibles(): ClasificacionSugerida[] {
    return this.clasificaciones.filter((c) => c.confianza !== 'ignorar');
  }

  iconoDeElemento(elemento: ElementoAsignado): string {
    switch (elemento) {
      case 'pilares':
        return 'construct-outline';
      case 'plazas_pb':
      case 'plazas_p1':
        return 'car-outline';
      case 'escaleras':
        return 'footsteps-outline';
      case 'perimetro':
        return 'square-outline';
      case 'barandilla':
        return 'square-outline';
      case 'rampas':
        return 'trending-up-outline';
      case 'superficie_pb':
        return 'square-outline';
      case 'ignorar':
        return 'remove-circle-outline';
      case 'sin_clasificar':
      default:
        return 'help-circle-outline';
    }
  }

  colorDeConfianza(c: ClasificacionSugerida['confianza']): string {
    switch (c) {
      case 'alta':
        return 'success';
      case 'media':
        return 'warning';
      case 'baja':
        return 'tertiary';
      case 'ignorar':
      default:
        return 'medium';
    }
  }

  onElementoChange(item: ClasificacionSugerida, nuevo: ElementoAsignado): void {
    item.elementoSugerido = nuevo;
    item.editada = true;
  }

  onMedicionChange(item: ClasificacionSugerida, valor: number | string): void {
    const num = typeof valor === 'number' ? valor : parseFloat(valor);
    item.medicionSugerida = isNaN(num) ? 0 : num;
    item.editada = true;
  }

  cancelar(): void {
    this.router.navigate(['/home']);
  }

  async aplicar(): Promise<void> {
    if (!this.proyecto) {
      return;
    }

    const mediciones: MedicionesProyecto = { ...this.proyecto.mediciones };

    for (const c of this.clasificaciones) {
      const valor = c.medicionSugerida;
      switch (c.elementoSugerido) {
        case 'pilares':
          mediciones.pilaresPB = valor;
          break;
        case 'plazas_pb':
          mediciones.plazasPB = valor;
          break;
        case 'plazas_p1':
          mediciones.plazasP1 = valor;
          break;
        case 'escaleras':
          mediciones.tramosEscalera = valor;
          break;
        case 'perimetro':
          mediciones.perimetroP1_m = valor;
          break;
        case 'rampas':
          mediciones.numRampas = valor;
          break;
        case 'superficie_pb':
          mediciones.superficiePB_m2 = valor;
          break;
        // 'barandilla' → referencia, se calcula desde tramosEscalera
        // 'ignorar' / 'sin_clasificar' → no hacer nada
      }
    }

    await this.proyectosService.actualizarMediciones(
      this.proyecto.id,
      mediciones,
    );

    const toast = await this.toastController.create({
      message: 'Mediciones aplicadas desde el plano',
      duration: 2500,
      position: 'bottom',
      color: 'success',
    });
    await toast.present();

    this.router.navigate(['/mediciones', this.proyecto.id]);
  }
}
