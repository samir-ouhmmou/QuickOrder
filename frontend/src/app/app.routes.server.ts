import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  {
    path: 'restaurant',
    renderMode: RenderMode.Client,
  },
  {
    path: 'paiement/:commandeId',
    renderMode: RenderMode.Client,
  },
  {
    path: 'commande/:id/suivi',
    renderMode: RenderMode.Client,
  },
  {
    path: 'client/historique',
    renderMode: RenderMode.Client,
  },
  {
    path: 'client/profil',
    renderMode: RenderMode.Client,
  },
  {
    path: 'auth/callback',
    renderMode: RenderMode.Client,
  },
  {
    path: 'gerant',
    renderMode: RenderMode.Client,
  },
  {
    path: 'gerant/**',
    renderMode: RenderMode.Client,
  },
  {
    path: 'admin',
    renderMode: RenderMode.Client,
  },
  {
    path: 'admin/**',
    renderMode: RenderMode.Client,
  },
  {
    // Catalogue en direct : rendu à chaque requête, pas figé au build (le backend n'existe pas au build).
    path: 'carte',
    renderMode: RenderMode.Server,
  },
  {
    path: 'plats/:categoryId',
    renderMode: RenderMode.Server,
  },
  {
    path: 'plat/:id',
    renderMode: RenderMode.Client,
  },
  {
    path: '**',
    renderMode: RenderMode.Prerender,
  },
];
