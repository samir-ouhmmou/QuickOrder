import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { roleGuard } from './pages/carte/guards/role';
import { clientGuard } from './services/auth/client.guard';
import { managerGuard } from './services/auth/manager.guard';

export const routes: Routes = [
  { path: '', component: Home, title: 'Dar Dmana | Authentic Moroccan Catering' },
  {
    path: 'carte',
    loadComponent: () => import('./pages/carte/carte').then((m) => m.Carte),
    title: 'Notre carte | Dar Dmana',
  },
  {
    path: 'plat/:id',
    loadComponent: () => import('./pages/details-plat/details-plat').then((m) => m.DetailsPlat),
    title: 'Détails du plat | Dar Dmana',
  },
  {
    path: 'plats/:categoryId',
    loadComponent: () => import('./pages/plat/plat').then((m) => m.Plats),
    title: 'Plats | Dar Dmana',
  },
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login').then((m) => m.Login),
    title: 'Connexion | Dar Dmana',
  },
  {
    path: 'inscription',
    loadComponent: () => import('./pages/inscription/inscription').then((m) => m.Inscription),
    title: 'Créer un compte | Dar Dmana',
  },
  {
    path: 'restaurant',
    loadComponent: () => import('./pages/restaurant/restaurant').then((m) => m.Restaurant),
    title: 'Commander | Dar Dmana',
  },
  {
    path: 'paiement/:commandeId',
    loadComponent: () => import('./features/client/paiement/paiement').then((m) => m.Paiement),
    title: 'Paiement | Dar Dmana',
  },
  {
    path: 'commande/:id/suivi',
    loadComponent: () =>
      import('./features/client/commandes/suivi/suivi').then((m) => m.SuiviCommande),
    title: 'Suivi de commande | Dar Dmana',
  },
  {
    path: 'client/historique',
    loadComponent: () =>
      import('./features/client/commandes/historique/historique').then(
        (m) => m.HistoriqueCommandes,
      ),
    canActivate: [clientGuard],
    title: 'Mes commandes | Dar Dmana',
  },
  {
    path: 'client/profil',
    loadComponent: () => import('./features/client/profil/profil').then((m) => m.ProfilClient),
    canActivate: [clientGuard],
    title: 'Mon profil | Dar Dmana',
  },
  {
    path: 'gerant/dashboard',
    loadComponent: () => import('./pages/gerant/gerant').then((m) => m.Gerant),
    canActivate: [managerGuard],
    title: 'Vue d’ensemble | Dar Dmana',
  },
  {
    path: 'gerant',
    canActivate: [managerGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./pages/gerant/gerant').then((m) => m.Gerant),
        title: 'Gestion du restaurant | Dar Dmana',
      },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/gerant/dashboard/dashboard').then((m) => m.GerantDashboard),
        title: 'Tableau de bord gérant | Dar Dmana',
      },
      {
        path: 'commandes',
        loadComponent: () =>
          import('./features/gerant/commandes/commandes').then((m) => m.GerantCommandes),
        title: 'Gestion des commandes | Dar Dmana',
      },
    ],
  },
  {
    path: 'gerant/plats',
    loadComponent: () => import('./pages/gerant/gerant').then((m) => m.Gerant),
    canActivate: [managerGuard],
    title: 'Gestion des plats | Dar Dmana',
  },
  {
    path: 'gerant/tables',
    loadComponent: () => import('./pages/gerant/gerant').then((m) => m.Gerant),
    canActivate: [managerGuard],
    title: 'Gestion des tables | Dar Dmana',
  },
  {
    path: 'gerant/stock',
    loadComponent: () => import('./pages/gerant/gerant').then((m) => m.Gerant),
    canActivate: [managerGuard],
    title: 'Gestion du stock | Dar Dmana',
  },
  {
    path: 'gerant/paiements',
    loadComponent: () => import('./pages/gerant/gerant').then((m) => m.Gerant),
    canActivate: [managerGuard],
    title: 'Gestion des paiements | Dar Dmana',
  },
  {
    path: 'auth/callback',
    loadComponent: () =>
      import('./pages/login/google-callback').then((m) => m.GoogleCallback),
  },
  {
    path: 'jwt-test',
    loadComponent: () => import('./features/jwt-test/jwt-test').then((m) => m.JwtTest),
  },

  {
    path: 'admin',
    loadComponent: () =>
      import('./core/layout/admin-layout/admin-layout').then((m) => m.AdminLayout),
    canActivate: [roleGuard('ADMIN')],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        title: 'Tableau de bord | Dar Dmana',
        loadComponent: () => import('./features/admin/dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'commandes',
        title: 'Gestion des commandes | Dar Dmana',
        loadComponent: () =>
          import('./features/gerant/commandes/commandes').then((m) => m.GerantCommandes),
      },
      {
        path: 'clients',
        title: 'Gestion des clients | Dar Dmana',
        loadComponent: () => import('./features/admin/clients/client').then((m) => m.AdminClients),
      },
      {
        path: 'personnel',
        title: 'Gestion du personnel | Dar Dmana',
        loadComponent: () => import('./features/admin/personnel/personnel').then((m) => m.Personnel),
      },
      {
        path: 'utilisateurs',
        redirectTo: 'personnel',
        pathMatch: 'full',
      },
    ],
  },

  { path: '**', redirectTo: '' },
];
