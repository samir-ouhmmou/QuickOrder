# Opérations, fiabilité et performances — QuickOrder

## 1. Migrations de base de données (PostgreSQL 16)

Les scripts versionnés compatibles Flyway se trouvent dans `backend/src/main/resources/db/migration/` :

- `V1__baseline_schema.sql` : schéma de référence initial.
- `V2__reliability_tracking_allergens_indexes.sql` :
  - colonnes d'idempotence (`commande.idempotency_key`, `paiement.idempotency_key`) avec index uniques partiels ;
  - colonne `commande.date_mise_a_jour` ;
  - informations plats (`allergenes`, `infos_importantes`, `temps_preparation_minutes`) ;
  - index PostgreSQL sur les requêtes fréquentes (`client_id, date_creation`, `etat, date_creation`, `commande_id, date_paiement`, `categorie_id, disponible`, `role, actif`, `table_restaurant.numero` unique).

## 2. Sauvegardes & vérification de restauration

### Windows (PowerShell)
```powershell
.\scripts\backup-db.ps1
.\scripts\verify-restore.ps1 -DumpFile backups\quickorder_YYYYMMDD_HHMMSS.dump
```

### Linux / macOS (Bash)
```bash
./scripts/backup-db.sh
./scripts/verify-restore.sh backups/quickorder_YYYYMMDD_HHMMSS.dump
```

`verify-restore` crée une base temporaire `quickorder_restore_check`, restaure le dump avec `--exit-on-error`, affiche le nombre de lignes par table, puis supprime la base temporaire.

## 3. Audit des requêtes lentes et index PostgreSQL

Avant d'introduire un cache (ex. Redis), vérifier les plans d'exécution réels sur PostgreSQL :

```sql
EXPLAIN ANALYZE
SELECT * FROM commande
WHERE client_id = 1
ORDER BY date_creation DESC
LIMIT 10;

EXPLAIN ANALYZE
SELECT * FROM commande
WHERE etat = 'EN_ATTENTE'
ORDER BY date_creation DESC
LIMIT 10;

-- Requêtes les plus lentes (si pg_stat_statements est activé)
SELECT query, calls, mean_exec_time, max_exec_time
FROM pg_stat_statements
ORDER BY mean_exec_time DESC
LIMIT 10;
```

## 4. Suivi de commande en temps réel (SSE)

- `GET /api/commande/{id}/suivi` : instantané JSON (étapes client : `RECUE` → `EN_PREPARATION` → `PRETE` → `TERMINEE` / `ANNULEE`).
- `GET /api/commande/{id}/stream` : flux `text/event-stream` authentifié (en-tête `Authorization: Bearer ...` via `fetch` + `ReadableStream`, sans exposer le JWT dans l'URL).
- En cas de coupure réseau, le frontend bascule automatiquement en rafraîchissement périodique toutes les 8 secondes.
- Les notifications de confirmation et de commande prête sont journalisées côté backend (`NOTIFICATION [CONFIRMATION]` / `NOTIFICATION [COMMANDE_PRETE]`) et affichées en direct côté client (avec alerte navigateur optionnelle).

## 5. Tests de charge (k6)

```powershell
# Avec k6 installé localement
k6 run -e BASE_URL=http://localhost:4000 perf/k6-load-test.js

# Avec parcours authentifié + idempotence
k6 run -e BASE_URL=http://localhost:4000 `
  -e CLIENT_EMAIL=amine.elamrani@quickorder.test `
  -e CLIENT_PASSWORD=prenom@123 `
  perf/k6-load-test.js
```

Sans installer k6 :
```bash
docker run --rm -i --network host -e BASE_URL=http://localhost:4000 grafana/k6 run - < perf/k6-load-test.js
```

## 6. Architecture retenue

Un monolithe modulaire **Spring Boot + Angular (lazy loading par route) + PostgreSQL 16** couvre largement le besoin actuel sans introduire Redis ni microservices. L'ajout d'un cache distribué ou de brokers externes (Kafka/RabbitMQ) ne doit être envisagé que si les mesures `k6` et `EXPLAIN ANALYZE` démontrent un goulot d'étranglement réel.
