import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonAccordion,
  IonAccordionGroup,
  IonBadge,
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonChip,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToggle,
  IonToolbar,
  ToastController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  alertCircleOutline,
  analyticsOutline,
  arrowUpOutline,
  build,
  business,
  buildOutline,
  carOutline,
  constructOutline,
  documentAttachOutline,
  earthOutline,
  footstepsOutline,
  gitBranchOutline,
  hammerOutline,
  helpCircleOutline,
  layersOutline,
  listOutline,
  optionsOutline,
  resizeOutline,
  squareOutline,
  trendingUpOutline,
  umbrellaOutline,
  warningOutline,
  waterOutline,
} from 'ionicons/icons';

import { MedicionesProyecto } from '../../core/models/mediciones.model';
import { ProyectoGuardado } from '../../core/models/proyecto-guardado.model';
import { CalculoPresupuestoService } from '../../core/services/calculo-presupuesto.service';
import { ProyectosService } from '../../core/services/proyectos.service';
import {
  ElementoImportado,
  clasificarAutomaticamente,
  resumenImportacion,
} from '../../core/services/clasificador.service';

type TipoCampo = 'number' | 'select' | 'toggle';

interface CampoMedicion {
  control: keyof MedicionesProyecto;
  label: string;
  tipo?: TipoCampo;
  helper?: string;
  opciones?: { valor: string; label: string }[];
  precioControl?: keyof MedicionesProyecto;
  precioHelper?: string;
  visibleCuando?: keyof MedicionesProyecto;
}

interface SeccionMediciones {
  value: string;
  titulo: string;
  descripcion: string;
  icono: string;
  campos: CampoMedicion[];
}

