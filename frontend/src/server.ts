import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { request as httpRequest } from 'node:http';
import { join } from 'node:path';

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();
const angularApp = new AngularNodeAppEngine();

/**
 * Sonde de vie du serveur SSR (Docker HEALTHCHECK, probes Kubernetes).
 */
app.get('/healthz', (_req, res) => {
  res.json({ status: 'UP' });
});

/**
 * Relais vers le backend Spring Boot quand BACKEND_URL est défini (Docker Compose) :
 * le navigateur n'appelle que l'origine du frontend, sans CORS ni port backend publié.
 * En Kubernetes, l'Ingress route ces chemins directement vers le backend.
 */
const backendUrl = process.env['BACKEND_URL'];
if (backendUrl) {
  const target = new URL(backendUrl);
  app.use(['/api', '/oauth2', '/login/oauth2'], (req, res) => {
    const upstream = httpRequest(
      {
        hostname: target.hostname,
        port: target.port || 80,
        method: req.method,
        path: req.originalUrl,
        headers: {
          ...req.headers,
          host: target.host,
          // Permet au backend de construire les URL publiques (redirection OAuth).
          'x-forwarded-host': req.headers['x-forwarded-host'] ?? req.headers.host,
          'x-forwarded-proto': req.headers['x-forwarded-proto'] ?? req.protocol,
          'x-forwarded-for': req.socket.remoteAddress ?? '',
        },
      },
      (upstreamResponse) => {
        res.writeHead(upstreamResponse.statusCode ?? 502, upstreamResponse.headers);
        upstreamResponse.pipe(res);
      },
    );
    upstream.on('error', () => {
      if (!res.headersSent) {
        res.status(502).json({ status: 502, error: 'Bad Gateway', message: 'Backend indisponible' });
      } else {
        res.end();
      }
    });
    req.pipe(upstream);
  });
}

/**
 * Serve static files from /browser
 */
app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

/**
 * Handle all other requests by rendering the Angular application.
 */
app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) =>
      response ? writeResponseToNodeResponse(response, res) : next(),
    )
    .catch(next);
});

/**
 * Start the server if this module is the main entry point, or it is ran via PM2.
 * The server listens on the port defined by the `PORT` environment variable, or defaults to 4000.
 */
if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = process.env['PORT'] || 4000;
  const server = app.listen(port, (error) => {
    if (error) {
      throw error;
    }

    console.log(`Node Express server listening on http://localhost:${port}`);
  });

  // Node est le PID 1 du conteneur : sans gestionnaire, SIGTERM est ignoré et Kubernetes
  // attend la fin du délai de grâce (30 s) avant de tuer le pod. On termine les requêtes en cours.
  process.on('SIGTERM', () => server.close(() => process.exit(0)));
}

/**
 * Request handler used by the Angular CLI (for dev-server and during build) or Firebase Cloud Functions.
 */
export const reqHandler = createNodeRequestHandler(app);
