# 🍔 QuickOrder

**Plateforme de commande et de livraison en microservices**

`Spring Boot` · `Kafka` · `PostgreSQL` · `Docker` · `Kubernetes (AKS)` · `Azure` · `Terraform`

> 🚧 Projet en cours de développement module full stack

---

## 🚀 Démarrage local

Prérequis : Docker, Java 21 ou plus récent et Node.js.

1. Démarrer PostgreSQL depuis la racine du projet : `docker compose up -d postgres`
2. Dans un terminal PowerShell, démarrer l'API (port `8081`) :
   ```powershell
   Set-Location backend
   $bytes = New-Object byte[] 32
   $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
   $rng.GetBytes($bytes)
   $rng.Dispose()
   $env:JWT_SECRET = [Convert]::ToBase64String($bytes)
   .\mvnw.cmd spring-boot:run
   ```
   Cette clé temporaire est générée pour le développement local. Pour les autres environnements,
   définir `JWT_SECRET` avec une clé Base64 sécurisée.
3. Dans un second terminal PowerShell, installer les dépendances frontend si nécessaire, puis démarrer Angular (port `4200`) :
   ```powershell
   Set-Location frontend
   npm.cmd install
   npm.cmd start
   ```

Les paramètres PostgreSQL locaux correspondent au service défini dans `docker-compose.yml`. Ils peuvent être remplacés avec `DB_URL`, `DB_USERNAME` et `DB_PASSWORD`.

Le profil `dev` est utilisé par défaut en local. Au premier démarrage, il crée de façon idempotente dix comptes clients de test et quinze tables (dix tables de 2 places et cinq tables familiales de 6 places). Les comptes utilisent le mot de passe `prenom@123`; leurs mots de passe sont stockés hachés. Les identifiants de test sont `amine.elamrani@quickorder.test`, `youssef.bennani@quickorder.test`, `salma.alaoui@quickorder.test`, `imane.berrada@quickorder.test`, `hamza.idrissi@quickorder.test`, `fatima.zahra@quickorder.test`, `omar.mansouri@quickorder.test`, `sara.chraibi@quickorder.test`, `mehdi.lahlou@quickorder.test` et `ghita.tazi@quickorder.test`. Les données existantes ne sont pas remplacées. En production, définir explicitement `SPRING_PROFILES_ACTIVE=prod` pour désactiver ces données de démonstration.

Pour créer le compte gérant au prochain démarrage du backend, définir `MANAGER_EMAIL`, `MANAGER_PASSWORD`, `MANAGER_FIRST_NAME` et `MANAGER_LAST_NAME` dans l'environnement du backend. Le mot de passe est enregistré sous forme hachée. Ces valeurs ne doivent pas être ajoutées au dépôt. Si l'adresse correspond déjà à un compte gérant, l'initialiseur ne modifie pas son mot de passe.

Pour réinitialiser uniquement le mot de passe d'un compte gérant existant, définir aussi `MANAGER_RESET_PASSWORD=true` avec `MANAGER_EMAIL` et `MANAGER_PASSWORD`, puis redémarrer le backend. Retirer ensuite `MANAGER_RESET_PASSWORD=true` après la création ou redémarrage.

### Connexion Google (optionnelle)

La connexion Google est désactivée par défaut. Pour l'activer, créez un client OAuth 2.0 de type application Web dans Google Cloud Console et ajoutez `http://localhost:8081/login/oauth2/code/google` comme URI de redirection autorisée. Configurez ensuite `GOOGLE_OAUTH_ENABLED=true`, `GOOGLE_CLIENT_ID` et `GOOGLE_CLIENT_SECRET` dans l'environnement du backend, puis redémarrez-le. Le secret doit rester uniquement dans l'environnement du backend et ne doit jamais être ajouté au dépôt ni au frontend. `FRONTEND_BASE_URL` permet de remplacer l'adresse Angular locale (`http://localhost:4200`) en production.

Lors de sa première connexion Google avec une adresse vérifiée, un compte client QuickOrder est créé automatiquement. Les connexions par email et mot de passe restent disponibles.

---

## 📌 Présentation

QuickOrder est une plateforme de commande et de livraison en ligne, conçue sur une **architecture événementielle en microservices**. Elle permet à un client de parcourir un catalogue, de passer une commande, de la payer, puis de suivre sa livraison en temps réel, tout en notifiant chaque acteur à chaque étape.

Le projet a pour objectif de mettre en pratique une chaîne complète de développement moderne : conception de microservices découplés, communication asynchrone, conteneurisation, déploiement cloud automatisé, qualité logicielle et supervision.

