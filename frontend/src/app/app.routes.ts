import { Routes } from '@angular/router';
import { JwtTest } from './features/jwt-test/jwt-test';
import { Home } from './pages/home/home';
import { Carte } from './pages/carte/carte';
import { DetailsPlat } from './pages/details-plat/details-plat';
import { Plats } from './pages/plat/plat';
import { Login } from './pages/login/login';
import { Inscription } from './pages/inscription/inscription';
import { GoogleCallback } from './pages/login/google-callback';
import { Restaurant } from './pages/restaurant/restaurant';
import { HistoriqueCommandes } from './features/client/commandes/historique/historique';
import { ProfilClient } from './features/client/profil/profil';
import { roleGuard } from './pages/carte/guards/role';
import { Dashboard } from './features/admin/dashboard/dashboard';
import { GerantDashboard } from './features/gerant/dashboard/dashboard';
import { GerantCommandes } from './features/gerant/commandes/commandes';
import { AdminLayout } from './core/layout/admin-layout/admin-layout';
import { Gerant } from './pages/gerant/gerant';
import { clientGuard } from './services/auth/client.guard';
import { managerGuard } from './services/auth/manager.guard';
import { Paiement } from './features/client/paiement/paiement';

export const routes: Routes = [
  { path: '', component: Home, title: 'Dar Dmana | Authentic Moroccan Catering' },
  { path: 'carte', component: Carte },
  { path: 'plat/:id', component: DetailsPlat, title: 'Détails du plat | Dar Dmana' },
  { path: 'plats/:categoryId', component: Plats },
  { path: 'login', component: Login },
  { path: 'inscription', component: Inscription, title: 'Créer un compte | Dar Dmana' },
  { path: 'restaurant', component: Restaurant },
  { path: 'paiement/:commandeId', component: Paiement, title: 'Paiement | Dar Dmana' },
  {
    path: 'client/historique',
    component: HistoriqueCommandes,
    canActivate: [clientGuard],
    title: 'Mes commandes | Dar Dmana',
  },
  {
    path: 'client/profil',
    component: ProfilClient,
    canActivate: [clientGuard],
    title: 'Mon profil | Dar Dmana',
  },
  {
    path: 'gerant/dashboard',
    component: Gerant,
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
        component: Gerant,
        title: 'Gestion du restaurant | Dar Dmana',
      },
      {
        path: 'dashboard',
        component: GerantDashboard,
        title: 'Tableau de bord gérant | Dar Dmana',
      },
      {
        path: 'commandes',
        component: GerantCommandes,
        title: 'Gestion des commandes | Dar Dmana',
      },
    ],
  },
  {
    path: 'gerant/plats',
    component: Gerant,
    canActivate: [managerGuard],
    title: 'Gestion des plats | Dar Dmana',
  },
  {
    path: 'gerant/tables',
    component: Gerant,
    canActivate: [managerGuard],
    title: 'Gestion des tables | Dar Dmana',
  },
  {
    path: 'gerant/stock',
    component: Gerant,
    canActivate: [managerGuard],
    title: 'Gestion du stock | Dar Dmana',
  },
  {
    path: 'gerant/paiements',
    component: Gerant,
    canActivate: [managerGuard],
    title: 'Gestion des paiements | Dar Dmana',
  },
  { path: 'auth/callback', component: GoogleCallback },
  { path: 'jwt-test', component: JwtTest },

  {
    path: 'admin',
    component: AdminLayout,
    canActivate: [roleGuard('ADMIN')],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        title: 'Tableau de bord | Dar Dmana',
        component: Dashboard,
      },
      // les autres pages ici
    ],
  },

  { path: '**', redirectTo: '' },
];
