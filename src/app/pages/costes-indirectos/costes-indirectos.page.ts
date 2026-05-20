import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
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
  IonTitle,
  IonToggle,
  IonToolbar,
  ToastController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  alertCircleOutline,
  analyticsOutline,
  businessOutline,
  carOutline,
  cashOutline,
  flashOutline,
  peopleOutline,
} from 'ionicons/icons';

import {
  ConceptoCIEditable,
  CostesIndirectosConfig,
  generarCIporDefecto,
} from '../../core/models/costes-indirectos-config.model';
import { ProyectoGuardado } from '../../core/models/proyecto-guardado.model';
import { ProyectosService } from '../../core/services/proyectos.service';

type ClaveSeccion =
  | 'personal'
  | 'maquinaria'
  | 'instalaciones'
  | 'gastosVarios';

interface SeccionCI {
  clave: ClaveSeccion;
  titulo: string;
  icono: string;
}

interface PorcentajesEditables {
  seguros_pct: number;
  controlCalidad_pct: number;
  avales_pct: number;
  ingenieria_pct: number;
  proyecto_pct: number;
  estructura_pct: number;
  publicidad_pct: number;
  licenciaObras_pct: number;
  rematesLimpieza_pct: number;
  exitoAdjudicacion_pct: number;
}

@Component({
  selector: 'app-costes-indirectos',
  templateUrl: 'costes-indirectos.page.html',
  styleUrls: ['costes-indirectos.page.scss'],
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
    IonAccordion,
    IonAccordionGroup,
    IonItem,
    IonLabel,
    IonToggle,
  ],
})
export class CostesIndirectosPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly proyectosService = inject(ProyectosService);
  private readonly toastController = inject(ToastController);

  proyecto: ProyectoGuardado | undefined;
  config: CostesIndirectosConfig | undefined;
  porcentajes: PorcentajesEditables = {
    seguros_pct: 0,
    controlCalidad_pct: 0,
    avales_pct: 0,
    ingenieria_pct: 0,
    proyecto_pct: 0,
    estructura_pct: 0,
    publicidad_pct: 0,
    licenciaObras_pct: 0,
    rematesLimpieza_pct: 0,
    exitoAdjudicacion_pct: 0,
  };

  readonly secciones: SeccionCI[] = [
    { clave: 'personal', titulo: 'Personal de obra', icono: 'people-outline' },
    { clave: 'maquinaria', titulo: 'Maquinaria', icono: 'car-outline' },
    {
      clave: 'instalaciones',
      titulo: 'Instalaciones generales',
      icono: 'business-outline',
    },
    { clave: 'gastosVarios', titulo: 'Gastos varios', icono: 'flash-outline' },
  ];

  constructor() {
    addIcons({
      cashOutline,
      peopleOutline,
      carOutline,
      businessOutline,
      flashOutline,
      analyticsOutline,
      alertCircleOutline,
    });
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      return;
    }
    this.proyecto = this.proyectosService.getProyectoById(id);
    if (!this.proyecto) {
      return;
    }
    const base =
      this.proyecto.costesIndirectosConfig ??
      generarCIporDefecto(this.proyecto.mediciones.plazoMeses);
    this.config = this.clonar(base);
    this.porcentajes = {
      seguros_pct:           this.toPct(base.seguros_pct),
      controlCalidad_pct:    this.toPct(base.controlCalidad_pct),
      avales_pct:            this.toPct(base.avales_pct),
      ingenieria_pct:        this.toPct(base.ingenieria_pct),
      proyecto_pct:          this.toPct(base.proyecto_pct ?? 0),
      estructura_pct:        this.toPct(base.estructura_pct),
      publicidad_pct:        this.toPct(base.publicidad_pct ?? 0),
      licenciaObras_pct:     this.toPct(base.licenciaObras_pct ?? 0),
      rematesLimpieza_pct:   this.toPct(base.rematesLimpieza_pct),
      exitoAdjudicacion_pct: this.toPct(base.exitoAdjudicacion_pct ?? 0),
    };
  }

  conceptosDe(clave: ClaveSeccion): ConceptoCIEditable[] {
    return this.config ? this.config[clave] : [];
  }

  totalConcepto(c: ConceptoCIEditable): number {
    if (!c.activo) {
      return 0;
    }
    return Math.round(c.numero * c.costeMensual * c.meses * 100) / 100;
  }

  totalSeccion(clave: ClaveSeccion): number {
    return this.conceptosDe(clave).reduce(
      (acc, c) => acc + this.totalConcepto(c),
      0,
    );
  }

  totalNoProporcional(): number {
    return this.secciones.reduce(
      (acc, s) => acc + this.totalSeccion(s.clave),
      0,
    );
  }

  sumaPorcentajes(): number {
    const p = this.porcentajes;
    return (
      p.seguros_pct +
      p.controlCalidad_pct +
      p.avales_pct +
      p.ingenieria_pct +
      p.estructura_pct +
      p.rematesLimpieza_pct
    );
  }

  cancelar(): void {
    if (this.proyecto) {
      this.router.navigate(['/resultado', this.proyecto.id]);
    } else {
      this.router.navigate(['/home']);
    }
  }

  volverAHome(): void {
    this.router.navigate(['/home']);
  }

  async guardar(): Promise<void> {
    if (!this.proyecto || !this.config) {
      return;
    }
    const guardado: CostesIndirectosConfig = {
      personal: this.config.personal,
      maquinaria: this.config.maquinaria,
      instalaciones: this.config.instalaciones,
      gastosVarios: this.config.gastosVarios,
      seguros_pct:           this.fromPct(this.porcentajes.seguros_pct),
      controlCalidad_pct:    this.fromPct(this.porcentajes.controlCalidad_pct),
      avales_pct:            this.fromPct(this.porcentajes.avales_pct),
      ingenieria_pct:        this.fromPct(this.porcentajes.ingenieria_pct),
      proyecto_pct:          this.fromPct(this.porcentajes.proyecto_pct),
      estructura_pct:        this.fromPct(this.porcentajes.estructura_pct),
      publicidad_pct:        this.fromPct(this.porcentajes.publicidad_pct),
      licenciaObras_pct:     this.fromPct(this.porcentajes.licenciaObras_pct),
      rematesLimpieza_pct:   this.fromPct(this.porcentajes.rematesLimpieza_pct),
      exitoAdjudicacion_pct: this.fromPct(this.porcentajes.exitoAdjudicacion_pct),
    };
    await this.proyectosService.guardarCostesIndirectos(
      this.proyecto.id,
      guardado,
    );
    const toast = await this.toastController.create({
      message: 'Costes indirectos guardados',
      duration: 2000,
      position: 'bottom',
      color: 'success',
    });
    await toast.present();
    this.router.navigate(['/resultado', this.proyecto.id]);
  }

  private clonar(c: CostesIndirectosConfig): CostesIndirectosConfig {
    return {
      ...c,
      personal: c.personal.map((x) => ({ ...x })),
      maquinaria: c.maquinaria.map((x) => ({ ...x })),
      instalaciones: c.instalaciones.map((x) => ({ ...x })),
      gastosVarios: c.gastosVarios.map((x) => ({ ...x })),
    };
  }

  private toPct(decimal: number): number {
    // Redondeo a 4 decimales para evitar artefactos tipo 0.06000000000001.
    return Math.round(decimal * 100 * 10000) / 10000;
  }

  private fromPct(p: number): number {
    return Math.round((p / 100) * 1_000_000) / 1_000_000;
  }
}
