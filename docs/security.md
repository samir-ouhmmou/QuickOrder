# Sécurité

Ce document décrit l'état au 15/12/2026 : les mesures en place, les résultats des scans Trivy et les risques qui restent à traiter.

## Mesures en place

### Application

| Sujet | Mesure |
|---|---|
| Autorisations | Règles par rôle centralisées dans `SecurityConfig`. `/api/admin/**` est réservé à `ADMIN` ; `/api/gerant/**` ainsi que l'écriture sur les plats et catégories sont réservés à `ADMIN` et `GERANT`. 7 tests (`SecurityConfigTest`) verrouillent ces règles. |
| Codes d'erreur | Requête anonyme sur l'API : 403, jamais de redirection vers Google. Mauvais identifiants : 401. `/error` est public, pour que les vrais codes arrivent au client. |
| JWT | HS256, clé `JWT_SECRET` en Base64 d'au moins 256 bits (jjwt refuse une clé plus courte), expiration à 24 h. Aucune valeur par défaut : le backend ne démarre pas sans la clé. Un jeton forgé ou modifié est refusé (vérifié). |
| Mots de passe | Hachés avec BCrypt |
| CORS | Origines autorisées configurées par `CORS_ALLOWED_ORIGINS` (par défaut `http://localhost:*` et `http://127.0.0.1:*`). Le frontend appelle l'API depuis la même origine en Compose et sur Kubernetes, donc le CORS ne sert qu'en développement. |
| Actuator | Seuls `health` et `prometheus` sont exposés, sur le port de management 8082, sans détail de santé (`show-details=never`). Ce port n'est publié ni par Compose, ni par l'Ingress. |
| Rendu serveur | `NG_ALLOWED_HOSTS` : un en-tête `Host` inconnu donne 400, ce qui empêche le détournement des requêtes serveur (SSRF). |
| Secrets | Aucun dans Git ni dans les images. `.env`, `*.secret.env` et `application-local.properties` sont ignorés par Git et exclus des contextes Docker. `application-local.properties` a été retiré du suivi Git, mais le fichier reste sur le poste. |

### Conteneurs et Kubernetes

