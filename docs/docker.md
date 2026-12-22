# Docker et Docker Compose

## Images

| Image | Dockerfile | Base d'exécution | Utilisateur | Taille | Trivy HIGH/CRITICAL |
|---|---|---|---|---|---|
| `quickorder-backend` | [backend/Dockerfile](../backend/Dockerfile) | `eclipse-temurin:21-jre-alpine` (+ `apk upgrade`) | 10001 | ~440 Mo | 0 |
| `quickorder-frontend` | [frontend/Dockerfile](../frontend/Dockerfile) | `node:24-alpine` (npm, npx, yarn et corepack retirés) | 1000 (`node`) | ~315 Mo | 0 |

Points communs :

- **Build multi-étapes** : l'image finale ne contient ni JDK, ni Maven, ni `node_modules`, ni sources. Le JDK, Maven et les outils Node ne servent qu'à l'étape de build.
- **Caches BuildKit** (`~/.m2` et `~/.npm`) : une modification du code ne retélécharge pas les dépendances.
- **Jar en couches (backend)** : dépendances, chargeur, snapshots, puis application. Après un changement de code, seule la dernière couche, légère, change.
- **Aucun secret dans l'image** : `.dockerignore` exclut `.env*` et `application-local.properties`. Toute la configuration passe par des variables d'environnement au démarrage.
- **`HEALTHCHECK`** intégré : `/readyz` pour le backend, `/healthz` pour le frontend.
- **`SPRING_PROFILES_ACTIVE=prod`** par défaut dans l'image backend : sans `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` et `JWT_SECRET`, le démarrage échoue explicitement.

Construire les images à la main :

```powershell
docker build -t quickorder-backend:local backend
docker build -t quickorder-frontend:local frontend
```

## Docker Compose

[docker-compose.yml](../docker-compose.yml) (projet `quickorder`) lance trois services sur deux réseaux :

| Service | Port publié | Réseaux | Particularités |
|---|---|---|---|
| `postgres` (`quikorder-db`) | `127.0.0.1:5434` (pour le backend lancé avec `mvnw`) | `data` | volume `quickorder_pgdata`, healthcheck `pg_isready`, 512 Mo |
| `backend` | aucun (8081 et 8082 restent internes) | `data`, `web` | démarre quand PostgreSQL est healthy, 768 Mo |
| `frontend` | `127.0.0.1:4000` | `web` | démarre quand le backend est healthy, relaie `/api` vers `http://backend:8081`, 256 Mo |

Tous les services ont `no-new-privileges` et `restart: unless-stopped`. Le backend et le frontend ont en plus `cap_drop: ALL` et un système de fichiers en lecture seule (`/tmp` en tmpfs). PostgreSQL garde ses capacités par défaut, car son entrypoint en a besoin pour préparer le volume. Le frontend n'est pas sur le réseau `data` : il ne peut pas joindre PostgreSQL (vérifié).

### Variables

Copier [.env.example](../.env.example) en `.env` (ignoré par Git) :

| Variable | Obligatoire | Rôle |
|---|---|---|
| `POSTGRES_PASSWORD` | oui | Mot de passe PostgreSQL. **Il n'est appliqué qu'à la création du volume** : avec un volume existant, indiquer le mot de passe déjà en place. |
| `JWT_SECRET` | oui | Clé HS256 en Base64 (au moins 256 bits). Le fichier d'exemple donne la commande de génération. |
| `ADMIN_*` | non | Compte administrateur initial, créé seulement si les 4 valeurs sont définies et qu'aucun administrateur n'existe déjà |
| `MANAGER_*`, `GOOGLE_*` | non | Compte gérant, connexion Google |
| `FRONTEND_BIND` / `FRONTEND_HOST_PORT` | non | `127.0.0.1` / `4000` par défaut. Mettre `0.0.0.0` pour un accès depuis le réseau local. |
| `FRONTEND_BASE_URL`, `CORS_ALLOWED_ORIGINS`, `NG_ALLOWED_HOSTS` | non | À adapter si le site est servi sous un autre nom que `localhost` |

`NG_ALLOWED_HOSTS` protège le rendu serveur Angular contre les en-têtes `Host` forgés. Un nom absent de la liste reçoit une erreur 400.

### Commandes courantes

```powershell
docker compose up -d --build          # construire et démarrer
docker compose ps                     # état et santé
docker compose logs -f backend        # journaux
docker compose up -d --build backend  # reconstruire un seul service
docker compose down                   # arrêter (les données sont conservées)
```

> ⚠️ **Ne jamais lancer `docker compose down -v`** ni `docker volume rm quickorder_pgdata` : cela supprime définitivement la base.

## Sauvegarde et restauration PostgreSQL

Ces commandes fonctionnent dans PowerShell comme dans Git Bash. Le fichier est écrit dans le conteneur puis copié : une redirection `>` sous Windows PowerShell 5.1 corromprait le fichier binaire.

```powershell
# Sauvegarde (format custom compressé)
New-Item -ItemType Directory -Force backups | Out-Null
docker compose exec postgres sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc -f /tmp/quikorder.dump'
docker compose cp postgres:/tmp/quikorder.dump "backups/quikorder-$(Get-Date -Format yyyyMMdd-HHmm).dump"
docker compose exec postgres rm /tmp/quikorder.dump
```

Restaurer **d'abord dans une base de test** pour contrôler la sauvegarde sans toucher aux données en place :

```powershell
docker compose cp backups/<fichier>.dump postgres:/tmp/restore.dump
docker compose exec postgres sh -c 'createdb -U "$POSTGRES_USER" quikorder_restore_test && pg_restore -U "$POSTGRES_USER" -d quikorder_restore_test --no-owner /tmp/restore.dump'
docker compose exec postgres sh -c 'psql -U "$POSTGRES_USER" -d quikorder_restore_test -c "select count(*) from utilisateur"'
docker compose exec postgres sh -c 'dropdb -U "$POSTGRES_USER" quikorder_restore_test; rm /tmp/restore.dump'
```

Pour remplacer la base réelle, arrêter le backend (`docker compose stop backend`), puis lancer `pg_restore --clean --if-exists --no-owner -d quikorder`. Cette opération écrase les données actuelles : faire une sauvegarde juste avant.

Procédure vérifiée le 15/12/2026 : sauvegarde de 26 Ko restaurée dans une base temporaire avec des comptes identiques (13 utilisateurs, 21 plats, 15 tables), puis base temporaire supprimée.

## Dépannage

| Symptôme | Cause probable |
|---|---|
| `required variable POSTGRES_PASSWORD is missing` | `.env` absent ou incomplet |
| Backend `unhealthy`, `password authentication failed` | `POSTGRES_PASSWORD` différent de celui du volume existant |
| Page en 400 « Host not allowed » | nom d'hôte absent de `NG_ALLOWED_HOSTS` |
| 502 « Backend indisponible » sur `/api` | backend arrêté ou en cours de redémarrage (quelques secondes) |
