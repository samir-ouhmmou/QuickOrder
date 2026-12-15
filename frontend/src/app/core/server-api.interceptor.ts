import { HttpInterceptorFn } from '@angular/common/http';
import { InjectionToken, inject } from '@angular/core';
import { API_BASE_URL } from './api';

/** Adresse interne du backend, fournie uniquement côté serveur (app.config.server.ts). */
export const SERVER_API_ORIGIN = new InjectionToken<string>('SERVER_API_ORIGIN');

/**
 * Pendant le rendu SSR, une URL relative "/api/..." n'a pas d'origine utilisable :
 * on la préfixe avec l'adresse interne du backend (réseau Docker / Service Kubernetes).
 * Dans le navigateur, le jeton n'est pas fourni et la requête reste inchangée.
 * shortcut: l'URL réécrite change la clé du cache de transfert SSR, donc le navigateur
 * refait l'appel à l'hydratation sur les routes rendues côté serveur ; à revoir si ces pages deviennent lourdes.
 */
export const serverApiInterceptor: HttpInterceptorFn = (request, next) => {
  const origin = inject(SERVER_API_ORIGIN, { optional: true });
  if (!origin || !request.url.startsWith(API_BASE_URL)) {
    return next(request);
  }
  return next(request.clone({ url: origin.replace(/\/+$/, '') + request.url }));
};