@Component({
  selector: 'app-mediciones',
  templateUrl: 'mediciones.page.html',
  styleUrls: ['mediciones.page.scss'],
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
    IonIcon,
    IonCard,
    IonCardContent,
    IonList,
    IonItem,
    IonLabel,
    IonInput,
    IonNote,
    IonAccordion,
    IonAccordionGroup,
    IonBadge,
    IonChip,
    IonSelect,
    IonSelectOption,
    IonToggle,
  ],
})
export class MedicionesPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly proyectosService = inject(ProyectosService);
  private readonly toastController = inject(ToastController);
  private readonly motor = new CalculoPresupuestoService();

  proyecto: ProyectoGuardado | undefined;
  form: FormGroup | undefined;
  elementosImportados: ElementoImportado[] = [];

  readonly secciones: SeccionMediciones[] = [
    {
      value: 'superficies',
      titulo: 'Superficies',
      descripcion: 'Medidas en metros y número de plazas por planta.',
      icono: 'layers-outline',
      campos: [
        {
          control: 'tipoRejilla',
          label: 'Tipo de rejilla',
          tipo: 'select',
          opciones: [
            { valor: '7.5', label: '7.5 m — Rejilla vertical estándar' },
            { valor: '4-8-4', label: '4-8-4 m — Calles de doble sentido' },
            { valor: '4-7-4', label: '4-7-4 m — Calles de sentido único' },
          ],
        },
        { control: 'ancho_m', label: 'Ancho del aparcamiento', helper: 'm' },
        { control: 'largo_m', label: 'Largo del aparcamiento', helper: 'm' },
        { control: 'superficiePB_m2', label: 'Superficie planta baja', helper: 'm²' },
        { control: 'superficieP1_m2', label: 'Superficie planta 1', helper: 'm²' },
        { control: 'superficieP2_m2', label: 'Superficie planta 2', helper: 'm²' },
        { control: 'plazasPB', label: 'Plazas planta baja', helper: 'ud' },
        { control: 'plazasP1', label: 'Plazas planta 1', helper: 'ud' },
        { control: 'plazasP2', label: 'Plazas planta 2', helper: 'ud' },
      ],
    },
    {
      value: 'perimetro',
      titulo: 'Perímetro y rampas',
      descripcion: 'Perímetro por planta y dimensiones de las rampas de acceso.',
      icono: 'git-branch-outline',
      campos: [
        { control: 'perimetroPB_m', label: 'Perímetro planta baja', helper: 'm' },
        { control: 'perimetroP1_m', label: 'Perímetro planta 1', helper: 'm' },
        { control: 'perimetroP2_m', label: 'Perímetro planta 2', helper: 'm' },
        { control: 'numRampas', label: 'Número de rampas', helper: 'ud' },
        { control: 'anchoRampa_m', label: 'Ancho de rampa', helper: 'm' },
        { control: 'longitudRampa_m', label: 'Longitud de rampa', helper: 'm' },
      ],
    },
    {
      value: 'pilotes',
      titulo: 'Pilotes y pilares',
      descripcion: 'Pilares por planta (los pilotes se calculan automáticamente desde ancho y rejilla).',
      icono: 'business',
      campos: [
        { control: 'pilaresPB', label: 'Pilares planta baja', helper: 'ud' },
        { control: 'pilaresP1', label: 'Pilares planta 1', helper: 'ud' },
      ],
    },
    {
      value: 'varios',
      titulo: 'Elementos varios',
      descripcion: 'Escaleras. Biondas, tramex, vierteaguas y junta de dilatación se calculan automáticamente.',
      icono: 'build-outline',
      campos: [
        { control: 'tramosEscalera', label: 'Tramos de escalera', helper: 'ud' },
      ],
    },
    {
      value: 'drenaje',
      titulo: 'Drenaje',
      descripcion: 'Tipo de cubierta. Canalones y bajantes se calculan automáticamente.',
      icono: 'water-outline',
      campos: [
        {
          control: 'tipoAguas',
          label: 'Tipo de drenaje',
          tipo: 'select',
          opciones: [
            { valor: '1agua', label: '1 agua — Forjado inclinado a un lado' },
            { valor: '2aguas', label: '2 aguas — Forjado con cumbrera central' },
          ],
        },
      ],
    },
    {
      value: 'estructura',
      titulo: 'Estructura',
      descripcion: 'Repercusión de acero estructural y altura de planta.',
      icono: 'hammer-outline',
      campos: [
        { control: 'repercusionAceroKgM2', label: 'Repercusión de acero', helper: 'kg/m²' },
        { control: 'alturaPlanta_m', label: 'Altura de planta', helper: 'm' },
      ],
    },
    {
      value: 'excavaciones',
      titulo: 'Excavaciones',
      descripcion: 'Profundidad media de la excavación.',
      icono: 'earth-outline',
      campos: [
        { control: 'tieneExcavacion', label: '¿Requiere excavación?', tipo: 'toggle' },
        {
          control: 'profundidadExcavacion_m',
          label: 'Profundidad de excavación',
          helper: 'm',
          visibleCuando: 'tieneExcavacion',
        },
      ],
    },
    {
      value: 'marquesinas',
      titulo: 'Marquesinas',
      descripcion: 'Superficie cubierta por marquesinas (longitudinales + estándar).',
      icono: 'umbrella-outline',
      campos: [
        { control: 'tieneMarquesinas', label: '¿Tiene marquesinas?', tipo: 'toggle' },
        {
          control: 'marquesinas_m2',
          label: 'Superficie de marquesinas',
          helper: 'm²',
          visibleCuando: 'tieneMarquesinas',
        },
      ],
    },
    {
      value: 'instalaciones',
      titulo: 'Instalaciones y servicios',
      descripcion:
        'Activa las partidas fijas que aplican a este proyecto.',
      icono: 'options-outline',
      campos: [
        {
          control: 'tieneInstalacionElectrica',
          label: 'Instalación eléctrica + iluminación',
          tipo: 'toggle',
          precioControl: 'precioInstalacionElectrica',
          precioHelper: '€/m²',
        },
        {
          control: 'tienePCI',
          label: 'PCI Básico',
          tipo: 'toggle',
          precioControl: 'precioPCI',
          precioHelper: '€/m²',
        },
        {
          control: 'tieneCentroTransformacion',
          label: 'Centro de transformación',
          tipo: 'toggle',
          precioControl: 'precioCentroTransformacion',
        },
        {
          control: 'tieneAnios',
          label: 'Baños y núcleos',
          tipo: 'toggle',
          precioControl: 'precioAnios',
        },
        {
          control: 'tienePararrayos',
          label: 'Pararrayos',
          tipo: 'toggle',
          precioControl: 'precioPararrayos',
        },
        {
          control: 'tieneAscensor',
          label: 'Ascensor',
          tipo: 'toggle',
          precioControl: 'precioAscensor',
        },
        {
          control: 'tieneRedaccionProyecto',
          label: 'Redacción de proyecto',
          tipo: 'toggle',
          precioControl: 'precioRedaccionProyecto',
        },
        {
          control: 'tieneEstudioGeotecnico',
          label: 'Estudio geotécnico',
          tipo: 'toggle',
          precioControl: 'precioEstudioGeotecnico',
        },
      ],
    },
  ];

  constructor() {
    addIcons({
      listOutline,
      alertCircleOutline,
      layersOutline,
      gitBranchOutline,
      business,
      buildOutline,
      waterOutline,
      hammerOutline,
      earthOutline,
      umbrellaOutline,
      analyticsOutline,
      arrowUpOutline,
      constructOutline,
      build,
      documentAttachOutline,
      carOutline,
      footstepsOutline,
      resizeOutline,
      squareOutline,
      trendingUpOutline,
      helpCircleOutline,
      optionsOutline,
      warningOutline,
    });
  }

  get proyectoTieneDXF(): boolean {
    return !!this.proyecto?.gruposGeometricos?.length;
  }

  get superficiePB(): number {
    return this.proyecto?.mediciones.superficiePB_m2 ?? 0;
  }

  get ancho(): number { return this.proyecto?.mediciones.ancho_m ?? 0; }
  get largo(): number { return this.proyecto?.mediciones.largo_m ?? 0; }
  get numRampas(): number { return this.proyecto?.mediciones.numRampas ?? 0; }
  get anchoRampa(): number { return this.proyecto?.mediciones.anchoRampa_m ?? 0; }
  get longitudRampa(): number { return this.proyecto?.mediciones.longitudRampa_m ?? 0; }

  private get medicionesActuales(): MedicionesProyecto {
    return { ...this.proyecto?.mediciones, ...this.form?.value } as MedicionesProyecto;
  }

  get ladoCorto(): number { return this.form ? this.motor.pilotesLadoCorto(this.medicionesActuales) : 0; }
  get ladoLargo(): number { return this.form ? this.motor.pilotesLadoLargo(this.medicionesActuales) : 0; }
  get perimetrales(): number { return this.form ? this.motor.pilotesPerimetrales(this.medicionesActuales) : 0; }
  get centrales(): number { return this.form ? this.motor.pilotesCentrales(this.medicionesActuales) : 0; }

  get calcBiondas(): number { return this.form ? this.motor.biondas(this.medicionesActuales) : 0; }
  get calcTramex(): number { return this.form ? this.motor.tramex_m2(this.medicionesActuales) : 0; }
  get calcVierteaguas(): number { return this.form ? this.motor.vierteaguasPilares(this.medicionesActuales) : 0; }
  get calcCanalones(): number { return this.form ? this.motor.canalones_ml(this.medicionesActuales) : 0; }
  get calcBajantes(): number { return this.form ? this.motor.bajantes_ml(this.medicionesActuales) : 0; }
  get calcJuntaDilatacion(): number { return this.form?.value?.ancho_m ?? 0; }

  get perimetroCalculado(): number {
    const v = this.form?.value;
    if (!v) return 0;
    const ancho = v.ancho_m ?? 0;
    const largo = v.largo_m ?? 0;
    return ancho > 0 && largo > 0 ? 2 * (ancho + largo) : 0;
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
    this.form = this.construirForm(this.proyecto.mediciones);

    const grupos = this.proyecto.gruposGeometricos ?? [];
    if (grupos.length > 0) {
      this.elementosImportados = resumenImportacion(
        clasificarAutomaticamente(grupos),
      );
    }
  }

  revisarClasificacion(): void {
    if (this.proyecto) {
      this.router.navigate(['/clasificar', this.proyecto.id]);
    }
  }

  private construirForm(m: MedicionesProyecto): FormGroup {
    const group: Record<string, unknown> = {};
    for (const seccion of this.secciones) {
      for (const campo of seccion.campos) {
        const valor = m[campo.control];
        if (campo.tipo === 'toggle') {
          group[campo.control] = [valor ?? true];
          if (campo.precioControl) {
            const precio = m[campo.precioControl] as number | null | undefined;
            group[campo.precioControl] = [precio ?? 0, [Validators.min(0)]];
          }
        } else if (campo.tipo === 'select') {
          group[campo.control] = [valor ?? '', [Validators.required]];
        } else {
          group[campo.control] = [
            (valor as number | null | undefined) ?? 0,
            [Validators.min(0)],
          ];
        }
      }
    }
    return this.fb.group(group);
  }

  controlOf(nombre: keyof MedicionesProyecto) {
    return this.form?.get(nombre as string);
  }

  cancelar(): void {
    this.router.navigate(['/home']);
  }

  async guardar(): Promise<void> {
    if (!this.proyecto || !this.form) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const valores = this.form.value as Partial<MedicionesProyecto>;
    const medicionesActualizadas: MedicionesProyecto = {
      ...this.proyecto.mediciones,
      ...valores,
    };

    // Persistir los campos calculados automáticamente.
    medicionesActualizadas.biondas = this.motor.biondas(medicionesActualizadas);
    medicionesActualizadas.tramexEscaleras = this.motor.tramex_m2(medicionesActualizadas);
    medicionesActualizadas.vierteaguasPilares = this.motor.vierteaguasPilares(medicionesActualizadas);
    medicionesActualizadas.canalones_ml = this.motor.canalones_ml(medicionesActualizadas);
    medicionesActualizadas.bajantes_ml = this.motor.bajantes_ml(medicionesActualizadas);
    medicionesActualizadas.juntaDilatacion_m = medicionesActualizadas.ancho_m;

    await this.proyectosService.actualizarMediciones(
      this.proyecto.id,
      medicionesActualizadas,
    );

    const toast = await this.toastController.create({
      message: 'Mediciones guardadas',
      duration: 2000,
      position: 'bottom',
      color: 'success',
    });
    await toast.present();

    this.router.navigate(['/resultado', this.proyecto.id]);
  }

  volverAHome(): void {
    this.router.navigate(['/home']);
  }
}
