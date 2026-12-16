// Chemin relatif : le navigateur appelle toujours sa propre origine.
// - ng serve      : proxy.conf.json renvoie /api vers http://localhost:8081
// - Docker/SSR    : server.ts relaie /api vers BACKEND_URL
// - Kubernetes    : l'Ingress route /api vers le Service backend
// Côté serveur (SSR), serverApiInterceptor préfixe ces URL avec BACKEND_URL.
export const API_BASE_URL = '/api';
