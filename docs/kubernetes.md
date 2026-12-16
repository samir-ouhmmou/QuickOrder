# Kubernetes (kind) et Traefik

Déploiement local, sur un cluster [kind](https://kind.sigs.k8s.io/) à un nœud, derrière l'Ingress Traefik. Les manifests sont dans [k8s/](../k8s/) et ne demandent pas Helm.

Versions testées : kind 0.33.0 (nœud Kubernetes 1.37.0), kubectl 1.36, Traefik 3.8.2, metrics-server 0.9.1, Docker Desktop (Windows 11).

## Contenu de `k8s/`

| Fichier | Objets |
|---|---|
| `kind-config.yaml` | cluster `quickorder`, NodePort 30080 publié sur `127.0.0.1:8080` |
| `namespace.yaml` | namespace `quickorder`, Pod Security Admission `restricted` |
| `configmap.yaml` | configuration non sensible (profil, URL de la base, CORS, hôtes autorisés) |
| `secrets.example.yaml` | **modèle seulement** : liste les clés du Secret `quickorder-secrets` |
| `postgres/` | StatefulSet `postgres:16` + PVC de 2 Gi + Service ClusterIP |
| `backend/` | Deployment, Service (8081 et 8082), `hpa.yaml` (HPA 2 à 4 répliques, PDB) |
| `frontend/` | Deployment, Service (4000), `hpa.yaml` (HPA 2 à 4 répliques, PDB) |
| `ingress/traefik.yaml` | contrôleur Traefik (namespace, RBAC, IngressClass par défaut, Service NodePort) |
| `ingress/traefik-rbac.yaml` | droits de Traefik limités au namespace `quickorder` |
| `ingress/ingress.yaml` | `quickorder.localhost` : `/api`, `/oauth2` et `/login/oauth2` vers le backend, `/` vers le frontend |
| `network-policies.yaml` | flux entrants autorisés (voir plus bas) |
| `kustomization.yaml` | rassemble l'application (`kubectl apply -k k8s/`) |
| `monitoring/` | Prometheus, Grafana, postgres-exporter (voir [monitoring.md](monitoring.md)) |

Tous les pods tournent sans privilèges root : `runAsNonRoot`, `seccompProfile: RuntimeDefault`, `allowPrivilegeEscalation: false`, `capabilities: drop ALL` et `readOnlyRootFilesystem`. Chaque conteneur a des requests et des limits, ainsi que des probes de démarrage, de vivacité et de disponibilité.

## Déploiement pas à pas

Prérequis : Docker Desktop démarré, `kubectl`, et `kind` (`winget install Kubernetes.kind`).

```bash
# 1. Cluster
kind create cluster --config k8s/kind-config.yaml

# 2. Images locales (construites avec docker compose build ou docker build)
kind load docker-image quickorder-backend:local --name quickorder
kind load docker-image quickorder-frontend:local --name quickorder

# 3. Contrôleur d'Ingress
kubectl apply -f k8s/ingress/traefik.yaml

# 4. Secret, à créer depuis un fichier local ignoré par Git (k8s/*.secret.env)
#    Clés : voir k8s/secrets.example.yaml (POSTGRES_USER, POSTGRES_PASSWORD, JWT_SECRET, ADMIN_*, GOOGLE_*)
kubectl apply -f k8s/namespace.yaml
kubectl -n quickorder create secret generic quickorder-secrets --from-env-file=k8s/quickorder.secret.env

# 5. Application
kubectl apply -k k8s/
kubectl -n quickorder rollout status statefulset/quickorder-postgres
kubectl -n quickorder rollout status deploy/quickorder-backend

# 6. Autoscaling, une fois le premier backend prêt (voir « Ordre d'application »)
kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/latest/download/components.yaml
kubectl -n kube-system patch deploy metrics-server --type=json \
  -p '[{"op":"add","path":"/spec/template/spec/containers/0/args/-","value":"--kubelet-insecure-tls"}]'
kubectl apply -f k8s/backend/hpa.yaml -f k8s/frontend/hpa.yaml
```

L'application répond alors sur **http://quickorder.localhost:8080**. Les navigateurs et `curl` résolvent `*.localhost` vers 127.0.0.1 sans modifier le fichier hosts.

Remarques :

- **`kind load` sur les images publiques** : sous Docker Desktop (magasin d'images containerd), `kind load` échoue sur les images multi-plateformes comme `postgres:16` ou `traefik` (`content digest … not found`). Le nœud les télécharge lui-même, il suffit de ne charger que les deux images du projet.
- **`--kubelet-insecure-tls`** : le certificat du kubelet de kind est auto-signé. Ce paramètre est propre au cluster local et ne doit pas être utilisé sur un vrai cluster.
- **Redémarrages du backend au premier déploiement** : un ou deux sont normaux si l'image `postgres:16` est encore en cours de téléchargement. Le backend s'arrête tant que la base est injoignable, puis Kubernetes le relance.

### Ordre d'application et HPA

- **Pas de champ `replicas`** : les Deployments backend et frontend n'en déclarent pas. Sinon, chaque `kubectl apply -k` réinitialiserait le nombre de répliques choisi par l'HPA.
- **Un seul backend au premier démarrage** : sans HPA, le backend démarre avec 1 réplique. C'est voulu, car les initialiseurs (administrateur, tables, menu) ne sont pas protégés contre deux exécutions simultanées sur une base vide. L'HPA (minimum 2) ne doit être appliqué qu'**après** le démarrage du premier pod.

### Images publiées sur GHCR

Les images publiées sur GHCR (voir [cicd.md](cicd.md)) remplacent les images locales :

```bash
cd k8s
kustomize edit set image quickorder-backend=ghcr.io/<owner>/quickorder-backend:1.0.0
kustomize edit set image quickorder-frontend=ghcr.io/<owner>/quickorder-frontend:1.0.0
```

Les paquets GHCR sont privés par défaut. Il faut soit les rendre publics, soit créer un Secret `docker-registry` et l'ajouter en `imagePullSecrets`.

## Sécurité réseau (NetworkPolicies)

Le CNI par défaut de kind (kindnet) applique bien les NetworkPolicies : cela a été vérifié avec un pod non autorisé, qui est bloqué.

| Destination | Sources autorisées |
|---|---|
| PostgreSQL :5432 | pods backend et postgres-exporter |
| Backend :8081 | namespace `traefik`, pods frontend (rendu SSR) |
| Backend :8082 (métriques) | pod Prometheus du namespace `monitoring` |
| Frontend :4000 | namespace `traefik` |
| postgres-exporter :9187 | pod Prometheus |
| Prometheus :9090 | pod Grafana |
| Grafana | aucune (accès par `kubectl port-forward` uniquement) |

L'Ingress ne publie ni `/actuator`, ni le port 8082, ni PostgreSQL.

## Tests réalisés (15/12/2026)

| Test | Résultat |
|---|---|
| Pages `/`, `/carte`, `/login`, `/plats/1` via Traefik | 200 ; `/carte` rendue côté serveur avec les plats de la base |
| API : catégories et plats publics | 200 |
| Connexion admin, puis `/api/admin/dashboard/stats` et `/api/gerant/dashboard` | 200 / 200 |
| Sans jeton sur `/api/admin/...` | 403 ; mauvais mot de passe : 401 |
| En-tête `Host` inconnu | 404 (Traefik ne route que `quickorder.localhost`) |
| NetworkPolicies : pod non autorisé vers PostgreSQL et backend | bloqué ; frontend vers backend : ouvert ; frontend vers PostgreSQL : bloqué |
| HPA sous charge (requêtes parallèles sur `/api/plats`) | CPU à 194 % de la requête, montée de 2 à 4 répliques backend, puis retour à 2 une fois la charge terminée |
| Suppression d'un pod backend pendant le trafic | 39 réponses 200 sur 40 et un 502. Corrigé par un `preStop` de 5 s, qui laisse Traefik retirer le pod avant son arrêt |
| Redémarrage de PostgreSQL (suppression du pod) | données identiques (PVC) ; l'API revient d'elle-même |
| Arrêt d'un pod frontend | 8 s (5 s de `preStop` et arrêt propre sur SIGTERM) |

## Exploitation

### Diagnostic

```bash
kubectl get pods,svc,ingress,pvc,hpa -n quickorder
kubectl -n quickorder describe pod <pod>              # événements, probes, redémarrages
kubectl -n quickorder logs deploy/quickorder-backend --tail=100
kubectl -n quickorder logs <pod> --previous           # journaux avant le dernier crash
kubectl -n quickorder get events --sort-by=.lastTimestamp
kubectl top pods -n quickorder                        # nécessite metrics-server
kubectl -n traefik logs deploy/traefik                # journal d'accès HTTP
```

### Mise à jour de l'application

```bash
docker compose build backend
kind load docker-image quickorder-backend:local --name quickorder
kubectl -n quickorder rollout restart deploy/quickorder-backend   # rolling update sans coupure (maxUnavailable 0)
kubectl -n quickorder rollout undo deploy/quickorder-backend      # retour arrière
```

### Sauvegarde et restauration PostgreSQL

```bash
kubectl -n quickorder exec quickorder-postgres-0 -- sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc -f /tmp/quikorder.dump'
kubectl cp quickorder/quickorder-postgres-0:/tmp/quikorder.dump ./quikorder-k8s.dump
kubectl -n quickorder exec quickorder-postgres-0 -- rm /tmp/quikorder.dump
```

Sous Git Bash, préfixer ces commandes par `MSYS_NO_PATHCONV=1`, sinon les chemins `/tmp/...` sont réécrits en chemins Windows. Pour la restauration, suivre la même démarche que dans [docker.md](docker.md) : `kubectl cp` vers le pod, puis `pg_restore` dans une base de test.

### Arrêt

```bash
kind delete cluster --name quickorder   # supprime le cluster ET ses volumes (base k8s comprise)
```

Les données du cluster kind sont indépendantes de celles de Docker Compose. Supprimer le cluster ne touche pas au volume `quickorder_pgdata`.
