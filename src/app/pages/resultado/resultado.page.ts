import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonAccordion,
  IonAccordionGroup,
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonSpinner,
  IonTitle,
  IonToolbar,
  ToastController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  alertCircleOutline,
  arrowBackOutline,
  calculatorOutline,
  documentOutline,
  optionsOutline,
} from 'ionicons/icons';

import { CalculoPresupuestoService } from '../../core/services/calculo-presupuesto.service';
import { CatalogoCostesService } from '../../core/services/catalogo-costes.service';
import { PdfExportService } from '../../core/services/pdf-export.service';
import { ProyectosService } from '../../core/services/proyectos.service';
import {
  configACostesIndirectos,
  generarCIporDefecto,
} from '../../core/models/costes-indirectos-config.model';
import { MedicionesProyecto } from '../../core/models/mediciones.model';
import { PresupuestoCompleto } from '../../core/models/presupuesto.model';
import { ProyectoGuardado } from '../../core/models/proyecto-guardado.model';
import { construirCapitulos } from './mapping-mediciones';

@Component({
  selector: 'app-resultado',
  templateUrl: 'resultado.page.html',
  styleUrls: ['resultado.page.scss'],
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
    IonCard,
    IonCardContent,
    IonAccordion,
    IonAccordionGroup,
    IonItem,
    IonLabel,
    IonSpinner,
  ],
})
export class ResultadoPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly proyectosService = inject(ProyectosService);
  private readonly pdfExportService = inject(PdfExportService);
  private readonly toastController = inject(ToastController);

  // Servicios "puros": instanciamos con `new` (no son @Injectable).
  private readonly motor = new CalculoPresupuestoService();
  private readonly catalogoService = new CatalogoCostesService();

  proyecto: ProyectoGuardado | undefined;
  presupuesto: PresupuestoCompleto | undefined;
  errorMensaje = '';

  superficieTotal = 0;
  plazasTotales = 0;
  descargandoPDF = false;

  get labelAmbiente(): string {
    const labels: Record<string, string> = {
      'C1': 'C1 — Muy baja',
      'C2': 'C2 — Baja',
      'C3': 'C3 — Media',
      'C4H': 'C4H — Alta',
      'C5-I': 'C5-I — Muy alta (industrial)',
      'C5-M': 'C5-M — Muy alta (marítima)',
    };
    const t = this.proyecto?.mediciones.tipoAmbiente;
    return t ? (labels[t] ?? t) : '';
  }

  constructor() {
    addIcons({
      calculatorOutline,
      alertCircleOutline,
      arrowBackOutline,
      documentOutline,
      optionsOutline,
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

    try {
      const catalogo = this.catalogoService.obtenerCatalogo();
      const capitulos = construirCapitulos(
        this.proyecto.mediciones,
        catalogo,
        this.motor,
      );
      const config =
        this.proyecto.costesIndirectosConfig ??
        generarCIporDefecto(this.proyecto.mediciones.plazoMeses);
      const ci = configACostesIndirectos(config);
      this.presupuesto = this.motor.calcularPresupuesto(
        this.proyecto.id,
        this.proyecto.mediciones,
        capitulos,
        ci,
        catalogo,
      );
      this.superficieTotal = this.calcularSuperficie(this.proyecto.mediciones);
      this.plazasTotales = this.motor.plazasTotalesCalculadas(
        this.proyecto.mediciones,
      );

      // Si el motor no pudo derivar €/m² (sup PB = 0) pero tenemos
      // ancho×largo, recalculamos sobre la superficie estimada.
      if (this.presupuesto.euroPorM2 === 0 && this.superficieTotal > 0) {
        const euroPorM2 =
          Math.round((this.presupuesto.totalContrata / this.superficieTotal) * 100) / 100;
        this.presupuesto = { ...this.presupuesto, euroPorM2 };
      }
    } catch (e: unknown) {
      console.error('[Resultado] cálculo fallido', e);
      this.errorMensaje =
        'No se ha podido calcular el presupuesto: ' +
        (e instanceof Error ? e.message : 'error desconocido');
    }
  }

  private calcularSuperficie(m: MedicionesProyecto): number {
    const sup = this.motor.superficieTotal_m2(m);
    if (sup > 0) {
      return sup;
    }
    return (m.ancho_m ?? 0) * (m.largo_m ?? 0);
  }

  volverAMediciones(): void {
    if (this.proyecto) {
      this.router.navigate(['/mediciones', this.proyecto.id]);
    } else {
      this.router.navigate(['/home']);
    }
  }

  volverAHome(): void {
    this.router.navigate(['/home']);
  }

  irACostesIndirectos(): void {
    if (this.proyecto) {
      this.router.navigate(['/costes-indirectos', this.proyecto.id]);
    }
  }

  async exportarPDF(): Promise<void> {
    if (!this.presupuesto || !this.proyecto) {
      return;
    }

    this.descargandoPDF = true;
    await Promise.resolve();

    try {
      this.pdfExportService.generarOfertaPDF(this.presupuesto, this.proyecto);

      const toast = await this.toastController.create({
        message: 'PDF descargado correctamente',
        duration: 2000,
        position: 'bottom',
        color: 'success',
      });
      await toast.present();
    } catch (e: unknown) {
      console.error('[Resultado] exportación PDF fallida', e);
      const toast = await this.toastController.create({
        message: 'No se ha podido generar el PDF',
        duration: 2500,
        position: 'bottom',
        color: 'danger',
      });
      await toast.present();
    } finally {
      this.descargandoPDF = false;
    }
  }
}
