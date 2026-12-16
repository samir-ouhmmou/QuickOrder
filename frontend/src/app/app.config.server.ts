import { mergeApplicationConfig, ApplicationConfig } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';
import { SERVER_API_ORIGIN } from './core/server-api.interceptor';

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    // Adresse interne du backend pour les appels faits pendant le rendu serveur.
    { provide: SERVER_API_ORIGIN, useFactory: () => process.env['BACKEND_URL'] || 'http://localhost:8081' },
  ]
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