---

## 🏗 Architecture

L'application est composée de **8 microservices** qui communiquent entre eux de manière asynchrone via **Apache Kafka**. Chaque service est autonome et possède sa **propre base de données PostgreSQL**, dont le schéma est versionné avec **Flyway**.

| Service | Rôle |
|---|---|
| **API Gateway** | Point d'entrée unique de la plateforme : routage des requêtes, validation du jeton JWT, gestion du CORS et limitation de débit. |
| **Authentification** | Inscription et connexion des utilisateurs, émission et renouvellement des jetons JWT, gestion des rôles (client, livreur, administrateur). |
| **Catalogue** | Gestion des restaurants, des catégories et des produits : prix, descriptions et disponibilité. |
| **Commandes** | Création et suivi des commandes, de leur création jusqu'à leur livraison ou leur annulation. |
| **Paiement** | Traitement des paiements, remboursements et historique des transactions. |
| **Livraison** | Assignation d'un livreur, suivi des statuts de livraison et finalisation de la course. |
| **Notifications** | Envoi d'emails, SMS ou notifications push aux clients et livreurs selon les événements reçus. |
| **Analytics** | Agrégation des événements pour produire des indicateurs : chiffre d'affaires, délais de livraison, produits les plus commandés. |

### Fonctionnement événementiel

Les services ne s'appellent pas directement : ils publient et consomment des **événements Kafka**. Lorsqu'un client passe commande, le service Commandes publie un événement ; le service Paiement le consomme et traite le règlement ; si celui-ci est accepté, la commande est confirmée et le service Livraison assigne un livreur ; les Notifications informent le client à chaque étape, pendant qu'Analytics enregistre l'ensemble des événements. En cas d'échec de paiement, la commande est automatiquement annulée.

Cette approche garantit un **faible couplage** entre les services, une meilleure **résilience** et une **scalabilité** indépendante de chaque composant.

---

## ⚙️ Industrialisation et déploiement

- **Conteneurisation** : chaque service est packagé dans une image **Docker** construite en *multi-stage* pour obtenir des images légères et sécurisées.
- **Orchestration** : déploiement sur **Kubernetes** via **Azure Kubernetes Service (AKS)**.
- **Infrastructure as Code** : l'infrastructure Azure est provisionnée avec **Terraform** et la configuration des machines automatisée avec **Ansible**.
- **Supervision** : métriques collectées par **Prometheus** et visualisées dans **Grafana** (santé des services, performances, flux Kafka).

---

## 🔄 CI/CD et qualité

Les pipelines **GitHub Actions** et **Jenkins** automatisent l'ensemble de la chaîne de livraison :

1. **Build** du projet
2. **Tests** unitaires et d'intégration (**JUnit**, **Testcontainers**)
3. **Analyse de la qualité** du code avec **SonarQube**
4. **Scan de sécurité** des images avec **Trivy**
5. **Publication** des images sur **DockerHub**
6. **Déploiement automatisé** sur le cluster AKS

---

## 👥 Organisation du projet

- **Méthodologie** : Scrum, avec suivi des tickets et des sprints sur **Jira**.
- **Gestion du code** : **GitFlow** (`main`, `develop`, branches `feature/*`, `release/*`, `hotfix/*`) avec revue de code par Pull Request.

---

## 🧰 Technologies

**Backend** : Java, Spring Boot, Spring Cloud Gateway, Spring Security (JWT)
**Messagerie** : Apache Kafka
**Données** : PostgreSQL, Flyway
**Conteneurs & cloud** : Docker, Kubernetes (AKS), Azure
**Infrastructure** : Terraform, Ansible
**CI/CD & qualité** : GitHub Actions, Jenkins, JUnit, Testcontainers, SonarQube, Trivy, DockerHub
**Supervision** : Prometheus, Grafana
**Gestion de projet** : Jira, Scrum, GitFlow

## 🔌 Connexion du frontend au backend

En développement, le frontend Angular utilise l'API Spring Boot à `http://localhost:8081/api`.
Démarrez PostgreSQL et le backend (port `8081`), puis le frontend (`npm start`, port `4200`).
Le backend doit disposer de `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` et d'un `JWT_SECRET` Base64
valide; `CORS_ALLOWED_ORIGINS` permet de remplacer les origines Angular autorisées par défaut
(`http://localhost:4200,http://127.0.0.1:4200`).

La consultation des catégories et des plats est publique. La connexion se fait par
`POST /api/auth/login`; les requêtes vers les autres endpoints transmettent ensuite le jeton
JWT dans l'en-tête `Authorization: Bearer ...`.
