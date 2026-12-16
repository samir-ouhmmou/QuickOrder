# Supervision (Prometheus et Grafana)

Les manifests sont dans [k8s/monitoring/](../k8s/monitoring/) et s'installent dans le cluster kind décrit dans [kubernetes.md](kubernetes.md). Toutes les métriques viennent des composants réels : aucune n'est simulée.

| Source | Collecte | Métriques utilisées |
|---|---|---|
| Backend (Micrometer, port 8082) | `/actuator/prometheus` de chaque pod, découvert automatiquement (les pods ajoutés par l'HPA aussi) | requêtes HTTP (`http_server_requests_seconds_*`, avec histogramme pour les percentiles), JVM, pool HikariCP, démarrages |
| PostgreSQL | `postgres-exporter` 0.21.1 | `pg_up`, connexions, transactions, taille de la base |
| Conteneurs | cAdvisor du kubelet | CPU, mémoire (working set) et limites, pour les namespaces `quickorder`, `traefik` et `monitoring` |
| Traefik | `/metrics` (port 9100) | requêtes par service et code HTTP |

Versions : Prometheus 3.17.0 (rétention de 7 jours ou 1,5 Go, PVC de 2 Gi) et Grafana 13.4.0.

## Installation

```bash
# Identifiants Grafana, dans un fichier ignoré par Git (k8s/**/*.secret.env)
printf 'GF_SECURITY_ADMIN_USER=admin\nGF_SECURITY_ADMIN_PASSWORD=%s\n' "$(openssl rand -hex 16)" > k8s/monitoring/grafana.secret.env
kubectl apply -f k8s/monitoring/namespace.yaml
kubectl -n monitoring create secret generic grafana-admin --from-env-file=k8s/monitoring/grafana.secret.env

kubectl apply -k k8s/monitoring/
```

Aucun des deux outils n'est exposé par l'Ingress. On y accède depuis le poste uniquement :

```bash
kubectl -n monitoring port-forward svc/grafana 3000:3000        # http://localhost:3000
kubectl -n monitoring port-forward svc/prometheus 9090:9090     # http://localhost:9090 (cibles, règles, alertes)
```

La datasource et le tableau de bord sont provisionnés depuis Git, en lecture seule dans l'interface. Les ConfigMaps générés par Kustomize portent un hash : modifier `alerts.yml` ou le tableau de bord redéploie automatiquement le pod concerné.

## Tableau de bord « QuickOrder — vue d'ensemble »

Il s'affiche comme page d'accueil de Grafana. Il est généré dans [grafana/quickorder.json](../k8s/monitoring/grafana/quickorder.json).

| Ligne | Panneaux |
|---|---|
| Disponibilité | pods backend UP, PostgreSQL joignable, disponibilité de l'API sur la période, requêtes/s, taux de 5xx, alertes actives |
| Trafic API | requêtes/s par statut HTTP ; latence p50, p95 et p99 ; taux de 4xx et 5xx ; 10 endpoints les plus lents (p95) |
| Ressources | CPU et mémoire par pod (cAdvisor), heap JVM, connexions HikariCP actives et en attente |
| PostgreSQL | connexions, transactions/s (commits et rollbacks), taille de la base |
| Entrée | requêtes/s Traefik par service et code |

Les sondes `/actuator/*` sont exclues des courbes de trafic. Le taux de 4xx inclut les 401 et 403 attendus (mauvais mot de passe, rôle insuffisant).

## Alertes

Les règles sont dans [alerts.yml](../k8s/monitoring/alerts.yml), validées par `promtool` (9 règles).

| Alerte | Condition | Gravité |
|---|---|---|
| `BackendPodDown` | un pod backend ne répond plus depuis 1 min | warning |
| `BackendIndisponible` | aucun pod backend joignable depuis 1 min | critical |
| `BackendRedemarrages` | plus d'un redémarrage du même pod en 15 min | warning |
| `PostgresDown` | `pg_up == 0` depuis 1 min | critical |
| `PostgresExporterDown` | l'exporter ne répond plus depuis 5 min | warning |
| `TauxErreurs5xxEleve` | plus de 5 % de réponses 5xx pendant 5 min | warning |
| `LatenceP95Elevee` | p95 de l'API supérieur à 1 s pendant 5 min | warning |
| `PoolConnexionsSature` | des requêtes attendent une connexion PostgreSQL pendant 5 min | warning |
| `MemoireConteneurProcheLimite` | un conteneur utilise plus de 90 % de sa limite mémoire pendant 5 min (risque d'arrêt pour manque de mémoire) | warning |

Les alertes s'affichent dans Prometheus (`/alerts`) et dans le panneau « Alertes actives ». **Aucun Alertmanager n'est déployé**, il n'y a donc pas de notification par mail ou Slack. Il faut l'ajouter avec un vrai canal avant un usage en production.

## Vérifications réalisées (15/12/2026)

- **6 cibles UP** : 2 pods backend, postgres-exporter, Traefik, cAdvisor et Prometheus.
- **Requêtes sur des données réelles** après du trafic : p95 de 86 ms, requêtes par statut (200 et 403), CPU et mémoire de chaque pod, taille de la base (8,3 Mo), 22 connexions PostgreSQL, trafic Traefik par code.
- **Déclenchement réel d'une alerte** : postgres-exporter arrêté à 16:12:49, alerte `PostgresExporterDown` en état *firing* à 16:18:23 (5 min de `for` plus l'intervalle d'évaluation), puis exporter relancé.
- **Grafana** : 401 sans authentification, datasource Prometheus « OK », tableau de bord provisionné.

## Limites

- **Grafana sans PVC** : sa base SQLite est sur un `emptyDir`, donc perdue au redémarrage. C'est sans effet tant que tout est provisionné depuis Git. Ajouter un PVC si des tableaux de bord sont créés dans l'interface.
- **TLS du kubelet non vérifié** : Prometheus lit cAdvisor sur le kubelet avec `insecure_skip_verify`, parce que le certificat du kubelet de kind est auto-signé. Sur un vrai cluster, activer `serverTLSBootstrap` et retirer cette option.
- **postgres-exporter et utilisateur applicatif** : l'exporter se connecte avec l'utilisateur de l'application. En production, créer un rôle dédié membre de `pg_monitor`.
- **Pas de kube-state-metrics** : les métriques d'objets Kubernetes (répliques souhaitées, redémarrages comptés par Kubernetes) ne sont pas collectées. Les redémarrages du backend sont détectés par `process_start_time_seconds`.
