import { CommonModule } from '@angular/common';
import { Component, HostListener, inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonSpinner,
  IonTitle,
  IonToolbar,
  ToastController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  alertCircleOutline,
  cloudUploadOutline,
  documentAttachOutline,
  refreshOutline,
} from 'ionicons/icons';

import { DxfService } from '../../core/services/dxf.service';
import { ProyectosService } from '../../core/services/proyectos.service';
import {
  aplicarClasificacion,
  clasificarAutomaticamente,
  resumenImportacion,
} from '../../core/services/clasificador.service';
import { ProyectoGuardado } from '../../core/models/proyecto-guardado.model';

type Estado = 'inicial' | 'procesando' | 'error' | 'listo';

@Component({
  selector: 'app-subir-plano',
  templateUrl: 'subir-plano.page.html',
  styleUrls: ['subir-plano.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButtons,
    IonButton,
    IonIcon,
    IonSpinner,
  ],
})
export class SubirPlanoPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly proyectosService = inject(ProyectosService);
  private readonly toastController = inject(ToastController);

  // Servicio puro: instancia con `new`.
  private readonly dxfService = new DxfService();

  proyecto: ProyectoGuardado | undefined;
  estado: Estado = 'inicial';
  arrastrando = false;
  errorMensaje = '';

  constructor() {
    addIcons({
      cloudUploadOutline,
      alertCircleOutline,
      documentAttachOutline,
      refreshOutline,
    });
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.errorMensaje = 'No se ha indicado un proyecto.';
      this.estado = 'error';
      return;
    }
    this.proyecto = this.proyectosService.getProyectoById(id);
    if (!this.proyecto) {
      this.errorMensaje = 'No se ha encontrado el proyecto solicitado.';
      this.estado = 'error';
    }
  }

  // ========================================================================
  // Drag & drop
  // ========================================================================

  @HostListener('window:dragover', ['$event'])
  prevenirDefault(ev: DragEvent): void {
    // Sin esto, el navegador abre el archivo si lo sueltas fuera del dropzone.
    ev.preventDefault();
  }

  onDragOver(ev: DragEvent): void {
    ev.preventDefault();
    this.arrastrando = true;
  }

  onDragLeave(ev: DragEvent): void {
    ev.preventDefault();
    this.arrastrando = false;
  }

  onDrop(ev: DragEvent): void {
    ev.preventDefault();
    this.arrastrando = false;
    const archivo = ev.dataTransfer?.files?.[0];
    if (archivo) {
      this.procesarArchivo(archivo);
    }
  }

  // ========================================================================
  // Selector de archivos
  // ========================================================================

  onFileChange(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const archivo = input.files?.[0];
    if (archivo) {
      this.procesarArchivo(archivo);
    }
    // Reset para que poder volver a seleccionar el mismo archivo si reintenta.
    input.value = '';
  }

  // ========================================================================
  // Lectura + parseo
  // ========================================================================

  private async procesarArchivo(archivo: File): Promise<void> {
    if (!this.proyecto) {
      return;
    }
    if (!archivo.name.toLowerCase().endsWith('.dxf')) {
      this.estado = 'error';
      this.errorMensaje =
        `El archivo "${archivo.name}" no parece un .dxf.`;
      return;
    }

    this.estado = 'procesando';
    this.errorMensaje = '';

    try {
      const contenido = await this.leerComoTexto(archivo);
      const grupos = this.dxfService.parsearDxf(contenido);
      console.log('[SubirPlano] grupos detectados:', grupos);

      await this.proyectosService.guardarGrupos(this.proyecto.id, grupos);

      // Clasificación automática + volcado directo a mediciones.
      const clasificaciones = clasificarAutomaticamente(grupos);
      const nuevasMediciones = aplicarClasificacion(
        clasificaciones,
        this.proyecto.mediciones,
      );

      // Si hay múltiples capas clasificadas como perímetro, quedarse con el mayor.
      const gruposPerimetro = clasificaciones.filter(
        (c) => c.elementoSugerido === 'perimetro',
      );
      if (gruposPerimetro.length > 0) {
        const mayorContorno = gruposPerimetro.reduce((max, c) =>
          (c.grupo.longitud ?? 0) > (max.grupo.longitud ?? 0) ? c : max,
        );
        nuevasMediciones.perimetroP1_m = Math.round(mayorContorno.medicionSugerida);
      }

      // Superficie automática desde el contorno (si la encuentra).
      const superficie =
        this.dxfService.calcularSuperficieDesdeContorno(grupos);
      if (superficie !== null) {
        nuevasMediciones.superficiePB_m2 = Math.round(superficie);
      }

      // Perímetro automático desde el contorno (polilínea más larga).
      const perimetro =
        this.dxfService.calcularPerimetroDesdeContorno(grupos);
      if (perimetro !== null) {
        nuevasMediciones.perimetroP1_m = Math.round(perimetro);
      }

      // Dimensiones (ancho × largo) desde el contorno con mayor área.
      const dims = this.dxfService.calcularDimensionesDesdeContorno(grupos);
      if (dims) {
        nuevasMediciones.ancho_m = Math.round(dims.ancho);
        nuevasMediciones.largo_m = Math.round(dims.largo);
      }

      // Rampas desde capa RAMPAS / RAMP.
      const rampas = this.dxfService.calcularDimensionesRampas(grupos);
      if (rampas) {
        nuevasMediciones.numRampas = rampas.numRampas;
        nuevasMediciones.anchoRampa_m = Math.round(rampas.anchoRampa * 10) / 10;
        nuevasMediciones.longitudRampa_m = Math.round(rampas.longitudRampa * 10) / 10;
      }

      await this.proyectosService.actualizarMediciones(
        this.proyecto.id,
        nuevasMediciones,
      );

      const resumen = resumenImportacion(clasificaciones);
      const textoResumen =
        resumen.length > 0
          ? resumen.map((r) => r.etiqueta).join(', ')
          : `${grupos.length} grupos`;
      const sufijoSuperficie =
        superficie !== null
          ? `, ${Math.round(superficie)} m² detectados`
          : ' (superficie no detectada)';

      const toast = await this.toastController.create({
        message: `DXF importado: ${textoResumen}${sufijoSuperficie}`,
        duration: 3000,
        position: 'bottom',
        color: 'success',
      });
      await toast.present();

      this.estado = 'listo';
      this.router.navigate(['/mediciones', this.proyecto.id]);
    } catch (e: unknown) {
      console.error('[SubirPlano] error parseando DXF', e);
      this.estado = 'error';
      this.errorMensaje =
        'No se ha podido leer el archivo: ' +
        (e instanceof Error ? e.message : 'error desconocido');
    }
  }

  private leerComoTexto(archivo: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () =>
        reject(reader.error ?? new Error('FileReader desconocido'));
      reader.readAsText(archivo);
    });
  }

  // ========================================================================
  // Navegación auxiliar
  // ========================================================================

  reintentar(): void {
    this.estado = 'inicial';
    this.errorMensaje = '';
  }

  irAMedicionesManual(): void {
    if (this.proyecto) {
      this.router.navigate(['/mediciones', this.proyecto.id]);
    }
  }

  cancelar(): void {
    this.router.navigate(['/home']);
  }
}
