# CI/CD (GitHub Actions et GHCR)

Deux workflows dans [.github/workflows/](../.github/workflows/) :

| Événement | Workflow | Ce qui s'exécute | Publication |
|---|---|---|---|
| Pull request | `ci.yml` | tests backend et frontend, build de production, scans Trivy | aucune |
| Push sur `main` | `cd.yml`, qui appelle `ci.yml` | la CI complète, puis build et push | `:main` et `:sha-<commit>` |
| Tag `vX.Y.Z` | `cd.yml`, qui appelle `ci.yml` | idem | `:X.Y.Z`, `:X.Y` et `:latest` |

```mermaid
flowchart LR
  PR[Pull request] --> CI
  M[push main / tag v*] --> CD
  subgraph CI[ci.yml]
    B[Backend<br/>mvnw verify] --> I
    F[Frontend<br/>ng test + ng build] --> I
    I["Images backend et frontend<br/>build + Trivy"]
    R["Trivy dépôt<br/>dépendances, secrets, config"]
  end
  CD[cd.yml] --> CI --> P["Publication GHCR<br/>ghcr.io/&lt;owner&gt;/quickorder-*"]
```

## `ci.yml`

| Job | Contenu |
|---|---|
| `backend` | JDK Temurin 21 avec cache Maven, puis `./mvnw -B verify`. Les rapports Surefire sont publiés en artefact en cas d'échec. Les tests n'ont pas besoin de base de données. |
| `frontend` | Node 24 avec cache npm, puis `npm ci`, `ng test --watch=false` et `ng build --configuration production` |
| `trivy-repo` | `trivy fs` sur le dépôt : vulnérabilités de `pom.xml` et de `package-lock.json`, secrets commités, mauvaises configurations des Dockerfiles et des manifests Kubernetes. Échoue sur une faille HIGH ou CRITICAL qui a un correctif. |
| `images` | (après `backend` et `frontend`) build de chaque image avec le cache GitHub Actions, puis `trivy image`. Échoue sur une faille HIGH ou CRITICAL qui a un correctif. |

## `cd.yml`

Il appelle `ci.yml`, puis publie les deux images. La publication n'a lieu que si **toute** la CI est verte.

- **Authentification GHCR** : `GITHUB_TOKEN` éphémère du job, avec seulement la permission `packages: write`. Aucun secret à créer.
- **Tags** : générés par `docker/metadata-action` (voir le tableau ci-dessus).
- **Provenance et SBOM** : attestation de provenance (SLSA, `mode=max`) et SBOM jointes à chaque image publiée.
- **Pas de déploiement automatique** : aucun cluster de production n'est configuré, et aucun accès à un cluster n'est stocké dans GitHub. Pour déployer une version, suivre [kubernetes.md](kubernetes.md#images-publiées-sur-ghcr). Ajouter un déploiement automatique demanderait un environnement GitHub protégé (`environment: production` avec approbation manuelle) et un accès au cluster en secret d'environnement.

Publier une version :

```bash
git tag v1.0.0
git push origin v1.0.0
```

## Choix de sécurité

- **Actions épinglées par SHA de commit** : le numéro de version est indiqué en commentaire. Un tag peut être déplacé vers du code malveillant, un SHA non. Les mises à jour peuvent être confiées à Dependabot (`package-ecosystem: github-actions`).
- **Trivy lancé par son image Docker** (`aquasec/trivy:0.77.0`) plutôt que par une action tierce.
- **Permissions minimales** : `contents: read` par défaut. Seul le job de publication a `packages: write`.
- **Pull requests sans accès en écriture** : une PR ne publie jamais d'image et n'a accès à aucun secret.
- **Maven Central et Trivy** : `trivy-repo` peuple d'abord le dépôt Maven local (`dependency:resolve`), puis lance Trivy avec `--offline-scan`. Sans cela, Maven Central répond 429 (Too Many Requests) aux nombreuses requêtes de Trivy.

## État de validation

| Vérification | Résultat |
|---|---|
| Syntaxe des workflows (`actionlint` 1.7.12, avec shellcheck) | ✅ aucune erreur |
| Commandes de chaque job, exécutées en local | ✅ 37 tests backend, 38 tests frontend, build de production, `trivy fs` et `trivy image` à 0 HIGH/CRITICAL |
| **Exécution sur GitHub** | ⏳ **pas encore faite** : les workflows n'ont pas été poussés. Le premier push sur une branche avec PR déclenchera la CI. |

Les paquets GHCR sont créés **privés** au premier push. Pour les rendre publics : page du paquet, *Package settings*, puis *Change visibility*.
