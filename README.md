# 🍔 QuickOrder

Application de commande pour restaurant : un client consulte la carte, commande depuis sa table et paie ; le gérant suit les commandes, les tables, le stock et les paiements ; l'administrateur gère les clients et consulte les statistiques.

`Spring Boot 4.1` · `Java 21` · `Angular 22 (SSR)` · `PostgreSQL 16` · `Docker` · `Kubernetes (kind)` · `Traefik` · `GitHub Actions` · `Prometheus` · `Grafana` · `Trivy`

> **Architecture réelle : une application monolithique** (un backend Spring Boot, un frontend Angular, une base PostgreSQL). Les anciennes mentions de microservices, Kafka, AKS, Terraform, Jenkins, SonarQube ou Flyway décrivaient une cible qui n'a pas été implémentée ; elles ont été retirées.

```mermaid
flowchart LR
  U[Navigateur] -->|HTTP| T[Traefik / port publié]
  T -->|/| F[Frontend Angular SSR<br/>Node 24 · :4000]
  T -->|/api, /oauth2| B[Backend Spring Boot<br/>:8081 API · :8082 métriques]
  F -->|SSR + proxy /api| B
  B -->|JDBC| P[(PostgreSQL 16)]
  PR[Prometheus] -.->|/actuator/prometheus| B
  PR -.-> E[postgres-exporter] -.-> P
  G[Grafana] -.-> PR
```

## Démarrage rapide

Trois façons de lancer le projet, de la plus simple à la plus complète :

| Mode | Pour | URL | Documentation |
|---|---|---|---|
| Docker Compose | tout lancer en une commande | http://localhost:4000 | [docs/docker.md](docs/docker.md) |
| Développement | coder avec rechargement à chaud | http://localhost:4200 | ci-dessous |
| Kubernetes (kind) | tester le déploiement, l'HPA, la supervision | http://quickorder.localhost:8080 | [docs/kubernetes.md](docs/kubernetes.md) |

### Docker Compose

```powershell
Copy-Item .env.example .env     # puis renseigner POSTGRES_PASSWORD et JWT_SECRET
docker compose up -d --build
docker compose ps               # attendre "healthy" sur les 3 services
```

`docker compose down` arrête la pile **sans** supprimer les données. Ne jamais ajouter `-v` (cela supprime le volume PostgreSQL).

### Développement (backend et frontend en local)

Prérequis : Docker, JDK 21, Node.js 24.

```powershell
# 1. Base de données (lit .env à la racine)
docker compose up -d postgres

# 2. Backend : profil dev par défaut, base localhost:5434 ; mot de passe et JWT_SECRET lus dans ../.env
cd backend
.\mvnw spring-boot:run          # http://localhost:8081

# 3. Frontend, dans un second terminal
cd frontend
npm install                     # première fois seulement
npm start                       # http://localhost:4200, /api relayé vers :8081 (proxy.conf.json)
```

Les variables du backend sont décrites dans [backend/.env.example](backend/.env.example) et celles de Docker Compose dans [.env.example](.env.example).

## Comptes

- **Administrateur** : si `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_FIRST_NAME` et `ADMIN_LAST_NAME` sont renseignées, le compte est créé au premier démarrage sur une base sans administrateur. Si elles sont absentes, le démarrage continue sans créer de compte administrateur.
- **Gérant** (optionnel) : renseigner les 4 variables `MANAGER_EMAIL`, `MANAGER_PASSWORD`, `MANAGER_FIRST_NAME` et `MANAGER_LAST_NAME` ensemble. Si l'adresse correspond déjà à un compte gérant, son mot de passe n'est pas modifié. Pour le réinitialiser, ajouter `MANAGER_RESET_PASSWORD=true` le temps d'un redémarrage, puis le retirer.
- **Clients de démonstration** : le profil `dev` uniquement crée 10 comptes `@quickorder.test` et 15 tables, de façon idempotente (les données existantes ne sont jamais remplacées) :
  - adresses : `amine.elamrani`, `youssef.bennani`, `salma.alaoui`, `imane.berrada`, `hamza.idrissi`, `fatima.zahra`, `omar.mansouri`, `sara.chraibi`, `mehdi.lahlou` et `ghita.tazi`, chacune suivie de `@quickorder.test`.
  - mot de passe : littéralement `prenom@123`, identique pour tous (le mot « prenom » n'est pas remplacé par le prénom).
  - Docker Compose et Kubernetes utilisent le profil `prod`, qui ne crée pas ces comptes.
- **Inscription** : un client crée son compte sur `/inscription` (lien depuis la page de connexion), via `POST /api/auth/register` (rôle CLIENT, email en minuscules, mot de passe de 8 à 72 caractères). La connexion Google, si elle est activée, crée aussi un compte client.

### Connexion Google (optionnelle)

Désactivée par défaut. Pour l'activer :

1. Créer un client OAuth 2.0 « application Web » dans Google Cloud Console.
2. Autoriser l'URI de redirection qui correspond à l'environnement :

   | Environnement | URI de redirection |
   |---|---|
   | Développement (`ng serve` ou backend seul) | `http://localhost:8081/login/oauth2/code/google` |
   | Docker Compose | `http://localhost:4000/login/oauth2/code/google` |
   | Kubernetes (kind) | `http://quickorder.localhost:8080/login/oauth2/code/google` |

3. Définir `GOOGLE_OAUTH_ENABLED=true`, `GOOGLE_CLIENT_ID` et `GOOGLE_CLIENT_SECRET` dans l'environnement du backend uniquement. Ne jamais les mettre dans le frontend ni dans Git.

## Tests

```powershell
cd backend;  .\mvnw test                     # 37 tests JUnit / Mockito, sans base de données
cd frontend; npx ng test --watch=false       # 38 tests Vitest (jsdom)
```

## Documentation

| Document | Contenu |
|---|---|
| [docs/architecture.md](docs/architecture.md) | composants, flux, sécurité applicative, choix techniques |
| [docs/docker.md](docs/docker.md) | images, Compose, variables, sauvegarde et restauration PostgreSQL |
| [docs/kubernetes.md](docs/kubernetes.md) | cluster kind, Traefik, déploiement pas à pas, HPA, diagnostic |
| [docs/cicd.md](docs/cicd.md) | workflows GitHub Actions, publication GHCR, stratégie de tags |
| [docs/monitoring.md](docs/monitoring.md) | Prometheus, Grafana, tableau de bord, alertes |
| [docs/security.md](docs/security.md) | mesures en place, résultats Trivy, risques résiduels |

## Organisation

Méthode Scrum. Les modifications passent par Pull Request vers `main` ; la CI doit être verte avant la fusion.
