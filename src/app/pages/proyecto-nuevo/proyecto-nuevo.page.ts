import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonContent,
  IonDatetime,
  IonDatetimeButton,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonModal,
  IonNote,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToolbar,
  ToastController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { addCircleOutline, documentTextOutline } from 'ionicons/icons';

import { MedicionesProyecto } from '../../core/models/mediciones.model';
import { ProyectoGuardado } from '../../core/models/proyecto-guardado.model';
import { ProyectosService } from '../../core/services/proyectos.service';

function plantillaMediciones(): MedicionesProyecto {
  return {
    nombre: '',
    cliente: '',
    fecha: new Date(),
    plazoMeses: 0,
    tipoAmbiente: 'C4H',
    resistenciaFuego: 'R30',

    tipoRejilla: '4-7-4',
    ancho_m: 0,
    largo_m: 0,
    superficiePB_m2: 0,
    superficieP1_m2: 0,
    superficieP2_m2: 0,
    plazasPB: 0,
    plazasP1: 0,
    plazasP2: 0,

    perimetroPB_m: 0,
    perimetroP1_m: 0,
    perimetroP2_m: 0,
    numRampas: 0,
    anchoRampa_m: 0,
    longitudRampa_m: 0,

    pilotesLadoCorto: 0,
    pilotesLadoLargo: 0,
    pilotesPerimetrales: 0,
    pilotesCentrales: 0,

    pilaresPB: 0,
    pilaresP1: 0,

    tramosEscalera: 0,
    biondas: 0,
    tramexEscaleras: 0,
    vierteaguasPilares: 0,
    juntaDilatacion_m: 0,

    tipoAguas: '2aguas',
    canalones_ml: 0,
    bajantes_ml: 0,

    repercusionAceroKgM2: 50,
    alturaPlanta_m: 3.2,

    tieneExcavacion: true,
    profundidadExcavacion_m: 1.5,

    tieneMarquesinas: false,
    marquesinas_m2: 0,

    tieneInstalacionElectrica: true,
    tienePCI: true,
    tieneCentroTransformacion: true,
    tieneAnios: true,
    tienePararrayos: true,
    tieneAscensor: true,
    tieneRedaccionProyecto: true,
    tieneEstudioGeotecnico: true,

    precioInstalacionElectrica: 24,
    precioPCI: 12,
    precioCentroTransformacion: 130000,
    precioAnios: 38373.29,
    precioPararrayos: 7000,
    precioAscensor: 22000,
    precioRedaccionProyecto: 50000,
    precioEstudioGeotecnico: 4500,
  };
}

@Component({
  selector: 'app-proyecto-nuevo',
  templateUrl: 'proyecto-nuevo.page.html',
  styleUrls: ['proyecto-nuevo.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButtons,
    IonButton,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardContent,
    IonIcon,
    IonList,
    IonItem,
    IonLabel,
    IonInput,
    IonSelect,
    IonSelectOption,
    IonDatetime,
    IonDatetimeButton,
    IonModal,
    IonNote,
  ],
})
export class ProyectoNuevoPage {
  private readonly fb = inject(FormBuilder);
  private readonly proyectosService = inject(ProyectosService);
  private readonly router = inject(Router);
  private readonly toastController = inject(ToastController);

  readonly form: FormGroup = this.fb.group({
    nombre: ['', [Validators.required, Validators.minLength(3)]],
    cliente: ['', [Validators.required]],
    fecha: [new Date().toISOString(), [Validators.required]],
    plazoMeses: [4, [Validators.required, Validators.min(1)]],
    tipoAmbiente: ['C4H', [Validators.required]],
    resistenciaFuego: ['R30', [Validators.required]],
  });

  constructor() {
    addIcons({ addCircleOutline, documentTextOutline });
  }

  get nombre() { return this.form.controls['nombre']; }
  get cliente() { return this.form.controls['cliente']; }
  get fecha() { return this.form.controls['fecha']; }
  get plazoMeses() { return this.form.controls['plazoMeses']; }
  get tipoAmbiente() { return this.form.controls['tipoAmbiente']; }
  get resistenciaFuego() { return this.form.controls['resistenciaFuego']; }

  async continuar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { nombre, cliente, fecha, plazoMeses, tipoAmbiente, resistenciaFuego } =
      this.form.value;

    const mediciones: MedicionesProyecto = {
      ...plantillaMediciones(),
      nombre,
      cliente,
      fecha: new Date(fecha),
      plazoMeses: Number(plazoMeses),
      tipoAmbiente,
      resistenciaFuego,
    };

    const proyecto: ProyectoGuardado = {
      id: crypto.randomUUID(),
      mediciones,
    };

    await this.proyectosService.addProyecto(proyecto);

    const toast = await this.toastController.create({
      message: 'Proyecto creado correctamente',
      duration: 2000,
      position: 'bottom',
      color: 'success',
    });
    await toast.present();

    this.router.navigate(['/subir-plano', proyecto.id]);
  }

  cancelar(): void {
    this.router.navigate(['/home']);
  }
}
