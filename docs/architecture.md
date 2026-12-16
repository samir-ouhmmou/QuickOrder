# Architecture

QuickOrder est un **monolithe** composé de trois éléments déployables. Il n'y a ni microservices, ni bus de messages : le volume et l'équipe ne le justifient pas, et un seul backend transactionnel garde les commandes, les paiements et le stock cohérents dans une même base.

```mermaid
flowchart TB
  subgraph Client
    NAV[Navigateur]
  end
  subgraph Entrée
    TR[Traefik v3.8<br/>Ingress Kubernetes]
  end
  subgraph App["Namespace quickorder"]
    FE["Frontend · Angular 22 SSR sur Express 5<br/>port 4000 · /healthz"]
    BE["Backend · Spring Boot 4.1 / Java 21<br/>8081 : API, /livez, /readyz<br/>8082 : Actuator (health, prometheus)"]
    PG[("PostgreSQL 16<br/>StatefulSet + PVC")]
    EX[postgres-exporter]
  end
  subgraph Mon["Namespace monitoring"]
    PR[Prometheus]
    GR[Grafana]
  end
  NAV --> TR
  TR -->|"/"| FE
  TR -->|"/api, /oauth2, /login/oauth2"| BE
  FE -->|"rendu SSR : http://backend:8081/api"| BE
  BE --> PG
  EX --> PG
  PR -.-> BE
  PR -.-> EX
  PR -.->|cAdvisor| K[kubelet]
  PR -.-> TR
  GR -.-> PR
```

Avec Docker Compose, il n'y a pas de Traefik : le serveur Express du frontend relaie lui-même `/api`, `/oauth2` et `/login/oauth2` vers le backend (variable `BACKEND_URL`). Le navigateur ne parle donc qu'à une seule origine.

## Composants

| Composant | Technologie | Rôle |
|---|---|---|
| Frontend | Angular 22.2, rendu serveur (SSR) avec Express 5, Node 24 | Pages client, gérant et administrateur. La carte (`/carte`) est rendue à chaque requête avec les données réelles. |
| Backend | Spring Boot 4.1.1, Spring Security 7, JPA/Hibernate, jjwt 0.13 | API REST, authentification JWT et Google OAuth2, règles métier (commandes, paiements, stock, tables). |
| Base | PostgreSQL 16 (image Debian) | Données. Le schéma est géré par Hibernate (`ddl-auto=update`). |

## API (préfixe `/api`)

| Zone | Routes | Accès |
|---|---|---|
| Public | `POST /auth/login`, `GET /auth/google/enabled`, `GET /category/**`, `GET /plats/**` | anonyme |
| Client | `/commande`, `/lignecommande`, `/paiement`, `/table`, `/utilisateur` | JWT valide |
| Gérant | `/gerant/commandes`, `/gerant/dashboard`, `/gerant/paiements`, `/gerant/stock`, `/gerant/tables`, ainsi que `POST`, `PUT` et `DELETE` sur `/category` et `/plats` | rôle `GERANT` ou `ADMIN` |
| Administration | `/admin/clients`, `/admin/dashboard` | rôle `ADMIN` |
| Exploitation | `/livez` et `/readyz` sur le port 8081 ; `/actuator/health` et `/actuator/prometheus` sur le port 8082 | anonyme ; le port 8082 n'est jamais exposé à l'extérieur |

Les règles sont centralisées dans [SecurityConfig.java](../backend/src/main/java/QuickOrder/Restauration/Config/SecurityConfig.java) et couvertes par `SecurityConfigTest`. Une requête anonyme vers une route protégée reçoit **403**, jamais une redirection vers Google. De mauvais identifiants donnent **401**.

## Flux d'authentification

1. `POST /api/auth/register` (public) crée un compte CLIENT ; `POST /api/auth/login` renvoie un JWT HS256, valable 24 h, qui contient `sub` (email), `role` et `id`.
2. Le frontend le stocke dans `localStorage` et l'ajoute en `Authorization: Bearer …` (via `authInterceptor`).
3. Le backend est sans état (pas de session HTTP). La clé `JWT_SECRET` est partagée par toutes les répliques, donc un jeton reste valable après un redémarrage ou sur une autre réplique.
4. Google OAuth2, s'il est activé : `/oauth2/authorization/google`, puis Google, puis `/login/oauth2/code/google` ; le backend redirige ensuite vers `FRONTEND_BASE_URL/auth/callback#token=…` (jeton dans le fragment, donc jamais envoyé dans les logs serveur).

## Choix techniques

| Décision | Raison |
|---|---|
| **Même origine** : le frontend appelle `/api` en relatif | Pas d'URL du backend compilée dans le JavaScript : une même image sert tous les environnements, et il n'y a pas de CORS en production. En développement, `proxy.conf.json` fait le relais ; avec Compose, c'est `server.ts` ; sur Kubernetes, l'Ingress. |
| `SERVER_API_ORIGIN` côté SSR | Pendant le rendu serveur, Node n'a pas d'origine. L'intercepteur `serverApiInterceptor` préfixe `/api` par `BACKEND_URL` (réseau interne). |
| Port de management séparé (8082) | Les métriques et le détail de santé ne sont jamais servis par le port public. L'Ingress ne route que le port 8081. |
| Readiness dépendante de la base, liveness non | Si PostgreSQL tombe, les pods sortent du load balancer sans être redémarrés en boucle. |
| Profils `dev` / `prod` | `prod` (valeur par défaut des images) exige `DB_URL`, `DB_USERNAME` et `DB_PASSWORD`, et ne crée pas de données de démonstration. `dev` a des valeurs par défaut pour la base locale du Compose. |
| `/carte` en `RenderMode.Server` | Le prérendu figeait au moment du build une erreur de connexion à l'API. |

## Limites connues

- **Pas de migrations versionnées** : `ddl-auto=update` ajoute des colonnes mais n'en supprime ni n'en renomme jamais. Il faudrait passer à Flyway avant une vraie production.
- **Initialiseurs non protégés contre la concurrence** : les initialiseurs (admin, gérant, tables, menu) supposent un seul backend au premier démarrage. Sur Kubernetes, le premier déploiement démarre donc avec 1 réplique ; l'HPA est appliqué ensuite (voir [kubernetes.md](kubernetes.md)).
- **Double appel au chargement des pages SSR** : la clé du cache de transfert SSR diffère entre le serveur (URL absolue) et le navigateur (`/api`). Le navigateur refait donc l'appel API à l'hydratation. C'est sans effet fonctionnel, mais cela double les lectures (commentaire `shortcut:` dans `server-api.interceptor.ts`).
- **Page de débogage exposée** : la route `/jwt-test` existe encore dans le frontend.
- **JWT stocké dans `localStorage`** : il est lisible par un script injecté (XSS). Voir [security.md](security.md).
