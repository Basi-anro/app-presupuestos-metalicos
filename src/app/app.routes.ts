import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'home',
    loadComponent: () => import('./pages/home/home.page').then((m) => m.HomePage),
  },
  {
    path: 'proyecto-nuevo',
    loadComponent: () =>
      import('./pages/proyecto-nuevo/proyecto-nuevo.page').then(
        (m) => m.ProyectoNuevoPage,
      ),
  },
  {
    path: 'subir-plano/:id',
    loadComponent: () =>
      import('./pages/subir-plano/subir-plano.page').then(
        (m) => m.SubirPlanoPage,
      ),
  },
  {
    path: 'clasificar/:id',
    loadComponent: () =>
      import('./pages/clasificar/clasificar.page').then(
        (m) => m.ClasificarPage,
      ),
  },
  {
    path: 'mediciones/:id',
    loadComponent: () =>
      import('./pages/mediciones/mediciones.page').then(
        (m) => m.MedicionesPage,
      ),
  },
  {
    path: 'resultado/:id',
    loadComponent: () =>
      import('./pages/resultado/resultado.page').then(
        (m) => m.ResultadoPage,
      ),
  },
  {
    path: 'costes-indirectos/:id',
    loadComponent: () =>
      import('./pages/costes-indirectos/costes-indirectos.page').then(
        (m) => m.CostesIndirectosPage,
      ),
  },
  {
    path: '',
    redirectTo: 'home',
    pathMatch: 'full',
  },
];