| Sujet | Mesure |
|---|---|
| Utilisateurs | Aucun processus applicatif en root : backend 10001, frontend 1000, Prometheus 65534, Grafana 472, Traefik 65532, PostgreSQL 999 sur Kubernetes |
| Système de fichiers | En lecture seule ; seuls `/tmp` et les répertoires de données sont inscriptibles |
| Capacités | `drop: ALL`, `allowPrivilegeEscalation: false`, `seccompProfile: RuntimeDefault`. La Pod Security Admission `restricted` est appliquée aux namespaces `quickorder`, `traefik` et `monitoring`. |
| Réseau | NetworkPolicies en liste blanche (voir [kubernetes.md](kubernetes.md#sécurité-réseau-networkpolicies)). PostgreSQL n'est joignable que par le backend et l'exporter. Sur l'hôte, Compose publie PostgreSQL et le frontend sur `127.0.0.1` uniquement. |
| RBAC | Traefik est limité au namespace `quickorder`. Prometheus est en lecture seule sur `pods` et `nodes`, avec `nodes/metrics` mais **pas** `nodes/proxy`. |
| Images | Bases Alpine mises à jour au build ; versions épinglées (Traefik 3.8.2, Prometheus 3.17.0, Grafana 13.4.0, postgres-exporter 0.21.1) |
| Chaîne CI/CD | Actions épinglées par SHA, permissions minimales, publication uniquement après une CI verte (voir [cicd.md](cicd.md)) |

## Résultats Trivy

Trivy 0.77.0, sévérités HIGH et CRITICAL, failles ayant un correctif.

| Cible | Avant | Après | Correctifs |
|---|---|---|---|
| Image backend | 4 CRITICAL, 22 HIGH | **0** | Tomcat 11.0.24 → 11.0.25 (4 CRITICAL) et Jackson 2.21.5 → 2.21.7 / 3.1.5 → 3.1.7, imposés dans `pom.xml` sans changer de version de Spring Boot ; `apk upgrade` pour busybox, openssl et sqlite |
| Image frontend | 0 | **0** | |
| `package-lock.json` | 1 HIGH | **0** | `body-parser` 2.3.0 → 2.4.0 (DoS, CVE-2026-111181), dépendance d'Express. Invisible dans le scan d'image, car Angular l'embarque dans `server.mjs`. |
| `pom.xml` | 0 | **0** | |
| Manifests Kubernetes | 1 CRITICAL, 1 HIGH | **0** | KSV-0041 : Traefik pouvait lire les Secrets de tout le cluster, il est maintenant limité à un namespace. KSV-0047 : `nodes/proxy` de Prometheus retiré. |
| Dockerfiles | 0 | **0** | |
| Secrets commités | 0 | **0** | |

> Les surcharges de versions dans `pom.xml` (`tomcat.version`, `jackson-bom.version`, `jackson-2-bom.version`) sont à **retirer** dès qu'une version de Spring Boot embarque des versions égales ou supérieures. Sinon, elles finiront par bloquer de futures mises à jour de sécurité.

Constats MEDIUM et LOW conservés, avec leur justification :

| Constat | Justification |
|---|---|
| KSV-0113 : Traefik lit les Secrets du namespace `quickorder` | Son fournisseur Ingress l'exige pour démarrer (testé : sans ce droit, le routage échoue). L'exposition est limitée à ce namespace. |
| KSV-0125 : images Docker Hub « non approuvées » | Images officielles, en version épinglée. Un registre interne avec signature est hors du périmètre d'un environnement local. |
| KSV-0020 et KSV-0021 : UID ou GID inférieur à 10000 (postgres, grafana, frontend) | Ce sont les UID prévus par les images officielles (999, 472, 1000). Ils ne sont pas root. |

## Risques résiduels (à traiter avant une vraie production)

| Gravité | Risque | Recommandation |
|---|---|---|
| Haute | **Pas de HTTPS** : en local, tout circule en HTTP | TLS sur l'Ingress (cert-manager) et cookies ou en-têtes `Secure` |
| Haute | **JWT dans `localStorage`** : lisible en cas de faille XSS | cookie `HttpOnly; Secure; SameSite`, ou jeton court avec rafraîchissement |
| Moyenne | **Pas de limitation de débit** sur `POST /api/auth/login` et `POST /api/auth/register` (essais de mots de passe ou création de comptes en masse) | middleware `RateLimit` de Traefik ou bucket4j |
| Moyenne | **Pas de révocation de JWT** : un jeton volé reste valable 24 h | durée de vie plus courte avec un jeton de rafraîchissement, ou liste de révocation |
| Moyenne | **`ddl-auto=update`** : schéma modifié par Hibernate au démarrage, sans historique | migrations Flyway |
| Moyenne | **Page `/jwt-test`** accessible dans le frontend (affichage du jeton) | retirer la route en production |
| Faible | **Mot de passe de la base de développement dans l'historique Git** (ancien `docker-compose.yml`, `.vscode/settings.json`, retiré du suivi le 15/12/2026) | changer ce mot de passe sur la base locale (`ALTER USER`, puis `POSTGRES_PASSWORD` dans `.env`) ; ne jamais le réutiliser ailleurs |
| Faible | **Mot de passe de démonstration commun** (`prenom@123`) | seulement en profil `dev` ; ne jamais activer `dev` sur des données réelles |
| Faible | **postgres-exporter** se connecte avec l'utilisateur applicatif | rôle dédié `pg_monitor` |
| Faible | **TLS du kubelet non vérifié** par Prometheus (cluster kind) | `serverTLSBootstrap` sur un vrai cluster |
| Faible | **Grafana** : un seul compte administrateur, accès par `port-forward` | SSO ou comptes nominatifs si l'outil est partagé |

## Bonnes pratiques pour l'équipe

- **Ne jamais committer** `.env`, `*.secret.env`, `application-local.properties` ou une vraie valeur dans un `*.example`. Le job `trivy-repo` de la CI détecte les secrets commités.
- **Générer une clé JWT par environnement** : `openssl rand -base64 32`.
- **En cas de fuite d'un secret**, le changer immédiatement (le supprimer de Git ne suffit pas, l'historique le conserve) :
  - `JWT_SECRET` : la nouvelle valeur invalide tous les jetons existants.
  - `POSTGRES_PASSWORD` : `ALTER USER`, puis mise à jour du secret.
