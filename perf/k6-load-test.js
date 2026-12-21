import http from 'k6/http';
import { check, sleep, group } from 'k6';

/**
 * Test de charge QuickOrder (k6)
 *
 * Exécution locale :
 *   k6 run -e BASE_URL=http://localhost:4000 perf/k6-load-test.js
 *
 * Exécution via Docker (sans installer k6) :
 *   docker run --rm -i --network host -e BASE_URL=http://localhost:4000 grafana/k6 run - < perf/k6-load-test.js
 *
 * Variables optionnelles pour tester le parcours authentifié (commande + suivi) :
 *   -e CLIENT_EMAIL=amine.elamrani@quickorder.test -e CLIENT_PASSWORD=prenom@123
 */
export const options = {
  stages: [
    { duration: '20s', target: 10 }, // montée progressive
    { duration: '40s', target: 30 }, // charge soutenue
    { duration: '20s', target: 50 }, // pic
    { duration: '15s', target: 0 },  // retour au calme
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],     // < 1% d'erreurs
    http_req_duration: ['p(95)<500'],   // 95% des requêtes < 500ms
    'http_req_duration{name:menu_categories}': ['p(95)<300'],
    'http_req_duration{name:menu_plats}': ['p(95)<300'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8081';
const CLIENT_EMAIL = __ENV.CLIENT_EMAIL || '';
const CLIENT_PASSWORD = __ENV.CLIENT_PASSWORD || '';

export function setup() {
  let token = null;
  if (CLIENT_EMAIL && CLIENT_PASSWORD) {
    const loginRes = http.post(
      `${BASE_URL}/api/auth/login`,
      JSON.stringify({ email: CLIENT_EMAIL, password: CLIENT_PASSWORD }),
      { headers: { 'Content-Type': 'application/json' }, tags: { name: 'auth_login' } },
    );
    if (loginRes.status === 200) {
      token = loginRes.json('token');
    }
  }
  return { token };
}

export default function (data) {
  let firstPlatId = null;

  group('Consultation du menu', () => {
    const catRes = http.get(`${BASE_URL}/api/category`, { tags: { name: 'menu_categories' } });
    check(catRes, {
      'categories 200': (r) => r.status === 200,
    });

    const platsRes = http.get(`${BASE_URL}/api/plats`, { tags: { name: 'menu_plats' } });
    const ok = check(platsRes, {
      'plats 200': (r) => r.status === 200,
    });
    if (ok) {
      const plats = platsRes.json();
      if (Array.isArray(plats) && plats.length > 0) {
        firstPlatId = plats[0].id;
      }
    }

    if (firstPlatId) {
      const detailRes = http.get(`${BASE_URL}/api/plats/${firstPlatId}`, {
        tags: { name: 'plat_detail' },
      });
      check(detailRes, { 'plat detail 200': (r) => r.status === 200 });
    }
  });

  if (data.token && firstPlatId) {
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${data.token}`,
    };

    group('Historique & suivi client', () => {
      const histRes = http.get(`${BASE_URL}/api/commande/mes-commandes`, {
        headers,
        tags: { name: 'client_history' },
      });
      check(histRes, { 'historique 200': (r) => r.status === 200 });
    });

    // Crée une commande à emporter idempotente pour 10% des itérations
    if (Math.random() < 0.1) {
      group('Création commande idempotente', () => {
        const key = `k6-${__VU}-${__ITER}`;
        const payload = JSON.stringify({
          modeCommande: 'A_EMPORTER',
          tableRestaurant: null,
          adresseLivraison: null,
          ligneCommandes: [{ quantite: 1, plat: { id: firstPlatId } }],
        });
        const orderRes = http.post(`${BASE_URL}/api/commande`, payload, {
          headers: { ...headers, 'Idempotency-Key': key },
          tags: { name: 'create_order' },
        });
        check(orderRes, { 'create order 201': (r) => r.status === 201 });

        const orderId = orderRes.json('id');
        if (orderId) {
          // Vérification idempotence : le même Idempotency-Key renvoie la même commande
          const replayRes = http.post(`${BASE_URL}/api/commande`, payload, {
            headers: { ...headers, 'Idempotency-Key': key },
            tags: { name: 'create_order_replay' },
          });
          check(replayRes, {
            'replay returns same id': (r) => r.status === 201 && r.json('id') === orderId,
          });

          const trackRes = http.get(`${BASE_URL}/api/commande/${orderId}/suivi`, {
            headers,
            tags: { name: 'order_tracking' },
          });
          check(trackRes, { 'tracking 200': (r) => r.status === 200 });
        }
      });
    }
  }

  sleep(1);
}
